import type { ChangeEvent } from 'react'
import type { OpenFile } from '../../samples'
import { FileIcon } from '../icons'

/** Opens a file from the reader's own computer. */
export default function OpenFileButton({ onOpen }: { onOpen: (file: OpenFile) => void }) {
  const openLocalFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0]
    event.target.value = ''
    if (picked) onOpen({ name: picked.name, source: await picked.arrayBuffer() })
  }

  return (
    <label className="icon-button" title="Open a file">
      <FileIcon />
      <input type="file" accept="application/pdf" aria-label="Open a file" onChange={openLocalFile} />
    </label>
  )
}
