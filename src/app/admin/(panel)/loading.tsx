// Admin content skeleton (the sidebar or tab bar from the layout stays in place)
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="flex items-center justify-between"><div className="skel h-8 w-44" /><div className="skel h-11 w-36 rounded-[10px]" /></div>
      <div className="mb-7 mt-5 grid grid-cols-2 gap-3 md:gap-4 md:[grid-template-columns:repeat(auto-fit,minmax(190px,1fr))]">
        {[0, 1, 2, 3].map((i) => <div key={i} className="rounded-2xl border border-line bg-white p-4 shadow-soft md:p-5"><div className="skel h-8 w-12" /><div className="skel mt-3 h-3 w-[70%]" /></div>)}
      </div>
      <div className="skel mb-3 h-5 w-48" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="mb-3 rounded-2xl border border-line bg-white p-4 shadow-soft xl:flex xl:items-center xl:gap-6 xl:p-5">
          <div className="xl:flex-1"><div className="skel h-4 w-[60%]" /><div className="skel mt-2 h-3 w-[35%]" /></div>
          <div className="skel mt-3 h-4 w-32 xl:mt-0" /><div className="skel mt-3 h-11 w-full rounded-[10px] xl:mt-0 xl:h-8 xl:w-40" />
        </div>
      ))}
    </div>
  )
}
