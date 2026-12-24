// Runs before `dev` and `build`. Writes the sample PDFs and copies the extra files pdf.js needs.
import { createHash } from 'node:crypto'
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const here = (path) => new URL(path, import.meta.url)
const samples = here('../public/samples/')
mkdirSync(samples, { recursive: true })

for (const folder of ['cmaps', 'standard_fonts', 'wasm']) {
  cpSync(here(`../../node_modules/pdfjs-dist/${folder}/`), here(`../public/pdfjs/${folder}/`), { recursive: true })
}

const LATIN = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
const escape = (text) => text.replace(/([()\\])/g, '\\$1')
const line = (text, x, y, size = 12) => `BT /F1 ${size} Tf 1 0 0 1 ${x} ${y} Tm (${escape(text)}) Tj ET`
const stream = (body, entries = '') => `<< ${entries} /Length ${body.length} >>\nstream\n${body}\nendstream`

// The oldest PDF protection, only here to make the viewer ask for a password.
const PADDING = Buffer.from('28bf4e5e4e758a4164004e56fffa01082e2e00b6d0683e802f0ca9fe6453697a', 'hex')
const md5 = (...parts) => createHash('md5').update(Buffer.concat(parts)).digest()
const rc4 = (key, data) => {
  const box = Uint8Array.from({ length: 256 }, (_, i) => i)
  for (let i = 0, j = 0; i < 256; i++) {
    j = (j + box[i] + key[i % key.length]) & 255
    ;[box[i], box[j]] = [box[j], box[i]]
  }
  let i = 0
  let j = 0
  return Buffer.from(data).map((byte) => {
    i = (i + 1) & 255
    j = (j + box[i]) & 255
    ;[box[i], box[j]] = [box[j], box[i]]
    return byte ^ box[(box[i] + box[j]) & 255]
  })
}
const protect = (password) => {
  const padded = Buffer.concat([Buffer.from(password, 'latin1'), PADDING]).subarray(0, 32)
  const id = Buffer.alloc(16, 7)
  const owner = rc4(md5(padded).subarray(0, 5), padded)
  const key = md5(padded, owner, Buffer.from([0xfc, 0xff, 0xff, 0xff]), id).subarray(0, 5)
  const hex = (bytes) => `<${bytes.toString('hex')}>`
  return {
    trailer:
      `/Encrypt << /Filter /Standard /V 1 /R 2 /O ${hex(owner)} /U ${hex(rc4(key, PADDING))} /P -4 >> ` +
      `/ID [${hex(id)} ${hex(id)}]`,
    stream: (body, objectNumber) =>
      rc4(
        md5(key, Buffer.from([objectNumber & 255, objectNumber >> 8, 0, 0, 0])).subarray(0, 10),
        Buffer.from(body, 'latin1'),
      ).toString('latin1'),
  }
}

