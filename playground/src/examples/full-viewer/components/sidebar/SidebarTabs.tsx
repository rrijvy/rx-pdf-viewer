import { OutlineIcon, ThumbnailsIcon } from '../icons'

export type SidebarTab = 'thumbnails' | 'outline'

type SidebarTabsProps = { tab: SidebarTab; onTab: (tab: SidebarTab) => void }

export default function SidebarTabs({ tab, onTab }: SidebarTabsProps) {
  return (
    <div className="switch" role="group" aria-label="Sidebar shows">
      <button
        type="button"
        title="Thumbnails"
        aria-pressed={tab === 'thumbnails'}
        onClick={() => onTab('thumbnails')}
      >
        <ThumbnailsIcon />
      </button>
      <button
        type="button"
        title="Outline"
        aria-pressed={tab === 'outline'}
        onClick={() => onTab('outline')}
      >
        <OutlineIcon />
      </button>
    </div>
  )
}
