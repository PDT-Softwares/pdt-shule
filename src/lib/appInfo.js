// Shared app details used by the staff Settings page and the student portal.
// Fill in SUPPORT_EMAIL before release.
export const APP_NAME = 'PDT Shule'
export const APP_VERSION = '1.0.0'
export const DEVELOPER = 'PDT Softwares'
export const SUPPORT_EMAIL = ''
export const POLICY_UPDATED = 'December 2026'

export const POLICY = [
  {
    title: '1. Who we are',
    body: [
      `${APP_NAME} is a school management system built and operated by ${DEVELOPER}. Each school that uses ${APP_NAME} is responsible for the records it keeps about its students and staff.`,
    ],
  },
  {
    title: '2. What we collect',
    body: [
      'Staff: your name, email address, role, and the school you belong to.',
      'Students and guardians (entered by the school): full name, admission number, class and stream, attendance, marks, and notes made by staff.',
      'Student portal: the sign-in details your school issued and the records shown to you in the portal.',
      'Device: your sign-in session and your appearance preference are stored in your browser.',
    ],
  },
  {
    title: '3. How we use it',
    body: [
      'We use this information only to run school records: class lists, timetables, attendance registers, marks, assessments, report cards, and notices.',
      'We do not sell personal information and do not use it for advertising.',
    ],
  },
  {
    title: '4. Who can see what',
    body: [
      "Administrators can see all of their school's records.",
      'Class teachers can see their own class. Subject teachers can see the subjects they teach.',
      "Students can see only their own marks, attendance, released results, and their school's notices meant for everyone or for students.",
      'These limits are enforced by the database, not only by the screens you see.',
    ],
  },
  {
    title: '5. The AI assistant',
    body: [
      "Questions you type into the AI assistant are sent to Google's Gemini service to produce a reply.",
      "The assistant does not receive student records. Do not type students' personal details into it.",
    ],
  },
  {
    title: '6. Passwords',
    body: [
      'Passwords are stored by our authentication service in protected form. Neither school staff nor PDT Shule can read them.',
      'Starting passwords given to students must be kept private. Students choose their own password on first sign-in.',
    ],
  },
  {
    title: '7. Keeping information safe',
    body: [
      'Information is sent over encrypted connections.',
      'Access is limited to the roles described above. Sign out when you use a shared device.',
      "If you think someone has accessed your account or a student's record without permission, tell your school administrator straight away.",
    ],
  },
  {
    title: '8. How long we keep it',
    body: [
      'Records are kept for as long as your school uses PDT Shule. Your school decides how long its records are kept and can remove students, marks, attendance, and accounts at any time.',
    ],
  },
  {
    title: '9. Your rights',
    body: [
      'Under the Data Protection Act, 2019 (Kenya), you may ask to see the personal information held about you, ask for it to be corrected, and in some cases ask for it to be deleted.',
      'Start with your school administrator, who controls most of these records. If you are not satisfied, you may contact PDT Softwares or the Office of the Data Protection Commissioner.',
    ],
  },
  {
    title: '10. Children',
    body: [
      'Many students are under 18. Your school is responsible for entering their information lawfully and for obtaining any consent its policies require, including from parents or guardians.',
    ],
  },
  {
    title: '11. Changes to this policy',
    body: [
      `We will update this policy when the system changes. The date at the top shows when it was last updated (${POLICY_UPDATED}).`,
    ],
  },
  {
    title: '12. Contact',
    body: [
      SUPPORT_EMAIL
        ? `For privacy questions, email ${SUPPORT_EMAIL}.`
        : 'For privacy questions, contact your school administrator or PDT Softwares.',
    ],
  },
]