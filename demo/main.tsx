import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import workerSrc from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { RxPdfViewer, PdfViewerScroll, useRxPdf } from "../src";

const status = document.getElementById("status")!;
const log = (text: string) => {
  status.textContent = text;
};

const Readout = () => {
  const ctx = useRxPdf();
  return (
    <div style={{ font: "12px monospace", marginBottom: 8 }} data-testid="readout">
      page={ctx.currentPage}/{ctx.totalPages} scale={ctx.scale} loading={String(ctx.isLoading)}{" "}
      rendering={String(ctx.isRendering)} error={ctx.error ? ctx.error.message : "none"}
    </div>
  );
};

const App = () => {
  const [mode, setMode] = useState<"slots" | "scroll">("slots");

  return (
    <div style={{ padding: 16 }}>
      <div className="bar">
        <button onClick={() => setMode("slots")} data-testid="mode-slots">
          Slot viewer
        </button>
        <button onClick={() => setMode("scroll")} data-testid="mode-scroll">
          Continuous scroll
        </button>
      </div>

      {mode === "slots" ? (
        <RxPdfViewer
          workerSrc={workerSrc}
          documentSrc="/sample.pdf"
          onDocumentLoad={(pdf) => log(`loaded: ${pdf.numPages} pages`)}
          onError={(error) => log(`ERROR: ${error.message}`)}
        >
          <Readout />
          <RxPdfViewer.Toolbar />
          <div className="shell">
            <div className="side">
              <RxPdfViewer.Thumbnails scale={0.25} />
            </div>
            <div className="stage">
              <RxPdfViewer.Page />
            </div>
          </div>
        </RxPdfViewer>
      ) : (
        <div className="stage">
          <PdfViewerScroll workerSrc={workerSrc} documentSrc="/sample.pdf" scale={1} />
        </div>
      )}
    </div>
  );
};

window.addEventListener("error", (e) => log(`WINDOW ERROR: ${e.message}`));
window.addEventListener("unhandledrejection", (e) => log(`REJECTION: ${String((e as PromiseRejectionEvent).reason)}`));

createRoot(document.getElementById("root")!).render(<App />);
