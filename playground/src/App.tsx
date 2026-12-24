import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { ChangeEvent, MouseEvent } from 'react'
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { RxPdfViewer, useRxPdf } from 'rx-pdf-viewer'
import type { DocumentOptions, PagesMode } from 'rx-pdf-viewer'
import Menu from './Menu'
import {
  ChevronIcon,
  CoverIcon,
  DownloadIcon,
  FileIcon,
  FullScreenIcon,
  InfoIcon,
  MenuIcon,
  MoonIcon,
  MoreIcon,
  OutlineIcon,
  PagedIcon,
  PrintIcon,
  RotateIcon,
  ScrollIcon,
  SunIcon,
  ThumbnailsIcon,
  TwoPagesIcon,
} from './icons'

const SAMPLES = [
  ['document.pdf', 'Short document', '3 pages'],
  ['guide.pdf', 'Links and outline', '13 pages'],
  ['long.pdf', 'Long document', '300 pages'],
  ['mixed-sizes.pdf', 'Mixed page sizes', '6 pages'],
  ['rotated.pdf', 'Rotated pages', '4 pages'],
  ['chinese.pdf', 'Chinese text', '1 page'],
  ['scan.pdf', 'Scanned image', '1 page'],
  ['protected.pdf', 'Protected file', 'Password: open'],
  ['broken.pdf', 'Broken file', 'Shows the error'],
]

const documentOptions: DocumentOptions = {
  cMapUrl: '/pdfjs/cmaps/',
  standardFontDataUrl: '/pdfjs/standard_fonts/',
  wasmUrl: '/pdfjs/wasm/',
}

type OpenFile = { name: string; source: string | ArrayBuffer }

const sample = (name: string): OpenFile => ({ name, source: `/samples/${name}` })

const smallScreen = window.matchMedia('(max-width: 900px)')
const useSmallScreen = () =>
  useSyncExternalStore(
    (onChange) => {
      smallScreen.addEventListener('change', onChange)
      return () => smallScreen.removeEventListener('change', onChange)
    },
    () => smallScreen.matches,
  )

const Status = () => {
  const { isLoading, error, passwordRequest } = useRxPdf()
  if (error)
    return (
      <p className="status" role="alert">
        This file could not be opened. {error.message}
      </p>
    )
  return isLoading && !passwordRequest ? <p className="status">Opening the file…</p> : null
}

/** On a small screen the print button is inside the menu, so its progress shows here. */
const PrintProgress = () => {
  const { printProgress, cancelPrint } = useRxPdf()
  if (printProgress === undefined) return null
  return (
    <div className="notice">
      Preparing to print: {Math.floor(printProgress * 100)}%
      <button type="button" onClick={cancelPrint}>
        Cancel
      </button>
    </div>
  )
}

const PropertiesDialog = ({ onClose }: { onClose: () => void }) => {
  const dialogRef = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    // No clean-up: closing it here would report a close, and removing it closes it anyway.
    if (!dialogRef.current?.open) dialogRef.current?.showModal()
  }, [])

  return (
    <dialog className="properties" aria-labelledby="properties-title" ref={dialogRef} onClose={onClose}>
      <h2 id="properties-title">Document properties</h2>
      <RxPdfViewer.DocumentProperties />
      <form method="dialog">
        <button type="submit">Close</button>
      </form>
    </dialog>
  )
}

