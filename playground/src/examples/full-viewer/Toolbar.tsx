import type { ChangeEvent, ReactNode } from 'react'
import { RxPdfViewer } from 'rx-pdf-viewer'
import type { PagesMode } from 'rx-pdf-viewer'
import SamplesMenu from './SamplesMenu'
import { FileIcon, MenuIcon, PagedIcon, ScrollIcon } from './icons'
import type { OpenFile } from './samples'

type ToolbarProps = {
  small: boolean
  file: OpenFile
  onOpen: (file: OpenFile) => void
  mode: PagesMode
  onMode: (mode: PagesMode) => void
  sidebarOpen: boolean
  onSidebar: (open: boolean) => void
  /** Goes at the end of the bar. */
  children?: ReactNode
}

export default function Toolbar(props: ToolbarProps) {
  const { small, file, onOpen, mode, onMode, sidebarOpen, onSidebar, children } = props

  const openLocalFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0]
    event.target.value = ''
    if (picked) onOpen({ name: picked.name, source: await picked.arrayBuffer() })
  }

  return (
    <header className="bar">
      <div className="bar-start">
        <button
          className="icon-button"
          type="button"
          title="Sidebar"
          aria-expanded={sidebarOpen}
          onClick={() => onSidebar(!sidebarOpen)}
        >
          <MenuIcon />
        </button>
        <span className="file-name" title={file.name}>
          {file.name}
        </span>
      </div>

      <div className="bar-middle">
        <RxPdfViewer.PageInput />
        <span>/</span>
        <RxPdfViewer.PageCount />
        <span className="divider" />
        <RxPdfViewer.ZoomControls />
        <RxPdfViewer.FitButton className="icon-button" />
        {!small && <RxPdfViewer.RotateButton className="icon-button" direction="left" />}
        <span className="divider" />
        <div className="switch" role="group" aria-label="View">
          <button type="button" title="Scroll view" aria-pressed={mode === 'scroll'} onClick={() => onMode('scroll')}>
            <ScrollIcon />
          </button>
          <button type="button" title="Paged view" aria-pressed={mode === 'paged'} onClick={() => onMode('paged')}>
            <PagedIcon />
          </button>
        </div>
      </div>

      <div className="bar-end">
        <SamplesMenu source={file.source} onOpen={onOpen} />
        <label className="icon-button" title="Open a file">
          <FileIcon />
          <input type="file" accept="application/pdf" aria-label="Open a file" onChange={openLocalFile} />
        </label>
        <RxPdfViewer.SearchButton className="icon-button" />
        {!small && (
          <>
            <RxPdfViewer.DownloadButton className="icon-button" />
            <RxPdfViewer.PrintButton className="icon-button" />
          </>
        )}
        {children}
      </div>
    </header>
  )
}
