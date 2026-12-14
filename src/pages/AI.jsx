import { useEffect, useRef, useState } from 'react'
import { Send, Sparkles, Trash2, Bot, User, Shield, BookOpen, GraduationCap } from 'lucide-react'
import { useAIChat } from '../hooks/useAIChat'
import { useSchool } from '../contexts/SchoolContext'
import PageFooter from '../components/PageFooter'

const pageCss = `
  .aip-page {
    max-width: 880px;
    margin: 0 auto;
    padding-bottom: 90px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  /* ---------- Header ---------- */
  .aip-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
    flex-wrap: wrap;
  }
  .aip-title {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 0;
    font-size: 24px;
    font-weight: 700;
    letter-spacing: -0.01em;
  }
  .aip-title-icon {
    width: 36px;
    height: 36px;
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--surface-2);
    border: 1px solid var(--border);
    color: var(--primary);
    flex-shrink: 0;
  }
  .aip-subtitle {
    margin: 6px 0 0;
    font-size: 14px;
    color: var(--text-muted);
  }
  .aip-role {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin-top: 10px;
    padding: 4px 10px;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--surface);
    font-size: 12px;
    font-weight: 600;
    color: var(--text-muted);
  }
  .aip-clear {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 36px;
    padding: 0 12px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text-muted);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    box-shadow: none;
  }
  .aip-clear:hover:not(:disabled) {
    color: var(--text);
    background: var(--surface-2);
    transform: none;
  }
  .aip-clear:disabled { opacity: 0.5; cursor: not-allowed; }

  /* ---------- Chat card ---------- */
  .aip-card {
    display: flex;
    flex-direction: column;
    height: min(68vh, 640px);
    min-height: 420px;
    padding: 0;
    overflow: hidden;
  }
  .aip-scroll {
    flex: 1;
    overflow-y: auto;
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    -webkit-overflow-scrolling: touch;
  }

  /* Empty state */
  .aip-empty {
    margin: auto;
    width: 100%;
    max-width: 560px;
    text-align: center;
    padding: 12px 0;
  }
  .aip-empty-icon {
    width: 52px;
    height: 52px;
    margin: 0 auto;
    border-radius: 14px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--surface-2);
    border: 1px solid var(--border);
    color: var(--primary);
  }
  .aip-empty-title {
    margin: 14px 0 4px;
    font-size: 18px;
    font-weight: 700;
  }
  .aip-empty-sub {
    margin: 0 0 18px;
    font-size: 13px;
    color: var(--text-muted);
  }
  .aip-suggestions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    text-align: left;
  }
  .aip-suggestion {
    padding: 12px 14px;
    border-radius: 10px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    font-size: 13px;
    line-height: 1.5;
    text-align: left;
    cursor: pointer;
    box-shadow: none;
    transition: border-color 0.2s ease, background 0.2s ease;
  }
  .aip-suggestion:hover:not(:disabled) {
    border-color: var(--primary);
    background: var(--surface-2);
    transform: none;
  }
  .aip-suggestion:disabled { opacity: 0.5; cursor: not-allowed; }

  /* Messages */
  .aip-row {
    display: flex;
    align-items: flex-end;
    gap: 10px;
  }
  .aip-row-user { flex-direction: row-reverse; }
  .aip-avatar {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .aip-avatar-bot {
    background: var(--surface-2);
    border: 1px solid var(--border);
    color: var(--primary);
  }
  .aip-avatar-user {
    background: var(--primary);
    color: #0f172a;
  }
  .aip-bubble {
    max-width: 78%;
    padding: 10px 14px;
    font-size: 14px;
    line-height: 1.6;
    white-space: pre-wrap;
    word-break: break-word;
    border-radius: 12px;
  }
  .aip-bubble-bot {
    background: var(--surface-2);
    border: 1px solid var(--border);
    color: var(--text);
    border-bottom-left-radius: 4px;
  }
  .aip-bubble-user {
    background: var(--primary);
    color: #0f172a;
    font-weight: 500;
    border-bottom-right-radius: 4px;
  }

  /* Typing indicator */
  .aip-typing {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 18px;
  }
  .aip-typing span {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--text-muted);
    animation: aip-bounce 1.2s ease-in-out infinite;
  }
  .aip-typing span:nth-child(2) { animation-delay: 0.15s; }
  .aip-typing span:nth-child(3) { animation-delay: 0.3s; }
  @keyframes aip-bounce {
    0%, 60%, 100% { opacity: 0.3; transform: translateY(0); }
    30% { opacity: 1; transform: translateY(-3px); }
  }

  /* Composer */
  .aip-composer {
    display: flex;
    gap: 10px;
    padding: 12px;
    border-top: 1px solid var(--border);
    background: var(--surface);
  }
  .aip-input {
    flex: 1;
    min-width: 0;
    height: 46px;
    padding: 0 14px;
    border-radius: 10px;
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--text);
    font-size: 16px; /* 16px stops iOS zoom on focus */
    box-sizing: border-box;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
  }
  .aip-input::placeholder { color: var(--text-muted); opacity: 0.8; }
  .aip-input:focus {
    outline: none;
    border-color: var(--primary);
    box-shadow: 0 0 0 3px var(--primary-soft);
  }
  .aip-input:disabled { opacity: 0.6; }
  .aip-send {
    width: 46px;
    height: 46px;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    border-radius: 10px;
    background: var(--primary);
    color: #0f172a;
    cursor: pointer;
    box-shadow: none;
  }
  .aip-send:hover:not(:disabled) { transform: none; background: var(--primary-hover); }
  .aip-send:disabled { opacity: 0.45; cursor: not-allowed; }

  .aip-error {
    margin: 0;
    padding: 12px 14px;
    border-radius: 10px;
    border: 1px solid rgba(239, 68, 68, 0.3);
    background: var(--danger-soft);
    color: var(--danger);
    font-size: 13px;
    line-height: 1.5;
  }

  /* ---------- Mobile ---------- */
  @media (max-width: 640px) {
    .aip-card {
      height: calc(100dvh - 240px);
      min-height: 380px;
    }
    .aip-suggestions { grid-template-columns: 1fr; }
    .aip-bubble { max-width: 86%; }
    .aip-scroll { padding: 14px; }
  }

  @media (prefers-reduced-motion: reduce) {
    .aip-typing span { animation: none; opacity: 0.6; }
  }
`

