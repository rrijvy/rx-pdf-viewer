import type { ReactNode } from 'react'
import './messages.css'

type NoticeProps = {
  /** The button's text. */
  action: string
  onAction: () => void
  /** `alert` makes screen readers read it out at once. */
  role?: 'alert'
  children: ReactNode
}

/** A message with one button, at the bottom of the page area. */
export default function Notice({ action, onAction, role, children }: NoticeProps) {
  return (
    <div className="notice" role={role}>
      {children}
      <button type="button" onClick={onAction}>
        {action}
      </button>
    </div>
  )
}
