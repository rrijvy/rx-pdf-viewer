import { useRxPdf } from 'rx-pdf-viewer'
import './messages.css'

/** Says that the file is opening, or why it could not be opened. */
export default function Status() {
  const { isLoading, error, passwordRequest } = useRxPdf()
  if (error)
    return (
      <p className="status" role="alert">
        This file could not be opened. {error.message}
      </p>
    )
  return isLoading && !passwordRequest ? <p className="status">Opening the file…</p> : null
}
