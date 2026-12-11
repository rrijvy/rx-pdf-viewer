import { writeFileSync } from "node:fs";

const pages = [
  [
    { x: 60, y: 760, size: 24, text: "rx-pdf-viewer 2.0.0" },
    { x: 60, y: 720, size: 12, text: "Page one. pdf.js 6 text layer alignment check." },
    { x: 60, y: 700, size: 12, text: "This line sits 20 points below the one above it." },
    { x: 60, y: 400, size: 12, text: "MIDDLE LEFT marker at x=60 y=400" },
    { x: 400, y: 400, size: 12, text: "RIGHT x=400" },
    { x: 60, y: 60, size: 10, text: "bottom left corner of page one" },
  ],
  [
    { x: 60, y: 760, size: 24, text: "Second page" },
    { x: 60, y: 720, size: 12, text: "Select this sentence to test the text layer." },
    { x: 200, y: 500, size: 18, text: "CENTER BLOCK" },
    { x: 60, y: 60, size: 10, text: "bottom left corner of page two" },
  ],
  [
    { x: 60, y: 760, size: 24, text: "Third page" },
    { x: 60, y: 700, size: 12, text: "Thumbnails should show three pages." },
    { x: 60, y: 60, size: 10, text: "bottom left corner of page three" },
  ],
];

const esc = (s) => s.replace(/([()\\])/g, "\\$1");
const objects = [];
const fontId = 3;
const pageId = (i) => 4 + i * 2;
const contentId = (i) => 5 + i * 2;

objects.push(`<< /Type /Catalog /Pages 2 0 R >>`);
objects.push(
  `<< /Type /Pages /Kids [${pages.map((_, i) => `${pageId(i)} 0 R`).join(" ")}] /Count ${pages.length} >>`
);
objects.push(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>`);

pages.forEach((lines, i) => {
  objects.push(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] ` +
      `/Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${contentId(i)} 0 R >>`
  );
  const stream =
    `0.85 0.85 0.85 RG 1 w 50 50 495 742 re S\n` +
    lines
      .map((l) => `BT /F1 ${l.size} Tf 1 0 0 1 ${l.x} ${l.y} Tm (${esc(l.text)}) Tj ET`)
      .join("\n");
  objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
});

let pdf = "%PDF-1.7\n";
const offsets = [];
objects.forEach((body, i) => {
  offsets.push(pdf.length);
  pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
});
const xrefOffset = pdf.length;
pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
for (const o of offsets) pdf += `${o.toString().padStart(10, "0")} 00000 n \n`;
pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

const bytes = Buffer.alloc(pdf.length);
for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i);
writeFileSync(new URL("./public/sample.pdf", import.meta.url), bytes);
console.log("wrote demo/public/sample.pdf", bytes.length, "bytes");
