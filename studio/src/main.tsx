import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/ibm-plex-sans'
import '@fontsource/ibm-plex-mono/500.css'
// The themes' fonts (ui/theme.ts): a browser downloads only those of the theme shown
import '@fontsource/bebas-neue/400.css'
import '@fontsource/oswald/400.css'
import '@fontsource/oswald/500.css'
import '@fontsource/caveat/700.css'
import '@fontsource/nunito/400.css'
import '@fontsource/nunito/700.css'
import '@fontsource/fredoka/400.css'
import '@fontsource/fredoka/600.css'
import '@fontsource/fredoka/700.css'
import './index.css'
import './themes.css'
import Root from './Root.tsx'
import { installBackHandler } from './ui/backButton'
import { applyTheme, storedTheme } from './ui/theme'
import { findSavedStyles } from './library/myStyles'

// Every screen's band plays the styles saved from the Pattern Creator
findSavedStyles()

// The Android back button closes menus, then goes back to the main menu (see ui/backButton.ts)
installBackHandler()

// The colour theme chosen on this device (Dark mode by default), before anything is drawn
applyTheme(storedTheme())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
