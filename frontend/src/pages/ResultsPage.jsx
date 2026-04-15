import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { analysisAPI, chatAPI, reportsAPI } from '../utils/api'
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis,
  Tooltip, ResponsiveContainer, Legend, RadarChart, Radar,
  PolarGrid, PolarAngleAxis,
} from 'recharts'
import toast from 'react-hot-toast'
import {
  ChevronLeft, Download, RefreshCw, ChevronDown, ChevronUp,
  Send, MessageSquare, BarChart2, PieChart as PieIcon,
  List, AlertTriangle, Shield, Eye,
} from 'lucide-react'

const SC = { compliant: '#10b981', partial: '#f59e0b', missing: '#ef4444' }
const SL = { compliant: 'Fully Compliant', partial: 'Partially Compliant', missing: 'Not Addressed' }
const RL = { Low: 'var(--green)', Medium: 'var(--amber)', High: 'var(--red)' }
const RB = { Low: 'var(--green-bg)', Medium: 'var(--amber-bg)', High: 'var(--red-bg)' }

function StatCard({ label, value, color, sub }) {
  return (
    <div style={{
      background: 'var(--bg-card)', border: '1px solid var(--border)',
      borderRadius: 'var(--radius)', padding: '16px 18px',
      borderTop: `3px solid ${color}`,
    }}>
      <div style={{ fontSize: '1.9rem', fontWeight: 800, color, lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 4 }}>{label}</div>
      {sub && <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: 2 }}>{sub}</div>}
    </div>
  )
}

