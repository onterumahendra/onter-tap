import '@fontsource/andika/latin-400.css'
import '@fontsource/andika/latin-700.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import { createAppRouter } from './app/router'
import { copy } from './copy/en'
import './styles/index.css'

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error(copy.rootMissingMessage)
}

createRoot(rootElement).render(
  <StrictMode>
    <RouterProvider router={createAppRouter()} />
  </StrictMode>,
)
