import { useRxPdf } from 'rx-pdf-viewer'

/** Your own zoom control. `useRxPdf` works in any component inside `RxPdfViewer`. */
export default function MyZoom() {
  const { scale, setScale, resetScale, zoomIn, zoomOut, canZoomIn, canZoomOut } = useRxPdf()
  const percent = `${Math.round(scale * 100)}%`

  return (
    <div className="custom-group" role="group" aria-label="Zoom">
      <button className="custom-button" type="button" aria-label="Zoom out" disabled={!canZoomOut} onClick={zoomOut}>
        −
      </button>
      {/* The slider holds the power of 2, so that each part of it zooms equally fast. The zoom is
          rounded to whole percents. */}
      <input
        className="custom-slider"
        type="range"
        aria-label="Zoom"
        aria-valuetext={percent}
        min={Math.log2(0.25)}
        max={Math.log2(5)}
        step="any"
        value={Math.log2(scale)}
        onChange={(event) => setScale(Math.round(2 ** Number(event.target.value) * 100) / 100)}
      />
      <button className="custom-button" type="button" aria-label="Zoom in" disabled={!canZoomIn} onClick={zoomIn}>
        +
      </button>
      <button className="custom-button custom-percent" type="button" title="Back to 100%" onClick={resetScale}>
        {percent}
      </button>
    </div>
  )
}
