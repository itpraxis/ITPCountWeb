// src/components/Dashboard/CaptureItem.jsx

import React from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import './CaptureItem.css';

const CaptureItem = ({ capture, onClick, isSelected }) => {
  const formatDate = (dateValue) => {
    try {
      let date;
      
      if (!dateValue) return 'Fecha no disponible';
      
      // Manejo especial para fechaHoraCaptura (Timestamp)
      if (dateValue.toDate && typeof dateValue.toDate === 'function') {
        date = dateValue.toDate();
      } else if (dateValue instanceof Date) {
        date = dateValue;
      } else {
        date = new Date(dateValue);
      }
      
      return format(date, "dd/MM/yyyy ' ' HH:mm", { locale: es });
    } catch (error) {
      console.error("Error formatting date:", error);
      return 'Fecha inválida';
    }
  };

  // Detectar discrepancia entre fecha del dispositivo y fecha del servidor
  const showDateWarning = capture.fechaHoraCaptura && capture.createdAt &&
    Math.abs(capture.fechaHoraCaptura.toDate() - capture.createdAt.toDate()) > 60000; // 1 minuto

  return (
    <div 
      className={`capture-item ${isSelected ? 'capture-item-selected' : ''}`} 
      onClick={() => onClick(capture)}
    >
      <div className="capture-header">
        <div className="capture-user">
          <div className="user-avatar">
            {capture.userEmail?.charAt(0).toUpperCase() || '?'}
          </div>
          <div className="user-info">
            <h3>{capture.textoBreve || 'Sin descripción'}</h3>
            <p>{capture.userEmail || 'Usuario desconocido'}</p>
            {/* Fecha movida debajo del usuario */}
            <p className="capture-date-small">
              {formatDate(capture.fechaHoraCaptura)}
            </p>
          </div>
        </div>
      </div>
      
      {showDateWarning && (
        <div className="date-warning">
          ⚠️ Fecha del dispositivo diferente a la del servidor
        </div>
      )}
      
      <div className="capture-preview">
        {capture.fotoUrl ? (
          <img 
            src={capture.fotoUrl} 
            alt="Vista previa de la captura" 
            className="preview-image"
          />
        ) : (
          <div className="no-image">
            <span>📷 Sin imagen</span>
          </div>
        )}
      </div>
      
      <div className="capture-details">
        <div className="detail-item">
          <span className="detail-label">Largo Nominal:</span>
          <span className="detail-value">{capture.largoNominal || 'N/A'} m</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Trozos:</span>
          <span className="detail-value">{capture.predictedTrozosCount || 0}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Volumen:</span>
          <span className="detail-value">{capture.predictedVolume?.toFixed(3) || '0.000'} m³</span>
        </div>
      </div>
      
      {/* Botón "Ver detalle" solo */}
      <div className="capture-actions">
        <button className="action-button view-btn">
          Ver detalle
        </button>
      </div>
    </div>
  );
};

export default CaptureItem;