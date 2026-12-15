import { createClient } from '@supabase/supabase-js'

export const STUDENT_EMAIL_DOMAIN = 'students.pdtshule.app'

// Same rules as school slugs on the Signup page
function schoolSlug(value) {
  return String(value ?? '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

// Admission numbers: any symbol becomes a dash
function looseSlug(value) {
  return String(value ?? '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

// A student's sign-in identity: school name + admission number
export function portalEmailFor({ schoolName, admission }) {
  const school = schoolSlug(schoolName)
  const adm = looseSlug(admission)
  if (!school || !adm) return null
  return `${school}.${adm}@${STUDENT_EMAIL_DOMAIN}`
}

export function isStudentUser(user) {
  return user?.user_metadata?.role === 'student'
}

// A separate client that never keeps a session, so creating a student
// account does not sign the administrator out.
let signupClient = null
function getSignupClient() {
  if (!signupClient) {
    signupClient = createClient(
      import.meta.env.VITE_SUPABASE_URL,
      import.meta.env.VITE_SUPABASE_ANON_KEY,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
          storageKey: 'pdt-student-signup',
        },
      }
    )
  }
  return signupClient
}

// Returns { existing: true } when the login already exists
export async function createStudentAccount({ email, password, fullName }) {
  const { data, error } = await getSignupClient().auth.signUp({
    email,
    password,
    options: {
      data: { role: 'student', must_change_password: true, full_name: fullName },
    },
  })
  if (error) {
    if (/already/i.test(error.message)) return { existing: true }
    throw new Error(error.message)
  }
  return { existing: false, userId: data.user?.id ?? null }
}