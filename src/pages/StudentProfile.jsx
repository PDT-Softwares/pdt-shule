import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, User, Phone, GraduationCap } from 'lucide-react'
import { supabase } from '../lib/supabase'

const pageCss = `
  .sp-skel {
    position: relative;
    overflow: hidden;
    background: var(--surface-2);
    border-radius: 6px;
    flex-shrink: 0;
  }
  .sp-skel::after {
    content: "";
    position: absolute;
    inset: 0;
    transform: translateX(-100%);
    background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.07) 50%, transparent 100%);
    animation: sp-shimmer 1.6s ease-in-out infinite;
  }
  @keyframes sp-shimmer {
    100% { transform: translateX(100%); }
  }
  @media (prefers-reduced-motion: reduce) {
    .sp-skel::after { animation: none; }
  }
`

function Skel({ w = '100%', h = 14, r = 6, style }) {
  return <div className="sp-skel" style={{ width: w, height: h, borderRadius: r, ...style }} />
}

function HeroSkeleton() {
  return (
    <div className="hero-card" style={{ marginBottom: 20, display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
      <Skel w={96} h={96} r={999} />
      <div style={{ flex: 1, minWidth: 200, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Skel w="50%" h={28} />
        <Skel w="65%" h={14} />
        <div style={{ display: 'flex', gap: 10 }}>
          <Skel w={70} h={22} r={999} />
          <Skel w={60} h={22} r={999} />
        </div>
      </div>
    </div>
  )
}

function InfoCardSkeleton({ rows = 4 }) {
  return (
    <div className="ui-card">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <Skel w={16} h={16} r={4} />
        <Skel w={110} h={14} />
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '10px 0',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <Skel w="35%" h={12} />
          <Skel w="30%" h={12} />
        </div>
      ))}
    </div>
  )
}

function ProfileSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading student profile">
      <HeroSkeleton />
      <div className="dash-grid">
        <div className="dash-col-6">
          <InfoCardSkeleton rows={4} />
        </div>
        <div className="dash-col-6">
          <InfoCardSkeleton rows={2} />
        </div>
        <div className="dash-col-12">
          <InfoCardSkeleton rows={3} />
        </div>
      </div>
    </div>
  )
}

function InfoRow({ label, value }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        gap: 12,
        padding: '10px 0',
        borderBottom: '1px solid var(--border)',
        fontSize: 13,
      }}
    >
      <span className="muted">{label}</span>
      <span style={{ fontWeight: 600, textAlign: 'right' }}>{value}</span>
    </div>
  )
}

export default function StudentProfile() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [student, setStudent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setError('')

      const { data: s, error: sErr } = await supabase
        .from('students')
        .select('*, classes(name), streams(name)')
        .eq('id', id)
        .maybeSingle()

      if (cancelled) return

      if (sErr) {
        setError(sErr.message)
        setLoading(false)
        return
      }
      if (!s) {
        setError('Student not found')
        setLoading(false)
        return
      }

      setStudent(s)
      setLoading(false)
    }

    load()
    return () => {
      cancelled = true
    }
  }, [id])

  const initials = (student?.full_name || '?')
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <div className="anim-in">
      <style>{pageCss}</style>

      <button
        type="button"
        onClick={() => navigate('/app/students')}
        className="muted"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          marginBottom: 16,
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          padding: 0,
          fontSize: 13,
          fontWeight: 600,
        }}
      >
        <ArrowLeft size={16} /> Back to students
      </button>

      {error && (
        <div className="ui-card" style={{ borderLeft: '4px solid var(--danger)' }}>
          <p className="error-text" style={{ margin: 0 }}>{error}</p>
        </div>
      )}

      {loading && !student && !error && <ProfileSkeleton />}

      {student && (
        <>
          <div
            className="hero-card"
            style={{ marginBottom: 20, display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}
          >
            <div
              style={{
                width: 96,
                height: 96,
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.4)',
                color: '#0f172a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 32,
                fontWeight: 900,
                flexShrink: 0,
                border: '3px solid rgba(255,255,255,0.6)',
              }}
            >
              {initials}
            </div>
            <div style={{ flex: 1, minWidth: 200 }}>
              <h1 style={{ margin: 0, fontSize: 28, fontWeight: 900, letterSpacing: '-0.02em' }}>
                {student.full_name}
              </h1>
              <p style={{ margin: '6px 0 10px', fontWeight: 600, opacity: 0.85 }}>
                {student.admission_number} · {student.classes?.name || '—'}
                {student.streams?.name ? ` (${student.streams.name})` : ''}
              </p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <span
                  className="hero-delta"
                  style={{ background: 'rgba(255,255,255,0.55)', textTransform: 'capitalize' }}
                >
                  {student.status}
                </span>
                {student.gender && (
                  <span
                    className="hero-delta"
                    style={{ background: 'rgba(255,255,255,0.55)', textTransform: 'capitalize' }}
                  >
                    {student.gender}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="dash-grid">
            <div className="dash-col-6">
              <div className="ui-card">
                <h2 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8, fontSize: 15 }}>
                  <User size={16} /> Personal
                </h2>
                <InfoRow label="Date of birth" value={student.date_of_birth || '—'} />
                <InfoRow label="Gender" value={student.gender || '—'} />
                <InfoRow label="Status" value={student.status || '—'} />
                <InfoRow
                  label="Enrolled"
                  value={student.created_at ? new Date(student.created_at).toLocaleDateString('en-KE') : '—'}
                />
              </div>
            </div>

            <div className="dash-col-6">
              <div className="ui-card">
                <h2 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8, fontSize: 15 }}>
                  <Phone size={16} /> Guardian
                </h2>
                <InfoRow label="Guardian name" value={student.guardian_name || '—'} />
                <InfoRow label="Guardian phone" value={student.guardian_phone || '—'} />
              </div>
            </div>

            <div className="dash-col-12">
              <div className="ui-card">
                <h2 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8, fontSize: 15 }}>
                  <GraduationCap size={16} /> Academic
                </h2>
                <InfoRow label="Class" value={student.classes?.name || '—'} />
                <InfoRow label="Stream" value={student.streams?.name || '—'} />
                <InfoRow label="Admission number" value={student.admission_number || '—'} />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}