// A narrow white panel for the student sign-in, sign-up and password pages.
export default function AuthCard({ title, intro, children }: { title: string; intro?: React.ReactNode; children: React.ReactNode }) {
  return (
    <main className="wrap pb-10 pt-4 md:pt-6">
      <div className="card mx-auto max-w-[480px] px-5 py-8 sm:px-8 sm:py-10">
        <h1 className="text-[28px] font-extrabold tracking-[-.02em] md:text-[32px]">{title}</h1>
        {intro && <div className="mb-6 mt-2 text-muted">{intro}</div>}
        {children}
      </div>
    </main>
  )
}
