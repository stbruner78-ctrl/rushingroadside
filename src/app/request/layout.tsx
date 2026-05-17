export default function RequestLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-blue-700 text-white py-4 px-6 shadow">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          <div>
            <h1 className="text-xl font-bold leading-tight">Rushing Roadside</h1>
            <p className="text-blue-200 text-xs">24/7 Roadside Assistance</p>
          </div>
        </div>
      </header>
      <main className="max-w-2xl mx-auto px-4 py-8">{children}</main>
      <footer className="text-center text-gray-400 text-sm py-8">
        &copy; {new Date().getFullYear()} Rushing Roadside Assistance. All rights reserved.
      </footer>
    </div>
  )
}
