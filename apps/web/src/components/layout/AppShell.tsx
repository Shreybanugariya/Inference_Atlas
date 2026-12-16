import { useEffect, useState } from 'react'
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { SearchModal } from '@/components/ui/SearchModal'
import { Wordmark } from '@/components/ui/Logo'
import { Sidebar } from './Sidebar'

export function AppShell() {
  const [open, setOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const { pathname } = useLocation()
  const [lastPath, setLastPath] = useState(pathname)
  if (pathname !== lastPath) {
    // Close the mobile drawer on navigation.
    setLastPath(pathname)
    setOpen(false)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName))
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((s) => !s)
      } else if (e.key === '/' && !typing) {
        e.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-slate-800/80 bg-page/90 px-4 backdrop-blur lg:hidden">
        <button type="button" onClick={() => setOpen((o) => !o)} aria-label="Toggle navigation" aria-expanded={open} className="rounded-md border border-slate-700 px-2 py-1 text-slate-200">
          &#9776;
        </button>
        <Link to="/">
          <Wordmark />
        </Link>
        <button type="button" onClick={() => setSearchOpen(true)} aria-label="Search" className="ml-auto rounded-md border border-slate-700 px-2.5 py-1 text-sm text-slate-300">
          Search
        </button>
      </header>
      <div className="flex">
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-72 shrink-0 overflow-y-auto border-r border-slate-800/80 bg-side transition-transform lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 ${
            open ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <Sidebar onSearch={() => setSearchOpen(true)} />
        </aside>
        {open && <button type="button" aria-label="Close navigation" className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setOpen(false)} />}
        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      <ScrollRestoration />
    </div>
  )
}
