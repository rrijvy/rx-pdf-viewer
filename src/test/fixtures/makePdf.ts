import { protect } from "./encrypt";

type Extras = {
  /** Added to every page, such as its links. */
  annotations?: string;
  /** Added to the catalog. */
  catalog?: string;
  password?: string;
  /** Whole objects, numbered from after the last page. */
  objects?: string[];
};

export const makePdf = (pageTexts: string[] = ["Hello rx-pdf-viewer"], extras: Extras = {}): Uint8Array => {
  const { annotations = "", catalog = "", password, objects: more = [] } = extras;
  const protection = password === undefined ? undefined : protect(password);
  const pageCount = pageTexts.length;

  const fontId = 3;
  const pageId = (index: number) => 4 + index * 2;
  const contentId = (index: number) => 5 + index * 2;

  const objects: string[] = [];

  objects.push(`<< /Type /Catalog /Pages 2 0 R ${catalog} >>`);
  objects.push(
    `<< /Type /Pages /Kids [${pageTexts
      .map((_, index) => `${pageId(index)} 0 R`)
      .join(" ")}] /Count ${pageCount} >>`
  );
  objects.push(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>`);

  pageTexts.forEach((text, index) => {
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 100] ` +
        `/Resources << /Font << /F1 ${fontId} 0 R >> >> ` +
        `/Annots [${annotations}] /Contents ${contentId(index)} 0 R >>`
    );
    const plain = `BT /F1 12 Tf 10 40 Td (${text.replace(/([()\\])/g, "\\$1")}) Tj ET`;
    const stream = protection?.stream(plain, contentId(index)) ?? plain;
    objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
  });

  objects.push(...more);

  let pdf = "%PDF-1.7\n";
  const offsets: number[] = [];

  objects.forEach((body, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += `0000000000 65535 f \n`;
  for (const offset of offsets) {
    pdf += `${offset.toString().padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R ${protection?.trailer ?? ""} >>\n`;
  pdf += `startxref\n${xrefOffset}\n%%EOF\n`;

  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i);
  return bytes;
};
