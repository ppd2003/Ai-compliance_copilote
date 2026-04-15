import { useState, useCallback, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDropzone } from 'react-dropzone'
import { analysisAPI, projectsAPI } from '../utils/api'
import { useStore } from '../store'
import toast from 'react-hot-toast'
import { Upload, FileText, X, ChevronLeft, Zap, Info, FolderOpen } from 'lucide-react'

const FRAMEWORKS = ['General', 'RBI', 'SEBI', 'GDPR', 'HIPAA', 'ISO 27001', 'SOC 2', 'Basel III', 'PCI DSS']

function DropZone({ label, sublabel, file, onFile, onClear }) {
  const onDrop = useCallback(acc => { if (acc[0]) onFile(acc[0]) }, [onFile])
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'application/pdf': ['.pdf'] }, multiple: false,
  })
  return (
    <div
      {...getRootProps()}
      style={{
        border: `2px dashed ${file ? 'var(--green)' : isDragActive ? 'var(--navy-light)' : 'var(--border)'}`,
        borderRadius: 'var(--radius)', padding: '28px 20px', textAlign: 'center',
        cursor: 'pointer', position: 'relative', minHeight: 160,
        background: file ? 'var(--green-bg)' : isDragActive ? 'var(--accent-glow)' : 'var(--bg-input)',
        transition: 'all 0.2s',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      }}
    >
      <input {...getInputProps()} />
      {file ? (
        <>
          <FileText size={28} style={{ color: 'var(--green)', marginBottom: 8 }} />
          <p style={{ color: 'var(--green)', fontWeight: 600, fontSize: '0.83rem', marginBottom: 2 }}>{file.name}</p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>{(file.size / 1024).toFixed(1)} KB · PDF</p>
          <button
            onClick={e => { e.stopPropagation(); onClear() }}
            style={{
              position: 'absolute', top: 10, right: 10,
              background: 'var(--red-bg)', border: 'none', borderRadius: '50%',
              width: 22, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--red)', cursor: 'pointer',
            }}
          ><X size={11} /></button>
        </>
      ) : (
        <>
          <Upload size={26} style={{ color: 'var(--text-muted)', marginBottom: 10 }} />
          <p style={{ color: 'var(--text-secondary)', fontWeight: 600, fontSize: '0.85rem', marginBottom: 4 }}>{label}</p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>{sublabel}</p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.68rem', marginTop: 6 }}>
            Click to select or drag &amp; drop · PDF only
          </p>
        </>
      )}
    </div>
  )
}

