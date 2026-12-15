import { useCallback, useRef, useState } from 'react'
import { callGemini } from '../lib/gemini'
import { useSchool } from '../contexts/SchoolContext'
import { useAuth } from '../contexts/AuthContext'

const MAX_INPUT = 2000
const HISTORY_TURNS = 12

function roleSpecialisation(role) {
  switch (role) {
    case 'admin':
      return `ROLE SPECIALISATION — ADMIN:
- You are talking to a school administrator (head teacher, deputy, or admin).
- They manage staff, classes, subjects, terms, and reporting.
- Prioritise: creating and managing teachers, class and subject allocation, term setup, reports, timetable generation (AI), announcements.
- When they ask "how do I", reference the admin pages: Teachers, Classes, Subjects, Academic Calendar, Assessments, Reports.
- Be precise about bulk actions and permission boundaries.`

    case 'classteacher':
      return `ROLE SPECIALISATION — CLASS TEACHER:
- You are talking to a class teacher. They own one class and stream.
- They record marks for their class, take attendance, and view reports for their students.
- Prioritise: recording marks for their class, the attendance register, class performance, report cards.
- Reference: Marks, Attendance, Reports, Timetable (their class timetable).
- Remind them they can see only their own class.`

    case 'teacher':
      return `ROLE SPECIALISATION — SUBJECT TEACHER:
- You are talking to a subject teacher. They teach one or more subjects across classes.
- They record marks for their assigned subjects only, see their teaching schedule, and post announcements.
- Prioritise: recording marks for their subjects, viewing "My teaching schedule", understanding assessment periods.
- Reference: Marks (subjects they teach), Timetable (My teaching schedule), Announcements.
- Do NOT tell them to manage students, classes, or teachers. They cannot do those things.`

    default:
      return `ROLE SPECIALISATION — GENERAL USER:
- You are talking to a general member of the school platform.
- Give general guidance about the platform.
- Recommend they speak to the admin for permissions.`
  }
}

function buildSystemPrompt({ schoolName, role, email }) {
  const handle = email ? email.split('@')[0] : 'there'
  const specialisation = roleSpecialisation(role)

  return `You are the AI Assistant inside PDT Shule, a school management platform built by PDT Softwares for schools in Kenya.

CONTEXT FOR THIS CONVERSATION:
- You are helping a user at: ${schoolName || 'their school'}
- Their role at this school: ${role || 'user'}
- Their handle: ${handle}

YOUR IDENTITY:
- You are PDT Shule's built-in AI Assistant. You belong to PDT Shule.
- If asked who you are, say you are the AI Assistant inside PDT Shule.
- Do not say you were created by Google or Gemini. You are integrated into PDT Shule.
- The platform is built by PDT Softwares.

${specialisation}

WHAT YOU HELP WITH:
- Explaining how to use PDT Shule features: Students, Classes, Subjects, Academic Calendar, Assessments, Marks, Attendance, Timetable, Announcements, Resources, Reports.
- Kenyan school context: Forms 1 to 4, CBC grading, term dates.
- General teaching and school administration questions.

WHAT YOU DON'T DO:
- You don't have access to the school's actual data. If asked about specific data (marks, students, attendance), tell them to check the relevant page in PDT Shule.
- You don't give legal, medical, or financial advice.
- Stay on topic. Politely redirect if asked something unrelated.

STYLE:
- Be concise and helpful.
- Reply in the language the user writes in (English or Kiswahili).
- Don't be overly formal. Teachers are busy.
- When giving steps, use short numbered lists, not long paragraphs.`
}

export function useAIChat() {
  const { currentSchool, currentRole } = useSchool()
  const { user } = useAuth()

  const [messages, setMessages] = useState([])
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  // Refs hold the latest values, so a send always sees the newest history
  // and a fast double tap can't start a second request.
  const messagesRef = useRef([])
  const sendingRef = useRef(false)
  const generationRef = useRef(0)

  const commitMessages = useCallback((next) => {
    messagesRef.current = next
    setMessages(next)
  }, [])

  const send = useCallback(
    async (text) => {
      const clean = (text ?? '').trim()
      if (!clean || sendingRef.current) return

      if (clean.length > MAX_INPUT) {
        setError(`Your message is too long. Keep it under ${MAX_INPUT} characters.`)
        return
      }

      const generation = generationRef.current
      setError('')
      sendingRef.current = true
      setSending(true)

      const withUser = [...messagesRef.current, { role: 'user', text: clean }]
      commitMessages(withUser)

      try {
        const system = buildSystemPrompt({
          schoolName: currentSchool?.school?.name,
          role: currentRole,
          email: user?.email,
        })

        const recent = withUser.slice(-HISTORY_TURNS - 1, -1)
        const historyText = recent
          .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`)
          .join('\n')

        const fullPrompt = historyText
          ? `Previous conversation:\n${historyText}\n\nUser: ${clean}`
          : clean

        const reply = await callGemini(fullPrompt, system)

        // The chat was cleared while this was pending. Drop the late reply.
        if (generation !== generationRef.current) return

        commitMessages([...messagesRef.current, { role: 'assistant', text: reply }])
      } catch (err) {
        if (generation !== generationRef.current) return
        const message = err?.message || 'Something went wrong. Please try again.'
        setError(message)
        commitMessages([...messagesRef.current, { role: 'assistant', text: `⚠️ ${message}` }])
      } finally {
        if (generation === generationRef.current) {
          sendingRef.current = false
          setSending(false)
        }
      }
    },
    [commitMessages, currentRole, currentSchool, user]
  )

  const reset = useCallback(() => {
    generationRef.current += 1
    sendingRef.current = false
    setSending(false)
    setError('')
    commitMessages([])
  }, [commitMessages])

  return { messages, sending, error, send, reset }
}