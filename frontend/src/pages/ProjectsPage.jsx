import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { projectsAPI } from '../utils/api'
import { useStore } from '../store'
import toast from 'react-hot-toast'
import { FolderOpen, Plus, Trash2, Pencil, BarChart2, ChevronRight, X, Check } from 'lucide-react'

const FRAMEWORKS = ['General', 'RBI', 'SEBI', 'GDPR', 'HIPAA', 'ISO 27001', 'SOC 2', 'Basel III', 'PCI DSS']
const COLORS = ['3D8BFF', '00C48C', 'FF9500', 'FF4D4D', 'A78BFA', '00D4FF', 'FFB800', 'F472B6']

function CreateModal({ onClose, onCreated }) {
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [color, setColor] = useState('3D8BFF')
  const [framework, setFramework] = useState('General')
  const [loading, setLoading] = useState(false)

  const handleCreate = async () => {
    if (!name.trim()) return toast.error('Project name required')
    setLoading(true)
    try {
      const res = await projectsAPI.create({ name, description: desc, color, framework })
      toast.success('Project created!')
      onCreated(res.data)
      onClose()
    } catch { toast.error('Failed to create project') }
    finally { setLoading(false) }
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 300,
      background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <div style={{
        background: 'var(--bg-card)', border: '1px solid var(--border)',
        borderRadius: 'var(--radius-lg)', padding: '28px', width: 440,
        boxShadow: 'var(--shadow-lg)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>New Project</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex' }}><X size={18} /></button>
        </div>

        {/* Name */}
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>Project Name *</label>
          <input
            value={name} onChange={e => setName(e.target.value)}
            placeholder="e.g. RBI Digital Payments Q4 2025"
            style={{
              width: '100%', padding: '10px 14px',
              background: 'var(--bg-input)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)', fontSize: '0.875rem',
            }}
          />
        </div>

        {/* Description */}
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>Description</label>
          <textarea
            value={desc} onChange={e => setDesc(e.target.value)}
            placeholder="Optional project description..."
            rows={2}
            style={{
              width: '100%', padding: '10px 14px',
              background: 'var(--bg-input)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)', fontSize: '0.85rem', resize: 'none',
            }}
          />
        </div>

        {/* Framework */}
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>Framework</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {FRAMEWORKS.map(f => (
              <button key={f} onClick={() => setFramework(f)} style={{
                padding: '4px 12px', borderRadius: 20, fontSize: '0.75rem', cursor: 'pointer',
                border: `1px solid ${framework === f ? 'var(--navy-light)' : 'var(--border)'}`,
                background: framework === f ? 'var(--accent-glow)' : 'transparent',
                color: framework === f ? 'var(--navy-light)' : 'var(--text-secondary)',
                fontWeight: framework === f ? 600 : 400,
              }}>{f}</button>
            ))}
          </div>
        </div>

        {/* Color */}
        <div style={{ marginBottom: 24 }}>
          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>Accent Color</label>
          <div style={{ display: 'flex', gap: 8 }}>
            {COLORS.map(c => (
              <button key={c} onClick={() => setColor(c)} style={{
                width: 26, height: 26, borderRadius: '50%', cursor: 'pointer',
                background: `#${c}`, border: color === c ? '3px solid var(--text-primary)' : '3px solid transparent',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {color === c && <Check size={12} color="white" />}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn-outline" onClick={onClose} style={{ flex: 1, justifyContent: 'center' }}>Cancel</button>
          <button className="btn-primary" onClick={handleCreate} disabled={loading} style={{ flex: 1, justifyContent: 'center' }}>
            {loading ? 'Creating...' : 'Create Project'}
          </button>
        </div>
      </div>
    </div>
  )
}

function ProjectCard({ project, onDelete, onClick }) {
  const scoreAvg = project.avg_compliance || null

  return (
    <div
      onClick={onClick}
      style={{
        background: 'var(--bg-card)', border: '1px solid var(--border)',
        borderRadius: 'var(--radius)', padding: 0, cursor: 'pointer',
        transition: 'transform 0.2s, box-shadow 0.2s',
        overflow: 'hidden',
      }}
      onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = 'var(--shadow-lg)' }}
      onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '' }}
    >
      {/* Color top bar */}
      <div style={{ height: 4, background: `#${project.color || '3D8BFF'}` }} />

      <div style={{ padding: '18px 18px 14px' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: `${`#${project.color}`}18`,
            border: `1px solid ${`#${project.color}`}40`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <FolderOpen size={17} style={{ color: `#${project.color}` }} />
          </div>
          <button
            onClick={e => { e.stopPropagation(); onDelete(project.id) }}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--text-muted)', padding: 4, borderRadius: 6, display: 'flex',
              transition: 'color 0.15s',
            }}
            onMouseEnter={e => e.currentTarget.style.color = 'var(--red)'}
            onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
          >
            <Trash2 size={13} />
          </button>
        </div>

        <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 4, color: 'var(--text-primary)' }}>
          {project.name}
        </h3>
        {project.description && (
          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 12, lineHeight: 1.5 }}>
            {project.description.slice(0, 80)}{project.description.length > 80 ? '…' : ''}
          </p>
        )}

        {/* Stats */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <BarChart2 size={13} style={{ color: 'var(--text-muted)' }} />
            <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              {project.analysis_count} {project.analysis_count === 1 ? 'analysis' : 'analyses'}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {project.framework && project.framework !== 'General' && (
              <span className="badge badge-blue" style={{ fontSize: '0.65rem' }}>{project.framework}</span>
            )}
            <ChevronRight size={14} style={{ color: 'var(--text-muted)' }} />
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ProjectsPage() {
  const navigate = useNavigate()
  const { addNotification } = useStore()
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)

  const load = async () => {
    try {
      const res = await projectsAPI.list()
      setProjects(res.data)
    } catch { toast.error('Failed to load projects') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this project? Analyses will not be deleted.')) return
    try {
      await projectsAPI.delete(id)
      setProjects(p => p.filter(x => x.id !== id))
      toast.success('Project deleted')
    } catch { toast.error('Delete failed') }
  }

  const handleCreated = (project) => {
    setProjects(p => [project, ...p])
    addNotification(`Project "${project.name}" created`, 'success')
  }

  return (
    <div style={{ maxWidth: 980, margin: '0 auto', padding: '32px 40px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Project Workspaces</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: 4 }}>
            Organize your compliance analyses into projects
          </p>
        </div>
        <button className="btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={15} /> New Project
        </button>
      </div>

      {/* Grid */}
      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 18 }}>
          {[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 160, borderRadius: 'var(--radius)' }} />)}
        </div>
      ) : projects.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: '70px 20px',
          background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)',
        }}>
          <FolderOpen size={44} style={{ color: 'var(--text-muted)', marginBottom: 16 }} />
          <h3 style={{ fontWeight: 600, marginBottom: 8 }}>No projects yet</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: 24 }}>
            Create your first project to organize compliance analyses
          </p>
          <button className="btn-primary" onClick={() => setShowCreate(true)}>
            <Plus size={15} /> Create First Project
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 18 }}>
          {projects.map(p => (
            <ProjectCard
              key={p.id}
              project={p}
              onDelete={handleDelete}
              onClick={() => navigate(`/projects/${p.id}`)}
            />
          ))}
        </div>
      )}

      {showCreate && <CreateModal onClose={() => setShowCreate(false)} onCreated={handleCreated} />}
    </div>
  )
}
