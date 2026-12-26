import React from 'react'
import { hydrateRoot } from 'react-dom/client'
import App from './App'

const props = JSON.parse(document.querySelector<HTMLScriptElement>('#props')!.textContent!)
hydrateRoot(document.querySelector('#app')!, <App {...props} />)
