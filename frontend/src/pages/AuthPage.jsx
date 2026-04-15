import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store'
import { authAPI } from '../utils/api'
import toast from 'react-hot-toast'
import { Shield, Mail, Lock, User, Eye, EyeOff } from 'lucide-react'

export default function AuthPage() {
  const [mode, setMode] = useState('login')
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)
  const [form, setForm] = useState({ email: '', password: '', full_name: '' })
  const navigate = useNavigate()
  const { setAuth, theme, toggleTheme } = useStore()

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async () => {
    if (!form.email || !form.password) return toast.error('Please fill all fields')
    if (mode === 'signup' && !form.full_name) return toast.error('Please enter your name')

    setLoading(true)
    try {
      const res = mode === 'login'
        ? await authAPI.login({ email: form.email, password: form.password })
        : await authAPI.signup({ email: form.email, password: form.password, full_name: form.full_name })

      const { user, access_token, refresh_token } = res.data
      setAuth(user, access_token, refresh_token)
      toast.success(mode === 'login' ? 'Welcome back!' : 'Account created!')
      navigate('/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Authentication failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      background: 'var(--bg-primary)',
    }}>
      {/* Left panel - branding */}
      <div style={{
        flex: 1,
        background: 'linear-gradient(135deg, #0f1729 0%, #1e3a6e 50%, #1e2d6e 100%)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '60px',
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Grid background */}
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }} />

        {/* Glow */}
        <div style={{
          position: 'absolute',
          width: 400, height: 400,
          background: 'radial-gradient(circle, rgba(99,102,241,0.2) 0%, transparent 70%)',
          top: '20%', left: '10%',
        }} />

        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 48 }}>
            <div style={{
              width: 44, height: 44,
              background: 'linear-gradient(135deg, #6366f1, #2563eb)',
              borderRadius: 12,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Shield size={22} color="white" />
            </div>
            <span style={{ color: 'white', fontSize: '1.3rem', fontWeight: 700, fontFamily: 'Space Grotesk' }}>
              ComplianceAI
            </span>
          </div>

          <h1 style={{ color: 'white', fontSize: '2.4rem', fontWeight: 700, lineHeight: 1.2, marginBottom: 20 }}>
            AI-Powered<br />Compliance Copilot
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '1rem', lineHeight: 1.7, maxWidth: 400 }}>
            Automatically analyze your internal policies against regulatory requirements. 
            Get instant gap analysis with AI-generated explanations.
          </p>

          <div style={{ marginTop: 48, display: 'flex', flexDirection: 'column', gap: 16 }}>
            {['PDF Analysis', 'Gap Detection', 'AI Explanations'].map(f => (
              <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 8, height: 8, borderRadius: '50%',
                  background: 'linear-gradient(135deg, #6366f1, #2563eb)',
                }} />
                <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.9rem' }}>{f}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel - form */}
      <div style={{
        width: 460,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '60px 48px',
        background: 'var(--bg-secondary)',
      }}>
        <h2 style={{ fontSize: '1.6rem', fontWeight: 700, marginBottom: 6 }}>
          {mode === 'login' ? 'Sign in' : 'Create account'}
        </h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: 32, fontSize: '0.9rem' }}>
          {mode === 'login' ? 'Enter your credentials to continue' : 'Start your compliance journey'}
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {mode === 'signup' && (
            <InputField
              icon={<User size={15} />}
              placeholder="Full name"
              value={form.full_name}
              onChange={v => set('full_name', v)}
            />
          )}
          <InputField
            icon={<Mail size={15} />}
            placeholder="Email address"
            type="email"
            value={form.email}
            onChange={v => set('email', v)}
          />
          <InputField
            icon={<Lock size={15} />}
            placeholder="Password"
            type={showPass ? 'text' : 'password'}
            value={form.password}
            onChange={v => set('password', v)}
            suffix={
              <button onClick={() => setShowPass(s => !s)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex' }}>
                {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            }
          />
        </div>

        {mode === 'login' && (
          <div style={{ marginTop: 8, textAlign: 'right' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--navy-light)', cursor: 'pointer' }}>
              Forgot password?
            </span>
          </div>
        )}

        <button
          className="btn-primary"
          onClick={handleSubmit}
          disabled={loading}
          style={{ marginTop: 24, width: '100%', justifyContent: 'center', padding: '12px' }}
        >
          {loading ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}
        </button>

        {mode === 'login' && (
          <button
            className="btn-outline"
            onClick={() => { set('email', 'demo@bank.com'); set('password', 'demo1234') }}
            style={{ marginTop: 10, width: '100%', justifyContent: 'center', fontSize: '0.8rem' }}
          >
            Use demo credentials
          </button>
        )}

        <p style={{ marginTop: 24, textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <span
            style={{ color: 'var(--navy-light)', cursor: 'pointer', fontWeight: 600 }}
            onClick={() => setMode(m => m === 'login' ? 'signup' : 'login')}
          >
            {mode === 'login' ? 'Sign up' : 'Sign in'}
          </span>
        </p>
      </div>
    </div>
  )
}

function InputField({ icon, placeholder, type = 'text', value, onChange, suffix }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10,
      padding: '11px 14px',
      background: 'var(--bg-input)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius-sm)',
      transition: 'border-color 0.15s',
    }}>
      <span style={{ color: 'var(--text-muted)', display: 'flex' }}>{icon}</span>
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={e => onChange(e.target.value)}
        onKeyDown={e => e.key === 'Enter' && document.activeElement.blur()}
        style={{
          flex: 1, background: 'none', border: 'none',
          color: 'var(--text-primary)', fontSize: '0.875rem',
        }}
      />
      {suffix}
    </div>
  )
}
