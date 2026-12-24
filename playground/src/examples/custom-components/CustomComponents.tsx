import { RxPdfViewer } from 'rx-pdf-viewer'
import { workerSrc } from '../../pdfSetup'
import MyPager from './components/MyPager'
import MyZoom from './components/MyZoom'
import './CustomComponents.css'

/** Your own components, next to a ready-made button with your own look. */
export default function CustomComponents() {
  return (
    <RxPdfViewer workerSrc={workerSrc} documentSrc="/samples/guide.pdf" initialScale="page">
      {/* The class also sets the viewer's colours, through its CSS variables. */}
      <div className="custom rx-pdf-light">
        <div className="custom-pages">
          <RxPdfViewer.Pages />
        </div>

        <div className="custom-toolbar">
          <MyPager />
          <MyZoom />
          {/* A ready-made button. `className` replaces its style, and the children replace its icon. */}
          <RxPdfViewer.RotateButton className="custom-button" title="Turn the pages">
            Rotate
          </RxPdfViewer.RotateButton>
        </div>
      </div>
    </RxPdfViewer>
  )
}
