import { Link } from 'react-router'

export function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-6 py-24 text-center">
      <p className="font-mono text-sm text-slate-500">404</p>
      <h1 className="mt-2 text-2xl font-semibold text-slate-100">This page is not on the map</h1>
      <Link to="/" className="mt-6 inline-block text-sky-300 hover:underline">
        Back to today
      </Link>
    </div>
  )
}
