import { useTranslation } from 'react-i18next'

export default function Disclaimer() {
  const { t } = useTranslation()
  return (
    <div className="px-4 py-4 mt-6 border-t border-cw-outline-variant">
      <p className="text-body-sm text-cw-on-surface-variant text-center italic">
        {t('disclaimer')}
      </p>
    </div>
  )
}
