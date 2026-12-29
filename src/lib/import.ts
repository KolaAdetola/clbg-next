// Reads an import (a file, or text pasted from a document or a sheet) into rows an exec can check before anything is saved.
import type { OppInput } from './types'
import { keyFor, markdownToOpportunities, rowsToOpportunities, savedLink } from './util'

/** The most rows one import saves. */
export const IMPORT_LIMIT = 200
/** `problem`: why this row will be skipped. `notes`: things to look at in a row that will be saved. */
export type ImportRow = { o: OppInput; problem: string | null; notes: string[] }
/** `ignored`: column names that match nothing here, so their cells are left out. */
export type Found = { kind: 'sheet' | 'markdown'; rows: ImportRow[]; ignored: string[] }
export type ImportResult = Found | { error: string }

const isMarkdown = (text: string) => /^\s*##[ \t]+/m.test(text)
const hasTitle = (row: unknown[]) => row.some((h) => keyFor(h) === 'title')

function check({ deadline_text, ...o }: any): ImportRow {
  const notes: string[] = []
  const problem = !o.title ? 'No title' : deadline_text ? `Cannot read the deadline "${deadline_text}"` : !o.deadline ? 'No deadline' : null
  if (!o.deadline) delete o.deadline
  else if (new Date(o.deadline).getTime() < Date.now()) notes.push('Deadline has passed')
  if (!o.external_url) notes.push('No apply link')
  else if (!isWebAddress(o)) {
    notes.push(`"${o.external_url.replace(/^https:\/\//, '')}" is not a web address, so there is no apply link`)
    delete o.external_url
  }
  return { o, problem, notes }
}
// "TBC" and "apply@a.org" are not addresses, though a browser would accept them after https://
function isWebAddress(o: OppInput) {
  const link = savedLink(o)
  if (!link) return false
  const u = new URL(link)
  return u.hostname.includes('.') && !u.username
}

export function readSheet(rows: unknown[][]): ImportResult {
  const at = rows.findIndex((r) => r.some((c) => String(c ?? '').trim()))
  if (at < 0) return { error: 'That sheet is empty.' }
  const head = rows[at]
  if (!hasTitle(head)) return { error: 'There is no Title column. The first row must be the column names, such as Title, Type and Deadline.' }
  const list = rowsToOpportunities(rows.slice(at))
  if (!list.length) return { error: 'There are no rows under the column names. Include the opportunities as well.' }
  return { kind: 'sheet', rows: list.map(check), ignored: head.map((h) => String(h ?? '').trim()).filter((h) => h && !keyFor(h)) }
}

export function readMarkdown(text: string): ImportResult {
  const list = markdownToOpportunities(text)
  if (!list.length) return { error: 'No opportunities found. Start each one with a "## Title" line.' }
  return { kind: 'markdown', rows: list.map(check), ignored: [] }
}

/** Pasted text: cells from a sheet when its first line has a Title heading or tabs, otherwise Markdown. */
export function readPaste(text: string): ImportResult {
  if (!text.trim()) return { error: 'Paste your opportunities first.' }
  const cells = parseCells(text)
  if (hasTitle(cells[0])) return readSheet(cells)
  if (isMarkdown(text)) return readMarkdown(text)
  if (cells[0].length > 1) return readSheet(cells)
  return { error: 'Could not read that text. Paste Markdown where each opportunity starts with "## Title", or cells copied from a sheet with the column names in the first row.' }
}

/** Cells as Excel and Google Sheets copy them: tabs between cells, and quotes only around a cell that holds a line break or tab.
    A quote mark counts only when it opens a cell and its partner closes that same cell, so 5" pipe stays as typed. */
function parseCells(text: string): string[][] {
  const s = text.replace(/\r\n?/g, '\n')
  const cell = /(?:"([^"]*(?:""[^"]*)*)"(?=[\t\n]|$)|([^\t\n]*))(\t|\n|$)/y
  const rows: string[][] = []
  let row: string[] = []
  for (;;) {
    const [, quoted, plain, end] = cell.exec(s)!
    row.push(quoted === undefined ? plain : quoted.replace(/""/g, '"'))
    if (end === '\t') continue
    if (row.some((c) => c.trim())) rows.push(row)
    row = []
    if (!end) return rows
  }
}

/** What is wrong with a file's type, or null when it can be read. */
export function fileProblem(name: string): string | null {
  const ext = name.toLowerCase().match(/\.[a-z0-9]+$/)?.[0]
  if (ext && ['.xlsx', '.csv', '.md', '.txt'].includes(ext)) return null
  if (ext === '.xls') return 'That is an older Excel file (.xls). Open it in Excel, save it as .xlsx, then upload the new file.'
  return `${ext ? `A ${ext} file cannot be imported.` : 'That cannot be imported.'} Choose an .xlsx, .csv or .md file.`
}

/** The example in the format help. Its deadline is always in the coming year, so it never shows as passed. */
export const exampleMarkdown = () => `## Nile Founders Pitch Challenge
Type: Competition
Organiser: Collective Labs
Offer: N500,000 seed grant
Eligibility: Nile University students
Deadline: 31/01/${new Date().getFullYear() + 1}
Link: https://forms.gle/xyz
For: Startups
Sectors: AgriTech, Climate
Description: Pitch your startup live to a panel of founders.`
