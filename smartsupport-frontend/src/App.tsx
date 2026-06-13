import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import LandingPage from './pages/LandingPage'
import DashboardPage from './pages/DashboardPage'
import AnalyticsPage from './pages/AnalyticsPage'

type Page = 'landing' | 'dashboard' | 'analytics'

export default function App() {
  const [page, setPage] = useState<Page>('landing')

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={page}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
      >
        {page === 'landing' && <LandingPage onNavigate={p => setPage(p as Page)} />}
        {page === 'dashboard' && <DashboardPage onNavigate={p => setPage(p as Page)} />}
        {page === 'analytics' && <AnalyticsPage onNavigate={p => setPage(p as Page)} />}
      </motion.div>
    </AnimatePresence>
  )
}
