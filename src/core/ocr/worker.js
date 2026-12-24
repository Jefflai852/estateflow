export function localWorker(createWorker, language) {
  const path = new URL('/ocr/', location.href).href
  // Language-load failures are reported via errorHandler even when
  // Tesseract's startup promise stays pending.
  return new Promise((resolve, reject) => {
    createWorker(language, 1, {
      workerPath: path + 'worker.min.js',
      workerBlobURL: false,
      corePath: path + 'tesseract-core-lstm.wasm.js',
      langPath: path.slice(0, -1),
      cacheMethod: 'none',
      gzip: false,
      errorHandler: reject,
    }).then(resolve, reject)
  })
}
