import type { FC } from "react";
import useRxPdf from "../../hooks/useRxPdf";
import type { PageSlotProps } from "../../types";
import PageSurface from "../pageSurface";
import SlotHost from "./slot";

const Page: FC<PageSlotProps> = (props: PageSlotProps) => {
  const { container, className, style, pageNumber } = props;
  const { currentPage, totalPages } = useRxPdf();

  const target = pageNumber ?? currentPage;
  if (target < 1 || target > totalPages) return null;

  return (
    <SlotHost container={container}>
      <PageSurface key={target} pageNumber={target} className={className} style={style} />
    </SlotHost>
  );
};

export default Page;
