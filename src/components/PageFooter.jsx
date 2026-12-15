const css = `
  .pf-footer {
    margin-top: 40px;
    padding-top: 20px;
    border-top: 1px solid var(--border);
    text-align: center;
    font-size: 12px;
    color: var(--text-muted);
    line-height: 1.6;
  }
  .pf-footer strong {
    color: var(--text);
    font-weight: 700;
  }
  @media print {
    .pf-footer { display: none; }
  }
`

export default function PageFooter() {
  const year = new Date().getFullYear()

  return (
    <footer className="pf-footer">
      <style>{css}</style>
      © {year} <strong>PDT Softwares</strong>. All rights reserved.
    </footer>
  )
}