import { useEffect, useState } from 'react'
import type { PagesMode } from 'rx-pdf-viewer'

/** Remembers for each view whether the sidebar is open. On a small screen it lies over the page, so it starts closed. */
export const useSidebar = (mode: PagesMode, small: boolean) => {
  const [openIn, setOpenIn] = useState<Record<PagesMode, boolean>>({ scroll: false, paged: true })
  const [drawerOpen, setDrawerOpen] = useState(false)

  useEffect(() => {
    if (!small || !drawerOpen) return
    const onKeyDown = (event: KeyboardEvent) => event.key === 'Escape' && setDrawerOpen(false)
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [small, drawerOpen])

  return {
    isOpen: small ? drawerOpen : openIn[mode],
    setOpen: (open: boolean) => (small ? setDrawerOpen(open) : setOpenIn({ ...openIn, [mode]: open })),
  }
}
