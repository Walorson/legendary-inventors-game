import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './graphics.css'
import './settings.js'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
