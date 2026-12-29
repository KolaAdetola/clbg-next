import { describe, expect, it } from 'vitest'
import { FACULTIES, LEVELS, facultyName, levelName, readStudies, studyForm, studyLines, withFaculty } from '@/lib/studies'

const form = { notNile: false, level: '300', faculty: 'Engineering', department: 'Civil Engineering', other: '' }
const saved = { nile_student: true, level: '300', faculty: 'Engineering', department: 'Civil Engineering' }

describe('the lists', () => {
  it('has the seven levels and eight faculties, in order', () => {
    expect(LEVELS).toEqual(['100', '200', '300', '400', '500', '600', 'Postgraduate'])
    expect(Object.keys(FACULTIES)).toEqual(['College of Health Sciences', 'Science', 'Engineering', 'Law', 'Arts and Social Sciences', 'Computing Studies', 'Management Sciences', 'Environmental Sciences'])
  })
  it.each(Object.entries(FACULTIES))('%s lists each department once, A to Z, without "Other"', (_, list) => {
    expect(list.length).toBeGreaterThan(0)
    expect([...list]).toEqual([...new Set(list)].sort((a, b) => a.localeCompare(b)))
    expect(list).not.toContain('Other')
  })
})

describe('changing faculty', () => {
  it('clears the department, and one that was typed', () => {
    expect(withFaculty(form, 'Law')).toEqual({ ...form, faculty: 'Law', department: '' })
    expect(withFaculty({ ...form, department: 'Other', other: 'Marine Engineering' }, 'Science')).toEqual({ ...form, faculty: 'Science', department: '' })
  })
})

describe('reading the form', () => {
  it('takes a department from the faculty', () => expect(readStudies(form)).toEqual({ value: saved }))
  it('takes a typed department, tidied', () =>
    expect(readStudies({ ...form, department: 'Other', other: '  Marine   Engineering ' })).toEqual({ value: { ...saved, department: 'Marine Engineering' } }))
  it('uses the listed name when someone types one that is on the list', () =>
    expect(readStudies({ ...form, department: 'Other', other: 'civil engineering' })).toEqual({ value: saved }))
  it('stores none of the three for someone who is not a Nile student, whatever else was sent', () =>
    expect(readStudies({ ...form, notNile: true })).toEqual({ value: { nile_student: false, level: null, faculty: null, department: null } }))
  it.each([
    [{ level: '' }, /level/], [{ level: '700' }, /level/], [{ faculty: '' }, /faculty/], [{ faculty: 'Magic' }, /faculty/], [{ faculty: 'constructor' }, /faculty/],
    [{ department: '' }, /department/], [{ department: 'Law' }, /department/], [{ department: 'Marine Engineering' }, /department/],
    [{ department: 'Other', other: '  ' }, /Type/], [{ department: 'Other', other: 'other' }, /Type/],
  ])('refuses %j', (over, error) => expect((readStudies({ ...form, ...over }) as any).error).toMatch(error))
  it.each([undefined, null, 'x', {}, { level: ['300'], faculty: {} }])('refuses %j without failing', (f) => expect((readStudies(f as any) as any).error).toMatch(/level/))
  it('keeps a typed department to 100 characters', () =>
    expect((readStudies({ ...form, department: 'Other', other: 'x'.repeat(500) }) as any).value.department).toHaveLength(100))
})

describe('opening the form again', () => {
  it('shows what was saved', () => expect(studyForm(saved)).toEqual(form))
  it('shows a typed department under Other', () => expect(studyForm({ ...saved, department: 'Marine Engineering' })).toEqual({ ...form, department: 'Other', other: 'Marine Engineering' }))
  it('is empty before anything was asked, and ticked for a non-student', () => {
    const none = { level: null, faculty: null, department: null }, empty = { notNile: false, level: '', faculty: '', department: '', other: '' }
    expect(studyForm({ nile_student: null, ...none })).toEqual(empty)
    expect(studyForm({ nile_student: false, ...none })).toEqual({ ...empty, notNile: true })
  })
})

describe('how staff see it', () => {
  it('names levels and faculties in full', () => {
    expect([levelName('300'), levelName('Postgraduate')]).toEqual(['300 level', 'Postgraduate'])
    expect([facultyName('Law'), facultyName('College of Health Sciences')]).toEqual(['Faculty of Law', 'College of Health Sciences'])
  })
  it.each([
    [saved, ['Civil Engineering, 300 level', 'Faculty of Engineering']],
    [{ ...saved, faculty: 'Law', department: 'Law', level: 'Postgraduate' }, ['Law, Postgraduate', 'Faculty of Law']],
    [{ nile_student: false, level: null, faculty: null, department: null }, ['Not a Nile student']],
    [{ nile_student: null, level: null, faculty: null, department: null }, ['Level and faculty not given yet']],
  ])('%j reads %j', (s, lines) => expect(studyLines(s)).toEqual(lines))
})
