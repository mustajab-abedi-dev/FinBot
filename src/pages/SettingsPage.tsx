import { useState } from 'react';
import { CreditCard, Smartphone, Shield, Info, Trash2 } from 'lucide-react';
import { useInstruments, useUPIApps } from '../hooks/useData';
import { db } from '../db/database';

const RISK_COLORS: Record<string, string> = {
  established: 'var(--color-income)',
  growing: 'var(--color-warning)',
  new_fintech: 'var(--color-expense)',
};

const RISK_LABELS: Record<string, string> = {
  established: 'Established',
  growing: 'Growing',
  new_fintech: 'New Fintech',
};

const INSTRUMENT_ICONS: Record<string, string> = {
  credit_card: '💳',
  debit_card: '💳',
  bank_account: '🏦',
  wallet: '👛',
};

const NETWORK_COLORS: Record<string, string> = {
  RuPay: '#0072BC',
  Visa: '#1A1F71',
  MasterCard: '#EB001B',
  Amex: '#006FCF',
};

export default function SettingsPage() {
  const { instruments, toggleActive: toggleInstrument, refresh: refreshInstruments } = useInstruments();
  const { upiApps, toggleActive: toggleApp, refresh: refreshApps } = useUPIApps();
  const [activeTab, setActiveTab] = useState<'instruments' | 'upi' | 'privacy'>('instruments');
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const handleReset = async () => {
    await db.delete();
    window.location.reload();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Settings</h2>
          <p className="page-sub">Manage your cards, UPI apps, and privacy preferences</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs" style={{ marginBottom: '24px' }}>
        <button className={`tab ${activeTab === 'instruments' ? 'active' : ''}`} onClick={() => setActiveTab('instruments')}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <CreditCard size={14} /> Cards & Accounts
          </span>
        </button>
        <button className={`tab ${activeTab === 'upi' ? 'active' : ''}`} onClick={() => setActiveTab('upi')}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Smartphone size={14} /> UPI Apps
          </span>
        </button>
        <button className={`tab ${activeTab === 'privacy' ? 'active' : ''}`} onClick={() => setActiveTab('privacy')}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Shield size={14} /> Privacy & Data
          </span>
        </button>
      </div>

      {/* Cards & Accounts */}
      {activeTab === 'instruments' && (
        <div className="animate-in">
          <div style={{ marginBottom: '16px' }}>
            <p className="text-sm text-muted">
              Toggle instruments on/off. Only active instruments are considered for payment recommendations.
              "Active" means you currently have/use this card or account.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {instruments.map(inst => (
              <div key={inst.id} className="settings-card" style={{ opacity: inst.isActive ? 1 : 0.6 }}>
                <div
                  className="settings-card-icon"
                  style={{
                    background: inst.network
                      ? `${NETWORK_COLORS[inst.network] || 'var(--bg-tertiary)'}22`
                      : 'var(--bg-tertiary)',
                  }}
                >
                  {INSTRUMENT_ICONS[inst.type] || '💳'}
                </div>
                <div className="settings-card-info" style={{ flex: 1 }}>
                  <div className="settings-card-name">{inst.name}</div>
                  <div className="settings-card-sub">
                    {inst.issuer} · {inst.type.replace('_', ' ')}
                    {inst.network && ` · ${inst.network}`}
                  </div>
                  {inst.notes && (
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', marginTop: '4px', lineHeight: 1.4 }}>
                      {inst.notes}
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
                    {inst.type === 'credit_card' && inst.creditLimit && (
                      <span className="tag tag-blue">Limit: ₹{(inst.creditLimit / 1000).toFixed(0)}k</span>
                    )}
                    {inst.annualFee !== undefined && (
                      <span className="tag tag-default">Fee: ₹{inst.annualFee}</span>
                    )}
                    {inst.feeWaiverThreshold ? (
                      <span className="tag tag-green">Waiver at ₹{(inst.feeWaiverThreshold / 1000).toFixed(0)}k</span>
                    ) : null}
                  </div>
                </div>
                <div className="settings-card-actions">
                  <label className="toggle">
                    <input
                      type="checkbox"
                      checked={inst.isActive}
                      onChange={() => toggleInstrument(inst.id)}
                    />
                    <span className="toggle-slider" />
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* UPI Apps */}
      {activeTab === 'upi' && (
        <div className="animate-in">
          <div style={{ marginBottom: '16px' }}>
            <p className="text-sm text-muted">
              Toggle UPI apps you actively use. Recommendations will only suggest active apps.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {upiApps.map(app => (
              <div key={app.id} className="settings-card" style={{ opacity: app.isActive ? 1 : 0.6 }}>
                <div
                  className="settings-card-icon"
                  style={{ background: 'var(--color-muted-cyan)' }}
                >
                  📱
                </div>
                <div className="settings-card-info" style={{ flex: 1 }}>
                  <div className="settings-card-name">{app.name}</div>
                  <div className="settings-card-sub">
                    Rewards: {app.rewardCurrency.replace('_', ' ')}
                  </div>
                  {app.notes && (
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', marginTop: '4px', lineHeight: 1.4 }}>
                      {app.notes}
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                    <span
                      className="tag"
                      style={{
                        background: `${RISK_COLORS[app.riskTier]}15`,
                        color: RISK_COLORS[app.riskTier],
                        border: `1px solid ${RISK_COLORS[app.riskTier]}30`,
                      }}
                    >
                      {RISK_LABELS[app.riskTier]}
                    </span>
                  </div>
                </div>
                <div className="settings-card-actions">
                  <label className="toggle">
                    <input
                      type="checkbox"
                      checked={app.isActive}
                      onChange={() => toggleApp(app.id)}
                    />
                    <span className="toggle-slider" />
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Privacy & Data */}
      {activeTab === 'privacy' && (
        <div className="animate-in" style={{ maxWidth: '640px' }}>
          <div className="glass-card" style={{ marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <Shield size={20} style={{ color: 'var(--color-income)' }} />
              <h3 className="section-title">Privacy Mode</h3>
            </div>

            <div style={{
              padding: '16px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--color-muted-green)',
              border: '1px solid rgba(16, 185, 129, 0.2)',
              marginBottom: '16px',
            }}>
              <div style={{ fontWeight: 600, color: 'var(--color-income)', fontSize: '0.9rem', marginBottom: '4px' }}>
                🔒 Local-Only Mode — Active
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                All your data is stored in your browser's IndexedDB. No data leaves your device.
                No external API calls are made. Reward rules are based on locally stored data.
              </div>
            </div>

            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              <p style={{ marginBottom: '12px' }}>
                <strong style={{ color: 'var(--text-primary)' }}>What is stored locally:</strong>
              </p>
              <ul style={{ paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <li>Your transactions (amount, merchant, category, date)</li>
                <li>Card/account names and reward rules (no card numbers or CVVs)</li>
                <li>UPI app preferences (no UPI IDs or PINs)</li>
                <li>Analytics computed from your transaction data</li>
              </ul>
              <p style={{ marginTop: '12px' }}>
                <strong style={{ color: 'var(--text-primary)' }}>What is NOT stored:</strong>
              </p>
              <ul style={{ paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <li>Card numbers, CVVs, or expiry dates</li>
                <li>UPI PINs or UPI IDs</li>
                <li>Bank login credentials</li>
                <li>No data is sent to any server or third party</li>
              </ul>
            </div>
          </div>

          {/* Disclaimers */}
          <div className="glass-card" style={{ marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
              <Info size={20} style={{ color: 'var(--color-info)' }} />
              <h3 className="section-title">Disclaimers</h3>
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
              <p>⚖️ This tool suggests optimal payment combinations based on publicly available reward structures and your personal data. <strong>Always verify critical financial decisions with official bank sources.</strong></p>
              <p style={{ marginTop: '8px' }}>🚫 FinBot does not use referral codes or affiliate links. No hidden monetization.</p>
              <p style={{ marginTop: '8px' }}>📋 Reward rates and caps can change at any time. The app uses locally stored rules that may become outdated.</p>
            </div>
          </div>

          {/* Data Management */}
          <div className="glass-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
              <Trash2 size={20} style={{ color: 'var(--color-expense)' }} />
              <h3 className="section-title">Data Management</h3>
            </div>

            {!showResetConfirm ? (
              <button
                className="btn btn-secondary"
                onClick={() => setShowResetConfirm(true)}
                style={{ color: 'var(--color-expense)' }}
              >
                <Trash2 size={16} /> Reset All Data
              </button>
            ) : (
              <div style={{
                padding: '16px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--color-muted-red)',
                border: '1px solid rgba(244, 63, 94, 0.3)',
              }}>
                <p style={{ fontSize: '0.85rem', color: 'var(--color-expense)', fontWeight: 600, marginBottom: '8px' }}>
                  Are you sure? This will delete ALL data including transactions, cards, and settings.
                </p>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => setShowResetConfirm(false)}>
                    Cancel
                  </button>
                  <button
                    className="btn btn-sm"
                    onClick={handleReset}
                    style={{ background: 'var(--color-expense)', color: '#fff', border: 'none' }}
                  >
                    Yes, Delete Everything
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
