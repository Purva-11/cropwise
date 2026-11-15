import { NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useLocationContext } from '../context/LocationContext'

const navItems = [
  { to: '/dashboard', labelKey: 'nav.home', icon: 'home' },
  { to: '/weekly-plan', labelKey: 'nav.plan', icon: 'calendar_today' },
  { to: '/rotations', labelKey: 'nav.rotations', icon: 'autorenew' },
  { to: '/leaf-check', labelKey: 'nav.leaf', icon: 'nature' },
  { to: '/chat', labelKey: 'nav.chat', icon: 'chat' },
  { to: '/sensor', labelKey: 'nav.sensor', icon: 'sensors' },
  { to: '/field-log', labelKey: 'nav.log', icon: 'assignment' },
  { to: '/nasa-data', labelKey: 'nav.nasa', icon: 'satellite_alt' },
]

export default function Sidebar() {
  const { t } = useTranslation()
  const { location } = useLocationContext()

  const displayName = location.isDemo
    ? 'Plot 4B (Demo Farm)'
    : location.name.split(',')[0]

  const displaySubtitle = location.isDemo
    ? 'Baramati, Maharashtra'
    : `${location.lat.toFixed(3)}° N, ${location.lon.toFixed(3)}° E`

  return (
    <aside className="hidden lg:flex fixed top-0 left-0 bottom-0 w-64 bg-cw-surface-container-low border-r border-cw-outline-variant flex-col z-50">
      {/* Brand Header */}
      <div className="h-20 flex items-center gap-3 px-6 border-b border-cw-outline-variant">
        <div className="w-10 h-10 rounded-xl bg-cw-primary flex items-center justify-center text-white shadow-sm flex-shrink-0">
          <span className="material-symbols-outlined text-2xl">grass</span>
        </div>
        <div>
          <span className="text-label-sm text-cw-on-surface-variant uppercase tracking-wider block font-bold">
            Satellite DSS
          </span>
          <h1 className="text-headline-sm font-extrabold text-cw-primary tracking-tight">
            CropWise
          </h1>
        </div>
      </div>

      {/* Nav List */}
      <div className="flex-1 py-6 px-4 space-y-1.5 overflow-y-auto">
        <div className="px-3 pb-2 text-[11px] font-bold text-cw-on-surface-variant uppercase tracking-wider">
          {t('nav.modules')}
        </div>
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl transition-all font-semibold text-body-sm ${
                isActive
                  ? 'bg-cw-primary text-white shadow-sm'
                  : 'text-cw-on-surface hover:bg-cw-surface-container-high'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`material-symbols-outlined text-[22px] ${
                    isActive ? 'text-cw-primary-fixed' : 'text-cw-secondary'
                  }`}
                >
                  {item.icon}
                </span>
                <span>{t(item.labelKey)}</span>
              </>
            )}
          </NavLink>
        ))}

        <div className="pt-6 px-3 pb-2 text-[11px] font-bold text-cw-on-surface-variant uppercase tracking-wider">
          {t('nav.farmSetup')}
        </div>
        <NavLink
          to="/onboarding"
          className={({ isActive }) =>
            `flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl transition-all font-semibold text-body-sm ${
              isActive
                ? 'bg-cw-primary text-white shadow-sm'
                : 'text-cw-on-surface hover:bg-cw-surface-container-high'
            }`
          }
        >
          <span className="material-symbols-outlined text-[22px] text-cw-secondary">
            tune
          </span>
          <span>Field Setup & Onboarding</span>
        </NavLink>
      </div>

      {/* Farm Card Footer with Dynamic Field Name */}
      <div className="p-4 border-t border-cw-outline-variant bg-cw-surface-container">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-cw-primary-container text-cw-primary-fixed flex items-center justify-center font-bold text-xs">
            {location.isDemo ? 'BW' : 'FD'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-body-sm font-bold text-cw-on-surface truncate" title={displayName}>
              {displayName}
            </p>
            <p className="text-[11px] text-cw-on-surface-variant truncate" title={displaySubtitle}>
              {displaySubtitle}
            </p>
          </div>
        </div>
      </div>
    </aside>
  )
}
