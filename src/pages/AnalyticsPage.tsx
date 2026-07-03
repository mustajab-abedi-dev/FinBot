import { useState } from 'react';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  AreaChart, Area,
} from 'recharts';
import { useTransactions, useCategories, useAnalytics } from '../hooks/useData';

const CHART_COLORS = [
  '#10b981', '#06b6d4', '#3b82f6', '#8b5cf6',
  '#f59e0b', '#f43f5e', '#ec4899', '#14b8a6',
  '#6366f1', '#84cc16',
];

export default function AnalyticsPage() {
  const { transactions } = useTransactions();
  const { categories, getCategoryById } = useCategories();
  const analytics = useAnalytics(transactions, categories);
  const [activeTab, setActiveTab] = useState<'categories' | 'merchants' | 'trends'>('categories');

  const formatINR = (n: number) => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 0 });

  // Pie data
  const pieData = analytics.categoryBreakdown.slice(0, 8).map((c, i) => ({
    name: c.categoryName,
    value: c.amount,
    fill: CHART_COLORS[i % CHART_COLORS.length],
    icon: c.icon,
    pct: c.percentage,
    count: c.transactionCount,
  }));

  // Bar data for merchants
  const merchantBarData = analytics.topMerchants.slice(0, 8).map(m => ({
    name: m.merchant.length > 15 ? m.merchant.slice(0, 14) + '…' : m.merchant,
    fullName: m.merchant,
    amount: m.totalAmount,
    count: m.transactionCount,
  }));

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Analytics</h2>
          <p className="page-sub">Understand your spending patterns like a CFO</p>
        </div>
      </div>

      {/* Summary strip */}
      <div className="metrics-grid" style={{ marginBottom: '24px' }}>
        <div className="glass-card animate-in">
          <div className="metric-label">Total Spend</div>
          <div className="metric-value neutral" style={{ fontSize: '1.4rem' }}>
            {formatINR(analytics.totalSpend)}
          </div>
        </div>
        <div className="glass-card animate-in animate-in-delay-1">
          <div className="metric-label">Transactions</div>
          <div className="metric-value accent" style={{ fontSize: '1.4rem' }}>
            {analytics.transactionCount}
          </div>
        </div>
        <div className="glass-card animate-in animate-in-delay-2">
          <div className="metric-label">Rewards</div>
          <div className="metric-value positive" style={{ fontSize: '1.4rem' }}>
            {formatINR(analytics.totalRewards)}
          </div>
        </div>
        <div className="glass-card animate-in animate-in-delay-3">
          <div className="metric-label">Avg per Txn</div>
          <div className="metric-value neutral" style={{ fontSize: '1.4rem' }}>
            {analytics.transactionCount > 0 ? formatINR(analytics.totalSpend / analytics.transactionCount) : '—'}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs" style={{ marginBottom: '24px' }}>
        <button className={`tab ${activeTab === 'categories' ? 'active' : ''}`} onClick={() => setActiveTab('categories')}>
          Categories
        </button>
        <button className={`tab ${activeTab === 'merchants' ? 'active' : ''}`} onClick={() => setActiveTab('merchants')}>
          Top Merchants
        </button>
        <button className={`tab ${activeTab === 'trends' ? 'active' : ''}`} onClick={() => setActiveTab('trends')}>
          Trends
        </button>
      </div>

      {/* Category Breakdown */}
      {activeTab === 'categories' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
          <div className="glass-card animate-in">
            <h3 className="section-title" style={{ marginBottom: '16px' }}>Category Distribution</h3>
            <div className="chart-container" style={{ height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    innerRadius={70}
                    outerRadius={110}
                    paddingAngle={3}
                    dataKey="value"
                    stroke="none"
                  >
                    {pieData.map((entry, idx) => (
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
          </div>

          <div className="glass-card animate-in animate-in-delay-1">
            <h3 className="section-title" style={{ marginBottom: '16px' }}>Breakdown</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {analytics.categoryBreakdown.map((cat, i) => (
                <div key={cat.categoryId} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ fontSize: '1.2rem', width: '28px', textAlign: 'center' }}>{cat.icon}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-primary)' }}>
                        {cat.categoryName}
                      </span>
                      <span style={{ fontSize: '0.85rem', fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>
                        {formatINR(cat.amount)}
                      </span>
                    </div>
                    <div style={{
                      height: '4px',
                      borderRadius: '4px',
                      background: 'var(--bg-tertiary)',
                      overflow: 'hidden',
                    }}>
                      <div style={{
                        height: '100%',
                        width: `${cat.percentage}%`,
                        borderRadius: '4px',
                        background: CHART_COLORS[i % CHART_COLORS.length],
                        transition: 'width 0.5s ease',
                      }} />
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', marginTop: '2px' }}>
                      {cat.percentage.toFixed(1)}% · {cat.transactionCount} transactions
                    </div>
                  </div>
                </div>
              ))}
              {analytics.categoryBreakdown.length === 0 && (
                <div className="empty-state" style={{ padding: '24px' }}>
                  <div className="empty-state-text">No spending data for this month</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Top Merchants */}
      {activeTab === 'merchants' && (
        <div className="glass-card animate-in">
          <h3 className="section-title" style={{ marginBottom: '16px' }}>Top Merchants by Spend</h3>
          {merchantBarData.length > 0 ? (
            <div className="chart-container" style={{ height: 350 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={merchantBarData} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
                  <XAxis type="number" tick={{ fill: '#64748b', fontSize: 12 }} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
                  <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} width={120} />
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
                  <Bar dataKey="amount" radius={[0, 6, 6, 0]}>
                    {merchantBarData.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="empty-state" style={{ padding: '40px' }}>
              <div className="empty-state-icon">🏪</div>
              <div className="empty-state-title">No merchant data yet</div>
            </div>
          )}

          {/* Merchant table */}
          <div style={{ marginTop: '24px' }}>
            {analytics.topMerchants.map((m, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '10px 0',
                borderBottom: i < analytics.topMerchants.length - 1 ? '1px solid var(--border-subtle)' : 'none',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{
                    width: '24px', height: '24px', borderRadius: '50%',
                    background: CHART_COLORS[i % CHART_COLORS.length],
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.7rem', fontWeight: 700, color: '#000',
                  }}>
                    {i + 1}
                  </span>
                  <div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 500 }}>{m.merchant}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{m.transactionCount} transactions</div>
                  </div>
                </div>
                <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {formatINR(m.totalAmount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Trends */}
      {activeTab === 'trends' && (
        <div className="glass-card animate-in">
          <h3 className="section-title" style={{ marginBottom: '16px' }}>Weekly Spending Trend</h3>
          <div className="chart-container" style={{ height: 350 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.weeklyTrend}>
                <defs>
                  <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="period" tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 12 }} tickFormatter={v => `₹${(v/1000).toFixed(1)}k`} />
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
                  stroke="#06b6d4"
                  strokeWidth={2.5}
                  fill="url(#trendGrad)"
                  dot={{ fill: '#06b6d4', r: 4 }}
                  activeDot={{ r: 6, stroke: '#06b6d4', strokeWidth: 2, fill: '#0a0e17' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
