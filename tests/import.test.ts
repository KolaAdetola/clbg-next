import { describe, expect, it } from 'vitest'
import { IMPORT_LIMIT, exampleMarkdown, fileProblem, readMarkdown, readPaste, readSheet } from '@/lib/import'
import { parseCSV, parseDeadline } from '@/lib/util'

const T = (...cells: string[]) => cells.join('\t')
// the calendar day in Lagos that a saved deadline falls on
const day = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleString('en-GB', { timeZone: 'Africa/Lagos', dateStyle: 'short', timeStyle: 'short' }) : iso)
const ok = (r: ReturnType<typeof readPaste>) => { if ('error' in r) throw new Error(r.error); return r }
const err = (r: ReturnType<typeof readPaste>) => ('error' in r ? r.error : 'no error')

describe('pasting Markdown', () => {
  const md = '## Grant A\nType: Grant\nOrganiser: Partner\nDeadline: 31/12/2031\nLink: https://a.org/apply\nDescription: Line one\ncarries on here.\n\n## Grant B\nDeadline: 01/02/2031'
  it('reads each heading as one opportunity', () => {
    const r = ok(readPaste(md))
    expect(r.kind).toBe('markdown')
    expect(r.rows.map((x) => [x.o.title, x.o.type, day(x.o.deadline), x.problem])).toEqual([
      ['Grant A', 'Grant', '31/12/2031, 23:59', null], ['Grant B', 'Competition', '01/02/2031, 23:59', null]])
    expect(r.rows[0].o).toMatchObject({ organiser: 'Partner', external_url: 'https://a.org/apply', description: 'Line one carries on here.' })
  })
  it('reads the same text with Windows line endings', () => {
    expect(ok(readPaste(md.replace(/\n/g, '\r\n'))).rows).toEqual(ok(readPaste(md)).rows)
    expect(ok(readMarkdown(md.replace(/\n/g, '\r\n'))).rows).toEqual(ok(readMarkdown(md)).rows)
  })
  it('reads bold labels, with the colon inside or outside the stars', () => {
    const [a] = ok(readPaste('## Grant A\n**Type:** Grant\n- **Deadline**: 31/12/2031')).rows
    expect([a.o.type, day(a.o.deadline)]).toEqual(['Grant', '31/12/2031, 23:59'])
  })
  it('does not take the next line as the title when a heading is empty', () => {
    const [a, b] = ok(readPaste('## \nType: Grant\nDeadline: 31/12/2031\n## Grant B\nDeadline: 31/12/2031')).rows
    expect([a.o.title, a.problem]).toEqual([undefined, 'No title'])
    expect([b.o.title, b.problem]).toEqual(['Grant B', null])
  })
  it('the example in the format help reads cleanly, whatever the year', () => {
    const { rows } = ok(readPaste(exampleMarkdown()))
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ problem: null, notes: [], o: { title: 'Nile Founders Pitch Challenge', audience: 'startup', sectors: ['AgriTech', 'Climate'] } })
  })
})

describe('pasting cells from Excel or Google Sheets', () => {
  it('reads the first row as headers', () => {
    const r = ok(readPaste([T('Title', 'Type', 'Deadline', 'Link', 'For'), T('Grant A', 'Grant', '31/12/2031', 'a.org', 'Startups'), T('Camp B', 'Event', '05/03/2031', '', '')].join('\r\n') + '\r\n'))
    expect(r.kind).toBe('sheet')
    expect(r.rows.map((x) => [x.o.title, x.o.type, day(x.o.deadline), x.o.external_url, x.o.audience])).toEqual([
      ['Grant A', 'Grant', '31/12/2031, 23:59', 'https://a.org', 'startup'], ['Camp B', 'Event', '05/03/2031, 23:59', undefined, undefined]])
  })
  it('keeps the line breaks, tabs and quotes inside a description cell', () => {
    const cell = '"Pitch to a panel.\r\n\r\nBring:\ta ""one page"" plan\r\n## Not a heading"'
    const r = ok(readPaste(`Title\tDescription\tDeadline\r\nGrant A\t${cell}\t31/12/2031\r\nGrant B\tShort\t31/12/2031`))
    expect(r.kind).toBe('sheet')
    expect(r.rows.map((x) => x.o.title)).toEqual(['Grant A', 'Grant B'])
    expect(r.rows[0].o.description).toBe('Pitch to a panel.\n\nBring:\ta "one page" plan\n## Not a heading')
    expect(day(r.rows[0].o.deadline)).toBe('31/12/2031, 23:59')
  })
  it('a stray quote mark never swallows the cells after it', () => {
    const r = ok(readPaste(['Title\tOffer\tDeadline', '5" Pipe Prize\t"Best" idea wins\t31/12/2031', '"Unclosed\tN5m\t31/12/2031'].join('\n')))
    expect(r.rows.map((x) => [x.o.title, x.o.offer, x.problem])).toEqual([['5" Pipe Prize', '"Best" idea wins', null], ['"Unclosed', 'N5m', null]])
  })
  it('skips blank rows, and copes with blank lines above the headers', () => {
    expect(ok(readPaste('\n\nTitle\tDeadline\n\t\nGrant A\t31/12/2031\n\t\n')).rows).toHaveLength(1)
  })
  it('names the columns it does not use', () => {
    expect(ok(readPaste('Title\tDeadline\tContact person\t\tNotes\nGrant A\t31/12/2031\tAda\t\tHi')).ignored).toEqual(['Contact person', 'Notes'])
  })
  it('asks for the header row when it is missing', () => {
    expect(err(readPaste('Grant A\tGrant\t31/12/2031\nGrant B\tGrant\t31/12/2031'))).toMatch(/Title column.*first row/)
  })
  it('says so when there is only a header row', () => {
    expect(err(readPaste('Title\tDeadline\n'))).toMatch(/no rows under/i)
  })
})

