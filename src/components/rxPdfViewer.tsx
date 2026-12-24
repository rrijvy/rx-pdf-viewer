import RxPdfViewerRoot from "./rxPdfViewerRoot";
import Frame, { FullScreenButton } from "./slots/frame";
import { DocumentProperties, DownloadButton, PrintButton } from "./slots/file";
import Outline from "./slots/outline";
import Page from "./slots/page";
import Pages from "./slots/pages";
import Thumbnails from "./slots/thumbnails";
import Toolbar from "./slots/toolbar";
import { NextPageButton, PageControls, PageCount, PageInput, PreviousPageButton } from "./slots/navigation";
import { PasswordForm } from "./slots/password";
import { RotateButton } from "./slots/rotate";
import {
  SearchBar,
  SearchInput,
  MatchCount,
  PreviousMatchButton,
  NextMatchButton,
  MatchCaseButton,
  WholeWordButton,
  HighlightAllButton,
  SearchButton,
  CloseSearchButton,
} from "./slots/search";
import { FitButton, ZoomControls, ZoomInButton, ZoomInput, ZoomLevel, ZoomOutButton } from "./slots/zoom";

const RxPdfViewer = Object.assign(RxPdfViewerRoot, {
  Frame,
  Page,
  Pages,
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
  ZoomInput,
  FitButton,
  RotateButton,
  FullScreenButton,
  SearchBar,
  SearchInput,
  MatchCount,
  PreviousMatchButton,
  NextMatchButton,
  MatchCaseButton,
  WholeWordButton,
  HighlightAllButton,
  SearchButton,
  CloseSearchButton,
  DownloadButton,
  PrintButton,
  PasswordForm,
  Outline,
  DocumentProperties,
});

export default RxPdfViewer;
