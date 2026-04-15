import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store'
import { analysisAPI, projectsAPI } from '../utils/api'
import {
  FileSearch, AlertTriangle, Sparkles, ArrowRight,
  History, TrendingUp, Shield, FolderOpen, Clock,
  CheckCircle, XCircle, AlertCircle, Plus,
} from 'lucide-react'

function StatCard({ icon, label, value, sub, color }) {
  return (
    <div className="card" style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
      <div style={{
        width: 40, height: 40, borderRadius: 10, flexShrink: 0,
        background: `${color}18`, border: `1px solid ${color}30`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', color,
      }}>{icon}</div>
      <div>
        <div style={{ fontSize: '1.6rem', fontWeight: 800, color, lineHeight: 1 }}>{value}</div>
        <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: 4 }}>{label}</div>
        {sub && <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 2 }}>{sub}</div>}
      </div>
    </div>
  )
}

function RecentRow({ a, onClick }) {
  const statusColor = { completed: 'var(--green)', processing: 'var(--amber)', pending: 'var(--accent)', failed: 'var(--red)' }
  const StatusIcon = { completed: CheckCircle, processing: AlertCircle, pending: Clock, failed: XCircle }
  const Icon = StatusIcon[a.status] || Clock
  return (
    <div
      onClick={onClick}
      style={{
        display: 'flex', alignItems: 'center', gap: 12,
        padding: '11px 14px',
        background: 'var(--bg-card)', border: '1px solid var(--border)',
        borderRadius: 'var(--radius-sm)', cursor: 'pointer',
        transition: 'border-color 0.15s',
      }}
      onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--navy-light)'}
      onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
    >
      <Icon size={16} style={{ color: statusColor[a.status] || 'var(--accent)', flexShrink: 0 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: '0.82rem', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {a.regulatory_filename} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>vs</span> {a.policy_filename}
        </p>
        <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 2 }}>
          {new Date(a.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
          {a.framework && a.framework !== 'General' && ` · ${a.framework}`}
        </p>
      </div>
      {a.status === 'completed' && (
        <div style={{ display: 'flex', gap: 12, flexShrink: 0 }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--green)' }}>{a.compliance_score}%</div>
            <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>Comply</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--red)' }}>{a.missing_count}</div>
            <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>Gaps</div>
          </div>
        </div>
      )}
      <ArrowRight size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
    </div>
  )
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const { user } = useStore()
  const [analyses, setAnalyses] = useState([])
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      analysisAPI.history(0, 5),
      projectsAPI.list(),
    ]).then(([aRes, pRes]) => {
      setAnalyses(aRes.data)
      setProjects(pRes.data)
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const completed = analyses.filter(a => a.status === 'completed')
  const avgCompliance = completed.length
    ? Math.round(completed.reduce((s, a) => s + (a.compliance_score || 0), 0) / completed.length)
    : 0
  const totalGaps = completed.reduce((s, a) => s + (a.missing_count || 0), 0)

  const greeting = () => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 17) return 'Good afternoon'
    return 'Good evening'
  }

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto', padding: '32px 40px' }}>
      {/* Greeting */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>
          {greeting()}, {user?.full_name?.split(' ')[0] || 'there'} 👋
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: 4 }}>
          Here's your compliance overview for today.
        </p>
      </div>

      {/* Stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 28 }}>
        <StatCard icon={<History size={18} />} label="Total Analyses" value={analyses.length} sub="All time" color="var(--navy-light)" />
        <StatCard icon={<TrendingUp size={18} />} label="Avg Compliance" value={completed.length ? `${avgCompliance}%` : '—'} sub={completed.length ? `${completed.length} completed` : 'No completed analyses yet'} color="var(--green)" />
        <StatCard icon={<AlertTriangle size={18} />} label="Total Gaps Found" value={totalGaps} sub="Across all analyses" color="var(--red)" />
        <StatCard icon={<FolderOpen size={18} />} label="Projects" value={projects.length} sub="Workspaces" color="var(--accent)" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20 }}>
        {/* Left: Recent analyses */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>Recent Analyses</h2>
            <button className="btn-outline" onClick={() => navigate('/history')} style={{ fontSize: '0.78rem', padding: '5px 12px', gap: 5 }}>
              View all <ArrowRight size={12} />
            </button>
          </div>

          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 64, borderRadius: 'var(--radius-sm)' }} />)}
            </div>
          ) : analyses.length === 0 ? (
            <div style={{
              textAlign: 'center', padding: '40px 20px',
              background: 'var(--bg-card)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
            }}>
              <FileSearch size={36} style={{ color: 'var(--text-muted)', marginBottom: 12 }} />
              <p style={{ fontWeight: 600, marginBottom: 8 }}>No analyses yet</p>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', marginBottom: 18 }}>
                Upload your first regulatory PDF to get started
              </p>
              <button className="btn-primary" onClick={() => navigate('/analyze')}>
                <Plus size={14} /> Start First Analysis
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {analyses.map(a => (
                <RecentRow key={a.id} a={a} onClick={() => navigate(`/results/${a.id}`)} />
              ))}
            </div>
          )}

          {/* Feature highlights */}
          <div style={{ marginTop: 24 }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 14 }}>What ReguLens AI Does</h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {[
                { icon: <FileSearch size={18} />, color: '#818cf8', bg: 'rgba(129,140,248,0.1)', title: 'PDF Analysis', desc: 'Clause-level semantic comparison of regulatory and policy documents' },
                { icon: <AlertTriangle size={18} />, color: '#fbbf24', bg: 'rgba(251,191,36,0.1)', title: 'Gap Detection', desc: 'Identifies missing, partial, and fully compliant clauses instantly' },
                { icon: <Sparkles size={18} />, color: '#34d399', bg: 'rgba(52,211,153,0.1)', title: 'AI Explanations', desc: 'RAG-powered explanations grounded in your actual document text' },
                { icon: <Shield size={18} />, color: '#60a5fa', bg: 'rgba(96,165,250,0.1)', title: 'Responsible AI', desc: 'Human-in-the-loop flags and full citation traceability' },
              ].map(f => (
                <div key={f.title} className="card" style={{ padding: '14px', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: f.bg, color: f.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {f.icon}
                  </div>
                  <div>
                    <p style={{ fontWeight: 600, fontSize: '0.82rem', marginBottom: 3 }}>{f.title}</p>
                    <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>{f.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Quick actions + projects */}
        <div>
          {/* Quick actions */}
          <div className="card" style={{ marginBottom: 16 }}>
            <h3 style={{ fontSize: '0.88rem', fontWeight: 600, marginBottom: 14 }}>Quick Actions</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button className="btn-primary" onClick={() => navigate('/analyze')} style={{ width: '100%', justifyContent: 'center', padding: '11px' }}>
                <Plus size={15} /> New Analysis
              </button>
              <button className="btn-outline" onClick={() => navigate('/projects')} style={{ width: '100%', justifyContent: 'center' }}>
                <FolderOpen size={14} /> New Project
              </button>
              <button className="btn-outline" onClick={() => navigate('/history')} style={{ width: '100%', justifyContent: 'center' }}>
                <History size={14} /> View History
              </button>
            </div>
          </div>

          {/* Frameworks supported */}
          <div className="card" style={{ marginBottom: 16 }}>
            <h3 style={{ fontSize: '0.88rem', fontWeight: 600, marginBottom: 12 }}>Supported Frameworks</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {['RBI', 'SEBI', 'GDPR', 'HIPAA', 'ISO 27001', 'SOC 2', 'Basel III', 'PCI DSS', 'General'].map(f => (
                <span key={f} className="badge badge-blue" style={{ fontSize: '0.7rem' }}>{f}</span>
              ))}
            </div>
          </div>

          {/* Projects quick view */}
          {projects.length > 0 && (
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ fontSize: '0.88rem', fontWeight: 600 }}>Projects</h3>
                <button onClick={() => navigate('/projects')} style={{ fontSize: '0.72rem', color: 'var(--navy-light)', background: 'none', border: 'none', cursor: 'pointer' }}>View all</button>
              </div>
              {projects.slice(0, 4).map(p => (
                <div
                  key={p.id}
                  onClick={() => navigate('/projects')}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '8px 0', borderBottom: '1px solid var(--border-subtle)',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: `#${p.color}`, flexShrink: 0 }} />
                  <span style={{ flex: 1, fontSize: '0.8rem', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{p.analysis_count} analyses</span>
                </div>
              ))}
            </div>
          )}

          {/* Responsible AI reminder */}
          <div style={{
            marginTop: 16, padding: '12px 14px',
            background: 'var(--green-bg)', border: '1px solid rgba(16,185,129,0.2)',
            borderRadius: 'var(--radius-sm)',
          }}>
            <p style={{ fontSize: '0.72rem', color: 'var(--green)', fontWeight: 600, marginBottom: 4 }}>🛡 Responsible AI Active</p>
            <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              All analysis grounded in your documents only. No internet access. Human review flags enabled. All outputs require validation.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