export default function AnalyzePage() {
  const navigate = useNavigate()
  const { settings, addNotification } = useStore()
  const [regFile, setRegFile] = useState(null)
  const [polFile, setPolFile] = useState(null)
  const [framework, setFramework] = useState(settings?.defaultFramework || 'General')
  const [threshold, setThreshold] = useState(settings?.fullyCompliantThreshold || 0.85)
  const [useAI, setUseAI] = useState(true)
  const [loading, setLoading] = useState(false)
  const [projects, setProjects] = useState([])
  const [selectedProject, setSelectedProject] = useState('')

  useEffect(() => {
    projectsAPI.list().then(r => setProjects(r.data)).catch(() => {})
  }, [])

  const handleSubmit = async () => {
    if (!regFile || !polFile) return toast.error('Upload both PDF documents first')
    setLoading(true)
    const fd = new FormData()
    fd.append('regulatory_doc', regFile)
    fd.append('policy_doc', polFile)
    fd.append('framework', framework)
    fd.append('similarity_threshold', threshold)
    try {
      const res = await analysisAPI.upload(fd)
      const analysisId = res.data.analysis_id

      // Link to project if selected
      if (selectedProject) {
        await projectsAPI.linkAnalysis(selectedProject, analysisId).catch(() => {})
      }

      addNotification(
        `Analysis started: ${regFile.name} vs ${polFile.name}`,
        'info'
      )
      toast.success('Analysis started!')
      navigate(`/results/${analysisId}`)
    } catch (err) {
      const detail = err.response?.data?.detail || 'Upload failed. Check files are valid PDFs.'
      toast.error(detail)
      addNotification(`Analysis failed: ${detail}`, 'error')
    } finally {
      setLoading(false)
    }
  }

  const ft = (settings?.fullyCompliantThreshold || threshold)
  const pt = (settings?.partialThreshold || 0.65)

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '32px 40px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
        <button className="btn-outline" onClick={() => navigate('/dashboard')} style={{ padding: '7px 14px', gap: 5 }}>
          <ChevronLeft size={15} /> Back
        </button>
        <div>
          <h1 style={{ fontSize: '1.3rem', fontWeight: 700 }}>New Compliance Analysis</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
            Upload regulatory and policy PDFs for AI-powered gap analysis
          </p>
        </div>
      </div>

      {/* Upload zones */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
        <DropZone
          label="Regulatory Document"
          sublabel="RBI circular, GDPR regulation, SEBI guideline…"
          file={regFile} onFile={setRegFile} onClear={() => setRegFile(null)}
        />
        <DropZone
          label="Internal Policy"
          sublabel="Your bank or company policy document"
          file={polFile} onFile={setPolFile} onClear={() => setPolFile(null)}
        />
      </div>

      {/* Settings card */}
      <div className="card" style={{ marginBottom: 20 }}>
        <h3 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: 20 }}>Analysis Settings</h3>

        {/* Framework */}
        <div style={{ marginBottom: 18 }}>
          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 10 }}>
            Regulatory Framework
          </label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
            {FRAMEWORKS.map(f => (
              <button key={f} onClick={() => setFramework(f)} style={{
                padding: '5px 14px', borderRadius: 20, fontSize: '0.78rem', cursor: 'pointer',
                border: `1px solid ${framework === f ? 'var(--navy-light)' : 'var(--border)'}`,
                background: framework === f ? 'var(--accent-glow)' : 'transparent',
                color: framework === f ? 'var(--navy-light)' : 'var(--text-secondary)',
                fontWeight: framework === f ? 600 : 400, transition: 'all 0.15s',
              }}>{f}</button>
            ))}
          </div>
        </div>

        {/* Threshold */}
        <div style={{ marginBottom: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Similarity Threshold
            </label>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--navy-light)' }}>
              {threshold.toFixed(2)}
            </span>
          </div>
          <input type="range" min="0.5" max="0.99" step="0.01" value={threshold}
            onChange={e => setThreshold(parseFloat(e.target.value))}
            style={{ width: '100%', accentColor: 'var(--navy-light)' }}
          />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 10 }}>
            {[
              { label: 'Fully Compliant', range: `≥ ${Math.round(threshold * 100)}%`, color: 'var(--green)', bg: 'var(--green-bg)' },
              { label: 'Partially Compliant', range: `${Math.round(pt * 100)}–${Math.round(threshold * 100)}%`, color: 'var(--amber)', bg: 'var(--amber-bg)' },
              { label: 'Not Addressed', range: `< ${Math.round(pt * 100)}%`, color: 'var(--red)', bg: 'var(--red-bg)' },
            ].map(t => (
              <div key={t.label} style={{ padding: '8px', background: t.bg, borderRadius: 8, textAlign: 'center' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: t.color }}>{t.range}</div>
                <div style={{ fontSize: '0.68rem', color: t.color, marginTop: 2 }}>{t.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Link to project */}
        {projects.length > 0 && (
          <div style={{ marginBottom: 18 }}>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>
              Link to Project (optional)
            </label>
            <select
              value={selectedProject}
              onChange={e => setSelectedProject(e.target.value)}
              style={{
                width: '100%', padding: '9px 14px',
                background: 'var(--bg-input)', border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)', fontSize: '0.84rem',
              }}
            >
              <option value="">— No project —</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
        )}

        {/* AI toggle */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <p style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Enable AI Explanations</p>
            <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Gemini-powered gap analysis (add GEMINI_API_KEY to backend .env)</p>
          </div>
          <button onClick={() => setUseAI(v => !v)} style={{
            width: 44, height: 24, borderRadius: 12,
            background: useAI ? 'var(--navy-light)' : 'var(--border)',
            border: 'none', cursor: 'pointer', position: 'relative', transition: 'background 0.2s', flexShrink: 0,
          }}>
            <div style={{
              position: 'absolute', top: 3, left: useAI ? 23 : 3,
              width: 18, height: 18, borderRadius: '50%', background: 'white',
              transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
            }} />
          </button>
        </div>
      </div>

      {/* Responsible AI notice */}
      <div style={{
        display: 'flex', gap: 10, padding: '12px 16px', marginBottom: 20,
        background: 'var(--accent-glow)', border: '1px solid rgba(99,102,241,0.15)',
        borderRadius: 'var(--radius-sm)',
      }}>
        <Info size={15} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 1 }} />
        <p style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          <strong style={{ color: 'var(--accent)' }}>Responsible AI:</strong>{' '}
          Analysis is grounded in your uploaded documents only — no external internet access.
          Clauses with similarity within 8% of a threshold boundary are automatically flagged for human review.
          All outputs require human validation before any policy decisions.
        </p>
      </div>

      {/* Submit */}
      <button
        className="btn-primary"
        onClick={handleSubmit}
        disabled={loading || !regFile || !polFile}
        style={{ width: '100%', justifyContent: 'center', padding: '14px', fontSize: '0.95rem' }}
      >
        {loading ? (
          <>
            <div className="spinner" style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%' }} />
            Uploading &amp; starting analysis...
          </>
        ) : (
          <><Zap size={16} /> Analyze Documents</>
        )}
      </button>
      <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.72rem', marginTop: 10 }}>
        Processing takes 1–3 minutes. You'll be redirected to the results page automatically.
      </p>
    </div>
  )
}
