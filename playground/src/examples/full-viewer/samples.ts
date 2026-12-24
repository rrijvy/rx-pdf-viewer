export type OpenFile = { name: string; source: string | ArrayBuffer }

/** File, title and note. `scripts/prepare.mjs` writes the files. */
export const SAMPLES = [
  ['document.pdf', 'Short document', '3 pages'],
  ['guide.pdf', 'Links and outline', '13 pages'],
  ['long.pdf', 'Long document', '300 pages'],
  ['mixed-sizes.pdf', 'Mixed page sizes', '6 pages'],
  ['rotated.pdf', 'Rotated pages', '4 pages'],
  ['chinese.pdf', 'Chinese text', '1 page'],
  ['scan.pdf', 'Scanned image', '1 page'],
  ['protected.pdf', 'Protected file', 'Password: open'],
  ['broken.pdf', 'Broken file', 'Shows the error'],
]

export const sample = (name: string): OpenFile => ({ name, source: `/samples/${name}` })