function ClauseRow({ clause }) {
  const [open, setOpen] = useState(false)
  const s = clause.status
  return (
    <div style={{
      border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)',
      overflow: 'hidden', marginBottom: 6, background: 'var(--bg-card)',
    }}>
      <div onClick={() => setOpen(o => !o)} style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '11px 14px', cursor: 'pointer',
        borderLeft: `3px solid ${SC[s]}`,
      }}>
        <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', minWidth: 38, fontFamily: 'monospace' }}>
          {clause.reg_clause_id}
        </span>
        <span style={{ flex: 1, fontSize: '0.83rem', fontWeight: 500 }}>
          {clause.reg_clause_title}
          {clause.human_review_needed && (
            <span style={{
              marginLeft: 8, fontSize: '0.65rem', fontWeight: 600,
              background: 'rgba(251,191,36,0.15)', color: '#fbbf24',
              padding: '1px 7px', borderRadius: 10,
            }}>⚠ Review</span>
          )}
        </span>
        {clause.risk_domains?.length > 0 && (
          <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {clause.risk_domains[0]}
          </span>
        )}
        <span style={{
          padding: '2px 9px', borderRadius: 20, fontSize: '0.7rem', fontWeight: 600, flexShrink: 0,
          background: s === 'compliant' ? 'var(--green-bg)' : s === 'partial' ? 'var(--amber-bg)' : 'var(--red-bg)',
          color: SC[s],
        }}>{SL[s]}</span>
        <span style={{ fontSize: '0.78rem', fontWeight: 700, color: SC[s], minWidth: 42, textAlign: 'right' }}>
          {clause.compliance_percentage}%
        </span>
        {open ? <ChevronUp size={13} style={{ color: 'var(--text-muted)', flexShrink: 0 }} /> : <ChevronDown size={13} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />}
      </div>

      {open && (
        <div style={{ padding: '14px', borderTop: '1px solid var(--border-subtle)' }}>
          {/* Two-column: regulatory vs policy */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 12 }}>
            <div style={{ padding: '10px 12px', background: 'var(--bg-secondary)', borderRadius: 8 }}>
              <p style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Regulatory Requirement
              </p>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                {clause.reg_clause_text}
              </p>
            </div>
            <div style={{ padding: '10px 12px', background: 'var(--bg-secondary)', borderRadius: 8 }}>
              <p style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Matched Policy Clause
              </p>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                {clause.matched_policy_text || 'No matching clause found in your policy document.'}
              </p>
            </div>
          </div>

          {/* Gap description */}
          <div style={{
            padding: '10px 14px', borderRadius: 8, marginBottom: 10,
            background: RB[clause.risk_level] || 'var(--bg-secondary)',
            border: `1px solid ${RL[clause.risk_level]}22`,
          }}>
            <div style={{ fontSize: '0.68rem', fontWeight: 700, color: RL[clause.risk_level], marginBottom: 4 }}>
              {clause.risk_level} Risk — Gap Analysis
            </div>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {clause.gap_description}
            </p>
          </div>

          {/* Recommendations */}
          {clause.recommendations?.length > 0 && (
            <div>
              <p style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>
                RECOMMENDED ACTIONS
              </p>
              {clause.recommendations.map((r, i) => (
                <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 4 }}>
                  <span style={{ color: 'var(--navy-light)', fontWeight: 700, fontSize: '0.75rem', flexShrink: 0 }}>{i + 1}.</span>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{r}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function ChatPanel({ analysisId, analysisData }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)

  const SUGGESTIONS = [
    'What are the highest risk gaps?',
    'How is the compliance score calculated?',
    'What should I fix first?',
    'Explain the partially compliant clauses',
    'What are the human review items?',
  ]

  useEffect(() => {
    chatAPI.history(analysisId).then(r => setMessages(r.data)).catch(() => {})
  }, [analysisId])

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const send = async (msg) => {
    if (!msg.trim() || loading) return
    setMessages(m => [...m, { role: 'user', content: msg }])
    setInput('')
    setLoading(true)
    try {
      const res = await chatAPI.send(analysisId, msg)
      setMessages(m => [...m, { role: 'assistant', content: res.data.message }])
    } catch { toast.error('Failed to send') }
    finally { setLoading(false) }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 520 }}>
      <div style={{ flex: 1, overflow: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {messages.length === 0 && (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <MessageSquare size={30} style={{ color: 'var(--text-muted)', marginBottom: 12 }} />
            <p style={{ color: 'var(--text-muted)', fontSize: '0.83rem', marginBottom: 14 }}>
              Ask anything about your compliance analysis
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, justifyContent: 'center' }}>
              {SUGGESTIONS.map(s => (
                <button key={s} onClick={() => send(s)} style={{
                  padding: '6px 12px', borderRadius: 20,
                  border: '1px solid var(--border)', background: 'transparent',
                  color: 'var(--text-secondary)', fontSize: '0.76rem', cursor: 'pointer',
                  transition: 'all 0.15s',
                }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--navy-light)'; e.currentTarget.style.color = 'var(--navy-light)' }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-secondary)' }}
                >{s}</button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
            <div style={{
              maxWidth: '82%', padding: '10px 14px', borderRadius: 12,
              background: m.role === 'user'
                ? 'linear-gradient(135deg, #2563eb, #1e3a6e)'
                : 'var(--bg-secondary)',
              color: m.role === 'user' ? 'white' : 'var(--text-primary)',
              border: m.role === 'assistant' ? '1px solid var(--border)' : 'none',
              fontSize: '0.82rem', lineHeight: 1.65,
            }}>{m.content}</div>
          </div>
        ))}
        {loading && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingLeft: 4 }}>
            {[0, 1, 2].map(i => (
              <div key={i} style={{
                width: 7, height: 7, borderRadius: '50%', background: 'var(--text-muted)',
                animation: `pulse 1.2s ease ${i * 0.2}s infinite`,
              }} />
            ))}
            <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>AI is analyzing...</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
      <div style={{ padding: '12px 14px', borderTop: '1px solid var(--border)', display: 'flex', gap: 9 }}>
        <textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input) } }}
          placeholder="Ask about gaps, risks, recommendations..."
          rows={2}
          style={{
            flex: 1, padding: '9px 13px',
            background: 'var(--bg-input)', border: '1px solid var(--border)',
            borderRadius: 10, color: 'var(--text-primary)', fontSize: '0.82rem', resize: 'none',
          }}
        />
        <button className="btn-primary" onClick={() => send(input)} disabled={!input.trim() || loading} style={{ padding: '9px 13px', alignSelf: 'flex-end' }}>
          <Send size={14} />
        </button>
      </div>
    </div>
  )
}

