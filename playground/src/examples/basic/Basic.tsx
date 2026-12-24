import { RxPdfViewer } from 'rx-pdf-viewer'
import { workerSrc } from '../../pdfSetup'

/** The ready-made parts, as they come. `Pages` fills the element around it, so that needs a height. */
export default function Basic() {
  return (
    <RxPdfViewer workerSrc={workerSrc} documentSrc="samples/document.pdf" initialScale="page">
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        <RxPdfViewer.Toolbar />
        <div style={{ flex: 1, minHeight: 0 }}>
          <RxPdfViewer.Pages />
        </div>
      </div>
    </RxPdfViewer>
  )
}
