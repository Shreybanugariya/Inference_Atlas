import { createBrowserRouter, createHashRouter } from 'react-router'
import { AppShell } from './components/layout/AppShell'
import { Glossary } from './pages/Glossary'
import { Home } from './pages/Home'
import { Journey } from './pages/Journey'
import { Lesson } from './pages/Lesson'
import { NotFound } from './pages/NotFound'
import { Review } from './pages/Review'
import { TrackPage } from './pages/Track'

const routes = [
  {
    element: <AppShell />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/journey', element: <Journey /> },
      { path: '/review', element: <Review /> },
      { path: '/glossary', element: <Glossary /> },
      { path: '/:track', element: <TrackPage /> },
      { path: '/:track/:slug', element: <Lesson /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]

// Hash routing is only for static previews that cannot rewrite unknown paths to index.html.
export const router = import.meta.env.VITE_HASH_ROUTER === '1' ? createHashRouter(routes) : createBrowserRouter(routes, { basename: import.meta.env.BASE_URL })