describe('text that is neither', () => {
  it.each(['Hello, please post this grant for us. It closes soon.', '# Only a big heading\nType: Grant', 'Type: Grant\nDeadline: 31/12/2031', '{"title":"A"}', '\u0000\u0001\ufffd\ufffd'])('refuses %j and says what to paste', (text) => {
    expect(err(readPaste(text))).toMatch(/could not read.*Markdown.*cells/i)
  })
  it.each(['', '  \n\t \n'])('asks for something when it is empty (%j)', (text) => expect(err(readPaste(text))).toMatch(/^Paste/))
})

describe('dates', () => {
  it.each([
    ['31/12/2031', '31/12/2031'], ['3/4/2031', '03/04/2031'], ['03-04-2031', '03/04/2031'], ['03.04.2031', '03/04/2031'], ['03/04/31', '03/04/2031'],
    ['03/04/2031 23:59', '03/04/2031'], ['03/04/2031 11:59 PM', '03/04/2031'], ['03/04/2031, 17:00:00', '03/04/2031'],
    ['2031-04-03', '03/04/2031'], ['2031/04/03', '03/04/2031'], ['2031-04-03T10:00:00.000Z', '03/04/2031'], ['2031-04-03T10:00:00+01:00', '03/04/2031'], ['3 April 2031, 11:59 pm (WAT)', '03/04/2031'],
    ['3 April 2031', '03/04/2031'], ['3rd of April, 2031', '03/04/2031'], ['Thursday, 3 April 2031', '03/04/2031'], ['3-Apr-31', '03/04/2031'], ['3 Sept 2031', '03/09/2031'],
    ['April 3, 2031', '03/04/2031'], ['Thu Apr 3rd 2031', '03/04/2031'], ['3 April 2031 at 5pm', '03/04/2031'],
  ])('reads %s as the end of %s in Lagos', (text, want) => expect(day(parseDeadline(text))).toBe(`${want}, 23:59`))
  it.each(['12/31/2031', '31/02/2031', '31 February 2031', '31 January', '31 January 23:59', 'Round 2', '2031', 'Q1 2031', '46387', 'TBC', 'Rolling', '1 Jan 2031 to 5 Jan 2031', '3 Foo 2031'])(
    'never guesses at %s', (text) => expect(parseDeadline(text)).toBeNull())
  it('reads an Excel date cell by its calendar day', () => expect(day(parseDeadline(new Date('2031-04-03T00:00:00Z')))).toBe('03/04/2031, 23:59'))
})

describe('what the preview says about each row', () => {
  const rows = (...lines: string[]) => ok(readPaste(['Title\tDeadline\tLink', ...lines].join('\n'))).rows
  it('why a row will be skipped', () => {
    expect(rows('\t31/12/2031\ta.org', 'Grant B\t\ta.org', 'Grant C\tTBC\ta.org').map((x) => x.problem)).toEqual(['No title', 'No deadline', 'Cannot read the deadline "TBC"'])
  })
  it('what to look at in a row that will be saved', () => {
    expect(rows('Grant A\t31/12/2031\t', 'Grant B\t01/02/2020\ta.org', 'Grant C\t31/12/2031\ta.org').map((x) => [x.problem, x.notes])).toEqual([[null, ['No apply link']], [null, ['Deadline has passed']], [null, []]])
  })
  it.each(['email us to apply', 'TBC', 'apply@a.org'])('leaves out a link that is not a web address (%s)', (link) => {
    const [a] = rows(`Grant A\t31/12/2031\t${link}`)
    expect([a.o.external_url, a.notes]).toEqual([undefined, [`"${link}" is not a web address, so there is no apply link`]])
  })
  it('sends only listing details to be saved', () => {
    const [a] = rows('Grant A\tTBC\tTBC')
    expect(Object.keys(a.o).sort()).toEqual(['status', 'title', 'type'])
  })
})

describe('uploaded files', () => {
  it('a sheet file gets the same preview as pasted cells', () => {
    const csv = ok(readSheet(parseCSV('Title,Deadline,Notes\n"Grant, A",31/12/2031,Hi\nGrant B,,')))
    expect(csv.rows.map((x) => [x.o.title, x.problem])).toEqual([['Grant, A', null], ['Grant B', 'No deadline']])
    expect(csv.ignored).toEqual(['Notes'])
  })
  it('skips the empty rows an Excel file can hold, and reads its date cells', () => {
    const r = ok(readSheet([['Title', 'Deadline', null], [null, null, null], ['Grant A', new Date('2031-04-03T00:00:00Z'), null]]))
    expect(r.rows.map((x) => day(x.o.deadline))).toEqual(['03/04/2031, 23:59'])
    expect(r.ignored).toEqual([])
  })
  it('says what is wrong with an empty sheet, and with Markdown that has no headings', () => {
    expect(err(readSheet([]))).toMatch(/empty/i)
    expect(err(readMarkdown('Just some notes'))).toMatch(/## Title/)
  })
  it.each([['list.xlsx', null], ['LIST.CSV', null], ['notes.md', null], ['notes.txt', null], ['old.xls', /save it as \.xlsx/], ['flier.pdf', /\.pdf/], ['folder', /\.xlsx, \.csv or \.md/]])('checks the kind of file: %s', (name, want) => {
    const p = fileProblem(name)
    if (want === null) expect(p).toBeNull(); else expect(p).toMatch(want)
  })
  it('knows how many can be saved at once', () => expect(IMPORT_LIMIT).toBe(200))
})
