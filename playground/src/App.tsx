import { useEffect, useState, type ChangeEvent } from 'react'
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import {
  NavigationControl,
  PdfPageViewer,
  PdfViewer,
  PdfViewerScroll,
  ZoomControl,
  useRxPdfViewer,
  type PdfViewerHookParams,
} from 'rx-pdf-viewer'
import 'rx-pdf-viewer/dist/index.css'

const views = {
  viewer: 'PdfViewer',
  scroll: 'PdfViewerScroll',
  custom: 'Custom layout (hook)',
}
type View = keyof typeof views

const SAMPLE = { name: 'sample.pdf', src: '/sample.pdf' }
const BROKEN = { name: 'broken.pdf', src: '/broken.pdf' }

function CustomLayout(props: PdfViewerHookParams) {
  const pdfViewerHook = useRxPdfViewer(props)
  return (
    <>
      <div className="toolbar">
        <ZoomControl pdfViewerHook={pdfViewerHook} />
        <button type="button" onClick={() => pdfViewerHook.pdfControls.JumpToPage(1)}>
          First page
        </button>
        <NavigationControl pdfViewerHook={pdfViewerHook} />
      </div>
      <PdfPageViewer pdfViewerHook={pdfViewerHook} />
    </>
  )
}

export default function App() {
  const [view, setView] = useState<View>('viewer')
  const [showToolbar, setShowToolbar] = useState(true)
  const [doc, setDoc] = useState(SAMPLE)
  const [error, setError] = useState<string>()

  // Free the previous picked file once another document replaces it.
  useEffect(() => {
    if (doc.src.startsWith('blob:')) return () => URL.revokeObjectURL(doc.src)
  }, [doc])

  const open = (next: typeof SAMPLE) => {
    setError(undefined)
    setDoc(next)
  }

  const pickFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) open({ name: file.name, src: URL.createObjectURL(file) })
    event.target.value = ''
  }

  const viewerProps = {
    workerSrc,
    documentSrc: doc.src,
    onError: (err: Error) => setError(`${err.name}: ${err.message}`),
  }

  return (
    <>
      <details className="playground-panel" open>
        <summary>Playground</summary>
        <p>Testing {import.meta.env.MODE === 'dist' ? 'the built package (dist/)' : 'live source (src/)'}</p>

        <fieldset>
          <legend>Component</legend>
          {(Object.keys(views) as View[]).map((key) => (
            <label key={key}>
              <input
                type="radio"
                name="view"
                checked={view === key}
                onChange={() => {
                  setError(undefined)
                  setView(key)
                }}
              />
              {views[key]}
            </label>
          ))}
        </fieldset>

        <fieldset>
          <legend>Document</legend>
          <button type="button" onClick={() => open(SAMPLE)}>Sample PDF</button>
          <button type="button" onClick={() => open(BROKEN)}>Broken PDF</button>
          <label className="playground-file">
            Your own PDF
            <input type="file" accept="application/pdf" onChange={pickFile} />
          </label>
          <p>Selected: {doc.name}</p>
        </fieldset>

        <fieldset disabled={view !== 'viewer'}>
          <legend>PdfViewer props</legend>
          <label>
            <input type="checkbox" checked={showToolbar} onChange={(e) => setShowToolbar(e.target.checked)} />
            showToolbar
          </label>
        </fieldset>

        {error && <p role="alert">onError: {error}</p>}
      </details>

      <main>
        {view === 'viewer' && <PdfViewer {...viewerProps} documentName={doc.name} showToolbar={showToolbar} />}
        {view === 'scroll' && <PdfViewerScroll {...viewerProps} />}
        {view === 'custom' && <CustomLayout {...viewerProps} />}
      </main>
    </>
  )
}
