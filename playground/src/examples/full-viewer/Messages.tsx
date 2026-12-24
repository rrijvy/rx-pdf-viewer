import { useRxPdf } from 'rx-pdf-viewer'

/** Says that the file is opening, or why it could not be opened. */
export const Status = () => {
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
export const PrintProgress = () => {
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
