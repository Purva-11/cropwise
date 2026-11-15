import { useTranslation } from 'react-i18next'
import { useOnlineStatus } from '../hooks/useOnlineStatus'

export default function OfflineIndicator() {
  const isOnline = useOnlineStatus()
  const { t } = useTranslation()

  return (
    <div className="fixed bottom-20 left-4 z-50 lg:bottom-4">
      <div
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full shadow text-label-md font-bold transition-all ${
          isOnline
            ? 'bg-green-100 text-green-800 border border-green-300'
            : 'bg-red-100 text-red-800 border border-red-300'
        }`}
      >
        <span
          className={`w-2 h-2 rounded-full ${isOnline ? 'bg-green-500' : 'bg-red-500'}`}
        />
        {isOnline ? t('common.online') : t('common.offline')}
      </div>
    </div>
  )
}
