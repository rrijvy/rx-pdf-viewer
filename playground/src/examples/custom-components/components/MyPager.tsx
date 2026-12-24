import { useRxPdf } from 'rx-pdf-viewer'

/** Your own page control: a list of pages between two buttons. */
export default function MyPager() {
  const { currentPage, totalPages, goToPage, nextPage, previousPage, canGoNext, canGoPrevious } = useRxPdf()

  return (
    <div className="custom-group" role="group" aria-label="Pages">
      <button className="custom-button" type="button" disabled={!canGoPrevious} onClick={previousPage}>
        Back
      </button>
      <select
        className="custom-select"
        aria-label="Page"
        disabled={!totalPages}
        value={currentPage}
        onChange={(event) => goToPage(Number(event.target.value))}
      >
        {Array.from({ length: totalPages }, (_, index) => (
          <option key={index} value={index + 1}>
            Page {index + 1} of {totalPages}
          </option>
        ))}
      </select>
      <button className="custom-button" type="button" disabled={!canGoNext} onClick={nextPage}>
        Next
      </button>
    </div>
  )
}
