const css = `
  .stf-footer {
    margin-top: 40px;
    padding: 20px 16px 28px;
    border-top: 1px solid var(--border);
    text-align: center;
    font-size: 12px;
    color: var(--text-muted);
    line-height: 1.6;
  }
  .stf-brand {
    font-size: 14px;
    font-weight: 800;
    color: var(--text);
    letter-spacing: -0.01em;
  }
  .stf-sub { margin-top: 2px; }
  @media print {
    .stf-footer { display: none; }
  }
`

export default function StudentFooter() {
  const year = new Date().getFullYear()
  return (
    <footer className="stf-footer">
      <style>{css}</style>
      <div className="stf-brand">PDT Shule</div>
      <div className="stf-sub">Student portal · © {year} PDT Softwares. All rights reserved.</div>
    </footer>
  )
}