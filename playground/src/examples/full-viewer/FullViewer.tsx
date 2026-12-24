import { useState } from 'react'
import { RxPdfViewer } from 'rx-pdf-viewer'
import type { PagesMode } from 'rx-pdf-viewer'
import { documentOptions, workerSrc } from '../../pdfSetup'
// First, so that the parts can build on it.
import './FullViewer.css'
import MoreMenu from './components/menus/MoreMenu'
import Notice from './components/messages/Notice'
import PrintProgress from './components/messages/PrintProgress'
import Status from './components/messages/Status'
import PropertiesDialog from './components/properties/PropertiesDialog'
import Sidebar from './components/sidebar/Sidebar'
import type { SidebarTab } from './components/sidebar/SidebarTabs'
import Toolbar from './components/toolbar/Toolbar'
import { useSidebar } from './hooks/useSidebar'
import { useSmallScreen } from './hooks/useSmallScreen'
import { sample } from './samples'

/** Inside another page, such as the documentation, the viewer should not take the focus from it. */
const inFrame = window.self !== window.top

/** Every feature, arranged like Chrome's PDF viewer. */
export default function FullViewer() {
  const [file, setFile] = useState(() => sample('document.pdf'))
  const [mode, setMode] = useState<PagesMode>('scroll')
  const [light, setLight] = useState(false)
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('thumbnails')
  const [twoPages, setTwoPages] = useState(false)
  const [coverPage, setCoverPage] = useState(false)
  const [propertiesOpen, setPropertiesOpen] = useState(false)
  const [notice, setNotice] = useState('')

  const small = useSmallScreen()
  const sidebar = useSidebar(mode, small)

  return (
    <RxPdfViewer
      workerSrc={workerSrc}
      documentSrc={file.source}
      documentOptions={documentOptions}
      fileName={file.name}
      onError={(error, during) => {
        if (during !== 'load') setNotice(`The file could not be ${during === 'print' ? 'printed' : 'saved'}. ${error.message}`)
      }}
      initialScale={small ? 'width' : 1}
      onPageError={(error, page) => console.error(`Page ${page} could not be drawn`, error)}
    >
      <RxPdfViewer.Frame className={light ? 'viewer viewer-light rx-pdf-light' : 'viewer'} shortcuts autoFocus={!inFrame}>
        <Toolbar
          small={small}
          file={file}
          onOpen={setFile}
          mode={mode}
          onMode={setMode}
          sidebarOpen={sidebar.isOpen}
          onSidebar={sidebar.setOpen}
        >
          <MoreMenu
            small={small}
            twoPages={twoPages}
            onTwoPages={setTwoPages}
            coverPage={coverPage}
            onCoverPage={setCoverPage}
            light={light}
            onLight={setLight}
            onProperties={() => setPropertiesOpen(true)}
          />
        </Toolbar>

        <main className="body">
          {sidebar.isOpen && (
            <Sidebar tab={sidebarTab} onTab={setSidebarTab} onClose={() => sidebar.setOpen(false)} small={small} />
          )}
          <section className="stage">
            <RxPdfViewer.SearchBar />
            <RxPdfViewer.Pages mode={mode} twoPages={twoPages} coverPage={coverPage} />
            <Status />
            <RxPdfViewer.PasswordForm />
            {small && <PrintProgress />}
            {notice && (
              <Notice role="alert" action="Close" onAction={() => setNotice('')}>
                {notice}
              </Notice>
            )}
          </section>
        </main>
        {propertiesOpen && <PropertiesDialog onClose={() => setPropertiesOpen(false)} />}
      </RxPdfViewer.Frame>
    </RxPdfViewer>
  )
}
