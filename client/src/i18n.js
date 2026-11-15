import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './locales/en.json'
import hi from './locales/hi.json'
import mr from './locales/mr.json'

const savedLanguage = typeof window !== 'undefined'
  ? window.localStorage.getItem('cropwise_language')
  : null

i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      hi: { translation: hi },
      mr: { translation: mr },
    },
    lng: ['en', 'hi', 'mr'].includes(savedLanguage) ? savedLanguage : 'en',
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
  })

i18n.on('languageChanged', (language) => {
  if (typeof window !== 'undefined' && ['en', 'hi', 'mr'].includes(language)) {
    window.localStorage.setItem('cropwise_language', language)
  }
})

export default i18n
