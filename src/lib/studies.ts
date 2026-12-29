// Level, faculty and department: the lists people choose from, and the checks. Shared by the browser and the server.

export const LEVELS = ['100', '200', '300', '400', '500', '600', 'Postgraduate'] as const

/*
 * Departments, from the faculty pages on nileuniversity.edu.ng/faculties (read on 29 December 2026).
 * Those pages list courses, not departments, so there is one entry for each course section: its subject, without the
 * degree letters, and only once when several sections share it (the MBA is under Business Administration). To change the
 * choices, edit this list, A to Z. "Other", which lets people type theirs, is added by the form. Accounts keep what they saved.
 */
export const FACULTIES: Record<string, readonly string[]> = {
  'College of Health Sciences': ['Human Anatomy', 'Human Physiology', 'Medical Laboratory Science', 'Medicine and Surgery', 'Nursing Sciences', 'Public Health'],
  Science: ['Biochemistry', 'Biology', 'Biotechnology', 'Industrial Chemistry', 'Microbiology', 'Science Laboratory Technology'],
  Engineering: ['Chemical Engineering', 'Civil Engineering', 'Computer Engineering', 'Electrical and Electronics Engineering', 'Information and Communication Engineering',
    'Mechanical Engineering', 'Mechatronics Engineering', 'Petroleum and Gas Engineering'],
  Law: ['Law'],
  'Arts and Social Sciences': ['Criminology and Security Studies', 'Economics', 'Financial Economics', 'International Relations', 'International Relations and Diplomacy', 'Mass Communication',
    'Peace, Conflict and Strategic Studies', 'Political Science', 'Political Science and International Relations', 'Psychology', 'Sociology'],
  'Computing Studies': ['Computer Science', 'Cyber Security', 'Data Science', 'Information System', 'Information Technology', 'Software Engineering'],
  'Management Sciences': ['Accounting', 'Accounting and Finance', 'Auditing and Forensic Management', 'Banking and Finance', 'Business Administration', 'Entrepreneurship', 'Management', 'Marketing', 'Public Administration'],
  'Environmental Sciences': ['Architecture', 'Building', 'Estate Management', 'Geo-Informatics and Surveying', 'Quantity Surveying', 'Urban and Regional Planning'],
}
export const OTHER = 'Other'
export const isLevel = (v: unknown): v is string => (LEVELS as readonly unknown[]).includes(v)
export const isFaculty = (v: unknown): v is string => typeof v === 'string' && Object.hasOwn(FACULTIES, v)

/** What is stored. nile_student is null until the person has been asked; the other three are empty for anyone who is not a Nile student. */
export type Studies = { nile_student: boolean | null; level: string | null; faculty: string | null; department: string | null }
/** Only these four, so nothing else about an account reaches the browser with them. */
export const studiesOf = (s: Studies): Studies => ({ nile_student: s.nile_student, level: s.level, faculty: s.faculty, department: s.department })
/** What the form holds and sends. `department` is one from the list or "Other", with the typed name in `other`. */
export type StudyForm = { notNile: boolean; level: string; faculty: string; department: string; other: string }

export function studyForm(s: Studies): StudyForm {
  const typed = !!s.department && !(isFaculty(s.faculty) && FACULTIES[s.faculty].includes(s.department))
  return { notNile: s.nile_student === false, level: s.level || '', faculty: s.faculty || '', department: typed ? OTHER : s.department || '', other: typed ? s.department! : '' }
}
/** Another faculty has other departments, so the one chosen or typed before is cleared. */
export const withFaculty = (f: StudyForm, faculty: string): StudyForm => ({ ...f, faculty, department: '', other: '' })

export function readStudies(f: StudyForm | null | undefined): { error: string; value?: undefined } | { value: Studies; error?: undefined } {
  if (f?.notNile === true) return { value: { nile_student: false, level: null, faculty: null, department: null } }
  if (!isLevel(f?.level)) return { error: 'Choose your level.' }
  if (!isFaculty(f?.faculty)) return { error: 'Choose your faculty.' }
  const list = FACULTIES[f!.faculty]
  let department = list.find((d) => d === f!.department)
  if (f!.department === OTHER) {
    const typed = String(f!.other ?? '').replace(/\s+/g, ' ').trim().slice(0, 100)
    if (!typed || typed.toLowerCase() === 'other') return { error: 'Type the name of your department.' }
    department = list.find((d) => d.toLowerCase() === typed.toLowerCase()) || typed
  }
  if (!department) return { error: 'Choose your department.' }
  return { value: { nile_student: true, level: f!.level, faculty: f!.faculty, department } }
}

/* ---------- how staff see it ---------- */
export const levelName = (l: string) => (/^\d+$/.test(l) ? `${l} level` : l)
export const facultyName = (f: string) => (f.startsWith('College') ? f : `Faculty of ${f}`)
export function studyLines(s: Studies): string[] {
  if (s.nile_student === false) return ['Not a Nile student']
  if (!s.nile_student) return ['Level and faculty not given yet']
  return [[s.department, s.level && levelName(s.level)].filter(Boolean).join(', '), s.faculty ? facultyName(s.faculty) : ''].filter(Boolean)
}
