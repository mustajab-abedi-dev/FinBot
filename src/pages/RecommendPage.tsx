import { useState } from 'react';
import { Sparkles, HelpCircle, CheckCircle, AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import { useCategories } from '../hooks/useData';
import { getRecommendation } from '../engine/recommendation';
import type { PaymentMode, Recommendation } from '../types';

export default function RecommendPage() {
  const { categories } = useCategories();
  const expenseCategories = categories.filter(c => !c.id.startsWith('income_'));

  const [amount, setAmount] = useState('');
  const [merchant, setMerchant] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('qr');
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null);
  const [loading, setLoading] = useState(false);
  const [showWhy, setShowWhy] = useState(false);

  const handleOptimize = async () => {
    if (!amount || !categoryId) return;
    setLoading(true);
    setShowWhy(false);
    try {
      const reco = await getRecommendation({
        categoryId,
        amount: parseFloat(amount),
        paymentMode,
        merchant: merchant || undefined,
      });
      setRecommendation(reco);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const formatINR = (n: number) => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const selectedCat = categories.find(c => c.id === categoryId);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Sparkles size={24} style={{ color: 'var(--accent-primary)' }} />
            Smart Pay
          </h2>
          <p className="page-sub">
            Find the best UPI app + card combo to maximize your rewards
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: recommendation ? '1fr 1fr' : '1fr', gap: '24px', maxWidth: recommendation ? '100%' : '600px' }}>
        {/* Input Form */}
        <div className="glass-card animate-in">
          <h3 className="section-title" style={{ marginBottom: '20px' }}>Payment Details</h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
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
                  placeholder="850"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  autoFocus
                />
              </div>
            </div>

            {/* Merchant */}
            <div className="form-group">
              <label className="form-label">Merchant (optional)</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g., BigBasket, Swiggy, Amazon..."
                value={merchant}
                onChange={e => setMerchant(e.target.value)}
              />
            </div>

            {/* Category */}
            <div className="form-group">
              <label className="form-label">Category</label>
              <div className="category-grid">
                {expenseCategories.map(cat => (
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

            {/* Payment Mode */}
            <div className="form-group">
              <label className="form-label">Payment Mode</label>
              <select className="form-input" value={paymentMode} onChange={e => setPaymentMode(e.target.value as PaymentMode)}>
                <option value="qr">QR Scan (in-store)</option>
                <option value="online">Online Payment</option>
                <option value="pos">POS Terminal (card swipe)</option>
                <option value="bill_payment">Bill Payment</option>
                <option value="p2p">P2P Transfer</option>
              </select>
            </div>

            <button
              className="btn btn-primary btn-lg w-full"
              onClick={handleOptimize}
              disabled={!amount || !categoryId || loading}
              style={{ marginTop: '8px' }}
            >
              <Sparkles size={20} />
              {loading ? 'Analyzing...' : 'Find Best Payment Method'}
            </button>
          </div>
        </div>

        {/* Recommendation Results */}
        {recommendation && (
          <div className="animate-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Context Banner */}
            <div style={{
              padding: '12px 16px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-tertiary)',
              border: '1px solid var(--border-subtle)',
              fontSize: '0.85rem',
              color: 'var(--text-secondary)',
            }}>
              Paying <strong style={{ color: 'var(--text-primary)' }}>{formatINR(parseFloat(amount))}</strong>
              {merchant && <> at <strong style={{ color: 'var(--text-primary)' }}>{merchant}</strong></>}
              {' '}({selectedCat?.icon} {selectedCat?.name}, {paymentMode.replace('_', ' ')})
            </div>

            {/* Primary Recommendation */}
            <div className="glass-card-glow reco-card">
              <div className="reco-best-badge">
                <CheckCircle size={12} /> Best Option
              </div>

              <div className="reco-combo">
                {recommendation.primary.upiApp?.name || 'Direct'} + {recommendation.primary.instrument.name}
              </div>

              {recommendation.primary.effectiveRate > 0 ? (
                <>
                  <div className="reco-rate">
                    {recommendation.primary.effectiveRate.toFixed(1)}% effective reward
                  </div>
                  <div className="reco-reward-value">
                    Estimated: {formatINR(recommendation.primary.estimatedReward)} as {recommendation.primary.rewardType.replace('_', ' ')}
                  </div>

                  {recommendation.primary.matchedRule?.notes && (
                    <div className="reco-rule-note">
                      {recommendation.primary.matchedRule.notes}
                    </div>
                  )}

                  {/* Monthly Cap Progress */}
                  {recommendation.primary.capInfo.monthlyCap > 0 && (
                    <div className="reco-cap-bar">
                      <div className="reco-cap-label">
                        <span>Monthly cap usage</span>
                        <span>{formatINR(recommendation.primary.capInfo.monthlyCapUsed)} / {formatINR(recommendation.primary.capInfo.monthlyCap)}</span>
                      </div>
                      <div className="reco-cap-track">
                        <div
                          className={`reco-cap-fill ${
                            recommendation.primary.capInfo.monthlyCapUsed / recommendation.primary.capInfo.monthlyCap > 0.8 ? 'danger' :
                            recommendation.primary.capInfo.monthlyCapUsed / recommendation.primary.capInfo.monthlyCap > 0.5 ? 'warning' : ''
                          }`}
                          style={{
                            width: `${Math.min(100, (recommendation.primary.capInfo.monthlyCapUsed / recommendation.primary.capInfo.monthlyCap) * 100)}%`
                          }}
                        />
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '8px' }}>
                  No significant rewards for this combination. Most convenient option shown.
                </div>
              )}

              {/* Warnings */}
              {recommendation.primary.warnings.map((w, i) => (
                <div key={i} className="reco-warning">
                  <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: '1px' }} />
                  {w}
                </div>
              ))}

              {/* Why button */}
              <button
                className="btn btn-ghost w-full"
                onClick={() => setShowWhy(!showWhy)}
                style={{ marginTop: '12px', justifyContent: 'center' }}
              >
                <HelpCircle size={16} />
                {showWhy ? 'Hide explanation' : 'Why this combo?'}
                {showWhy ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>

              {showWhy && (
                <div className="why-panel">
                  <div className="why-panel-title">
                    <HelpCircle size={16} /> Why this recommendation?
                  </div>
                  <div className="why-panel-content">
                    {recommendation.explanation}
                  </div>
                </div>
              )}
            </div>

            {/* Alternatives */}
            {recommendation.alternatives.length > 0 && (
              <div className="glass-card">
                <h4 className="section-title" style={{ marginBottom: '12px', fontSize: '0.9rem' }}>
                  Alternatives
                </h4>
                {recommendation.alternatives.map((alt, i) => (
                  <div key={i} className="reco-alternative">
                    <div>
                      <div className="reco-alt-combo">
                        {alt.upiApp?.name || 'Direct'} + {alt.instrument.name}
                      </div>
                      {alt.warnings.length > 0 && (
                        <div style={{ fontSize: '0.7rem', color: 'var(--color-warning)', marginTop: '4px' }}>
                          {alt.warnings[0]}
                        </div>
                      )}
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div className="reco-alt-rate">
                        {alt.effectiveRate > 0 ? `~${alt.effectiveRate.toFixed(1)}%` : 'No reward'}
                      </div>
                      {alt.estimatedReward > 0 && (
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                          ≈{formatINR(alt.estimatedReward)}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Disclaimer */}
            <div className="reco-disclaimer" style={{ padding: '12px 16px', background: 'var(--bg-card)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
              ⚖️ {recommendation.disclaimer}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
