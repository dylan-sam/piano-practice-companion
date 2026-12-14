import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/ibm-plex-sans'
import '@fontsource/ibm-plex-mono/500.css'
import './index.css'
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
