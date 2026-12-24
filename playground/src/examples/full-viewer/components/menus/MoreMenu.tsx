import { RxPdfViewer } from 'rx-pdf-viewer'
import Menu from './Menu'
import {
  CoverIcon,
  DownloadIcon,
  FullScreenIcon,
  InfoIcon,
  MoonIcon,
  MoreIcon,
  PrintIcon,
  RotateIcon,
  SunIcon,
  TwoPagesIcon,
} from '../icons'

type MoreMenuProps = {
  small: boolean
  twoPages: boolean
  onTwoPages: (on: boolean) => void
  coverPage: boolean
  onCoverPage: (on: boolean) => void
  light: boolean
  onLight: (on: boolean) => void
  onProperties: () => void
}

export default function MoreMenu(props: MoreMenuProps) {
  const { small, twoPages, onTwoPages, coverPage, onCoverPage, light, onLight, onProperties } = props

  return (
    <Menu id="more" className="icon-button" title="More" label={<MoreIcon />}>
      {small && (
        <>
          <RxPdfViewer.DownloadButton className="menu-item">
            <DownloadIcon />
            Download
          </RxPdfViewer.DownloadButton>
          <RxPdfViewer.PrintButton className="menu-item">
            <PrintIcon />
            Print
          </RxPdfViewer.PrintButton>
          <RxPdfViewer.RotateButton className="menu-item" direction="left">
            <RotateIcon />
            Rotate left
          </RxPdfViewer.RotateButton>
        </>
      )}
      <button className="menu-item" type="button" aria-pressed={twoPages} onClick={() => onTwoPages(!twoPages)}>
        <TwoPagesIcon />
        Two pages side by side
      </button>
      {twoPages && (
        <button className="menu-item" type="button" aria-pressed={coverPage} onClick={() => onCoverPage(!coverPage)}>
          <CoverIcon />
          First page on its own
        </button>
      )}
      <hr />
      <RxPdfViewer.FullScreenButton className="menu-item">
        <FullScreenIcon />
        Full screen
      </RxPdfViewer.FullScreenButton>
      <button className="menu-item" type="button" onClick={() => onLight(!light)}>
        {light ? <MoonIcon /> : <SunIcon />}
        {light ? 'Dark theme' : 'Light theme'}
      </button>
      <button className="menu-item" type="button" onClick={onProperties}>
        <InfoIcon />
        Document properties
      </button>
    </Menu>
  )
}
