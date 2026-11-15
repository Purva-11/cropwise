import { useTranslation } from 'react-i18next'
import i18n from '../i18n'

export default function Header({ title }) {
  const { t } = useTranslation()

  const langs = [
    { code: 'en', label: 'EN' },
    { code: 'hi', label: 'हिं' },
    { code: 'mr', label: 'म' },
  ]

  const changeLang = (code) => {
    i18n.changeLanguage(code)
  }

  return (
    <header className="fixed top-0 left-0 right-0 z-40 h-20 flex items-center px-4 lg:pl-64 lg:pr-8"
      style={{ backdropFilter: 'blur(12px)', backgroundColor: 'rgba(239,253,239,0.85)', borderBottom: '1px solid #c1c8c2' }}
    >
      {/* Logo + Title */}
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-cw-primary flex items-center justify-center flex-shrink-0">
          <span className="material-symbols-outlined text-white text-sm">grass</span>
        </div>
        <div className="min-w-0">
          <span className="text-label-sm text-cw-on-surface-variant uppercase tracking-widest block">
            {t('header.appName')}
          </span>
          {title && (
            <span className="text-headline-sm text-cw-on-surface truncate block leading-tight">
              {title}
            </span>
          )}
        </div>
      </div>

      {/* NASA badge */}
      <div className="hidden sm:flex items-center gap-1 bg-blue-50 border border-blue-200 text-blue-700 text-label-sm px-2 py-1 rounded-full mr-2">
        <span className="material-symbols-outlined text-xs">satellite_alt</span>
        {t('header.nasaBadge')}
      </div>

      {/* Language switcher */}
      <div className="flex items-center gap-1 bg-cw-surface-container rounded-full p-0.5">
        {langs.map((lang) => (
          <button
            key={lang.code}
            onClick={() => changeLang(lang.code)}
            className={`text-label-md px-2.5 py-1 rounded-full transition-all ${
              i18n.resolvedLanguage === lang.code
                ? 'bg-cw-primary text-white'
                : 'text-cw-on-surface-variant hover:bg-cw-surface-container-high'
            }`}
          >
            {lang.label}
          </button>
        ))}
      </div>

      {/* Avatar */}
      <div className="ml-3 w-9 h-9 rounded-full bg-cw-secondary flex items-center justify-center flex-shrink-0">
        <span className="material-symbols-outlined text-white text-base">person</span>
      </div>
    </header>
  )
}
