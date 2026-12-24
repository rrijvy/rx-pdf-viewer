import { useSyncExternalStore } from 'react'

/** The part of the address after the `#`. */
export const useHash = () =>
  useSyncExternalStore(
    (onChange) => {
      window.addEventListener('hashchange', onChange)
      return () => window.removeEventListener('hashchange', onChange)
    },
    () => window.location.hash.slice(1),
  )
