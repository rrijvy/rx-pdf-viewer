import type { FC } from "react";

const OutlineIcon: FC<{ path: string }> = ({ path }) => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={path} />
  </svg>
);

export const FitPageIcon = () => <OutlineIcon path="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />;

export const FitWidthIcon = () => <OutlineIcon path="M3 4v16M21 4v16M7 12h10M10 9l-3 3 3 3M14 9l3 3-3 3" />;

export const RotateLeftIcon = () => <OutlineIcon path="M4 4v5h5M4.6 9A8 8 0 1 1 4 13" />;

export const RotateRightIcon = () => <OutlineIcon path="M20 4v5h-5M19.4 9A8 8 0 1 0 20 13" />;

export const EnterFullScreenIcon = () => <OutlineIcon path="M14 4h6v6M20 4l-6 6M10 20H4v-6M4 20l6-6" />;

export const ExitFullScreenIcon = () => <OutlineIcon path="M20 10h-6V4M14 10l6-6M4 14h6v6M10 14l-6 6" />;

export const SearchIcon = () => <OutlineIcon path="M4 10.5a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0M15.5 15.5 21 21" />;

export const ArrowUpIcon = () => <OutlineIcon path="M6 15l6-6 6 6" />;

export const ArrowDownIcon = () => <OutlineIcon path="M6 9l6 6 6-6" />;

export const CloseIcon = () => <OutlineIcon path="M6 6l12 12M18 6 6 18" />;

export const ArrowRightIcon = () => <OutlineIcon path="M9 6l6 6-6 6" />;

export const DownloadIcon = () => <OutlineIcon path="M12 4v11M7 11l5 5 5-5M5 20h14" />;

export const PrintIcon = () => <OutlineIcon path="M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z" />;
