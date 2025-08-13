// src/main.jsx (probablemente ya existe en tu proyecto)
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'  // Asegúrate que esta ruta sea correcta

// Si usas Bootstrap u otros estilos globales
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)