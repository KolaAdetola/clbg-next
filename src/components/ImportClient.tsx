'use client'
import { useEffect, useRef, useState } from 'react'
import Icon from '@/components/Icon'
import ImportPreview from '@/components/ImportPreview'
import { exampleMarkdown, fileProblem, readMarkdown, readPaste, readSheet, type Found, type ImportResult } from '@/lib/import'
import { parseCSV } from '@/lib/util'

const TABS = [['upload', 'Upload file'], ['paste', 'Paste']] as const
type Tab = (typeof TABS)[number][0]
// n: which read this is, so a new one starts a fresh preview
type Read = { n: number; result: ImportResult }

async function readFile(file: File): Promise<ImportResult> {
  const problem = fileProblem(file.name)
  if (problem) return { error: problem }
  const name = file.name.toLowerCase()
  try {
    if (name.endsWith('.xlsx')) { const { default: readXlsx } = await import('read-excel-file'); return readSheet(await readXlsx(file)) }
    const text = await file.text()
    return name.endsWith('.md') ? readMarkdown(text) : name.endsWith('.txt') ? readPaste(text) : readSheet(parseCSV(text))
  } catch { return { error: `Could not read ${file.name}. Check that it opens on your computer, save it again, then upload the new copy.` } }
}

export default function ImportClient() {
  const [tab, setTab] = useState<Tab>('upload')
  const [read, setRead] = useState<Partial<Record<Tab, Read>>>({}) // each tab keeps its own
  const [fileName, setFileName] = useState('')
  const [busy, setBusy] = useState(false)
  const [over, setOver] = useState(false)
  const [text, setText] = useState('')
  const [copied, setCopied] = useState('')
  const count = useRef(0)
  const pasted = useRef(false)

  const show = (t: Tab, result: ImportResult | null) => setRead((all) => ({ ...all, [t]: result ? { n: ++count.current, result } : undefined }))
  const remove = (t: Tab, i: number) => setRead((all) => {
    const { n, result } = all[t]!, found = result as Found
    const rows = found.rows.filter((_, j) => j !== i)
    return { ...all, [t]: rows.length ? { n, result: { ...found, rows } } : undefined }
  })

  // A file dropped beside the box would otherwise open in place of this page
  useEffect(() => {
    const stop = (e: DragEvent) => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault() }
    window.addEventListener('dragover', stop); window.addEventListener('drop', stop)
    return () => { window.removeEventListener('dragover', stop); window.removeEventListener('drop', stop) }
  }, [])

  const latest = useRef(0)
  const take = async (files: FileList | null) => {
    if (!files?.length) return
    const mine = ++latest.current
    setFileName(''); setBusy(false); show('upload', null)
    if (files.length > 1) return show('upload', { error: 'Drop one file at a time.' })
    const file = files[0]
    setBusy(true)
    const result = await readFile(file)
    if (mine !== latest.current) return // another file was chosen meanwhile
    setBusy(false); setFileName(file.name); show('upload', result)
  }

  const onTabsKey = (e: React.KeyboardEvent) => {
    const to: Tab | null = e.key === 'Home' ? 'upload' : e.key === 'End' ? 'paste' : e.key === 'ArrowRight' || e.key === 'ArrowLeft' ? (tab === 'upload' ? 'paste' : 'upload') : null
    if (!to) return
    e.preventDefault(); setTab(to); document.getElementById(`tab-${to}`)?.focus()
  }

  const copyExample = async () => {
    try { await navigator.clipboard.writeText(exampleMarkdown()); setCopied('Copied') } catch { setCopied('Select the example and copy it') }
    setTimeout(() => setCopied(''), 2500)
  }

  const a = fileName ? 'another' : 'a', link = 'font-semibold text-crimson underline underline-offset-4'
  const errorOf = (t: Tab) => { const res = read[t]?.result; return res && 'error' in res ? res.error : '' }
  const fail = (t: Tab) => errorOf(t) && <div id={`${t}-error`} role="alert" className="notice notice-err mb-0 [overflow-wrap:anywhere]">{errorOf(t)}</div>

  return (
    <>
      <div className="card">
        <div role="tablist" aria-label="How to add them" onKeyDown={onTabsKey} className="flex gap-1 border-b border-line px-5 py-3 md:px-7">
          {TABS.map(([k, label]) => (
            <button key={k} id={`tab-${k}`} type="button" role="tab" aria-selected={tab === k} aria-controls={`panel-${k}`} tabIndex={tab === k ? 0 : -1} onClick={() => setTab(k)}
              className={'min-h-[44px] rounded-[9px] px-3.5 font-semibold transition-colors ' + (tab === k ? 'bg-tint text-crimson' : 'text-navy hover:bg-off')}>{label}</button>
          ))}
        </div>

        <div id="panel-upload" role="tabpanel" aria-labelledby="tab-upload" hidden={tab !== 'upload'} className="px-5 py-5 md:px-7 md:py-6">
          <input id="import-file" type="file" accept=".xlsx,.csv,.md,.txt" className="peer sr-only" aria-describedby={errorOf('upload') ? 'upload-error' : undefined}
            onChange={(e) => { take(e.target.files); e.target.value = '' }} />
          <label htmlFor="import-file"
            onDragOver={(e) => { e.preventDefault(); setOver(true) }}
            onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false) }}
            onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files) }}
            className={'mb-0 flex min-h-[180px] cursor-pointer flex-col items-center justify-center gap-1 rounded-[10px] border border-dashed px-5 py-7 text-center text-sm font-medium transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-crimson '
              + (over ? 'border-crimson bg-tint' : 'border-[#D3D8E3] hover:border-[#c5cbd8] hover:bg-off')}>
            <span className="mb-1.5 text-crimson"><Icon name="publish" size={22} /></span>
            {fileName && <span className="max-w-full font-semibold [overflow-wrap:anywhere]">{fileName}</span>}
            {busy ? <span>Reading the file...</span> : <>
              <span className={link + ' mouse:hidden'}>Choose {a} file</span>
              <span className="hidden mouse:inline">Drop {a} file here, or <span className={link}>choose {a} file</span></span>
            </>}
            <span className="text-[13px] font-normal text-[#596277]">.xlsx, .csv or .md</span>
          </label>
          {fail('upload')}
        </div>

        <div id="panel-paste" role="tabpanel" aria-labelledby="tab-paste" hidden={tab !== 'paste'} className="px-5 py-5 md:px-7 md:py-6">
          <label htmlFor="import-text">Markdown, or cells copied from Excel or Google Sheets</label>
          <textarea id="import-text" rows={8} value={text} spellCheck={false} aria-describedby={'paste-hint' + (errorOf('paste') ? ' paste-error' : '')} aria-invalid={!!errorOf('paste')}
            onPaste={() => { pasted.current = true }}
            onChange={(e) => { setText(e.target.value); show('paste', pasted.current ? readPaste(e.target.value) : null); pasted.current = false }} />
          <p id="paste-hint" className="mb-0 mt-1.5 text-[13px] text-[#596277]">When you copy from a sheet, include the row of column names.</p>
          {fail('paste')}
          <div className="mt-4 flex gap-2">
            <button type="button" className="btn" onClick={() => show('paste', readPaste(text))}>Preview</button>
            {text && <button type="button" className="btn btn-ghost" onClick={() => { setText(''); show('paste', null); document.getElementById('import-text')?.focus() }}>Clear</button>}
          </div>
        </div>

        <details className="group border-t border-line px-5 py-1.5 md:px-7">
          <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-2 text-sm font-semibold [&::-webkit-details-marker]:hidden">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-90"><path d="M9 6l6 6-6 6" /></svg>
            Format help
          </summary>
          <div className="max-w-[76ch] pb-4 pt-1 text-sm text-[#596277]">
            <p className="m-0"><b className="font-semibold text-navy">Excel, CSV or copied cells:</b> the first row is the column names. Title and Deadline are needed. You can also use Type, Organiser, Offer (or Prize), Eligibility, Link, For (Startups, Developers or Both), Sectors, Stages and Description.</p>
            <p className="mb-0 mt-2.5"><b className="font-semibold text-navy">Dates</b> are read day first, so 03/04/2027 is 3 April. 3 April 2027 works too. Always include the year.</p>
            <div className="mb-2 mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <p className="m-0"><b className="font-semibold text-navy">Markdown:</b> start each opportunity with a ## line.</p>
              <button type="button" className="btn btn-sm btn-ghost" onClick={copyExample}><span aria-live="polite">{copied || 'Copy example'}</span></button>
            </div>
            <pre suppressHydrationWarning className="m-0 whitespace-pre-wrap break-words rounded-[10px] border border-line bg-off p-3.5 text-[13px] text-navy">{exampleMarkdown()}</pre>
          </div>
        </details>
      </div>

      {TABS.map(([k]) => {
        const it = read[k]
        return it && !('error' in it.result) && <div key={`${k}${it.n}`} hidden={tab !== k}><ImportPreview found={it.result} onRemove={(i) => remove(k, i)} /></div>
      })}
    </>
  )
}
