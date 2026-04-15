import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useStore } from '../../store'
import {
  LayoutDashboard, Plus, History, Moon, Sun, LogOut,
  Shield, Settings, FolderOpen, Bell, X, ChevronRight,
} from 'lucide-react'

const NAV = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/projects', icon: FolderOpen, label: 'Projects' },
  { to: '/analyze', icon: Plus, label: 'New Analysis' },
  { to: '/history', icon: History, label: 'History' },
  { to: '/settings', icon: Settings, label: 'Settings' },
]

function NotifPanel({ onClose }) {
  const { notifications, markAllRead, clearNotifications } = useStore()
  const unread = notifications.filter(n => !n.read).length

  const typeColor = { info: 'var(--accent)', success: 'var(--green)', warning: 'var(--amber)', error: 'var(--red)' }

  return (
    <div style={{
      position: 'absolute', top: 40, right: 0, zIndex: 200,
      width: 320, maxHeight: 420,
      background: 'var(--bg-card)', border: '1px solid var(--border)',
      borderRadius: 'var(--radius)', boxShadow: 'var(--shadow-lg)',
      display: 'flex', flexDirection: 'column', overflow: 'hidden',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', borderBottom: '1px solid var(--border)' }}>
        <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>Notifications {unread > 0 && `(${unread})`}</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={markAllRead} style={{ fontSize: '0.72rem', color: 'var(--navy-light)', background: 'none', border: 'none', cursor: 'pointer' }}>Mark all read</button>
          <button onClick={clearNotifications} style={{ fontSize: '0.72rem', color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer' }}>Clear</button>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex' }}><X size={14} /></button>
        </div>
      </div>
      <div style={{ overflow: 'auto', flex: 1 }}>
        {notifications.length === 0 ? (
          <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
            No notifications yet
          </div>
        ) : (
          notifications.map(n => (
            <div key={n.id} style={{
              padding: '10px 14px', borderBottom: '1px solid var(--border-subtle)',
              background: n.read ? 'transparent' : 'var(--accent-glow)',
              display: 'flex', gap: 10, alignItems: 'flex-start',
            }}>
              <div style={{ width: 7, height: 7, borderRadius: '50%', background: typeColor[n.type] || typeColor.info, marginTop: 5, flexShrink: 0 }} />
              <div>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-primary)', lineHeight: 1.4 }}>{n.msg}</p>
                <p style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: 3 }}>
                  {new Date(n.at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default function AppLayout({ children }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, clearAuth, theme, toggleTheme, notifications } = useStore()
  const [showNotif, setShowNotif] = useState(false)

  const unreadCount = notifications.filter(n => !n.read).length

  const handleLogout = () => { clearAuth(); navigate('/auth') }

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      {/* ── Sidebar ─────────────────────────────────────────── */}
      <aside style={{
        width: 224, minWidth: 224, flexShrink: 0,
        background: 'var(--bg-sidebar)',
        display: 'flex', flexDirection: 'column',
        borderRight: '1px solid rgba(255,255,255,0.05)',
      }}>
        {/* Logo */}
        <div style={{ padding: '18px 16px 14px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 34, height: 34, borderRadius: 10,
              background: 'linear-gradient(135deg, #6366f1, #2563eb)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            }}>
              <Shield size={17} color="white" />
            </div>
            <div>
              <div style={{ color: '#fff', fontWeight: 700, fontSize: '0.9rem', fontFamily: 'Space Grotesk' }}>ReguLens AI</div>
              <div style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.62rem' }}>Compliance Copilot</div>
            </div>
          </div>
        </div>

        {/* User */}
        {user && (
          <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
            <div style={{
              width: 30, height: 30, borderRadius: 8, marginBottom: 6, flexShrink: 0,
              background: 'linear-gradient(135deg, #2563eb, #6366f1)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'white', fontWeight: 700, fontSize: '0.85rem',
            }}>
              {user.full_name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div style={{ color: '#e2e8f0', fontSize: '0.8rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user.full_name}
            </div>
            <div style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.68rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user.email}
            </div>
          </div>
        )}

        {/* Nav */}
        <nav style={{ flex: 1, padding: '10px 10px', overflowY: 'auto' }}>
          {NAV.map(({ to, icon: Icon, label }) => {
            const active = location.pathname === to || (to !== '/dashboard' && location.pathname.startsWith(to))
            return (
              <Link key={to} to={to} style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '9px 12px', borderRadius: 8, marginBottom: 2,
                color: active ? '#fff' : 'rgba(255,255,255,0.38)',
                background: active ? 'rgba(99,102,241,0.18)' : 'transparent',
                fontWeight: active ? 600 : 400, fontSize: '0.84rem',
                borderLeft: active ? '2px solid #818cf8' : '2px solid transparent',
                transition: 'all 0.15s', textDecoration: 'none',
              }}>
                <Icon size={15} style={{ color: active ? '#818cf8' : 'inherit', flexShrink: 0 }} />
                {label}
                {label === 'New Analysis' && (
                  <span style={{
                    marginLeft: 'auto', fontSize: '0.6rem', fontWeight: 700,
                    background: 'var(--navy-light)', color: 'white',
                    padding: '1px 6px', borderRadius: 10,
                  }}>NEW</span>
                )}
              </Link>
            )
          })}
        </nav>

        {/* Bottom actions */}
        <div style={{ padding: '10px 10px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
          <button onClick={toggleTheme} style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '8px 12px', width: '100%', borderRadius: 8,
            background: 'transparent', border: 'none',
            color: 'rgba(255,255,255,0.38)', fontSize: '0.82rem', cursor: 'pointer',
            transition: 'color 0.15s',
          }}
            onMouseEnter={e => e.currentTarget.style.color = 'rgba(255,255,255,0.7)'}
            onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.38)'}
          >
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          </button>
          <button onClick={handleLogout} style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '8px 12px', width: '100%', borderRadius: 8,
            background: 'transparent', border: 'none',
            color: 'rgba(255,255,255,0.28)', fontSize: '0.82rem', cursor: 'pointer',
            transition: 'color 0.15s',
          }}
            onMouseEnter={e => e.currentTarget.style.color = 'var(--red)'}
            onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.28)'}
          >
            <LogOut size={14} /> Sign Out
          </button>
        </div>
      </aside>

      {/* ── Main area ───────────────────────────────────────── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Top header bar */}
        <header style={{
          height: 48, flexShrink: 0,
          background: 'var(--bg-secondary)',
          borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'flex-end',
          padding: '0 20px', gap: 8,
        }}>
          {/* Breadcrumb hint */}
          <div style={{ flex: 1, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            {location.pathname.split('/').filter(Boolean).map((seg, i, arr) => (
              <span key={i}>
                <span style={{ color: i === arr.length - 1 ? 'var(--text-primary)' : 'var(--text-muted)', fontWeight: i === arr.length - 1 ? 600 : 400, textTransform: 'capitalize' }}>
                  {seg.replace('-', ' ')}
                </span>
                {i < arr.length - 1 && <ChevronRight size={11} style={{ margin: '0 4px', verticalAlign: 'middle', color: 'var(--text-muted)' }} />}
              </span>
            ))}
          </div>

          {/* Notification bell */}
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setShowNotif(s => !s)}
              style={{
                position: 'relative', background: 'transparent', border: 'none',
                cursor: 'pointer', padding: 7, borderRadius: 8, display: 'flex',
                color: 'var(--text-secondary)',
                background: showNotif ? 'var(--accent-glow)' : 'transparent',
              }}
            >
              <Bell size={17} />
              {unreadCount > 0 && (
                <span style={{
                  position: 'absolute', top: 3, right: 3,
                  width: 14, height: 14, borderRadius: '50%',
                  background: 'var(--red)', color: 'white',
                  fontSize: '0.55rem', fontWeight: 700,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
            {showNotif && <NotifPanel onClose={() => setShowNotif(false)} />}
          </div>

          {/* Quick action */}
          <button
            className="btn-primary"
            onClick={() => navigate('/analyze')}
            style={{ padding: '6px 14px', fontSize: '0.78rem', gap: 5 }}
          >
            <Plus size={13} /> New Analysis
          </button>
        </header>

        {/* Page content */}
        <main style={{ flex: 1, overflow: 'auto', background: 'var(--bg-primary)' }}>
          {children}
        </main>
      </div>
    </div>
  )
}
