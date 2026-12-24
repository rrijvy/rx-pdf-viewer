import { useRef } from 'react'
import type { KeyboardEvent, ReactNode, ToggleEvent } from 'react'
import './menus.css'

type MenuProps = { id: string; className: string; title: string; label: ReactNode; children: ReactNode }

/** A button with a list of actions under it. The arrow keys move through the list. */
export default function Menu({ id, className, title, label, children }: MenuProps) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const place = (event: ToggleEvent) => {
    const list = listRef.current
    const button = buttonRef.current?.getBoundingClientRect()
    if (event.newState !== 'open' || !list || !button) return
    list.style.top = `${button.bottom + 14}px`
    const right = document.documentElement.clientWidth - button.right
    // Under its button, but always 8px inside the screen.
    list.style.right = `max(8px, min(${right}px, 100vw - var(--menu-width) - 8px))`
  }

  const focusFirst = (event: ToggleEvent) => {
    if (event.newState !== 'open') return
    const list = listRef.current
    const first = list?.querySelector<HTMLElement>('[aria-current="true"]') ?? list?.querySelector('button')
    first?.focus()
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const items = [...(listRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled)') ?? [])]
    const current = items.indexOf(document.activeElement as HTMLElement)
    const next = { ArrowDown: current + 1, ArrowUp: current - 1, Home: 0, End: items.length - 1 }[event.key]
    if (next === undefined || !items.length) return
    event.preventDefault()
    items[(next + items.length) % items.length].focus()
  }

  return (
    <>
      <button className={className} type="button" title={title} popoverTarget={id} ref={buttonRef}>
        {label}
      </button>
      <div
        className="menu"
        id={id}
        popover="auto"
        ref={listRef}
        onBeforeToggle={place}
        onToggle={focusFirst}
        onKeyDown={onKeyDown}
        onClick={(event) => (event.target as Element).closest('button') && listRef.current?.hidePopover()}
      >
        {children}
      </div>
    </>
  )
}
