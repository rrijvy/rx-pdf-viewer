import type { ReactNode } from 'react'
import { RxPdfViewer } from 'rx-pdf-viewer'
import type { PagesMode } from 'rx-pdf-viewer'
import type { OpenFile } from '../../samples'
import { MenuIcon } from '../icons'
import SamplesMenu from '../menus/SamplesMenu'
import OpenFileButton from './OpenFileButton'
import ViewSwitch from './ViewSwitch'
import './Toolbar.css'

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
        <ViewSwitch mode={mode} onMode={onMode} />
      </div>

      <div className="bar-end">
        <SamplesMenu source={file.source} onOpen={onOpen} />
        <OpenFileButton onOpen={onOpen} />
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
