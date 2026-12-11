import RxPdfViewerRoot from "./rxPdfViewerRoot";
import Page from "./slots/page";
import Thumbnails from "./slots/thumbnails";
import Toolbar from "./slots/toolbar";
import { NextPageButton, PageControls, PageCount, PageInput, PreviousPageButton } from "./slots/navigation";
import { ZoomControls, ZoomInButton, ZoomLevel, ZoomOutButton } from "./slots/zoom";

const RxPdfViewer = Object.assign(RxPdfViewerRoot, {
  Page,
  Thumbnails,
  Toolbar,
  PageControls,
  PreviousPageButton,
  NextPageButton,
  PageInput,
  PageCount,
  ZoomControls,
  ZoomInButton,
  ZoomOutButton,
  ZoomLevel,
});

export default RxPdfViewer;
