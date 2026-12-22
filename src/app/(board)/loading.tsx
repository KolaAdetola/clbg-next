// Board skeleton. It lives in the (board) group so only / streams it; other pages keep real 404 status codes.
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading opportunities">
      <section className="relative isolate overflow-hidden bg-navy-deep pb-40 pt-10 sm:pt-16 lg:pb-[140px] lg:pt-24">
        <div className="wrap grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(380px,445px)] lg:gap-16">
          <div>
            <div className="skel-dark h-8 w-64 rounded-full" />
            <div className="skel-dark mt-7 h-14 w-[85%] max-w-[560px]" />
            <div className="skel-dark mt-3 h-14 w-[70%] max-w-[460px]" />
            <div className="skel-dark mt-7 h-4 w-[90%] max-w-[480px]" />
            <div className="skel-dark mt-2.5 h-4 w-[70%] max-w-[380px]" />
            <div className="mt-8 flex gap-3"><div className="skel-dark h-11 w-52 rounded-full" /><div className="skel-dark h-11 w-36 rounded-full" /></div>
          </div>
          <div className="glass-card h-[300px] rounded-[22px] lg:my-24" />
        </div>
      </section>
      <div className="wrap relative z-10 -mt-24 lg:-mt-[72px]"><div className="h-[120px] rounded-2xl border border-line bg-white shadow-soft" /></div>
      <main className="wrap">
        <div className="mb-6 mt-8 flex flex-col gap-3 md:mt-10 md:flex-row md:gap-2">
          <div className="skel h-11 w-full rounded-full md:w-[420px]" />
          <div className="skel h-11 w-full rounded-full md:ml-auto md:w-[240px]" />
        </div>
        <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,330px),1fr))] md:gap-[22px]">
          {[0, 1, 2].map((i) => (
            <div key={i} className="overflow-hidden rounded-2xl border border-line bg-white shadow-soft">
              <div className="flex h-[92px] items-center gap-3 bg-navy px-6"><div className="skel-dark h-10 w-10 rounded-xl" /><div className="skel-dark h-3 w-24" /><div className="skel-dark ml-auto h-6 w-20 rounded-full" /></div>
              <div className="p-6">
              <div className="skel h-6 w-[80%]" /><div className="skel mt-2 h-4 w-[45%]" />
              <div className="skel mt-5 h-16 w-full rounded-[10px]" />
              <div className="mt-5 flex justify-between border-t border-line pt-4"><div className="skel h-8 w-24" /><div className="skel h-4 w-16" /></div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
