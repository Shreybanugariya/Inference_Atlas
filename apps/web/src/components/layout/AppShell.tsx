import { useState } from 'react'
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { Sidebar } from './Sidebar'

export function AppShell() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const [lastPath, setLastPath] = useState(pathname)
  if (pathname !== lastPath) {
    // Close the mobile drawer on navigation.
    setLastPath(pathname)
    setOpen(false)
  }
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-slate-800/80 bg-[#070a13]/90 px-4 backdrop-blur lg:hidden">
        <button type="button" onClick={() => setOpen((o) => !o)} aria-label="Toggle navigation" aria-expanded={open} className="rounded-md border border-slate-700 px-2 py-1 text-slate-200">
          &#9776;
        </button>
        <Link to="/" className="font-semibold text-slate-100">
          Inference Atlas
        </Link>
      </header>
      <div className="flex">
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-72 shrink-0 overflow-y-auto border-r border-slate-800/80 bg-[#090d18] transition-transform lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 ${
            open ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <Sidebar />
        </aside>
        {open && <button type="button" aria-label="Close navigation" className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setOpen(false)} />}
        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
      <ScrollRestoration />
    </div>
  )
}