export default function App() {
  const [file, setFile] = useState(() => sample('document.pdf'))
  const [mode, setMode] = useState<PagesMode>('scroll')
  const [sidebarIn, setSidebarIn] = useState<Record<PagesMode, boolean>>({ scroll: false, paged: true })
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [light, setLight] = useState(false)
  const [sidebarTab, setSidebarTab] = useState<'thumbnails' | 'outline'>('thumbnails')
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

  const closeAfterPicking = (event: MouseEvent) => {
    if (small && (event.target as Element).closest('.rx-pdf-thumbnail, .rx-pdf-outline-link')) setDrawerOpen(false)
  }

  const openLocalFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0]
    event.target.value = ''
    if (picked) setFile({ name: picked.name, source: await picked.arrayBuffer() })
  }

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
      <RxPdfViewer.Frame className={light ? 'app app-light rx-pdf-light' : 'app'} shortcuts autoFocus>
        <header className="bar">
          <div className="bar-start">
            <button
              className="icon-button"
              type="button"
              title="Sidebar"
              aria-expanded={sidebarOpen}
              onClick={() => setSidebarOpen(!sidebarOpen)}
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
              <button type="button" title="Scroll view" aria-pressed={mode === 'scroll'} onClick={() => setMode('scroll')}>
                <ScrollIcon />
              </button>
              <button type="button" title="Paged view" aria-pressed={mode === 'paged'} onClick={() => setMode('paged')}>
                <PagedIcon />
              </button>
            </div>
          </div>

          <div className="bar-end">
            <Menu
              id="samples"
              className="menu-button"
              title="Sample files"
              label={
                <>
                  Samples
                  <ChevronIcon />
                </>
              }
            >
              {SAMPLES.map(([name, title, about]) => (
                <button
                  className="menu-item"
                  type="button"
                  key={name}
                  aria-current={file.source === sample(name).source}
                  onClick={() => setFile(sample(name))}
                >
                  <span className="menu-text">
                    {title}
                    <small>{about}</small>
                  </span>
                </button>
              ))}
            </Menu>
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
            <Menu id="more" className="icon-button" title="More" label={<MoreIcon />}>
              {small && (
                <>
                  <RxPdfViewer.DownloadButton className="menu-item">
                    <DownloadIcon />
                    Download
                  </RxPdfViewer.DownloadButton>
                  <RxPdfViewer.PrintButton className="menu-item">
                    <PrintIcon />
                    Print
                  </RxPdfViewer.PrintButton>
                  <RxPdfViewer.RotateButton className="menu-item" direction="left">
                    <RotateIcon />
                    Rotate left
                  </RxPdfViewer.RotateButton>
                </>
              )}
              <button className="menu-item" type="button" aria-pressed={twoPages} onClick={() => setTwoPages(!twoPages)}>
                <TwoPagesIcon />
                Two pages side by side
              </button>
              {twoPages && (
                <button className="menu-item" type="button" aria-pressed={coverPage} onClick={() => setCoverPage(!coverPage)}>
                  <CoverIcon />
                  First page on its own
                </button>
              )}
              <hr />
              <RxPdfViewer.FullScreenButton className="menu-item">
                <FullScreenIcon />
                Full screen
              </RxPdfViewer.FullScreenButton>
              <button className="menu-item" type="button" onClick={() => setLight(!light)}>
                {light ? <MoonIcon /> : <SunIcon />}
                {light ? 'Dark theme' : 'Light theme'}
              </button>
              <button className="menu-item" type="button" onClick={() => setPropertiesOpen(true)}>
                <InfoIcon />
                Document properties
              </button>
            </Menu>
          </div>
        </header>

        <main className="body">
          {sidebarOpen && (
            <>
              <div className="scrim" onClick={() => setDrawerOpen(false)} />
              <aside className="sidebar" aria-label="Sidebar" onClick={closeAfterPicking}>
                <div className="switch" role="group" aria-label="Sidebar shows">
                  <button
                    type="button"
                    title="Thumbnails"
                    aria-pressed={sidebarTab === 'thumbnails'}
                    onClick={() => setSidebarTab('thumbnails')}
                  >
                    <ThumbnailsIcon />
                  </button>
                  <button
                    type="button"
                    title="Outline"
                    aria-pressed={sidebarTab === 'outline'}
                    onClick={() => setSidebarTab('outline')}
                  >
                    <OutlineIcon />
                  </button>
                </div>
                {sidebarTab === 'thumbnails' ? <RxPdfViewer.Thumbnails /> : <RxPdfViewer.Outline />}
              </aside>
            </>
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
