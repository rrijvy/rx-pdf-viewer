import type { MouseEvent } from 'react'
import { RxPdfViewer } from 'rx-pdf-viewer'
import SidebarTabs from './SidebarTabs'
import type { SidebarTab } from './SidebarTabs'
import './Sidebar.css'

type SidebarProps = {
  tab: SidebarTab
  onTab: (tab: SidebarTab) => void
  /** After a click beside it, or on a page or a chapter. Only called on a small screen, where it covers the page. */
  onClose: () => void
  small: boolean
}

export default function Sidebar({ tab, onTab, onClose, small }: SidebarProps) {
  const closeAfterPicking = (event: MouseEvent) => {
    if (small && (event.target as Element).closest('.rx-pdf-thumbnail, .rx-pdf-outline-link')) onClose()
  }

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <aside className="sidebar" aria-label="Sidebar" onClick={closeAfterPicking}>
        <SidebarTabs tab={tab} onTab={onTab} />
        {tab === 'thumbnails' ? <RxPdfViewer.Thumbnails /> : <RxPdfViewer.Outline />}
      </aside>
    </>
  )
}
