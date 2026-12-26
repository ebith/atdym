import { hydrate } from 'preact'
import App from './App'

const props = JSON.parse(document.querySelector<HTMLScriptElement>('#props')!.textContent!)
hydrate(<App {...props} />, document.querySelector('#app')!)
