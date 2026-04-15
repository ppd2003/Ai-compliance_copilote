import { useState } from 'react'
import { useStore } from '../store'
import { authAPI } from '../utils/api'
import toast from 'react-hot-toast'
import { User, Lock, Sliders, Bell, Shield, Moon, Sun, Save } from 'lucide-react'

function Section({ title, icon, children }) {
  return (
    <div className="card" style={{ marginBottom: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20, paddingBottom: 14, borderBottom: '1px solid var(--border)' }}>
        <div style={{
          width: 32, height: 32, borderRadius: 8,
          background: 'var(--accent-glow)', border: '1px solid rgba(99,102,241,0.2)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)',
        }}>{icon}</div>
        <h3 style={{ fontSize: '0.95rem', fontWeight: 600 }}>{title}</h3>
      </div>
      {children}
    </div>
  )
}

function Field({ label, hint, children }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>{label}</label>
      {children}
      {hint && <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 5 }}>{hint}</p>}
    </div>
  )
}

function Toggle({ value, onChange, label, hint }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
      <div>
        <p style={{ fontSize: '0.83rem', fontWeight: 500 }}>{label}</p>
        {hint && <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>{hint}</p>}
      </div>
      <button onClick={() => onChange(!value)} style={{
        width: 44, height: 24, borderRadius: 12, flexShrink: 0,
        background: value ? 'var(--navy-light)' : 'var(--border)',
        border: 'none', cursor: 'pointer', position: 'relative', transition: 'background 0.2s',
      }}>
        <div style={{
          position: 'absolute', top: 3, left: value ? 23 : 3,
          width: 18, height: 18, borderRadius: '50%', background: 'white',
          transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
        }} />
      </button>
    </div>
  )
}

