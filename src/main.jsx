import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './graphics.css'
import './utilities/quietAnimations.js'
import { ready } from './settings.js'
import App from './App.jsx'

ready.then(() =>
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
)
