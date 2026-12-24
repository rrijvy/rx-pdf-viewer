import type { ReactNode } from 'react'

const Icon = ({ children }: { children: ReactNode }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
)

export const MenuIcon = () => (
  <Icon>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </Icon>
)

export const ScrollIcon = () => (
  <Icon>
    <path d="M6 2v5h12V2M6 22v-9h12v9" />
  </Icon>
)

export const PagedIcon = () => (
  <Icon>
    <rect x="6" y="3" width="12" height="18" rx="1" />
  </Icon>
)

export const MoreIcon = () => (
  <Icon>
    <path strokeWidth="4" d="M12 5v.01M12 12v.01M12 19v.01" />
  </Icon>
)

export const ThumbnailsIcon = () => (
  <Icon>
    <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />
  </Icon>
)

export const OutlineIcon = () => (
  <Icon>
    <path d="M4 6h.01M9 6h11M8 12h.01M13 12h7M8 18h.01M13 18h7" />
  </Icon>
)

export const FileIcon = () => (
  <Icon>
    <path d="M3 19V5h6l2 3h10v11z" />
  </Icon>
)
