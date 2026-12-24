import { useRxPdf } from 'rx-pdf-viewer'
import Notice from './Notice'

/** On a small screen the print button is inside the menu, so its progress shows here. */
export default function PrintProgress() {
  const { printProgress, cancelPrint } = useRxPdf()
  if (printProgress === undefined) return null
  return (
    <Notice action="Cancel" onAction={cancelPrint}>
      Preparing to print: {Math.floor(printProgress * 100)}%
    </Notice>
  )
}
