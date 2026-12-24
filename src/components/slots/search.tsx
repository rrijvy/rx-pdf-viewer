import { useEffect, useRef } from "react";
import type { ChangeEvent, FC, KeyboardEvent, ReactNode } from "react";
import useControl from "../../hooks/useControl";
import useInternals from "../../hooks/useInternals";
import useRxPdf from "../../hooks/useRxPdf";
import type { ButtonSlotProps, SearchBarSlotProps, SearchInputSlotProps, SlotProps } from "../../types";
import { ArrowDownIcon, ArrowUpIcon, CloseIcon, SearchIcon } from "../../assets/icons";
import SlotHost from "./slot";

type SearchActionProps = ButtonSlotProps & {
  label: string;
  icon: ReactNode;
  onPress: () => void;
  pressed?: boolean;
  expanded?: boolean;
  disabled?: boolean;
};

const SearchAction: FC<SearchActionProps> = (props: SearchActionProps) => {
  const { container, className, style, label, title = label, icon, children, onPress, pressed, expanded, disabled } = props;

  return (
    <SlotHost container={container}>
      <button
        className={className ?? "rx-pdf-button"}
        style={style}
        type="button"
        title={title}
        aria-pressed={pressed}
        aria-expanded={expanded}
        disabled={disabled}
        onClick={onPress}
      >
        {children ?? icon}
      </button>
    </SlotHost>
  );
};

export const SearchButton: FC<ButtonSlotProps> = (props: ButtonSlotProps) => {
  const { search, openSearch, closeSearch } = useRxPdf();
  const onPress = search.isOpen ? closeSearch : openSearch;
  return <SearchAction {...props} label="Find" icon={<SearchIcon />} expanded={search.isOpen} onPress={onPress} />;
};

export const CloseSearchButton: FC<ButtonSlotProps> = (props: ButtonSlotProps) => {
  const { closeSearch } = useRxPdf();
  return <SearchAction {...props} label="Close" icon={<CloseIcon />} onPress={closeSearch} />;
};

export const PreviousMatchButton: FC<ButtonSlotProps> = (props: ButtonSlotProps) => {
  const { search, previousMatch } = useRxPdf();
  const disabled = !search.totalMatches;
  return <SearchAction {...props} label="Previous match" icon={<ArrowUpIcon />} disabled={disabled} onPress={previousMatch} />;
};

export const NextMatchButton: FC<ButtonSlotProps> = (props: ButtonSlotProps) => {
  const { search, nextMatch } = useRxPdf();
  const disabled = !search.totalMatches;
  return <SearchAction {...props} label="Next match" icon={<ArrowDownIcon />} disabled={disabled} onPress={nextMatch} />;
};

export const MatchCaseButton: FC<ButtonSlotProps> = (props: ButtonSlotProps) => {
  const { search, setSearch } = useRxPdf();
  const toggle = () => setSearch({ matchCase: !search.matchCase });
  return <SearchAction {...props} label="Match case" icon="Aa" pressed={search.matchCase} onPress={toggle} />;
};

export const WholeWordButton: FC<ButtonSlotProps> = (props: ButtonSlotProps) => {
  const { search, setSearch } = useRxPdf();
  const toggle = () => setSearch({ wholeWord: !search.wholeWord });
  const icon = <span className="rx-pdf-whole-word">ab</span>;
  return <SearchAction {...props} label="Whole words" icon={icon} pressed={search.wholeWord} onPress={toggle} />;
};

export const HighlightAllButton: FC<ButtonSlotProps> = (props: ButtonSlotProps) => {
  const { search, setSearch } = useRxPdf();
  const toggle = () => setSearch({ highlightAll: !search.highlightAll });
  const icon = <span className="rx-pdf-highlight-sample">ab</span>;
  return <SearchAction {...props} label="Highlight all" icon={icon} pressed={search.highlightAll} onPress={toggle} />;
};

export const SearchInput: FC<SearchInputSlotProps> = (props: SearchInputSlotProps) => {
  const { container, className, style, placeholder = "Find in document", autoFocus = false } = props;
  const { search, setSearch, nextMatch, previousMatch, closeSearch } = useRxPdf();
  const { searchFocusRequest } = useInternals();

  useControl("search");

  const inputRef = useRef<HTMLInputElement>(null);
  const handledRef = useRef(autoFocus ? undefined : searchFocusRequest);
  useEffect(() => {
    if (handledRef.current === searchFocusRequest) return;
    handledRef.current = searchFocusRequest;
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [searchFocusRequest]);

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // Enter and Escape also confirm and cancel the suggestions for Chinese, Japanese and Korean.
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter") {
      if (event.shiftKey) previousMatch();
      else nextMatch();
    } else if (event.key === "Escape" && search.isOpen) closeSearch();
    else return;
    event.preventDefault();
  };

  return (
    <SlotHost container={container}>
      <input
        className={className ?? "rx-pdf-search-input"}
        style={style}
        type="text"
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder}
        aria-label={placeholder}
        value={search.query}
        ref={inputRef}
        onChange={(event: ChangeEvent<HTMLInputElement>) => setSearch({ query: event.target.value })}
        onKeyDown={onKeyDown}
      />
    </SlotHost>
  );
};

/** The current match and the total, such as `2/14`. */
export const MatchCount: FC<SlotProps> = (props: SlotProps) => {
  const { container, className, style } = props;
  const { isOpen, query, isSearching, currentMatch, totalMatches } = useRxPdf().search;
  const isKnown = isOpen && query.trim() && (totalMatches > 0 || !isSearching);

  return (
    <SlotHost container={container}>
      <span className={className ?? "rx-pdf-match-count"} style={style} role="status">
        {isKnown ? `${currentMatch}/${totalMatches}` : ""}
      </span>
    </SlotHost>
  );
};

/** Appears while the search is open. */
export const SearchBar: FC<SearchBarSlotProps> = (props: SearchBarSlotProps) => {
  const { container, className, style, children } = props;
  const { search, closeSearch } = useRxPdf();
  const { scrollAreaRef } = useInternals();

  useControl("search");

  // Closing removes the box that had the focus, and the keys should then move the pages.
  const { isOpen } = search;
  useEffect(() => {
    if (!isOpen) return;
    return () => {
      if (document.activeElement === document.body) scrollAreaRef.current?.focus({ preventScroll: true });
    };
  }, [isOpen, scrollAreaRef]);

  if (!isOpen) return null;

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || event.defaultPrevented || event.nativeEvent.isComposing) return;
    event.preventDefault();
    closeSearch();
  };

  return (
    <SlotHost container={container}>
      <div className={className ?? "rx-pdf-search-bar"} style={style} role="search" onKeyDown={onKeyDown}>
        {children ?? (
          <>
            <SearchInput autoFocus />
            <MatchCount />
            <PreviousMatchButton />
            <NextMatchButton />
            <MatchCaseButton />
            <WholeWordButton />
            <HighlightAllButton />
            <CloseSearchButton />
          </>
        )}
      </div>
    </SlotHost>
  );
};
