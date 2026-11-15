import { NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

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

export default function BottomNav() {
  const { t } = useTranslation()

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-cw-outline-variant lg:hidden">
      <div className="flex items-center justify-around h-16 px-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center flex-1 py-1 transition-colors ${
                isActive
                  ? 'text-cw-primary font-bold'
                  : 'text-cw-on-surface-variant hover:text-cw-primary'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <div
                  className={`w-9 h-7 flex items-center justify-center rounded-full transition-all ${
                    isActive ? 'bg-cw-secondary-container text-cw-on-secondary-container' : ''
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                </div>
                <span className="text-[10px] tracking-tight mt-0.5 leading-none">
                  {t(item.labelKey)}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
