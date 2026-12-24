import { useEffect, useState } from "react";
import type { FC, RefObject } from "react";
import type { TextMatch } from "../helpers/searchText";
import useInternals from "../hooks/useInternals";
import useRxPdf from "../hooks/useRxPdf";

type Box = { left: string; top: string; width: string; height: string };

type SearchHighlightsProps = {
  pageNumber: number;
  /** One element per piece of text, once the text layer is ready. */
  textElements: HTMLElement[] | undefined;
  /** An element exactly as large as the page. */
  pageRef: RefObject<HTMLElement | null>;
};

const percent = (part: number, whole: number) => `${+((100 * part) / whole).toFixed(3)}%`;

/** Boxes over the text, relative to the page so that they stay right at any zoom. */
const measure = ({ start, end }: TextMatch, elements: HTMLElement[], page: DOMRect): Box[] => {
  const boxes: Box[] = [];
  for (let piece = start.piece; piece <= end.piece; piece++) {
    const text = elements[piece]?.firstChild;
    if (!text) continue;
    const length = text.textContent?.length ?? 0;
    const range = document.createRange();
    range.setStart(text, piece === start.piece ? Math.min(start.offset, length) : 0);
    range.setEnd(text, piece === end.piece ? Math.min(end.offset, length) : length);
    for (const rect of range.getClientRects?.() ?? []) {
      if (!rect.width || !rect.height) continue;
      boxes.push({
        left: percent(rect.left - page.left, page.width),
        top: percent(rect.top - page.top, page.height),
        width: percent(rect.width, page.width),
        height: percent(rect.height, page.height),
      });
    }
  }
  return boxes;
};

const SearchHighlights: FC<SearchHighlightsProps> = ({ pageNumber, textElements, pageRef }) => {
  const { highlightAll } = useRxPdf().search;
  const { searchResults } = useInternals();
  const matches = searchResults.matches.get(pageNumber);
  const { current } = searchResults;
  const currentIndex = current?.pageNumber === pageNumber ? current.index : -1;

  const [boxes, setBoxes] = useState<Box[][]>();
  useEffect(() => {
    const page = pageRef.current?.getBoundingClientRect();
    const ready = matches && textElements && page?.width && page.height;
    setBoxes(ready ? matches.map((match) => measure(match, textElements, page)) : undefined);
  }, [matches, textElements, pageRef]);

  if (!boxes || !matches) return null;
  return (
    <div className="rx-pdf-matches" aria-hidden="true">
      {boxes.map((parts, index) => {
        const isCurrent = index === currentIndex;
        if (!highlightAll && !isCurrent) return null;
        const name = isCurrent ? "rx-pdf-match rx-pdf-match-current" : "rx-pdf-match";
        return parts.map((box, part) => <div key={`${index}-${part}`} className={name} style={box} />);
      })}
    </div>
  );
};

export default SearchHighlights;