// Strings here hold one byte per character, so that offsets can be counted.
const write = (name, pages, { font = LATIN, extra = [], outline = [], info, password } = {}) => {
  const protection = password === undefined ? undefined : protect(password)
  const first = 4 + extra.length
  // A page number, and how far up the page.
  const place = ([page, y]) => `[${first + (page - 1) * 2} 0 R /XYZ 0 ${y} 0]`
  const objects = [
    `<< /Type /Catalog /Pages 2 0 R ${outline.length ? `/Outlines ${first + pages.length * 2} 0 R` : ''} >>`,
    `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${first + i * 2} 0 R`).join(' ')}] >>`,
    font,
    ...extra,
  ]
  pages.forEach(({ width = 595, height = 842, rotate = 0, content, links = [] }, i) => {
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Rotate ${rotate} ` +
        `/Resources << /Font << /F1 3 0 R >> ${extra.length ? '/XObject << /I 4 0 R >>' : ''} >> ` +
        `/Annots [${links.map(([rect, target]) => `<< /Type /Annot /Subtype /Link /Border [0 0 0] /Rect [${rect.join(' ')}] ${typeof target === 'string' ? `/A << /S /URI /URI (${target}) >>` : `/Dest ${place(target)}`} >>`).join(' ')}] ` +
        `/Contents ${first + i * 2 + 1} 0 R >>`,
      stream(protection?.stream(content, first + i * 2 + 1) ?? content),
    )
  })

  if (outline.length) {
    // Each item needs the number of its parent, its neighbours and its first and last child.
    const root = objects.push('') // Filled in below.
    const add = (items, parent) => {
      const numbers = items.map(() => objects.push(''))
      items.forEach(({ title, target, items: inner = [], closed }, i) => {
        const children = inner.length ? add(inner, numbers[i]) : undefined
        objects[numbers[i] - 1] =
          `<< /Title (${escape(title)}) /Parent ${parent} 0 R ` +
          (typeof target === 'string' ? `/A << /S /URI /URI (${target}) >> ` : `/Dest ${place(target)} `) +
          (i > 0 ? `/Prev ${numbers[i - 1]} 0 R ` : '') +
          (i < items.length - 1 ? `/Next ${numbers[i + 1]} 0 R ` : '') +
          (children ? `/First ${children[0]} 0 R /Last ${children.at(-1)} 0 R /Count ${closed ? -inner.length : inner.length} ` : '') +
          '>>'
      })
      return numbers
    }
    const top = add(outline, root)
    objects[root - 1] = `<< /Type /Outlines /First ${top[0]} 0 R /Last ${top.at(-1)} 0 R /Count ${top.length} >>`
  }
  const infoNumber = info && objects.push(`<< ${info} >>`)

  let pdf = '%PDF-1.7\n'
  const offsets = objects.map((body, i) => {
    const at = pdf.length
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`
    return at
  })
  const end = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  pdf += offsets.map((at) => `${String(at).padStart(10, '0')} 00000 n \n`).join('')
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R ${infoNumber ? `/Info ${infoNumber} 0 R` : ''} ${protection?.trailer ?? ''} >>\nstartxref\n${end}\n%%EOF\n`
  writeFileSync(new URL(name, samples), Buffer.from(pdf, 'latin1'))
}

const words =
  'The viewer keeps the document and its state while your app decides where every part goes on the screen. ' +
  'Select this text and copy it, zoom in and out, or change the view and check that you stay on the same page. '

const textPage = (title, width = 595, height = 842) => {
  const perLine = Math.floor((width - 120) / 6)
  const lines = []
  let current = ''
  for (const word of words.repeat(30).split(' ')) {
    if (`${current} ${word}`.length > perLine) {
      lines.push(current)
      current = word
    } else current = current ? `${current} ${word}` : word
  }
  const rows = Math.floor((height - 190) / 18)
  return [
    line(title, 60, height - 80, 24),
    ...lines.slice(0, rows).map((text, i) => line(text, 60, height - 120 - i * 18 - Math.floor(i / 6) * 10)).slice(0, rows - 6),
    line(title, 60, 40, 9),
  ].join('\n')
}

write('document.pdf', ['Introduction', 'Second page', 'Last page'].map((title) => ({ content: textPage(title) })))
write('long.pdf', Array.from({ length: 300 }, (_, i) => ({ content: textPage(`Page ${i + 1} of 300`) })))
write(
  'mixed-sizes.pdf',
  [
    ['A4 upright', 595, 842],
    ['A4 sideways', 842, 595],
    ['A5 upright', 420, 595],
    ['Wide slide', 960, 540],
    ['A3 upright', 842, 1191],
    ['A4 upright again', 595, 842],
  ].map(([title, width, height]) => ({ width, height, content: textPage(title, width, height) })),
)
write('rotated.pdf', [0, 90, 180, 270].map((rotate) => ({ rotate, content: textPage(`Turned by ${rotate} degrees`) })))
const chapters = Array.from({ length: 6 }, (_, i) => ({ title: `Chapter ${i + 1}`, page: i * 2 + 2 }))
write(
  'guide.pdf',
  [
    {
      content: [
        line('Contents', 60, 762, 24),
        ...chapters.map(({ title, page }, i) => line(`${title}, page ${page}`, 60, 700 - i * 30, 14)),
        ...chapters.map(({ title }, i) => line(`${title}, second half`, 260, 700 - i * 30, 14)),
        line('Mozilla builds pdf.js, which draws these pages.', 60, 480, 14),
      ].join('\n'),
      links: [
        ...chapters.map(({ page }, i) => [[58, 696 - i * 30, 180, 714 - i * 30], [page, 842]]),
        ...chapters.map(({ page }, i) => [[258, 696 - i * 30, 400, 714 - i * 30], [page, 420]]),
        [[58, 476, 380, 494], 'https://mozilla.github.io/pdf.js/'],
      ],
    },
    ...chapters.flatMap(({ title }) => [{ content: textPage(title) }, { content: textPage(`${title}, continued`) }]),
  ],
  {
    info:
      '/Title (A short guide) /Author (rx-pdf-viewer) /Subject (Links and an outline) /Creator (prepare.mjs) ' +
      '/CreationDate (D:20260102030405Z)',
    outline: [
      { title: 'Contents', target: [1, 842] },
      ...chapters.map(({ title, page }, i) => ({
        title,
        target: [page, 842],
        closed: i > 0,
        items: [
          { title: 'Second half', target: [page, 420] },
          { title: 'Continued', target: [page + 1, 842] },
        ],
      })),
      { title: 'The pdf.js website', target: 'https://mozilla.github.io/pdf.js/' },
    ],
  },
)
write('protected.pdf', [{ content: textPage('You found the password') }], { password: 'open' })
write(
  'chinese.pdf',
  [{ content: 'BT /F1 28 Tf 1 0 0 1 60 740 Tm <4F60597DFF0C4E16754C> Tj ET' }],
  {
    font:
      '<< /Type /Font /Subtype /Type0 /BaseFont /STSong-Light /Encoding /UniGB-UCS2-H /DescendantFonts [<< ' +
      '/Type /Font /Subtype /CIDFontType0 /BaseFont /STSong-Light /CIDSystemInfo << /Registry (Adobe) /Ordering (GB1) /Supplement 2 >> ' +
      '/FontDescriptor << /Type /FontDescriptor /FontName /STSong-Light /Flags 4 /FontBBox [0 -200 1000 900] ' +
      '/ItalicAngle 0 /Ascent 880 /Descent -120 /CapHeight 880 /StemV 80 >> >>] >>',
  },
)
write('scan.pdf', [{ width: 612, height: 792, content: 'q 612 0 0 792 0 0 cm /I Do Q' }], {
  extra: [
    stream(
      readFileSync(here('./scan.jp2'), 'latin1'),
      '/Type /XObject /Subtype /Image /Width 850 /Height 1100 /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /JPXDecode',
    ),
  ],
})
writeFileSync(new URL('broken.pdf', samples), 'This is not a PDF.')
