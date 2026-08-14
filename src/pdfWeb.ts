import * as pdfjsWebViewer from "pdfjs-dist/web/pdf_viewer.mjs";
import type * as PDFJSWEBVIEWER from "pdfjs-dist/web/pdf_viewer.d.mts";
const pdfjsWeb: typeof PDFJSWEBVIEWER = pdfjsWebViewer as unknown as typeof PDFJSWEBVIEWER;
export default pdfjsWeb;
