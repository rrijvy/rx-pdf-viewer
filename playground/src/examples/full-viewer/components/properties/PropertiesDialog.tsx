import { useEffect, useRef } from 'react'
import { RxPdfViewer } from 'rx-pdf-viewer'
import './PropertiesDialog.css'

export default function PropertiesDialog({ onClose }: { onClose: () => void }) {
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
