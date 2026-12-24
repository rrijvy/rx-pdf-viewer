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

export const ChevronIcon = () => (
  <Icon>
    <path d="M7 10l5 5 5-5" />
  </Icon>
)

export const DownloadIcon = () => (
  <Icon>
    <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />
  </Icon>
)

export const PrintIcon = () => (
  <Icon>
    <path d="M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z" />
  </Icon>
)

export const RotateIcon = () => (
  <Icon>
    <path d="M4 5v5h5M4.6 10a8 8 0 1 1-.6 4" />
  </Icon>
)

export const TwoPagesIcon = () => (
  <Icon>
    <path d="M3 5h8v14H3zM13 5h8v14h-8z" />
  </Icon>
)

export const CoverIcon = () => (
  <Icon>
    <path d="M8 3h8v8H8zM3 14h8v7H3zM13 14h8v7h-8z" />
  </Icon>
)

export const FullScreenIcon = () => (
  <Icon>
    <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
  </Icon>
)

export const SunIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M19 5l-1.4 1.4M6.4 17.6L5 19" />
  </Icon>
)

export const MoonIcon = () => (
  <Icon>
    <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z" />
  </Icon>
)

export const InfoIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 8v.01" />
  </Icon>
)
