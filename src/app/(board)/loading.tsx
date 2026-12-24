// Board skeleton. It lives in the (board) group so only / streams it; other pages keep real 404 status codes.
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading opportunities">
      <section className="wrap pt-4 md:pt-6">
        <div className="card px-5 pb-24 pt-10 sm:px-8 md:px-12 md:pt-20">
          <div className="skel h-14 w-[85%] max-w-[640px]" />
          <div className="skel mt-7 h-4 w-[90%] max-w-[480px]" />
          <div className="skel mt-8 h-11 w-52" />
        </div>
      </section>
      <main className="wrap mt-4 md:mt-6"><div className="card px-5 pb-6 pt-10 sm:px-8 md:px-12">
        <div className="skel h-10 w-48" />
        {[0, 1, 2].map((i) => <div key={i} className="border-b border-line py-7"><div className="skel h-6 w-[60%]" /><div className="skel mt-2 h-4 w-[40%]" /></div>)}
      </div></main>
    </div>
  )
}
