import { Outlet, useLocation } from 'react-router-dom'
import Header from './Header'
import BottomNav from './BottomNav'
import Sidebar from './Sidebar'
import OfflineIndicator from './OfflineIndicator'
import { useTranslation } from 'react-i18next'

const pageTitleKeys = {
  '/dashboard': 'dashboard',
  '/weekly-plan': 'weeklyPlan',
  '/rotations': 'rotations',
  '/leaf-check': 'leafCheck',
  '/chat': 'chat',
  '/sensor': 'sensor',
  '/field-log': 'fieldLog',
  '/onboarding': 'onboarding',
  '/nasa-data': 'nasa',
}

export default function Layout() {
  const location = useLocation()
  const { t } = useTranslation()
  const isOnboarding = location.pathname === '/onboarding'
  const titleKey = pageTitleKeys[location.pathname]
  const title = titleKey
    ? t(titleKey === 'nasa' ? 'nasa.title' : `pageTitles.${titleKey}`)
    : 'CropWise'

  return (
    <div className="min-h-screen bg-cw-background text-cw-on-surface">
      {/* Sidebar for Desktop */}
      {!isOnboarding && <Sidebar />}

      {/* Header */}
      {!isOnboarding && <Header title={title} />}

      {/* Main Content Area */}
      <main
        className={`w-full transition-all ${
          isOnboarding
            ? 'min-h-screen'
            : 'pt-20 pb-20 lg:pb-10 lg:ml-64 lg:w-[calc(100%-16rem)]'
        }`}
      >
        <aside
          role="note"
          className="mx-4 mb-4 rounded-md border border-amber-400 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-950"
        >
          Demo data only: CropWise has no authentication or farm-level data isolation. Do not enter
          real or sensitive farm records.
        </aside>
        <Outlet />
      </main>

      {/* Bottom Nav for Mobile */}
      {!isOnboarding && <BottomNav />}

      {/* Offline Status Float */}
      <OfflineIndicator />
    </div>
  )
}
