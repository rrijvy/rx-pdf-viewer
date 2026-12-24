import { SAMPLES, sample } from '../../samples'
import type { OpenFile } from '../../samples'
import { ChevronIcon } from '../icons'
import Menu from './Menu'

type SamplesMenuProps = { source: OpenFile['source']; onOpen: (file: OpenFile) => void }

export default function SamplesMenu({ source, onOpen }: SamplesMenuProps) {
  return (
    <Menu
      id="samples"
      className="menu-button"
      title="Sample files"
      label={
        <>
          Samples
          <ChevronIcon />
        </>
      }
    >
      {SAMPLES.map(([name, title, about]) => (
        <button
          className="menu-item"
          type="button"
          key={name}
          aria-current={source === sample(name).source}
          onClick={() => onOpen(sample(name))}
        >
          <span className="menu-text">
            {title}
            <small>{about}</small>
          </span>
        </button>
      ))}
    </Menu>
  )
}
