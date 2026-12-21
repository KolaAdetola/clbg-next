// Board skeleton. It lives in the (board) group so only / streams it; other pages keep real 404 status codes.
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading opportunities">
      <section className="hero-bg hero-grid relative isolate overflow-hidden pb-14 pt-11 md:pb-24 md:pt-20">
        <div className="wrap grid items-center gap-10 md:grid-cols-[minmax(0,1fr)_minmax(300px,380px)] md:gap-12 lg:gap-20">
          <div>
            <div className="skel-dark h-3 w-40" />
            <div className="skel-dark mt-6 h-11 w-[85%] max-w-[520px]" />
            <div className="skel-dark mt-3 h-11 w-[60%] max-w-[380px]" />
            <div className="skel-dark mt-6 h-4 w-[90%] max-w-[460px]" />
            <div className="skel-dark mt-2.5 h-4 w-[70%] max-w-[360px]" />
          </div>
          <div className="glass h-[230px] rounded-[22px]" />
        </div>
      </section>
      <main className="wrap">
        <div className="mb-6 mt-8 flex flex-col gap-3 md:mt-10 md:flex-row md:gap-2">
          <div className="skel h-11 w-full rounded-full md:w-[420px]" />
          <div className="skel h-11 w-full rounded-full md:ml-auto md:w-[240px]" />
        </div>
        <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,330px),1fr))] md:gap-[22px]">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
              <div className="flex justify-between"><div className="skel h-3 w-24" /><div className="skel h-5 w-20 rounded-full" /></div>
              <div className="skel mt-5 h-6 w-[80%]" /><div className="skel mt-2 h-4 w-[45%]" />
              <div className="skel mt-5 h-16 w-full rounded-[10px]" />
              <div className="mt-5 flex justify-between border-t border-line pt-4"><div className="skel h-8 w-24" /><div className="skel h-4 w-16" /></div>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
