// Slot API — the host app controls the layout.
export { default as RxPdfViewer } from "./rxPdfViewer";
export * from "./slots";

// Ready-made viewers.
export { default as PdfViewerScroll } from "./pdfViewerScroll";

// Kept for backward compatibility with 1.0.x. Prefer RxPdfViewer.
export { default as PdfViewer } from "./pdfViewer";
export { default as PdfControl } from "./pdfControl";
export { default as PdfPageViewer } from "./pdfPageViewer";
