import type { App } from 'vue'
import { Icon } from './Icon'
import { BaseButton } from './Button'
import { SearchBox } from './SearchBox'
import { TablePage } from './TablePage'

export const setupGlobCom = (app: App<Element>): void => {
  app.component('Icon', Icon)
  app.component('BaseButton', BaseButton)
  app.component('SearchBox', SearchBox)
  app.component('TablePage', TablePage)
}
