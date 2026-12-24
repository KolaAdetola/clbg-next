const STEPS = [
  {
    n: '01', title: 'Discover', icon: <><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></>,
    text: 'Browse competitions, grants and programmes that Collective Labs has checked for student startups, filtered by sector and stage.',
  },
  {
    n: '02', title: 'Get ready', icon: <><circle cx="12" cy="12" r="8.5" /><path d="M8.5 12.2l2.4 2.4 4.6-4.8" /></>,
    text: 'See who can apply, what winning is worth and the exact deadline, always shown in Lagos time with a live countdown.',
  },
  {
    n: '03', title: 'Apply', icon: <><path d="M7 17L17 7" /><path d="M8.5 7H17v8.5" /></>,
    text: 'Apply on the organiser\u2019s own page, or scan the QR code on the flier shared in the WhatsApp groups. Do it before the clock runs out.',
  },
]

export default function HowItWorks() {
  return (
    <section id="how" aria-labelledby="how-title" className="-mb-16 mt-16 scroll-mt-20 border-t border-line bg-white py-16 md:mt-20 md:py-24">
      <div className="wrap">
        {/* gold line is decorative; the label uses a darker gold so it passes AA on white */}
        <p className="flex items-center gap-3 text-xs font-bold uppercase tracking-[.18em] text-[#80612A]">
          <span className="h-px w-8 bg-gold" aria-hidden="true" />How it works
        </p>
        <h2 id="how-title" className="mt-4 max-w-[22ch] [font-size:clamp(28px,3.6vw,40px)] font-extrabold leading-[1.1] tracking-[-.03em]">
          From discovery to application in three steps.
        </h2>
        <ol className="mt-10 grid gap-4 md:mt-12 md:grid-cols-3 md:gap-5">
          {STEPS.map((s) => (
            <li key={s.n} className="relative overflow-hidden rounded-2xl border border-line bg-off p-6 md:p-7">
              <span aria-hidden="true" className="tnum absolute right-5 top-3 font-head text-[64px] font-extrabold leading-none tracking-tight text-navy/[.05]">{s.n}</span>
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-navy text-gold shadow-[0_10px_24px_-12px_rgba(11,19,43,.8)]">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{s.icon}</svg>
              </span>
              <h3 className="mt-6 text-xl font-bold tracking-[-.02em]"><span className="sr-only">Step {Number(s.n)}: </span>{s.title}</h3>
              <p className="mt-2.5 text-[15px] leading-relaxed text-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
