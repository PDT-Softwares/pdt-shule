import { POLICY, POLICY_UPDATED } from '../lib/appInfo'

const css = `
  .pp-meta { margin: 0 0 4px; font-size: 12px; color: var(--text-muted); }
  .pp-section { margin-top: 18px; }
  .pp-title { margin: 0 0 6px; font-size: 14px; font-weight: 700; color: var(--text); }
  .pp-p { margin: 0 0 8px; font-size: 14px; line-height: 1.65; color: var(--text); }
`

export default function PrivacyPolicy() {
  return (
    <div>
      <style>{css}</style>
      <p className="pp-meta">Last updated {POLICY_UPDATED}</p>
      {POLICY.map((section) => (
        <section key={section.title} className="pp-section">
          <h3 className="pp-title">{section.title}</h3>
          {section.body.map((paragraph, i) => (
            <p key={i} className="pp-p">{paragraph}</p>
          ))}
        </section>
      ))}
    </div>
  )
}