function roleMeta(role) {
  switch (role) {
    case 'admin':
      return {
        label: 'Administrator',
        icon: Shield,
        suggestions: [
          'How do I add a new teacher?',
          'How do I set up a new term?',
          'How do I generate a timetable with AI?',
          'How do I post a school-wide announcement?',
        ],
      }
    case 'classteacher':
      return {
        label: 'Class Teacher',
        icon: GraduationCap,
        suggestions: [
          'How do I record marks for my class?',
          'How do I take attendance for my class?',
          'How do I view my class report cards?',
          'How do I see my class timetable?',
        ],
      }
    case 'teacher':
      return {
        label: 'Subject Teacher',
        icon: BookOpen,
        suggestions: [
          'How do I record marks for my subject?',
          'How do I view my teaching schedule?',
          'What are assessment periods?',
          'How do I post an announcement?',
        ],
      }
    default:
      return {
        label: 'User',
        icon: User,
        suggestions: [
          'What can PDT Shule do?',
          'How do I get started?',
          'Who built this platform?',
        ],
      }
  }
}

export default function AI() {
  const { messages, sending, error, send, reset } = useAIChat()
  const { currentSchool, currentRole } = useSchool()
  const [input, setInput] = useState('')
  const scrollRef = useRef(null)

  const meta = roleMeta(currentRole)
  const RoleIcon = meta.icon
  const schoolName = currentSchool?.school?.name

  // Keep the newest message in view
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, sending])

  function handleSubmit(e) {
    e.preventDefault()
    if (!input.trim() || sending) return
    send(input)
    setInput('')
  }

  return (
    <div className="aip-page">
      <style>{pageCss}</style>

      {/* Header */}
      <header className="aip-header">
        <div>
          <h1 className="aip-title">
            <span className="aip-title-icon">
              <Sparkles size={18} />
            </span>
            AI Assistant
          </h1>
          <p className="aip-subtitle">
            {schoolName ? `Ask anything about ${schoolName}` : 'Ask anything about your school'}
          </p>
          <span className="aip-role">
            <RoleIcon size={12} />
            {meta.label} mode
          </span>
        </div>

        {messages.length > 0 && (
          <button type="button" onClick={reset} disabled={sending} className="aip-clear">
            <Trash2 size={14} />
            Clear chat
          </button>
        )}
      </header>

      {/* Chat */}
      <section className="ui-card aip-card" aria-label="Conversation">
        <div ref={scrollRef} className="aip-scroll" role="log" aria-live="polite">
          {messages.length === 0 && (
            <div className="aip-empty">
              <div className="aip-empty-icon">
                <Sparkles size={24} />
              </div>
              <h2 className="aip-empty-title">How can I help?</h2>
              <p className="aip-empty-sub">Suggested questions for {meta.label.toLowerCase()} mode</p>
              <div className="aip-suggestions">
                {meta.suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(s)}
                    disabled={sending}
                    className="aip-suggestion"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, i) => {
            const isUser = m.role === 'user'
            return (
              <div key={i} className={`aip-row ${isUser ? 'aip-row-user' : ''}`}>
                <div className={`aip-avatar ${isUser ? 'aip-avatar-user' : 'aip-avatar-bot'}`}>
                  {isUser ? <User size={15} /> : <Bot size={15} />}
                </div>
                <div className={`aip-bubble ${isUser ? 'aip-bubble-user' : 'aip-bubble-bot'}`}>
                  {m.text}
                </div>
              </div>
            )
          })}

          {sending && (
            <div className="aip-row">
              <div className="aip-avatar aip-avatar-bot">
                <Bot size={15} />
              </div>
              <div className="aip-bubble aip-bubble-bot" aria-label="Assistant is typing">
                <span className="aip-typing">
                  <span />
                  <span />
                  <span />
                </span>
              </div>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="aip-composer">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask as ${meta.label}…`}
            disabled={sending}
            className="aip-input"
            aria-label="Message"
            autoComplete="off"
          />
          <button
            type="submit"
            className="aip-send"
            disabled={sending || !input.trim()}
            aria-label="Send message"
          >
            <Send size={16} />
          </button>
        </form>
      </section>

      {error && <p className="aip-error" role="alert">{error}</p>}

      <PageFooter />
    </div>
  )
}