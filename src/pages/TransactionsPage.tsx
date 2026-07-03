import { useState } from 'react';
import { Plus, X, Sparkles, Trash2, Filter } from 'lucide-react';
import { useTransactions, useCategories, useInstruments, useUPIApps } from '../hooks/useData';
import { getRecommendation } from '../engine/recommendation';
import type { PaymentMode, PaymentRail, Transaction, Recommendation } from '../types';

export default function TransactionsPage() {
  const { transactions, addTransaction, deleteTransaction } = useTransactions();
  const { categories, getCategoryById } = useCategories();
  const { instruments } = useInstruments();
  const { upiApps } = useUPIApps();
  const [showForm, setShowForm] = useState(false);
  const [filterCat, setFilterCat] = useState('all');

  const expenseCategories = categories.filter(c => !c.id.startsWith('income_'));
  const activeInstruments = instruments.filter(i => i.isActive);
  const activeApps = upiApps.filter(a => a.isActive);

  const filteredTxs = filterCat === 'all'
    ? transactions
    : transactions.filter(t => t.categoryId === filterCat);

  const formatINR = (n: number) => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 0 });

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Transactions</h2>
          <p className="page-sub">Track every rupee in and out</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>
          <Plus size={18} /> Add Transaction
        </button>
      </div>

      {/* Filter */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
        <Filter size={16} color="var(--text-muted)" />
        <button
          className={`btn btn-sm ${filterCat === 'all' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setFilterCat('all')}
        >
          All
        </button>
        {expenseCategories.filter(c => transactions.some(t => t.categoryId === c.id)).map(cat => (
          <button
            key={cat.id}
            className={`btn btn-sm ${filterCat === cat.id ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilterCat(cat.id)}
          >
            {cat.icon} {cat.name}
          </button>
        ))}
      </div>

      {/* Transaction List */}
      <div className="glass-card-flat">
        <div className="tx-list">
          {filteredTxs.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📝</div>
              <div className="empty-state-title">No transactions yet</div>
              <div className="empty-state-text">
                Start tracking your spending by adding your first transaction.
              </div>
            </div>
          ) : (
            filteredTxs.map(tx => {
              const cat = getCategoryById(tx.categoryId);
              const inst = instruments.find(i => i.id === tx.instrumentId);
              const app = upiApps.find(a => a.id === tx.upiAppId);
              return (
                <div key={tx.id} className="tx-item" style={{ position: 'relative' }}>
                  <div className="tx-icon">{cat?.icon || '📋'}</div>
                  <div className="tx-details">
                    <div className="tx-merchant">{tx.merchant || 'Unknown'}</div>
                    <div className="tx-category">
                      {cat?.name || tx.categoryId}
                      {tx.isRecurring && <span className="tag tag-blue" style={{ marginLeft: '6px' }}>Recurring</span>}
                    </div>
                    <div className="tx-payment">
                      {app ? `${app.name} · ` : ''}{inst?.name || tx.paymentRail || ''}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className={`tx-amount ${tx.type === 'income' ? 'income' : 'expense'}`}>
                      {tx.type === 'income' ? '+' : '-'}{formatINR(tx.amount)}
                    </div>
                    {tx.rewardEarned > 0 && (
                      <div className="tx-reward">+₹{tx.rewardEarned.toFixed(2)}</div>
                    )}
                  </div>
                  <div className="tx-date">
                    {new Date(tx.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </div>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={(e) => { e.stopPropagation(); deleteTransaction(tx.id); }}
                    title="Delete"
                    style={{ color: 'var(--text-dim)' }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Add Transaction Modal */}
      {showForm && (
        <TransactionFormModal
          categories={expenseCategories}
          instruments={activeInstruments}
          upiApps={activeApps}
          onAdd={async (tx) => { await addTransaction(tx); setShowForm(false); }}
          onClose={() => setShowForm(false)}
        />
      )}
    </div>
  );
}

// ========== Transaction Form Modal ==========
function TransactionFormModal({
  categories,
  instruments,
  upiApps,
  onAdd,
  onClose,
}: {
  categories: { id: string; name: string; icon: string }[];
  instruments: { id: string; name: string; type: string }[];
  upiApps: { id: string; name: string }[];
  onAdd: (tx: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onClose: () => void;
}) {
  const [amount, setAmount] = useState('');
  const [merchant, setMerchant] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [instrumentId, setInstrumentId] = useState(instruments[0]?.id || '');
  const [upiAppId, setUpiAppId] = useState('');
  const [paymentRail, setPaymentRail] = useState<PaymentRail>('UPI');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('qr');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null);
  const [loadingReco, setLoadingReco] = useState(false);

  const handleSuggest = async () => {
    if (!categoryId || !amount) return;
    setLoadingReco(true);
    try {
      const reco = await getRecommendation({
        categoryId,
        amount: parseFloat(amount),
        paymentMode,
        merchant: merchant || undefined,
      });
      setRecommendation(reco);
      // Auto-fill with best recommendation
      if (reco.primary.upiApp) {
        setUpiAppId(reco.primary.upiApp.id);
        setPaymentRail('UPI');
      }
      setInstrumentId(reco.primary.instrument.id);
    } catch (e) {
      console.error(e);
    }
    setLoadingReco(false);
  };

  const handleSubmit = async () => {
    if (!amount || !categoryId) return;
    await onAdd({
      amount: parseFloat(amount),
      type: 'expense',
      merchant: merchant || undefined,
      categoryId,
      instrumentId: instrumentId || undefined,
      upiAppId: upiAppId || undefined,
      paymentRail,
      paymentMode,
      date,
      notes: notes || undefined,
      isRecurring,
      rewardEarned: recommendation?.primary?.estimatedReward || 0,
      rewardCurrency: recommendation?.primary?.rewardType,
      tags: isRecurring ? ['recurring'] : [],
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Add Transaction</h3>
          <button className="modal-close" onClick={onClose}><X size={20} /></button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Amount */}
          <div className="form-group">
            <label className="form-label">Amount</label>
            <div style={{ position: 'relative' }}>
              <span style={{
                position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)',
                fontFamily: 'var(--font-mono)', fontSize: '1.5rem', fontWeight: 600, color: 'var(--text-muted)',
              }}>₹</span>
              <input
                type="number"
                className="form-input form-input-lg"
                style={{ paddingLeft: '40px' }}
                placeholder="0"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                autoFocus
              />
            </div>
          </div>

          {/* Merchant */}
          <div className="form-group">
            <label className="form-label">Merchant</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g., Swiggy, Amazon, Ratnadeep..."
              value={merchant}
              onChange={e => setMerchant(e.target.value)}
            />
          </div>

          {/* Category */}
          <div className="form-group">
            <label className="form-label">Category</label>
            <div className="category-grid">
              {categories.map(cat => (
                <div
                  key={cat.id}
                  className={`category-chip ${categoryId === cat.id ? 'selected' : ''}`}
                  onClick={() => setCategoryId(cat.id)}
                >
                  <span className="category-chip-icon">{cat.icon}</span>
                  <span>{cat.name}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Payment Rail */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="form-group">
              <label className="form-label">Payment Via</label>
              <select className="form-input" value={paymentRail} onChange={e => setPaymentRail(e.target.value as PaymentRail)}>
                <option value="UPI">UPI</option>
                <option value="card_online">Card (Online)</option>
                <option value="card_swipe">Card (Swipe/POS)</option>
                <option value="netbanking">Net Banking</option>
                <option value="wallet">Wallet</option>
                <option value="cash">Cash</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Mode</label>
              <select className="form-input" value={paymentMode} onChange={e => setPaymentMode(e.target.value as PaymentMode)}>
                <option value="qr">QR Scan</option>
                <option value="online">Online</option>
                <option value="pos">POS Terminal</option>
                <option value="p2p">P2P Transfer</option>
                <option value="bill_payment">Bill Payment</option>
              </select>
            </div>
          </div>

          {/* UPI App & Instrument */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            {paymentRail === 'UPI' && (
              <div className="form-group">
                <label className="form-label">UPI App</label>
                <select className="form-input" value={upiAppId} onChange={e => setUpiAppId(e.target.value)}>
                  <option value="">Select app</option>
                  {upiApps.map(app => (
                    <option key={app.id} value={app.id}>{app.name}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="form-group">
              <label className="form-label">Card / Account</label>
              <select className="form-input" value={instrumentId} onChange={e => setInstrumentId(e.target.value)}>
                <option value="">Select</option>
                {instruments.map(inst => (
                  <option key={inst.id} value={inst.id}>{inst.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Date */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="form-group">
              <label className="form-label">Date</label>
              <input
                type="date"
                className="form-input"
                value={date}
                onChange={e => setDate(e.target.value)}
              />
            </div>
            <div className="form-group" style={{ alignItems: 'flex-start' }}>
              <label className="form-label">Recurring?</label>
              <label className="toggle" style={{ marginTop: '6px' }}>
                <input type="checkbox" checked={isRecurring} onChange={e => setIsRecurring(e.target.checked)} />
                <span className="toggle-slider" />
              </label>
            </div>
          </div>

          {/* Notes */}
          <div className="form-group">
            <label className="form-label">Notes (optional)</label>
            <input
              type="text"
              className="form-input"
              placeholder="Any additional notes..."
              value={notes}
              onChange={e => setNotes(e.target.value)}
            />
          </div>

          {/* Suggest Best Method */}
          <button
            className="btn btn-secondary w-full"
            onClick={handleSuggest}
            disabled={!amount || !categoryId || loadingReco}
          >
            <Sparkles size={16} />
            {loadingReco ? 'Analyzing...' : 'Suggest Best Payment Method'}
          </button>

          {/* Recommendation inline */}
          {recommendation && recommendation.primary.effectiveRate > 0 && (
            <div style={{
              padding: '12px 16px',
              borderRadius: '12px',
              background: 'rgba(16, 185, 129, 0.08)',
              border: '1px solid rgba(16, 185, 129, 0.2)',
            }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--accent-primary)', marginBottom: '6px' }}>
                ⭐ Best: {recommendation.primary.upiApp?.name || 'Direct'} + {recommendation.primary.instrument.name}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Estimated reward: ₹{recommendation.primary.estimatedReward.toFixed(2)} ({recommendation.primary.effectiveRate.toFixed(1)}%)
              </div>
              {recommendation.primary.matchedRule?.notes && (
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                  {recommendation.primary.matchedRule.notes}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button
            className="btn btn-primary"
            onClick={handleSubmit}
            disabled={!amount || !categoryId}
          >
            Add Transaction
          </button>
        </div>
      </div>
    </div>
  );
}
