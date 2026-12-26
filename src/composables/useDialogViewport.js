// 手機鍵盤彈出時按實際可見高度調整對話框，避免輸入區被鍵盤或標題遮住。
import { watch } from 'vue'

// Safari can pan and shrink the visual viewport without resizing the layout viewport.
export function useDialogViewport(dialog, sheet) {
  watch(
    sheet,
    (name, _, cleanup) => {
      if (!name) return
      const element = dialog.value
      const viewport = window.visualViewport
      document.body.classList.add('locked')
      let frame
      function adjust() {
        cancelAnimationFrame(frame)
        frame = requestAnimationFrame(() => {
          const top = viewport.scale === 1 ? viewport.offsetTop : 0
          const height = viewport.scale === 1 ? viewport.height : window.innerHeight
          element.style.setProperty('--visible-height', height + 'px')
          element.style.setProperty('--visible-top', top + 'px')
          element.style.setProperty(
            '--covered-bottom',
            Math.max(0, window.innerHeight - top - height) + 'px',
          )
          const field = element.querySelector('textarea:focus')
          if (field && viewport.scale === 1) {
            const box = field.getBoundingClientRect()
            const header = element.querySelector('.sheet-top').getBoundingClientRect()
            if (box.top < header.bottom || box.bottom > top + height)
              field.scrollIntoView({ block: 'center' })
          }
        })
      }
      if (viewport) {
        adjust()
        viewport.addEventListener('resize', adjust)
        viewport.addEventListener('scroll', adjust)
      }
      cleanup(() => {
        document.body.classList.remove('locked')
        cancelAnimationFrame(frame)
        viewport?.removeEventListener('resize', adjust)
        viewport?.removeEventListener('scroll', adjust)
      })
    },
    { flush: 'post' },
  )
}
