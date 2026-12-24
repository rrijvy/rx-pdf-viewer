import { useEffect, useState } from "react";
import type { CSSProperties, FC } from "react";
import useRxPdf from "../hooks/useRxPdf";
import type { Destination } from "../types";

/** The parts of pdf.js's untyped annotation data that links use. */
type Annotation = {
  id: string;
  subtype: string;
  rect: number[];
  /** Only set for safe addresses. pdf.js puts the others, such as scripts, in `unsafeUrl`. */
  url?: string;
  dest?: Destination;
  action?: string;
  contentsObj?: { str: string };
  overlaidText?: string;
};

type PageLink = Pick<Annotation, "id" | "url" | "dest" | "action"> & { label: string; style: CSSProperties };

const PAGE_ACTIONS = ["NextPage", "PrevPage", "FirstPage", "LastPage"];

const percent = (fraction: number) => `${+(100 * fraction).toFixed(3)}%`;

/** The links of a page, as invisible areas over its text. */
const PageLinks: FC<{ pageNumber: number }> = ({ pageNumber }) => {
  const { pdf, totalPages, rotation, goToPage, nextPage, previousPage, goToDestination } = useRxPdf();
  const [links, setLinks] = useState<PageLink[]>([]);

  useEffect(() => {
    if (!pdf) return;
    let cancelled = false;
    (async () => {
      const page = await pdf.getPage(pageNumber);
      const annotations = (await page.getAnnotations()) as Annotation[];
      if (cancelled) return;
      const viewport = page.getViewport({ scale: 1, rotation: (page.rotate + rotation) % 360 });

      setLinks(
        annotations
          .filter(({ subtype, url, dest, action }) => {
            return subtype === "Link" && (url || dest || (action && PAGE_ACTIONS.includes(action)));
          })
          .map(({ id, url, dest, action, rect, contentsObj, overlaidText }) => {
            const [x1, y1] = viewport.convertToViewportPoint(rect[0], rect[1]) as number[];
            const [x2, y2] = viewport.convertToViewportPoint(rect[2], rect[3]) as number[];
            const style = {
              left: percent(Math.min(x1, x2) / viewport.width),
              top: percent(Math.min(y1, y2) / viewport.height),
              width: percent(Math.abs(x2 - x1) / viewport.width),
              height: percent(Math.abs(y2 - y1) / viewport.height),
            };
            const label = contentsObj?.str || overlaidText?.trim() || url || "Link inside the document";
            return { id, url, dest, action, label, style };
          })
      );
    })().catch(() => {
      // Without its links, a page can still be read.
    });
    return () => {
      cancelled = true;
      setLinks([]);
    };
  }, [pdf, pageNumber, rotation]);

  const follow = ({ dest, action }: PageLink) => {
    if (dest) void goToDestination(dest);
    else if (action === "NextPage") nextPage();
    else if (action === "PrevPage") previousPage();
    else goToPage(action === "FirstPage" ? 1 : totalPages);
  };

  if (!links.length) return null;
  return (
    <div className="rx-pdf-links">
      {links.map((link) => {
        const shared = { className: "rx-pdf-link", style: link.style, "aria-label": link.label, draggable: false };
        if (link.url)
          return (
            <a key={link.id} {...shared} href={link.url} title={link.url} target="_blank" rel="noopener noreferrer nofollow" />
          );
        // No `href`: there is no address that would open this place in another tab.
        return (
          <a
            key={link.id}
            {...shared}
            role="link"
            tabIndex={0}
            onClick={() => follow(link)}
            onKeyDown={(event) => event.key === "Enter" && follow(link)}
          />
        );
      })}
    </div>
  );
};

export default PageLinks;
