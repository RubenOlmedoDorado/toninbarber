import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { inject } from '@vercel/analytics'
import { registerSW } from 'virtual:pwa-register'

inject()

if ('serviceWorker' in navigator) {
  let refreshing = false
  let hasController = Boolean(navigator.serviceWorker.controller)

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hasController) {
      hasController = true
      return
    }
    if (refreshing) return
    refreshing = true
    window.location.reload()
  })
}

registerSW({
  immediate: true,
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return

    const checkForUpdate = () => {
      if (navigator.onLine) {
        registration.update().catch(() => {})
      }
    }

    // Comprobar actualizaciones al arrancar y cada vez que la PWA vuelve a primer plano (iOS/Android)
    checkForUpdate()

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        checkForUpdate()
      }
    })
    window.addEventListener('focus', checkForUpdate)
    window.addEventListener('pageshow', checkForUpdate)

    // Comprobación periódica cada 5 minutos si la app queda abierta
    setInterval(checkForUpdate, 5 * 60 * 1000)
  },
})

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
