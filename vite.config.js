import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // Asegúrate de que no haya ninguna configuración de CSS que pueda estar interfiriendo
  // Vite debería detectar automáticamente PostCSS y Tailwind si los archivos de configuración están presentes.
});
