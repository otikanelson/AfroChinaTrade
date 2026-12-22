import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './theme.css'
import './styles.css'

// Hide broken images so the placeholder colour shows instead of a broken-image icon.
document.addEventListener('error', (e) => {
  const t = e.target as HTMLElement
  if (t?.tagName === 'IMG' && !t.classList.contains('broken')) {
    t.classList.add('broken')
    ;(t as HTMLImageElement).src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
  }
}, true)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
