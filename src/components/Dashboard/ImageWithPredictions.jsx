// src/components/Dashboard/ImageWithPredictions.jsx
import React, { useEffect, useRef, useState, useCallback } from 'react';
import './ImageWithPredictions.css';

const ImageWithPredictions = ({ 
  imageUrl, 
  trozos = [], 
  diameters = [], 
  onLoad, 
  onError 
}) => {
  const canvasRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [imageDimensions, setImageDimensions] = useState(null);

  // Función de depuración
  const debugLog = useCallback((msg, data) => {
    console.log(`[ImageWithPredictions] ${msg}`, data || '');
  }, []);

  useEffect(() => {
    debugLog("Componente montado", { imageUrl, trozosCount: trozos.length, diametersCount: diameters.length });
    
    if (!imageUrl) {
      setError("URL de imagen no proporcionada");
      setLoading(false);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) {
      setError("Canvas no disponible");
      setLoading(false);
      return;
    }

    const ctx = canvas.getContext('2d');
    const img = new Image();
    
    // Habilitar carga de imágenes de otros dominios
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      debugLog("Imagen cargada", { 
        naturalWidth: img.naturalWidth, 
        naturalHeight: img.naturalHeight 
      });

      // Ajustar canvas al tamaño del contenedor
      const container = canvas.parentElement;
      const displayWidth = container.clientWidth;
      const displayHeight = 500; // Altura fija como en tu CSS
      
      canvas.width = displayWidth;
      canvas.height = displayHeight;
      
      // Limpiar canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Dibujar imagen con ajuste de aspecto
      const aspectRatio = img.naturalWidth / img.naturalHeight;
      let drawWidth, drawHeight, offsetX = 0, offsetY = 0;
      
      if (displayWidth / displayHeight > aspectRatio) {
        drawHeight = displayHeight;
        drawWidth = drawHeight * aspectRatio;
        offsetX = (displayWidth - drawWidth) / 2;
      } else {
        drawWidth = displayWidth;
        drawHeight = drawWidth / aspectRatio;
        offsetY = (displayHeight - drawHeight) / 2;
      }
      
      ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);

      // Dibujar predicciones si existen
      if (Array.isArray(trozos) && trozos.length > 0 && Array.isArray(diameters)) {
        debugLog("Dibujando predicciones", { trozos: trozos.length });
        
        trozos.forEach((trozo, index) => {
          const diameter = diameters[index];
          if (!trozo || diameter === undefined) return;

          // Convertir coordenadas de 0-1 a píxeles en el canvas
          const x = offsetX + (trozo.x * drawWidth);
          const y = offsetY + (trozo.y * drawHeight);
          const width = trozo.width * drawWidth;
          const height = trozo.height * drawHeight;

          // Dibujar elipse (trozo)
          ctx.beginPath();
          ctx.ellipse(
            x + width / 2,
            y + height / 2,
            width / 2,
            height / 2,
            0,
            0,
            2 * Math.PI
          );
          ctx.strokeStyle = '#99FF66'; // Verde lima
          ctx.lineWidth = 3;
          ctx.stroke();

          // Dibujar texto del diámetro
          ctx.fillStyle = '#99FF66';
          ctx.font = 'bold 16px Arial';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(
            `${Math.round(diameter)}`, // Solo el número entero
            x + width / 2,
            y + height / 2
          );
        });
      } else {
        debugLog("Sin datos de predicción para dibujar");
      }

      setLoading(false);
      setError(null);
      if (onLoad) onLoad();
    };

    img.onerror = (e) => {
      debugLog("Error al cargar imagen", e);
      setError("Error al cargar la imagen");
      setLoading(false);
      if (onError) onError(e);
    };

    img.src = imageUrl;

    // Cleanup
    return () => {
      debugLog("Componente desmontado");
    };
  }, [imageUrl, trozos, diameters, onLoad, onError, debugLog]);

  return (
    <div className="image-with-predictions-container">
      <canvas 
        ref={canvasRef} 
        className="image-with-predictions-canvas"
      />
      
      {loading && (
        <div className="image-with-predictions-loading">
          <div className="spinner"></div>
          <p>Cargando imagen...</p>
        </div>
      )}
      
      {error && !loading && (
        <div className="image-with-predictions-error">
          {error}
        </div>
      )}
    </div>
  );
};

// ✅ LÍNEA QUE FALTABA - AHORA ESTÁ INCLUIDA
export default ImageWithPredictions;