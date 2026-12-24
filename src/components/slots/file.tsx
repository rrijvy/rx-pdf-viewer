import { useEffect, useState } from "react";
import type { FC, ReactNode } from "react";
import pdfjsLib from "../../pdf";
import useControl from "../../hooks/useControl";
import useInternals from "../../hooks/useInternals";
import useRxPdf from "../../hooks/useRxPdf";
import type { ButtonSlotProps, SlotProps } from "../../types";
import { DownloadIcon, PrintIcon } from "../../assets/icons";
import SlotHost from "./slot";

export const DownloadButton: FC<ButtonSlotProps> = (props: ButtonSlotProps) => {
  const { container, className, style, title = "Download", children } = props;
  const { pdf, download } = useRxPdf();
  useControl("download");

  return (
    <SlotHost container={container}>
      <button
        className={className ?? "rx-pdf-button"}
        style={style}
        type="button"
        title={title}
        disabled={!pdf}
        onClick={() => void download()}
      >
        {children ?? <DownloadIcon />}
      </button>
    </SlotHost>
  );
};

/** While the pages are being prepared, shows how far it is and cancels when pressed. */
export const PrintButton: FC<ButtonSlotProps> = (props: ButtonSlotProps) => {
  const { pdf, print, cancelPrint, printProgress } = useRxPdf();
  const isPrinting = printProgress !== undefined;
  const { container, className, style, title = "Print", children } = props;
  useControl("print");

  return (
    <SlotHost container={container}>
      <button
        className={className ?? "rx-pdf-button"}
        style={style}
        type="button"
        title={isPrinting ? "Cancel printing" : title}
        disabled={!pdf}
        onClick={() => (isPrinting ? cancelPrint() : void print())}
      >
        {isPrinting ? (
          <span className="rx-pdf-print-progress">{`${Math.floor(printProgress * 100)}%`}</span>
        ) : (
          (children ?? <PrintIcon />)
        )}
      </button>
    </SlotHost>
  );
};

type Facts = { name: string; bytes: number; info: Record<string, unknown> };

const formatSize = (bytes: number) => {
  const [size, unit] = bytes < 1024 ** 2 ? [bytes / 1024, "KB"] : [bytes / 1024 ** 2, "MB"];
  return `${size.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${unit}`;
};

const formatDate = (value: unknown) =>
  pdfjsLib.PDFDateString.toDateObject(value as string)?.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });

const formatPaper = ({ width, height }: { width: number; height: number }) => {
  const millimetres = (points: number) => Math.round((points / 72) * 25.4);
  const inches = (points: number) => +(points / 72).toFixed(2);
  return `${millimetres(width)} × ${millimetres(height)} mm (${inches(width)} × ${inches(height)} in)`;
};

/** What the file says about itself, as a list. */
export const DocumentProperties: FC<SlotProps> = (props: SlotProps) => {
  const { container, className, style } = props;
  const { pdf, totalPages, currentPage } = useRxPdf();
  const { pageSizes, getFileName } = useInternals();
  const [facts, setFacts] = useState<Facts>();

  useEffect(() => {
    if (!pdf) return;
    let cancelled = false;
    (async () => {
      const [name, metadata] = await Promise.all([getFileName(), pdf.getMetadata().catch(() => undefined)]);
      const { info = {}, contentLength } = (metadata ?? {}) as { info?: object; contentLength?: number | null };
      const bytes = contentLength || (await pdf.getDownloadInfo()).length;
      if (!cancelled) setFacts({ name, bytes, info: info as Record<string, unknown> });
    })().catch(() => {});
    return () => {
      cancelled = true;
      setFacts(undefined);
    };
  }, [pdf, getFileName]);

  const info = facts?.info ?? {};
  const pageSize = pageSizes[currentPage - 1];
  const rows: [string, ReactNode][] = [
    ["File name", facts?.name],
    ["File size", facts && formatSize(facts.bytes)],
    ["Title", info.Title as string],
    ["Author", info.Author as string],
    ["Subject", info.Subject as string],
    ["Keywords", info.Keywords as string],
    ["Created", formatDate(info.CreationDate)],
    ["Modified", formatDate(info.ModDate)],
    ["Created with", info.Creator as string],
    ["PDF made by", info.Producer as string],
    ["PDF version", info.PDFFormatVersion as string],
    ["Pages", totalPages || undefined],
    ["Page size", pageSize && formatPaper(pageSize)],
    ["Fast web view", facts && (info.IsLinearized ? "Yes" : "No")],
  ];

  return (
    <SlotHost container={container}>
      <dl className={className ?? "rx-pdf-properties"} style={style}>
        {rows.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value || "–"}</dd>
          </div>
        ))}
      </dl>
    </SlotHost>
  );
};
