import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { resolve } from 'node:path'

// Ship the same local worker and integer language models for web and Capacitor.
export function prepareOcr({ root, publicDir }) {
  const out = resolve(publicDir, 'ocr')
  mkdirSync(out, { recursive: true })
  for (const file of [
    'tesseract.js/dist/worker.min.js',
    'tesseract.js/dist/worker.min.js.LICENSE.txt',
    'tesseract.js-core/tesseract-core-lstm.wasm.js',
  ]) {
    copyFileSync(resolve(root, 'node_modules', file), resolve(out, file.split('/').pop()))
  }
  for (const lang of ['eng', 'chi_tra', 'chi_sim']) {
    const file = resolve(
      root,
      'node_modules/@tesseract.js-data',
      lang,
      '4.0.0_best_int',
      lang + '.traineddata.gz',
    )
    writeFileSync(resolve(out, lang + '.traineddata'), gunzipSync(readFileSync(file)))
  }
}
