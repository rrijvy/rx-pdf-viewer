import { useSyncExternalStore } from 'react'

/** The same width as in FullViewer.css. */
const smallScreen = window.matchMedia('(max-width: 900px)')

export const useSmallScreen = () =>
  useSyncExternalStore(
    (onChange) => {
      smallScreen.addEventListener('change', onChange)
      return () => smallScreen.removeEventListener('change', onChange)
    },
    () => smallScreen.matches,
  )