export default function SettingsPage() {
  const { user, updateUser, theme, toggleTheme, settings, updateSettings } = useStore()

  const [profile, setProfile] = useState({ full_name: user?.full_name || '', email: user?.email || '' })
  const [password, setPassword] = useState({ current: '', new: '', confirm: '' })
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPass, setSavingPass] = useState(false)

  const localSettings = { ...settings }

  const handleSaveProfile = async () => {
    if (!profile.full_name.trim()) return toast.error('Name cannot be empty')
    setSavingProfile(true)
    try {
      await authAPI.updateProfile({ full_name: profile.full_name })
      updateUser({ full_name: profile.full_name })
      toast.success('Profile updated!')
    } catch { toast.error('Failed to update profile') }
    finally { setSavingProfile(false) }
  }

  const handleSavePassword = async () => {
    if (!password.new || password.new.length < 6) return toast.error('Password must be at least 6 characters')
    if (password.new !== password.confirm) return toast.error('Passwords do not match')
    setSavingPass(true)
    try {
      await authAPI.updateProfile({ password: password.new })
      setPassword({ current: '', new: '', confirm: '' })
      toast.success('Password updated!')
    } catch { toast.error('Failed to update password') }
    finally { setSavingPass(false) }
  }

  const inputStyle = {
    width: '100%', padding: '10px 14px',
    background: 'var(--bg-input)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)', fontSize: '0.875rem',
  }

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '32px 40px' }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Settings</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: 4 }}>
          Manage your account, preferences, and analysis configuration
        </p>
      </div>

      {/* Profile */}
      <Section title="Profile" icon={<User size={16} />}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <Field label="Full Name">
            <input value={profile.full_name} onChange={e => setProfile(p => ({ ...p, full_name: e.target.value }))} style={inputStyle} />
          </Field>
          <Field label="Email Address" hint="Contact support to change your email">
            <input value={profile.email} disabled style={{ ...inputStyle, opacity: 0.5, cursor: 'not-allowed' }} />
          </Field>
        </div>
        <button className="btn-primary" onClick={handleSaveProfile} disabled={savingProfile} style={{ gap: 6 }}>
          <Save size={14} /> {savingProfile ? 'Saving...' : 'Save Profile'}
        </button>
      </Section>

      {/* Password */}
      <Section title="Password" icon={<Lock size={16} />}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <Field label="New Password">
            <input type="password" value={password.new} onChange={e => setPassword(p => ({ ...p, new: e.target.value }))} placeholder="Min. 6 characters" style={inputStyle} />
          </Field>
          <Field label="Confirm New Password">
            <input type="password" value={password.confirm} onChange={e => setPassword(p => ({ ...p, confirm: e.target.value }))} placeholder="Repeat new password" style={inputStyle} />
          </Field>
        </div>
        <button className="btn-primary" onClick={handleSavePassword} disabled={savingPass} style={{ gap: 6 }}>
          <Save size={14} /> {savingPass ? 'Updating...' : 'Update Password'}
        </button>
      </Section>

      {/* Analysis Thresholds */}
      <Section title="Analysis Configuration" icon={<Sliders size={16} />}>
        <Field
          label={`Fully Compliant Threshold: ${(localSettings.fullyCompliantThreshold * 100).toFixed(0)}%`}
          hint="Clauses with similarity ≥ this threshold are marked Fully Compliant"
        >
          <input type="range" min="0.7" max="0.99" step="0.01"
            value={localSettings.fullyCompliantThreshold}
            onChange={e => updateSettings({ fullyCompliantThreshold: parseFloat(e.target.value) })}
            style={{ width: '100%', accentColor: 'var(--green)', marginTop: 6 }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: 4 }}>
            <span>70% (Lenient)</span><span>99% (Very Strict)</span>
          </div>
        </Field>

        <Field
          label={`Partial Threshold: ${(localSettings.partialThreshold * 100).toFixed(0)}%`}
          hint="Clauses between this and Fully Compliant threshold are marked Partial"
        >
          <input type="range" min="0.4" max="0.84" step="0.01"
            value={localSettings.partialThreshold}
            onChange={e => updateSettings({ partialThreshold: parseFloat(e.target.value) })}
            style={{ width: '100%', accentColor: 'var(--amber)', marginTop: 6 }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: 4 }}>
            <span>40%</span><span>84%</span>
          </div>
        </Field>

        {/* Visual threshold summary */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginTop: 16,
          padding: '14px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)',
        }}>
          {[
            { label: 'Fully Compliant', range: `≥ ${(localSettings.fullyCompliantThreshold * 100).toFixed(0)}%`, color: 'var(--green)', bg: 'var(--green-bg)' },
            { label: 'Partially Compliant', range: `${(localSettings.partialThreshold * 100).toFixed(0)}–${(localSettings.fullyCompliantThreshold * 100).toFixed(0)}%`, color: 'var(--amber)', bg: 'var(--amber-bg)' },
            { label: 'Not Addressed', range: `< ${(localSettings.partialThreshold * 100).toFixed(0)}%`, color: 'var(--red)', bg: 'var(--red-bg)' },
          ].map(t => (
            <div key={t.label} style={{ padding: '10px', background: t.bg, borderRadius: 8, textAlign: 'center' }}>
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: t.color }}>{t.range}</div>
              <div style={{ fontSize: '0.72rem', color: t.color, marginTop: 3 }}>{t.label}</div>
            </div>
          ))}
        </div>

        <Toggle
          label="Auto-flag borderline clauses for human review"
          hint="Clauses within 8% of a threshold boundary are flagged automatically"
          value={localSettings.autoHumanReview}
          onChange={v => updateSettings({ autoHumanReview: v })}
        />
      </Section>

      {/* Appearance */}
      <Section title="Appearance" icon={<Moon size={16} />}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <p style={{ fontSize: '0.83rem', fontWeight: 500 }}>Color Theme</p>
            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>
              Currently: <strong>{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</strong>
            </p>
          </div>
          <button onClick={toggleTheme} className="btn-outline" style={{ gap: 8 }}>
            {theme === 'dark' ? <><Sun size={14} /> Switch to Light</> : <><Moon size={14} /> Switch to Dark</>}
          </button>
        </div>
      </Section>

      {/* Responsible AI */}
      <Section title="Responsible AI Safeguards" icon={<Shield size={16} />}>
        <div style={{
          padding: '14px 16px', background: 'var(--green-bg)',
          border: '1px solid rgba(16,185,129,0.2)', borderRadius: 'var(--radius-sm)', marginBottom: 14,
        }}>
          <p style={{ fontSize: '0.82rem', color: 'var(--green)', fontWeight: 600, marginBottom: 6 }}>
            🛡 All safeguards are always active
          </p>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            Analysis is grounded only in uploaded documents. No external internet access during analysis.
            All outputs require human validation. No autonomous policy updates are ever made.
          </p>
        </div>
        {[
          ['Closed document system', 'Analysis never accesses the internet or external databases', true],
          ['Human-in-the-loop flags', 'Borderline clauses always flagged for manual review', true],
          ['Full clause citation', 'Every result shows the exact source clause and similarity score', true],
          ['Audit log export', 'CSV reports provide complete traceability for regulatory submission', true],
          ['No autonomous updates', 'ReguLens AI never modifies policies without human approval', true],
        ].map(([label, hint, val]) => (
          <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '10px 0', borderBottom: '1px solid var(--border-subtle)' }}>
            <div>
              <p style={{ fontSize: '0.82rem', fontWeight: 500 }}>{label}</p>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 2 }}>{hint}</p>
            </div>
            <span className="badge badge-green">Active</span>
          </div>
        ))}
      </Section>
    </div>
  )
}
