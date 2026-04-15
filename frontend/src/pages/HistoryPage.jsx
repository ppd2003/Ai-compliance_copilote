import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { analysisAPI, reportsAPI } from '../utils/api'
import { useStore } from '../store'
import toast from 'react-hot-toast'
import {
  FileText, Trash2, ChevronRight, Clock,
  AlertCircle, Search, Download, RefreshCw,
} from 'lucide-react'

function StatusBadge({ status }) {
  const m = {
    completed: { label: 'Completed', color: 'var(--green)', bg: 'var(--green-bg)' },
    processing: { label: 'Processing', color: 'var(--amber)', bg: 'var(--amber-bg)' },
    pending: { label: 'Pending', color: 'var(--accent)', bg: 'var(--accent-glow)' },
    failed: { label: 'Failed', color: 'var(--red)', bg: 'var(--red-bg)' },
  }
  const s = m[status] || m.pending
  return (
    <span style={{
      padding: '2px 9px', borderRadius: 20, fontSize: '0.68rem',
      fontWeight: 600, background: s.bg, color: s.color, flexShrink: 0,
    }}>
      {s.label}
    </span>
  )
}

export default function HistoryPage() {
  const navigate = useNavigate()
  const { addNotification } = useStore()
  const [analyses, setAnalyses] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [refreshing, setRefreshing] = useState(false)

  const load = async (silent = false) => {
    if (!silent) setLoading(true)
    else setRefreshing(true)
    try {
      const res = await analysisAPI.history(0, 50)
      setAnalyses(res.data)
    } catch { toast.error('Failed to load history') }
    finally { setLoading(false); setRefreshing(false) }
  }

  useEffect(() => { load() }, [])

  const handleDelete = async (id, e) => {
    e.stopPropagation()
    if (!window.confirm('Delete this analysis?')) return
    try {
      await analysisAPI.delete(id)
      setAnalyses(a => a.filter(x => x.id !== id))
      toast.success('Deleted')
    } catch { toast.error('Delete failed') }
  }

  const handleExport = async (id, e) => {
    e.stopPropagation()
    try {
      const res = await reportsAPI.csv(id)
      const url = URL.createObjectURL(new Blob([res.data]))
      const a = document.createElement('a'); a.href = url; a.download = `compliance_${id}.csv`; a.click()
      URL.revokeObjectURL(url)
      addNotification(`CSV exported for analysis #${id}`, 'success')
      toast.success('CSV exported')
    } catch { toast.error('Export failed') }
  }

  const fmt = (iso) => {
    if (!iso) return ''
    return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  }

  const filtered = analyses.filter(a => {
    const matchSearch = !search
      || a.regulatory_filename?.toLowerCase().includes(search.toLowerCase())
      || a.policy_filename?.toLowerCase().includes(search.toLowerCase())
      || a.framework?.toLowerCase().includes(search.toLowerCase())
    const matchStatus = filterStatus === 'all' || a.status === filterStatus
    return matchSearch && matchStatus
  })

  const statusCounts = {
    completed: analyses.filter(a => a.status === 'completed').length,
    processing: analyses.filter(a => a.status === 'processing').length,
    failed: analyses.filter(a => a.status === 'failed').length,
  }

  return (
    <div style={{ maxWidth: 840, margin: '0 auto', padding: '32px 40px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: '1.35rem', fontWeight: 700 }}>Analysis History</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', marginTop: 4 }}>
            {analyses.length} total · {statusCounts.completed} completed · {statusCounts.failed} failed
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className="btn-outline"
            onClick={() => load(true)}
            disabled={refreshing}
            style={{ padding: '7px 12px', gap: 5 }}
          >
            <RefreshCw size={13} style={{ animation: refreshing ? 'spin 0.8s linear infinite' : 'none' }} />
            Refresh
          </button>
          <button className="btn-primary" onClick={() => navigate('/analyze')}>+ New Analysis</button>
        </div>
      </div>

      {/* Filters */}
      {analyses.length > 0 && (
        <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
          {/* Search */}
          <div style={{
            flex: 1, minWidth: 200, display: 'flex', alignItems: 'center', gap: 8,
            padding: '8px 12px', background: 'var(--bg-card)',
            border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)',
          }}>
            <Search size={13} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
            <input
              placeholder="Search by filename or framework..."
              value={search} onChange={e => setSearch(e.target.value)}
              style={{ flex: 1, background: 'none', border: 'none', color: 'var(--text-primary)', fontSize: '0.82rem' }}
            />
          </div>
          {/* Status filter */}
          {['all', 'completed', 'processing', 'failed'].map(s => (
            <button key={s} onClick={() => setFilterStatus(s)} style={{
              padding: '7px 14px', borderRadius: 20, fontSize: '0.76rem', cursor: 'pointer',
              border: `1px solid ${filterStatus === s ? 'var(--navy-light)' : 'var(--border)'}`,
              background: filterStatus === s ? 'var(--accent-glow)' : 'transparent',
              color: filterStatus === s ? 'var(--navy-light)' : 'var(--text-secondary)',
              fontWeight: filterStatus === s ? 600 : 400,
            }}>
              {s === 'all' ? `All (${analyses.length})` : `${s.charAt(0).toUpperCase() + s.slice(1)} (${statusCounts[s] || 0})`}
            </button>
          ))}
        </div>
      )}

      {/* List */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[1, 2, 3, 4].map(i => <div key={i} className="skeleton" style={{ height: 80, borderRadius: 'var(--radius)' }} />)}
        </div>
      ) : filtered.length === 0 && analyses.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: '60px 20px',
          background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)',
        }}>
          <FileText size={40} style={{ color: 'var(--text-muted)', marginBottom: 14 }} />
          <p style={{ fontWeight: 600, marginBottom: 8 }}>No analyses yet</p>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.83rem', marginBottom: 20 }}>
            Upload your first regulatory document to get started.
          </p>
          <button className="btn-primary" onClick={() => navigate('/analyze')}>Start First Analysis</button>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
          No results match your search
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {filtered.map(a => (
            <div
              key={a.id}
              onClick={() => navigate(`/results/${a.id}`)}
              style={{
                background: 'var(--bg-card)', border: '1px solid var(--border)',
                borderRadius: 'var(--radius)', padding: '13px 16px',
                cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12,
                transition: 'border-color 0.15s, box-shadow 0.15s',
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--navy-light)'; e.currentTarget.style.boxShadow = 'var(--shadow-md)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.boxShadow = '' }}
            >
              {/* Icon */}
              <div style={{
                width: 38, height: 38, borderRadius: 10, flexShrink: 0,
                background: a.status === 'failed' ? 'var(--red-bg)' : 'var(--accent-glow)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {a.status === 'failed'
                  ? <AlertCircle size={17} style={{ color: 'var(--red)' }} />
                  : <FileText size={17} style={{ color: 'var(--accent)' }} />}
              </div>

              {/* Content */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontWeight: 600, fontSize: '0.83rem', marginBottom: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {a.regulatory_filename}
                  <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}> vs </span>
                  {a.policy_filename}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Clock size={10} /> {fmt(a.created_at)}
                  </span>
                  {a.framework && a.framework !== 'General' && (
                    <span className="badge badge-blue" style={{ fontSize: '0.65rem' }}>{a.framework}</span>
                  )}
                </div>
              </div>

              {/* Scores */}
              {a.status === 'completed' && (
                <div style={{ display: 'flex', gap: 14, paddingRight: 8 }}>
                  {[
                    { v: `${a.compliance_score}%`, l: 'Comply', c: 'var(--green)' },
                    { v: a.risk_score, l: 'Risk', c: a.risk_score > 50 ? 'var(--red)' : 'var(--amber)' },
                    { v: a.missing_count, l: 'Gaps', c: 'var(--red)' },
                  ].map(({ v, l, c }) => (
                    <div key={l} style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '0.95rem', fontWeight: 800, color: c }}>{v}</div>
                      <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>{l}</div>
                    </div>
                  ))}
                </div>
              )}

              <StatusBadge status={a.status} />

              {/* Actions */}
              <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                {a.status === 'completed' && (
                  <button
                    onClick={e => handleExport(a.id, e)}
                    title="Export CSV"
                    style={{
                      background: 'none', border: 'none', borderRadius: 6,
                      padding: 5, color: 'var(--text-muted)', cursor: 'pointer', display: 'flex',
                      transition: 'color 0.15s',
                    }}
                    onMouseEnter={e => e.currentTarget.style.color = 'var(--green)'}
                    onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
                  ><Download size={13} /></button>
                )}
                <button
                  onClick={e => handleDelete(a.id, e)}
                  style={{
                    background: 'none', border: 'none', borderRadius: 6,
                    padding: 5, color: 'var(--text-muted)', cursor: 'pointer', display: 'flex',
                    transition: 'color 0.15s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.color = 'var(--red)'}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
                ><Trash2 size={13} /></button>
                <ChevronRight size={15} style={{ color: 'var(--text-muted)' }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Footer */}
      <div style={{
        marginTop: 28, padding: '12px 16px',
        background: 'var(--bg-card)', border: '1px solid var(--border)',
        borderRadius: 'var(--radius-sm)',
      }}>
        <p style={{ fontSize: '0.71rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
          🛡 <strong style={{ color: 'var(--text-secondary)' }}>Responsible AI:</strong> All outputs are grounded in uploaded documents only.
          No autonomous policy updates. Confidence &lt;80% flagged for human review.
          Export CSV for full audit trail.
        </p>
      </div>
    </div>
  )
}