export default function ResultsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('overview')
  const [filter, setFilter] = useState('all')
  const pollingRef = useRef(true)

  useEffect(() => {
    pollingRef.current = true
    const fetch = async () => {
      try {
        const res = await analysisAPI.get(id)
        setData(res.data)
        if (res.data.status === 'completed' || res.data.status === 'failed') {
          pollingRef.current = false
        }
      } catch { toast.error('Failed to load') }
      finally { setLoading(false) }
    }
    fetch()
    const iv = setInterval(() => { if (pollingRef.current) fetch() }, 3000)
    return () => clearInterval(iv)
  }, [id])

  const handleExport = async () => {
    try {
      const res = await reportsAPI.csv(id)
      const url = URL.createObjectURL(new Blob([res.data]))
      const a = document.createElement('a'); a.href = url; a.download = `compliance_${id}.csv`; a.click()
      URL.revokeObjectURL(url)
      toast.success('CSV downloaded')
    } catch { toast.error('Export failed') }
  }

  if (loading) return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '70vh', gap: 16 }}>
      <div className="spinner" style={{ width: 40, height: 40, border: '3px solid var(--border)', borderTopColor: 'var(--navy-light)', borderRadius: '50%' }} />
      <p style={{ color: 'var(--text-secondary)' }}>Loading analysis...</p>
    </div>
  )

  if (!data) return null

  const isPending = ['pending', 'processing'].includes(data.status)
  const isFailed = data.status === 'failed'
  const clauses = data.results?.clauses || []

  const pieData = [
    { name: 'Compliant', value: data.compliant_count || 0, color: '#10b981' },
    { name: 'Partial', value: data.partial_count || 0, color: '#f59e0b' },
    { name: 'Missing', value: data.missing_count || 0, color: '#ef4444' },
  ]
  const barData = clauses.slice(0, 18).map(c => ({
    name: c.reg_clause_id, score: Math.round(c.compliance_percentage), fill: SC[c.status],
  }))
  const domainData = Object.entries(data.domain_breakdown || {}).map(([k, v]) => ({
    domain: k.length > 20 ? k.slice(0, 18) + '…' : k,
    issues: v.issues, total: v.total,
    pct: v.total > 0 ? Math.round(((v.total - v.issues) / v.total) * 100) : 100,
  }))

  const filteredClauses = filter === 'all' ? clauses
    : filter === 'review' ? clauses.filter(c => c.human_review_needed)
      : clauses.filter(c => c.status === filter)

  const TABS = [
    { id: 'overview', label: 'Overview', icon: <PieIcon size={13} /> },
    { id: 'clauses', label: `Clauses (${clauses.length})`, icon: <List size={13} /> },
    { id: 'charts', label: 'Charts', icon: <BarChart2 size={13} /> },
    { id: 'chat', label: 'AI Chat', icon: <MessageSquare size={13} /> },
  ]

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: '28px 36px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="btn-outline" onClick={() => navigate(-1)} style={{ padding: '7px 12px' }}>
            <ChevronLeft size={14} /> Back
          </button>
          <div>
            <h1 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Analysis Results</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.74rem' }}>
              {data.regulatory_filename} <span style={{ color: 'var(--text-muted)' }}>vs</span> {data.policy_filename}
              {data.framework && data.framework !== 'General' && (
                <span className="badge badge-blue" style={{ marginLeft: 8 }}>{data.framework}</span>
              )}
            </p>
          </div>
        </div>
        {data.status === 'completed' && (
          <button className="btn-outline" onClick={handleExport} style={{ gap: 6, fontSize: '0.8rem' }}>
            <Download size={13} /> Export CSV
          </button>
        )}
      </div>

      {/* Processing banner */}
      {isPending && (
        <div style={{
          display: 'flex', gap: 14, alignItems: 'center', padding: '14px 18px', marginBottom: 20,
          background: 'var(--accent-glow)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 'var(--radius)',
        }}>
          <RefreshCw size={17} className="spinner" style={{ color: 'var(--accent)', flexShrink: 0 }} />
          <div>
            <p style={{ fontWeight: 600, fontSize: '0.88rem' }}>Analysis in progress...</p>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
              Extracting clauses, generating embeddings, running semantic comparison. Takes 1–3 minutes.
            </p>
          </div>
        </div>
      )}

      {isFailed && (
        <div style={{
          padding: '14px 18px', background: 'var(--red-bg)',
          border: '1px solid rgba(239,68,68,0.2)', borderRadius: 'var(--radius)', marginBottom: 20,
        }}>
          <p style={{ color: 'var(--red)', fontWeight: 600 }}>Analysis Failed</p>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: 4 }}>
            {data.error_message || 'An error occurred. Ensure both files are valid text PDFs and try again.'}
          </p>
        </div>
      )}

      {data.status === 'completed' && (
        <>
          {/* Stat cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 10, marginBottom: 22 }}>
            <StatCard label="Total Clauses" value={data.total_clauses} color="var(--navy-light)" />
            <StatCard label="Compliant" value={data.compliant_count} color="var(--green)" />
            <StatCard label="Partial" value={data.partial_count} color="var(--amber)" />
            <StatCard label="Missing" value={data.missing_count} color="var(--red)" />
            <StatCard label="Risk Score" value={`${data.risk_score}`} color="var(--accent)" sub="out of 100" />
            <StatCard label="Human Review" value={data.human_review_count || 0} color="#fbbf24" sub="flagged" />
          </div>

          {/* Human review alert */}
          {(data.human_review_count || 0) > 0 && (
            <div style={{
              display: 'flex', gap: 10, padding: '10px 16px', marginBottom: 16,
              background: 'rgba(251,191,36,0.08)', border: '1px solid rgba(251,191,36,0.2)',
              borderRadius: 'var(--radius-sm)',
            }}>
              <Eye size={15} style={{ color: '#fbbf24', flexShrink: 0, marginTop: 1 }} />
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                <strong style={{ color: '#fbbf24' }}>{data.human_review_count} clauses flagged for human review</strong> — 
                borderline similarity scores require manual validation before policy decisions.
              </p>
            </div>
          )}

          {/* Tabs */}
          <div style={{ display: 'flex', gap: 2, borderBottom: '1px solid var(--border)', marginBottom: 20 }}>
            {TABS.map(t => (
              <button key={t.id} onClick={() => setTab(t.id)} style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '9px 16px', background: 'transparent', border: 'none',
                borderBottom: tab === t.id ? '2px solid var(--navy-light)' : '2px solid transparent',
                color: tab === t.id ? 'var(--navy-light)' : 'var(--text-secondary)',
                fontWeight: tab === t.id ? 600 : 400, fontSize: '0.82rem', cursor: 'pointer', marginBottom: -1,
              }}>{t.icon} {t.label}</button>
            ))}
          </div>

          {/* OVERVIEW */}
          {tab === 'overview' && (
            <div className="animate-in">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18, marginBottom: 18 }}>
                {/* Score card */}
                <div className="card">
                  <h3 style={{ fontSize: '0.88rem', fontWeight: 600, marginBottom: 16 }}>Overall Compliance</h3>
                  <div style={{ textAlign: 'center', marginBottom: 20 }}>
                    <div style={{
                      fontSize: '3.2rem', fontWeight: 800, lineHeight: 1,
                      color: data.compliance_score >= 70 ? 'var(--green)' : data.compliance_score >= 50 ? 'var(--amber)' : 'var(--red)',
                    }}>{data.compliance_score}%</div>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.76rem', marginTop: 6 }}>
                      {data.compliance_score >= 80 ? '✓ Good posture' : data.compliance_score >= 60 ? '⚠ Action required' : '✗ Urgent remediation needed'}
                    </p>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.72rem', marginTop: 4 }}>
                      Avg similarity: {data.average_similarity}%
                    </p>
                  </div>
                  {[
                    { label: 'Fully Compliant', count: data.compliant_count, color: 'var(--green)' },
                    { label: 'Partially Compliant', count: data.partial_count, color: 'var(--amber)' },
                    { label: 'Not Addressed', count: data.missing_count, color: 'var(--red)' },
                  ].map(({ label, count, color }) => (
                    <div key={label} style={{ marginBottom: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: 3 }}>
                        <span style={{ color: 'var(--text-secondary)' }}>{label}</span>
                        <span style={{ color, fontWeight: 600 }}>{count} / {data.total_clauses}</span>
                      </div>
                      <div style={{ height: 5, background: 'var(--border)', borderRadius: 4, overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${(count / data.total_clauses) * 100}%`, background: color, borderRadius: 4, transition: 'width 0.8s ease' }} />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Donut */}
                <div className="card">
                  <h3 style={{ fontSize: '0.88rem', fontWeight: 600, marginBottom: 10 }}>Distribution</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={82} paddingAngle={3} dataKey="value">
                        {pieData.map((e, i) => <Cell key={i} fill={e.color} />)}
                      </Pie>
                      <Tooltip formatter={(v, n) => [v + ' clauses', n]} contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: '0.78rem' }} />
                      <Legend formatter={v => <span style={{ fontSize: '0.75rem' }}>{v}</span>} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Priority gaps */}
              <div className="card" style={{ marginBottom: 18 }}>
                <h3 style={{ fontSize: '0.88rem', fontWeight: 600, marginBottom: 12 }}>
                  🚨 Priority Gaps — Immediate Action Required
                </h3>
                {clauses.filter(c => c.status === 'missing').slice(0, 5).map((c, i) => (
                  <div key={i} style={{
                    padding: '10px 14px', borderRadius: 8, marginBottom: 8,
                    background: 'var(--red-bg)', border: '1px solid rgba(239,68,68,0.15)',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, fontSize: '0.82rem' }}>{c.reg_clause_title}</span>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        {c.risk_domains?.slice(0, 1).map(d => (
                          <span key={d} style={{ fontSize: '0.65rem', color: 'var(--text-muted)', background: 'var(--bg-secondary)', padding: '1px 7px', borderRadius: 10 }}>{d}</span>
                        ))}
                        <span className="badge badge-red">High Risk</span>
                      </div>
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.76rem', lineHeight: 1.5 }}>
                      {c.gap_description}
                    </p>
                  </div>
                ))}
                {clauses.filter(c => c.status === 'missing').length === 0 && (
                  <p style={{ color: 'var(--green)', fontSize: '0.85rem' }}>No critical gaps found. Excellent compliance posture!</p>
                )}
              </div>

              {/* Domain breakdown */}
              {domainData.length > 0 && (
                <div className="card">
                  <h3 style={{ fontSize: '0.88rem', fontWeight: 600, marginBottom: 14 }}>Risk by Regulatory Domain</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
                    {domainData.map(d => (
                      <div key={d.domain} style={{ padding: '10px 14px', background: 'var(--bg-secondary)', borderRadius: 8 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                          <span style={{ fontSize: '0.78rem', fontWeight: 500 }}>{d.domain}</span>
                          <span style={{
                            fontSize: '0.72rem', fontWeight: 700,
                            color: d.pct >= 80 ? 'var(--green)' : d.pct >= 60 ? 'var(--amber)' : 'var(--red)',
                          }}>{d.pct}%</span>
                        </div>
                        <div style={{ height: 5, background: 'var(--border)', borderRadius: 4, overflow: 'hidden' }}>
                          <div style={{
                            height: '100%', width: `${d.pct}%`,
                            background: d.pct >= 80 ? 'var(--green)' : d.pct >= 60 ? 'var(--amber)' : 'var(--red)',
                            borderRadius: 4,
                          }} />
                        </div>
                        <div style={{ fontSize: '0.67rem', color: 'var(--text-muted)', marginTop: 4 }}>
                          {d.issues} issue{d.issues !== 1 ? 's' : ''} out of {d.total} clause{d.total !== 1 ? 's' : ''}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* CLAUSES */}
          {tab === 'clauses' && (
            <div className="animate-in">
              <div style={{ display: 'flex', gap: 7, marginBottom: 14, flexWrap: 'wrap' }}>
                {[
                  { key: 'all', label: `All (${clauses.length})` },
                  { key: 'compliant', label: `Compliant (${data.compliant_count})` },
                  { key: 'partial', label: `Partial (${data.partial_count})` },
                  { key: 'missing', label: `Missing (${data.missing_count})` },
                  { key: 'review', label: `Human Review (${data.human_review_count || 0})` },
                ].map(f => (
                  <button key={f.key} onClick={() => setFilter(f.key)} style={{
                    padding: '5px 13px', borderRadius: 20, fontSize: '0.76rem',
                    border: `1px solid ${filter === f.key ? 'var(--navy-light)' : 'var(--border)'}`,
                    background: filter === f.key ? 'var(--accent-glow)' : 'transparent',
                    color: filter === f.key ? 'var(--navy-light)' : 'var(--text-secondary)',
                    cursor: 'pointer',
                  }}>{f.label}</button>
                ))}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 10 }}>
                Showing {filteredClauses.length} clause{filteredClauses.length !== 1 ? 's' : ''}. Click any row to expand details.
              </div>
              {filteredClauses.map((c, i) => <ClauseRow key={i} clause={c} />)}
            </div>
          )}

          {/* CHARTS */}
          {tab === 'charts' && (
            <div className="animate-in">
              <div className="card" style={{ marginBottom: 18 }}>
                <h3 style={{ fontSize: '0.88rem', fontWeight: 600, marginBottom: 12 }}>Clause Similarity Scores</h3>
                <div style={{ display: 'flex', gap: 16, marginBottom: 14 }}>
                  {[['#10b981', '≥85% Compliant'], ['#f59e0b', '65–85% Partial'], ['#ef4444', '<65% Missing']].map(([c, l]) => (
                    <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <div style={{ width: 10, height: 10, borderRadius: 2, background: c }} />
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>{l}</span>
                    </div>
                  ))}
                </div>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={barData} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
                    <Tooltip
                      formatter={v => [`${v}%`, 'Compliance Score']}
                      contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: '0.78rem' }}
                    />
                    <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                      {barData.map((e, i) => <Cell key={i} fill={e.fill} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {domainData.length > 0 && (
                <div className="card">
                  <h3 style={{ fontSize: '0.88rem', fontWeight: 600, marginBottom: 14 }}>Domain Compliance Radar</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <RadarChart data={domainData}>
                      <PolarGrid stroke="var(--border)" />
                      <PolarAngleAxis dataKey="domain" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
                      <Radar name="Compliance %" dataKey="pct" stroke="#2563eb" fill="#2563eb" fillOpacity={0.15} />
                      <Tooltip formatter={v => [`${v}%`, 'Compliance']} contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: '0.78rem' }} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}

          {/* CHAT */}
          {tab === 'chat' && (
            <div className="card animate-in" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Shield size={15} style={{ color: 'var(--accent)' }} />
                  <h3 style={{ fontSize: '0.88rem', fontWeight: 600 }}>AI Compliance Assistant</h3>
                </div>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.72rem', marginTop: 2 }}>
                  Grounded in your uploaded documents only. No external internet access. All answers require human validation.
                </p>
              </div>
              <ChatPanel analysisId={parseInt(id)} analysisData={data} />
            </div>
          )}
        </>
      )}
    </div>
  )
}
