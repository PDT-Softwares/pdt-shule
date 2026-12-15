import { useEffect, useId, useMemo, useRef, useState } from 'react'

const CUSTOM = '__custom__'

const css = `
  .es-wrap { position: relative; width: 100%; min-width: 0; }
  .es-input {
    width: 100%; height: 46px; padding: 0 14px; border-radius: 10px;
    border: 1px solid var(--border); background: var(--surface-2);
    color: var(--text); font-size: 16px; box-sizing: border-box;
  }
  .es-input:focus {
    outline: none; border-color: var(--primary);
    box-shadow: 0 0 0 3px var(--primary-soft);
  }
  .es-input:disabled { opacity: 0.6; cursor: not-allowed; }
  .es-list {
    position: absolute; left: 0; right: 0; z-index: 1100;
    background: var(--surface); border: 1px solid var(--border);
    border-radius: 12px; box-shadow: var(--shadow-lg);
    max-height: 260px; overflow-y: auto; padding: 6px; margin: 0; list-style: none;
    animation: es-in 0.14s cubic-bezier(0.16, 1, 0.3, 1) backwards;
  }
  .es-list.is-up { bottom: calc(100% + 6px); }
  .es-list.is-down { top: calc(100% + 6px); }
  .es-option {
    padding: 10px 12px; border-radius: 8px; cursor: pointer;
    font-size: 14px; color: var(--text); line-height: 1.3;
  }
  .es-option.is-highlight { background: var(--primary-soft); }
  .es-option.is-custom { color: var(--primary-hover); font-weight: 700; }
  .es-empty { padding: 10px 12px; font-size: 13px; color: var(--text-muted); }
  .es-hint { font-size: 11px; color: var(--text-muted); margin-top: 4px; }

  @keyframes es-in {
    from { opacity: 0; transform: translateY(-4px); }
    to   { opacity: 1; transform: none; }
  }
  @media (prefers-reduced-motion: reduce) {
    .es-list { animation: none; }
  }
`

export default function EditableSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Pick or type',
  allowCustom = true,
  required = false,
  disabled = false,
  id,
  style,
  className,
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [highlight, setHighlight] = useState(0)
  const [dropUp, setDropUp] = useState(false)
  const wrapRef = useRef(null)
  const inputRef = useRef(null)
  const listId = useId()
  const reactId = useId()
  const inputId = id || reactId

  const trimmedQuery = query.trim()

  const filtered = useMemo(() => {
    if (!trimmedQuery) return options
    const q = trimmedQuery.toLowerCase()
    return options.filter((o) => o.toLowerCase().includes(q))
  }, [options, trimmedQuery])

  const exactMatch = filtered.some((o) => o.toLowerCase() === trimmedQuery.toLowerCase())
  const showCustom = allowCustom && trimmedQuery !== '' && !exactMatch

  const choices = useMemo(() => {
    const list = filtered.map((o) => ({ key: o, label: o, value: o }))
    if (showCustom) list.push({ key: CUSTOM, label: `Use "${trimmedQuery}"`, value: trimmedQuery, custom: true })
    return list
  }, [filtered, showCustom, trimmedQuery])

  // Open upwards when there isn't room below, so the list isn't cut off on a phone
  useEffect(() => {
    if (!open || !wrapRef.current) return
    const rect = wrapRef.current.getBoundingClientRect()
    const below = window.innerHeight - rect.bottom
    setDropUp(below < 280 && rect.top > below)
  }, [open])

  // Clicking away or tabbing out closes the list and restores the saved value.
  // Nothing half-typed is committed by accident.
  useEffect(() => {
    if (!open) return
    function onPointer(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) close()
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('touchstart', onPointer)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('touchstart', onPointer)
    }
    // close is stable enough for this listener
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  function close() {
    setOpen(false)
    setQuery('')
    setHighlight(0)
  }

  function openList() {
    if (disabled) return
    setOpen(true)
    setQuery('')
    setHighlight(0)
  }

  function commit(choice) {
    if (!choice) return
    const next = choice.value.trim()
    if (!next) return
    onChange(next)
    close()
    inputRef.current?.blur()
  }

  function onKeyDown(e) {
    if (disabled) return

    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        openList()
      }
      return
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlight((h) => Math.min(h + 1, Math.max(choices.length - 1, 0)))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlight((h) => Math.max(h - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      commit(choices[highlight])
    } else if (e.key === 'Escape') {
      e.preventDefault()
      close()
    } else if (e.key === 'Tab') {
      close()
    }
  }

  const activeId = choices[highlight] ? `${listId}-${highlight}` : undefined

  return (
    <div ref={wrapRef} className={`es-wrap ${className ?? ''}`} style={style}>
      <style>{css}</style>

      <input
        ref={inputRef}
        id={inputId}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open ? activeId : undefined}
        autoComplete="off"
        disabled={disabled}
        value={open ? query : (value || '')}
        placeholder={placeholder}
        required={required && !value}
        onChange={(e) => {
          setQuery(e.target.value)
          setOpen(true)
          setHighlight(0)
        }}
        onFocus={openList}
        onClick={() => { if (!open) openList() }}
        onKeyDown={onKeyDown}
        className="es-input"
      />

      {open && (
        <ul
          id={listId}
          role="listbox"
          className={`es-list ${dropUp ? 'is-up' : 'is-down'}`}
        >
          {choices.length === 0 ? (
            <li className="es-empty">
              {options.length === 0 ? 'Nothing to pick from yet' : 'No matches. Keep typing to add your own.'}
            </li>
          ) : (
            choices.map((c, i) => (
              <li
                key={c.key}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === highlight}
                className={`es-option ${i === highlight ? 'is-highlight' : ''} ${c.custom ? 'is-custom' : ''}`}
                onMouseDown={(e) => {
                  // Keep focus on the input so the list doesn't close before the click lands
                  e.preventDefault()
                  commit(c)
                }}
                onMouseEnter={() => setHighlight(i)}
              >
                {c.label}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}