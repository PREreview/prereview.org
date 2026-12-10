import { getLocale } from './dom.ts'
import { translateSpotlightBanner } from './locales/index.ts'

const eightWeeksInSeconds = 8 * 7 * 24 * 60 * 60

export class SpotlightBanner extends HTMLElement {
  static element = 'spotlight-banner' as const

  connectedCallback() {
    const id = this.dataset['spotlightBannerId']

    if (typeof id !== 'string') {
      return
    }

    const t = translateSpotlightBanner(getLocale(this))

    const button = document.createElement('button')
    button.type = 'button'
    button.classList.add('dismiss')
    button.append(t('dismiss')())

    button.addEventListener('click', () => {
      this.remove()

      document.cookie = `dismiss-spotlight-banner-${id}=true; max-age=${eightWeeksInSeconds}; Path=/;`
    })

    this.append(button)
  }
}

window.customElements.define(SpotlightBanner.element, SpotlightBanner)

declare global {
  interface HTMLElementTagNameMap {
    [SpotlightBanner.element]: SpotlightBanner
  }
}
