import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Needed once in your app, before your own styles.
import 'rx-pdf-viewer/dist/index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
