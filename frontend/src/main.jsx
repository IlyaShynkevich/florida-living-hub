import { StrictMode } from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import '@fontsource-variable/inter'
import '@fontsource-variable/fraunces/opsz.css'
import './styles/global.css'
import { fetchLiveBeaches } from './data/beachStore'

// Pages that show beaches start loading them right now, before React has
// even drawn the page. The page picks up the same request when it mounts.
if (/^\/(beach-finder\/?|compare\/?)?$/.test(window.location.pathname)) {
  fetchLiveBeaches().catch(() => {})
}

// iOS Safari only applies :active styles while a touch is down if the document
// has a touchstart listener. Without this, every :active rule in the app is
// dead on iPhone/iPad – the tap feedback simply never appears. The handler is
// intentionally empty; registering it is the entire point. Passive so it can
// never delay scrolling.
document.addEventListener('touchstart', () => {}, { passive: true })

ReactDOM.createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
)
