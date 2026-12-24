import type { PagesMode } from 'rx-pdf-viewer'
import { PagedIcon, ScrollIcon } from '../icons'

type ViewSwitchProps = { mode: PagesMode; onMode: (mode: PagesMode) => void }

export default function ViewSwitch({ mode, onMode }: ViewSwitchProps) {
  return (
    <div className="switch" role="group" aria-label="View">
      <button type="button" title="Scroll view" aria-pressed={mode === 'scroll'} onClick={() => onMode('scroll')}>
        <ScrollIcon />
      </button>
      <button type="button" title="Paged view" aria-pressed={mode === 'paged'} onClick={() => onMode('paged')}>
        <PagedIcon />
      </button>
    </div>
  )
}
