import { useEffect, useState } from 'react'
import { RxPdfViewer } from 'rx-pdf-viewer'
import type { PagesMode } from 'rx-pdf-viewer'
import { documentOptions, workerSrc } from '../../pdfSetup'
import { PrintProgress, Status } from './Messages'
import MoreMenu from './MoreMenu'
import PropertiesDialog from './PropertiesDialog'
import Sidebar from './Sidebar'
import type { SidebarTab } from './Sidebar'
import Toolbar from './Toolbar'
import { sample } from './samples'
import { useSmallScreen } from './useSmallScreen'
import './FullViewer.css'

/** Every feature, arranged like Chrome's PDF viewer. */
export default function FullViewer() {
  const [file, setFile] = useState(() => sample('document.pdf'))
  const [mode, setMode] = useState<PagesMode>('scroll')
  const [sidebarIn, setSidebarIn] = useState<Record<PagesMode, boolean>>({ scroll: false, paged: true })
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [light, setLight] = useState(false)
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('thumbnails')
  const [twoPages, setTwoPages] = useState(false)
  const [coverPage, setCoverPage] = useState(false)
  const [propertiesOpen, setPropertiesOpen] = useState(false)
  const [notice, setNotice] = useState('')

  // On a small screen the sidebar lies over the page, so it always starts closed.
  const small = useSmallScreen()
  const sidebarOpen = small ? drawerOpen : sidebarIn[mode]
  const setSidebarOpen = (open: boolean) => (small ? setDrawerOpen(open) : setSidebarIn({ ...sidebarIn, [mode]: open }))

  useEffect(() => {
    if (!small || !drawerOpen) return
    const onKeyDown = (event: KeyboardEvent) => event.key === 'Escape' && setDrawerOpen(false)
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [small, drawerOpen])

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
      <RxPdfViewer.Frame className={light ? 'viewer viewer-light rx-pdf-light' : 'viewer'} shortcuts autoFocus>
        <Toolbar
          small={small}
          file={file}
          onOpen={setFile}
          mode={mode}
          onMode={setMode}
          sidebarOpen={sidebarOpen}
          onSidebar={setSidebarOpen}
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
          {sidebarOpen && (
            <Sidebar tab={sidebarTab} onTab={setSidebarTab} onClose={() => setDrawerOpen(false)} small={small} />
          )}
          <section className="stage">
            <RxPdfViewer.SearchBar />
            <RxPdfViewer.Pages mode={mode} twoPages={twoPages} coverPage={coverPage} />
            <Status />
            <RxPdfViewer.PasswordForm />
            {small && <PrintProgress />}
            {notice && (
              <div className="notice" role="alert">
                {notice}
                <button type="button" onClick={() => setNotice('')}>
                  Close
                </button>
              </div>
            )}
          </section>
        </main>
        {propertiesOpen && <PropertiesDialog onClose={() => setPropertiesOpen(false)} />}
      </RxPdfViewer.Frame>
    </RxPdfViewer>
  )
}
