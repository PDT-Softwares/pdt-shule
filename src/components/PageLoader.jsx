const css = `
  .pl-wrap {
    min-height: 60vh;
    padding: 24px 20px;
    max-width: 1280px;
    margin: 0 auto;
  }
  .pl-skel {
    position: relative;
    overflow: hidden;
    background: var(--surface-2);
    border-radius: 8px;
    flex-shrink: 0;
  }
  .pl-skel::after {
    content: "";
    position: absolute;
    inset: 0;
    transform: translateX(-100%);
    background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.07) 50%, transparent 100%);
    animation: pl-shimmer 1.6s ease-in-out infinite;
  }
  @keyframes pl-shimmer {
    100% { transform: translateX(100%); }
  }
  .pl-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
    margin-top: 20px;
  }
  .pl-card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 16px;
    padding: 18px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .pl-caption {
    margin-top: 28px;
    font-size: 13px;
    color: var(--text-muted);
    text-align: center;
  }
  @media (max-width: 720px) {
    .pl-grid { grid-template-columns: 1fr; }
  }
  @media (prefers-reduced-motion: reduce) {
    .pl-skel::after { animation: none; }
  }
`

function Skel({ w = '100%', h = 14, r = 8, style }) {
  return <div className="pl-skel" style={{ width: w, height: h, borderRadius: r, ...style }} />
}

export default function PageLoader({ label = 'Loading your workspace…' }) {
  return (
    <div className="pl-wrap" role="status" aria-busy="true" aria-live="polite">
      <style>{css}</style>

      <Skel w={220} h={24} />
      <Skel w={320} h={12} style={{ marginTop: 10 }} />

      <div className="pl-grid">
        {[0, 1, 2].map((i) => (
          <div key={i} className="pl-card">
            <Skel w="45%" h={12} />
            <Skel w="30%" h={24} />
            <Skel w="70%" h={11} style={{ marginTop: 6 }} />
          </div>
        ))}
      </div>

      <p className="pl-caption">{label}</p>
    </div>
  )
}