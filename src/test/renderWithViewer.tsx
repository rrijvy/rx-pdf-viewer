import { ReactNode } from "react";
import { render } from "@testing-library/react";
import RxPdfViewer from "../components/rxPdfViewer";

export const renderWithViewer = (children: ReactNode, props: Record<string, unknown> = {}) =>
  render(
    <RxPdfViewer workerSrc="/pdf.worker.min.js" documentSrc="/test.pdf" {...props}>
      {children}
    </RxPdfViewer>
  );
