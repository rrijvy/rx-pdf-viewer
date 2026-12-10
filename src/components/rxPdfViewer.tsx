import RxPdfViewerRoot from "./rxPdfViewerRoot";
import Page from "./slots/page";
import Thumbnails from "./slots/thumbnails";
import Toolbar from "./slots/toolbar";
import { NextPageButton, PageControls, PageCount, PageInput, PreviousPageButton } from "./slots/navigation";
import { ZoomControls, ZoomInButton, ZoomLevel, ZoomOutButton } from "./slots/zoom";

/**
 * The slot API. <RxPdfViewer> owns the document and all state; every slot
 * hanging off it can be placed anywhere in the host app's own layout, or
 * portalled into a DOM node outside the React tree via `container`.
 *
 * @example
 * <RxPdfViewer workerSrc={worker} documentSrc={url}>
 *   <MyHeader>
 *     <RxPdfViewer.PageControls />
 *     <RxPdfViewer.ZoomControls />
 *   </MyHeader>
 *   <MySidebar>
 *     <RxPdfViewer.Thumbnails />
 *   </MySidebar>
 *   <RxPdfViewer.Page />
 * </RxPdfViewer>
 */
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
