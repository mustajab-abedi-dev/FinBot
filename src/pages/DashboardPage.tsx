import { useNavigate } from 'react-router-dom';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import {
  TrendingDown, TrendingUp, Wallet, Percent, CreditCard,
  Sparkles, ArrowRight, Zap, Plus,
} from 'lucide-react';
import { useTransactions, useCategories, useAnalytics } from '../hooks/useData';

const CHART_COLORS = [
  '#10b981', '#06b6d4', '#3b82f6', '#8b5cf6',
  '#f59e0b', '#f43f5e', '#ec4899', '#14b8a6',
  '#6366f1', '#84cc16',
];

export default function DashboardPage() {
  const { transactions } = useTransactions();
  const { categories, getCategoryById } = useCategories();
  const analytics = useAnalytics(transactions, categories);
  const navigate = useNavigate();

  const formatINR = (n: number) => {
    return '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 0 });
  };

  // Donut chart data
  const donutData = analytics.categoryBreakdown.slice(0, 7).map((c, i) => ({
    name: c.categoryName,
    value: c.amount,
    fill: CHART_COLORS[i % CHART_COLORS.length],
    icon: c.icon,
  }));

  // Recent transactions (last 5)
  const recentTxs = transactions.filter(t => t.type === 'expense').slice(0, 6);

  return (
    <div>
      {/* Metric Cards */}
      <div className="metrics-grid">
        <div className="glass-card metric-card spend animate-in">
          <div className="metric-label">
            <Wallet size={16} /> Monthly Spend
          </div>
          <div className="metric-value neutral">
            {formatINR(analytics.totalSpend)}
          </div>
          <div className="metric-sub">
            {analytics.transactionCount} transactions this month
          </div>
        </div>

        <div className="glass-card metric-card savings animate-in animate-in-delay-1">
          <div className="metric-label">
            <TrendingDown size={16} /> Rewards Earned
          </div>
          <div className="metric-value positive">
            {formatINR(analytics.totalRewards)}
          </div>
          <div className="metric-sub">
            Cashback & points value this month
          </div>
        </div>

        <div className="glass-card metric-card reward animate-in animate-in-delay-2">
          <div className="metric-label">
            <Percent size={16} /> Avg Reward Rate
          </div>
          <div className="metric-value accent">
            {analytics.avgRewardRate.toFixed(1)}%
          </div>
          <div className="metric-sub">
            Effective return on spending
          </div>
        </div>

        <div className="glass-card metric-card util animate-in animate-in-delay-3">
          <div className="metric-label">
            <CreditCard size={16} /> Credit Util.
          </div>
          <div className="metric-value warning">
            N/A
          </div>
          <div className="metric-sub">
            No active credit cards yet
          </div>
        </div>
      </div>

      {/* Main Grid: Charts + Actions */}
      <div className="dashboard-grid">
        {/* Left: Charts */}
        <div>
          <div className="dashboard-chart-area">
            {/* Category Donut */}
            <div className="glass-card animate-in animate-in-delay-2">
              <div className="section-header">
                <h3 className="section-title">Spending by Category</h3>
                <span className="section-link" onClick={() => navigate('/analytics')}>
                  View all →
                </span>
              </div>
              {donutData.length > 0 ? (
                <div className="chart-container" style={{ height: 240 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={donutData}
                        innerRadius={60}
                        outerRadius={90}
                        paddingAngle={3}
                        dataKey="value"
                        stroke="none"
                      >
                        {donutData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number) => formatINR(value)}
                        contentStyle={{
                          background: '#151c2c',
                          border: '1px solid rgba(255,255,255,0.1)',
                          borderRadius: '8px',
                          color: '#f1f5f9',
                          fontSize: '0.85rem',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="empty-state" style={{ padding: '40px 16px' }}>
                  <div className="empty-state-icon">📊</div>
                  <div className="empty-state-title">No spending data yet</div>
                </div>
              )}
              {/* Legend */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
                {donutData.slice(0, 5).map((item, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: '#94a3b8' }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: item.fill }} />
                    {item.icon} {item.name}
                  </div>
                ))}
              </div>
            </div>

            {/* Spending Trend */}
            <div className="glass-card animate-in animate-in-delay-3">
              <div className="section-header">
                <h3 className="section-title">Weekly Trend</h3>
              </div>
              <div className="chart-container" style={{ height: 240 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.weeklyTrend}>
                    <defs>
                      <linearGradient id="spendGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10b981" stopOpacity={0.3} />
                        <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="period" tick={{ fill: '#64748b', fontSize: 12 }} />
                    <YAxis tick={{ fill: '#64748b', fontSize: 12 }} tickFormatter={(v) => `₹${(v/1000).toFixed(0)}k`} />
                    <Tooltip
                      formatter={(value: number) => formatINR(value)}
                      contentStyle={{
                        background: '#151c2c',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '8px',
                        color: '#f1f5f9',
                        fontSize: '0.85rem',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="amount"
                      stroke="#10b981"
                      strokeWidth={2}
                      fill="url(#spendGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Recent Transactions */}
          <div className="glass-card mt-lg animate-in animate-in-delay-4">
            <div className="section-header">
              <h3 className="section-title">Recent Transactions</h3>
              <span className="section-link" onClick={() => navigate('/transactions')}>
                See all →
              </span>
            </div>
            <div className="tx-list">
              {recentTxs.map(tx => {
                const cat = getCategoryById(tx.categoryId);
                return (
                  <div key={tx.id} className="tx-item">
                    <div className="tx-icon">{cat?.icon || '📋'}</div>
                    <div className="tx-details">
                      <div className="tx-merchant">{tx.merchant || 'Unknown'}</div>
                      <div className="tx-category">{cat?.name || tx.categoryId}</div>
                      {tx.upiAppId && (
                        <div className="tx-payment">via {tx.upiAppId.toUpperCase()}</div>
                      )}
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div className={`tx-amount ${tx.type === 'income' ? 'income' : 'expense'}`}>
                        {tx.type === 'income' ? '+' : '-'}{formatINR(tx.amount)}
                      </div>
                      {tx.rewardEarned > 0 && (
                        <div className="tx-reward">+₹{tx.rewardEarned.toFixed(2)} reward</div>
                      )}
                    </div>
                    <div className="tx-date">
                      {new Date(tx.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Smart Actions */}
        <div>
          <div className="glass-card-glow animate-in animate-in-delay-2">
            <div className="section-header">
              <h3 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Sparkles size={18} style={{ color: 'var(--accent-primary)' }} />
                Smart Actions
              </h3>
            </div>

            <div className="quick-actions">
              <div className="quick-action-item" onClick={() => navigate('/recommend')}>
                <div className="quick-action-icon">
                  <Zap size={18} />
                </div>
                <div className="quick-action-text">
                  <div className="quick-action-title">Optimize Next Payment</div>
                  <div className="quick-action-sub">Find the best app + card combo</div>
                </div>
                <ArrowRight size={16} color="var(--text-muted)" />
              </div>

              <div className="quick-action-item" onClick={() => navigate('/transactions')}>
                <div className="quick-action-icon">
                  <Plus size={18} />
                </div>
                <div className="quick-action-text">
                  <div className="quick-action-title">Log a Transaction</div>
                  <div className="quick-action-sub">Track a new expense or payment</div>
                </div>
                <ArrowRight size={16} color="var(--text-muted)" />
              </div>
            </div>

            {/* Top Category Defaults */}
            <div style={{ marginTop: '24px' }}>
              <div className="section-title" style={{ fontSize: '0.85rem', marginBottom: '12px' }}>
                💡 Quick Tips
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{
                  padding: '10px 14px',
                  borderRadius: '8px',
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: '0.8rem',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.5,
                }}>
                  <strong style={{ color: 'var(--accent-primary)' }}>For groceries:</strong> Use PayZApp + HDFC Millennia Debit for 0.5% cashback
                </div>
                <div style={{
                  padding: '10px 14px',
                  borderRadius: '8px',
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: '0.8rem',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.5,
                }}>
                  <strong style={{ color: 'var(--accent-secondary)' }}>For online shopping:</strong> HDFC Millennia Debit gives 1% cashback (up to ₹400/month)
                </div>
                <div style={{
                  padding: '10px 14px',
                  borderRadius: '8px',
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: '0.8rem',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.5,
                }}>
                  <strong style={{ color: 'var(--color-warning)' }}>POP UPI</strong> earns POPcoins on every transaction — good for lifestyle rewards
                </div>
              </div>
            </div>
          </div>

          {/* Recurring Payments */}
          {analytics.recurring.length > 0 && (
            <div className="glass-card mt-lg animate-in animate-in-delay-3">
              <div className="section-header">
                <h3 className="section-title">🔄 Recurring</h3>
              </div>
              <div className="tx-list">
                {analytics.recurring.slice(0, 4).map(tx => {
                  const cat = getCategoryById(tx.categoryId);
                  return (
                    <div key={tx.id} className="tx-item">
                      <div className="tx-icon" style={{ fontSize: '0.9rem' }}>{cat?.icon || '🔄'}</div>
                      <div className="tx-details">
                        <div className="tx-merchant" style={{ fontSize: '0.85rem' }}>{tx.merchant}</div>
                        <div className="tx-category">{cat?.name}</div>
                      </div>
                      <div className="tx-amount expense" style={{ fontSize: '0.85rem' }}>
                        {formatINR(tx.amount)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
