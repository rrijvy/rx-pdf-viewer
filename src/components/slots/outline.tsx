import { useState } from "react";
import type { FC } from "react";
import useRxPdf from "../../hooks/useRxPdf";
import type { OutlineItem, SlotProps } from "../../types";
import { ArrowDownIcon, ArrowRightIcon } from "../../assets/icons";
import SlotHost from "./slot";

const Chapters: FC<{ items: OutlineItem[] }> = ({ items }) => (
  <ul>
    {items.map((item, index) => (
      <Chapter key={index} item={item} />
    ))}
  </ul>
);

const Chapter: FC<{ item: OutlineItem }> = ({ item }) => {
  const { title, dest, url, bold, italic, items, count = 0 } = item;
  const { goToDestination } = useRxPdf();
  // The file says with a negative count that a chapter starts closed.
  const [isOpen, setIsOpen] = useState(count >= 0);
  const hasItems = items.length > 0;
  const toggle = () => setIsOpen(!isOpen);
  const style = { fontWeight: bold ? "bold" : undefined, fontStyle: italic ? "italic" : undefined };

  return (
    <li>
      <div className="rx-pdf-outline-item">
        {hasItems && (
          <button
            className="rx-pdf-outline-toggle"
            type="button"
            aria-label={`Show or hide what is in ${title}`}
            aria-expanded={isOpen}
            onClick={toggle}
          >
            {isOpen ? <ArrowDownIcon /> : <ArrowRightIcon />}
          </button>
        )}
        {url ? (
          <a className="rx-pdf-outline-link" style={style} href={url} target="_blank" rel="noopener noreferrer nofollow">
            {title}
          </a>
        ) : (
          <button
            className="rx-pdf-outline-link"
            style={style}
            type="button"
            onClick={() => (dest ? void goToDestination(dest) : toggle())}
          >
            {title}
          </button>
        )}
      </div>
      {hasItems && isOpen && <Chapters items={items} />}
    </li>
  );
};

/** The table of contents that some files come with. */
const Outline: FC<SlotProps> = (props: SlotProps) => {
  const { container, className, style } = props;
  const { outline } = useRxPdf();

  return (
    <SlotHost container={container}>
      <nav className={className ?? "rx-pdf-outline"} style={style} aria-label="Outline">
        {outline?.length === 0 && <p>This document has no outline.</p>}
        {!!outline?.length && <Chapters items={outline} />}
      </nav>
    </SlotHost>
  );
};

export default Outline;
