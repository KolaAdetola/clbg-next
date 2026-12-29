'use client'

// Shown inside the normal page frame when a page fails, for example on a dropped connection.
export default function PageError() {
  return (
    <main>
      <section className="wrap pt-4 md:pt-6">
        <div role="alert" className="card px-5 py-20 text-center md:py-28"><div className="mx-auto max-w-[640px]">
          <h1 className="mx-auto max-w-[16ch] [font-size:clamp(32px,5.5vw,48px)] font-extrabold">This page did not load.</h1>
          <p className="mx-auto mt-4 max-w-[44ch] text-[16.5px] text-[#596277]">Check your connection and try again. If it keeps happening, message a Collective Labs exec.</p>
          <div className="mt-8 flex justify-center">
            <button type="button" className="btn btn-lg sm:w-auto" onClick={() => window.location.reload()}>Try again</button>
          </div>
        </div></div>
      </section>
    </main>
  )
}
