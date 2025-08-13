// src/screens/DashboardScreen.jsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { 
  collection, 
  query, 
  where, 
  getDocs,
  doc,
  getDoc
} from 'firebase/firestore';
import { auth, db } from '../utils/firebaseConfig';
import CaptureItem from '../components/Dashboard/CaptureItem';
import SkeletonLoader from '../components/Dashboard/SkeletonLoader';
import PaginationControls from '../components/Dashboard/PaginationControls';
import SearchBar from '../components/UI/SearchBar';
import { filterAndSortCaptures, paginate } from '../utils/pagination';
import ImageWithPredictions from '../components/Dashboard/ImageWithPredictions';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import './DashboardScreen.css';

// Corrección de íconos de Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const ITEMS_PER_PAGE = 20;

const DashboardScreen = () => {
  const [user] = useAuthState(auth);
  const [captures, setCaptures] = useState([]);
  const [filteredCaptures, setFilteredCaptures] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCapture, setSelectedCapture] = useState(null);
  const [allowedUserEmails, setAllowedUserEmails] = useState(null);
  const [filters, setFilters] = useState({
    searchTerm: '',
    dateRange: getInitialDateRange(),
  });
  const [isFilterApplied, setIsFilterApplied] = useState(false);
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);
  const hasInitialLoad = useRef(false);

  function getInitialDateRange() {
    const today = new Date();
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    return {
      start: firstDayOfMonth.toISOString().split('T')[0],
      end: today.toISOString().split('T')[0]
    };
  }

  const determineAllowedUsers = useCallback(async () => {
    if (!user || !user.email) {
      setAllowedUserEmails([]);
      return;
    }
    
    try {
      const userAccessDocRef = doc(db, "user_access_control", user.email);
      const userAccessDocSnap = await getDoc(userAccessDocRef);
      
      if (userAccessDocSnap.exists()) {
        const data = userAccessDocSnap.data();
        if (Array.isArray(data.managedUsers) && data.managedUsers.length > 0) {
          setAllowedUserEmails(data.managedUsers);
        } else {
          setAllowedUserEmails([user.email]);
        }
      } else {
        setAllowedUserEmails(['__ALL_USERS__']);
      }
      
    } catch (error) {
      console.error("[Access Control] Error al determinar usuarios permitidos:", error);
      setAllowedUserEmails([user.email]);
    }
  }, [user]);

  const loadCaptures = useCallback(async () => {
    if (!allowedUserEmails || allowedUserEmails.length === 0) {
      setCaptures([]);
      setFilteredCaptures([]);
      setIsLoading(false);
      return;
    }
    
    try {
      setIsLoading(true);
      
      const q = query(
        collection(db, 'registros_fotos'),
        where('userEmail', 'in', allowedUserEmails)
      );
      
      const querySnapshot = await getDocs(q);
      const allCaptures = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        
        if (!data.createdAt && data.fechaHoraCaptura) {
          data.createdAt = data.fechaHoraCaptura;
        }
        if (!data.createdAt) {
          data.createdAt = { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 };
        }
        
        allCaptures.push({
          id: doc.id,
          ...data
        });
      });
      
      allCaptures.sort((a, b) => {
        const dateA = a.createdAt?.seconds || 0;
        const dateB = b.createdAt?.seconds || 0;
        return dateB - dateA;
      });
      
      setCaptures(allCaptures);
      const initialFiltered = filterAndSortCaptures(allCaptures, filters);
      setFilteredCaptures(initialFiltered);
      setCurrentPage(1);
      setIsFilterApplied(true);
      
    } catch (error) {
      console.error("Dashboard: Error al cargar capturas:", error);
      setError("No se pudieron cargar los registros.");
    } finally {
      setIsLoading(false);
    }
  }, [allowedUserEmails, filters]);

  useEffect(() => {
    if (!hasInitialLoad.current) {
      determineAllowedUsers();
      hasInitialLoad.current = true;
    }
  }, [determineAllowedUsers]);

  useEffect(() => {
    if (allowedUserEmails !== null && !isFilterApplied) {
      loadCaptures();
    }
  }, [allowedUserEmails, isFilterApplied, loadCaptures]);

  const handleSearch = useCallback((searchTerm) => {
    setFilters(prev => ({
      ...prev,
      searchTerm
    }));
  }, []);

  const handleDateChange = useCallback((dateRange) => {
    setFilters(prev => ({
      ...prev,
      dateRange: { ...dateRange }
    }));
  }, []);

  const handleApplyFilters = useCallback(() => {
    if (captures.length === 0) return;
    
    const filtered = filterAndSortCaptures(captures, filters);
    setFilteredCaptures(filtered);
    setCurrentPage(1);
    setIsFilterApplied(true);
  }, [captures, filters]);

  const clearFilters = useCallback(() => {
    const initialDateRange = getInitialDateRange();
    const newFilters = {
      searchTerm: '',
      dateRange: initialDateRange,
    };
    
    setFilters(newFilters);
    
    if (captures.length > 0) {
      const filtered = filterAndSortCaptures(captures, newFilters);
      setFilteredCaptures(filtered);
      setCurrentPage(1);
    }
  }, [captures]);

  const handlePageChange = useCallback((page) => {
    setCurrentPage(page);
  }, []);

  const handleCaptureClick = (capture) => {
    setSelectedCapture(capture);
  };

  const handleCloseModal = () => {
    setSelectedCapture(null);
  };

  const exportToPDF = useCallback((capture) => {
    import('html2pdf.js').then((module) => {
      const html2pdf = module.default;
      
      const button = document.querySelector('.export-pdf-btn');
      const originalDisplay = button?.style.display;
      if (button) button.style.display = 'none';
      
      const opt = {
        margin: 8,
        filename: `captura_${capture.id}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { 
          unit: 'mm', 
          format: 'letter', 
          orientation: 'landscape' 
        }
      };
      
      const element = document.querySelector('.modal-content');
      
      html2pdf().from(element).set(opt).save().finally(() => {
        if (button) button.style.display = originalDisplay || '';
      });
    }).catch(error => {
      console.error('Error al generar PDF:', error);
      alert('Error al generar el PDF. Por favor, intenta de nuevo.');
    });
  }, []);

  const exportToExcel = useCallback(() => {
    if (!window.XLSX) {
      alert("La librería XLSX no está cargada.");
      return;
    }

    if (filteredCaptures.length === 0) {
      alert("No hay datos para exportar.");
      return;
    }

    const data = filteredCaptures.map(capture => {
      const captureDate = capture.fechaHoraCaptura ? new Date(capture.fechaHoraCaptura.toDate()) : null;
      const formattedDate = captureDate ? captureDate.toLocaleDateString() : '';
      const formattedTime = captureDate ? captureDate.toLocaleTimeString() : '';
      
      const diameterMap = {};
      capture.predictedDiameters?.forEach(diameter => {
        const roundedDiameter = Math.round(diameter * 10) / 10;
        const key = `${roundedDiameter}cm`;
        diameterMap[key] = (diameterMap[key] || 0) + 1;
      });
      
      const diametersString = Object.entries(diameterMap)
        .map(([diameter, count]) => `${diameter}: ${count}`)
        .join('; ');

      const coordenadas = capture.coordenadas || {};
      const latitud = coordenadas.latitud !== undefined && coordenadas.latitud !== null ? coordenadas.latitud : '';
      const longitud = coordenadas.longitud !== undefined && coordenadas.longitud !== null ? coordenadas.longitud : '';
      const altitud = coordenadas.altitud !== undefined && coordenadas.altitud !== null ? coordenadas.altitud : '';

      return {
        Fecha: formattedDate,
        Hora: formattedTime,
        Descripción: capture.textoBreve || '',
        Usuario: capture.userEmail || capture.userId || '',
        'Largo Nominal (m)': capture.largoNominal || '',
        Trozos: capture.predictedTrozosCount || '',
        'Volumen Total (m³)': capture.predictedVolume?.toFixed(3) || '',
        Latitud: latitud,
        Longitud: longitud,
        Altitud: altitud,
        'Clases de Diámetro (CLD: Ocurrencias)': diametersString || ''
      };
    });

    const ws = window.XLSX.utils.json_to_sheet(data);
    const wb = window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(wb, ws, "Capturas");
    window.XLSX.writeFile(wb, "capturas_filtradas.xlsx");
  }, [filteredCaptures]);

  const renderContent = () => {
    if (isLoading) {
      return <SkeletonLoader count={ITEMS_PER_PAGE} />;
    }
    
    if (error) {
      return (
        <div className="error-message">
          <p>{error}</p>
          <button onClick={loadCaptures}>Reintentar</button>
        </div>
      );
    }
    
    if (filteredCaptures.length === 0) {
      return (
        <div className="no-data-message">
          <p>No se encontraron registros con los filtros actuales.</p>
          <button onClick={loadCaptures}>Cargar todos los registros</button>
        </div>
      );
    }
    
    const totalPages = Math.max(1, Math.ceil(filteredCaptures.length / ITEMS_PER_PAGE));
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    const paginatedCaptures = filteredCaptures.slice(startIndex, endIndex);

    return (
      <>
        <div className="captures-grid">
          {paginatedCaptures.map(capture => (
            <CaptureItem 
              key={capture.id} 
              capture={capture} 
              onClick={handleCaptureClick}
              isSelected={selectedCapture?.id === capture.id}
            />
          ))}
        </div>
        
        {totalPages > 1 ? (
          <PaginationControls
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={handlePageChange}
            isLoading={false}
          />
        ) : (
          <div style={{ 
            textAlign: 'center', 
            padding: '1rem', 
            color: '#666', 
            fontSize: '0.9rem' 
          }}>
            {filteredCaptures.length} registro(s) • Página 1 de {totalPages}
          </div>
        )}
      </>
    );
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>Filtros:&nbsp;</h1>
        
        <div className="dashboard-actions">
          <SearchBar 
            onSearch={handleSearch} 
            value={filters.searchTerm}
            placeholder="Buscar por descripción o usuario..." 
          />
          
          <div className="date-filter">
            <input 
              type="date" 
              value={filters.dateRange?.start || ''}
              onChange={e => handleDateChange({ 
                ...filters.dateRange, 
                start: e.target.value 
              })} 
            />
            <span>a</span>
            <input 
              type="date" 
              value={filters.dateRange?.end || ''}
              onChange={e => handleDateChange({ 
                ...filters.dateRange, 
                end: e.target.value 
              })} 
            />
          </div>
          
          <button 
            className="apply-filters-btn"
            onClick={handleApplyFilters}
            disabled={isLoading}
          >
            Aplicar filtros
          </button>
          
          <button 
            className="clear-filters-btn"
            onClick={clearFilters}
          >
            Limpiar filtros
          </button>
          
          <button 
            className="export-btn"
            onClick={exportToExcel}
            disabled={filteredCaptures.length === 0}
          >
            Exportar a Excel
          </button>

          <button 
            className="view-map-btn"
            onClick={() => setIsMapModalOpen(true)}
            disabled={filteredCaptures.length === 0}
          >
            Ver en Mapa
          </button>
        </div>
      </div>
      
      <div className="dashboard-content">
        {renderContent()}
      </div>
      
      {selectedCapture && (
        <div className="modal-overlay" onClick={handleCloseModal}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={handleCloseModal}>×</button>
            
            <div className="detail-header">
              <h2>Detalle de la captura</h2>
            </div>
            
            <div className="detail-info-above-image">
              <div className="info-row">
                <span className="info-label">Descripción:</span>
                <span className="info-value">{selectedCapture.textoBreve}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Usuario:</span>
                <span className="info-value">{selectedCapture.userEmail || selectedCapture.userId || 'Desconocido'}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Fecha:</span>
                <span className="info-value">
                  {selectedCapture.fechaHoraCaptura 
                    ? new Date(selectedCapture.fechaHoraCaptura.toDate()).toLocaleDateString('es-ES', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      }) 
                    : 'Fecha no disponible'
                  }
                </span>
              </div>
              <div className="info-row">
                <span className="info-label">Largo Nominal:</span>
                <span className="info-value">{selectedCapture.largoNominal} m</span>
              </div>
              <div className="info-row">
                <span className="info-label">Trozos:</span>
                <span className="info-value">{selectedCapture.predictedTrozosCount}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Volumen Total:</span>
                <span className="info-value">{selectedCapture.predictedVolume?.toFixed(3)} m³</span>
              </div>
            </div>
            
            <div className="detail-body">
              <div className="detail-image-container-large">
                {selectedCapture && (
                  <ImageWithPredictions 
                    imageUrl={selectedCapture.fotoUrl}
                    trozos={selectedCapture.predictedTrozos || []}
                    diameters={selectedCapture.predictedDiameters || []}
                    onLoad={() => console.log('Imagen con predicciones cargada')}
                    onError={(error) => console.error('Error en ImageWithPredictions:', error)}
                  />
                )}
              </div>
              
              <div className="detail-diameter-table">
                {Array.isArray(selectedCapture.predictedDiameters) && selectedCapture.predictedDiameters.length > 0 ? (
                  <div className="diameter-list">
                    <div className="diameter-table-header">
                      <span className="diameter-header-label">CLD</span>
                      <span className="diameter-header-count">Ocurrencias</span>
                    </div>
                    {Object.entries(groupDiameters(selectedCapture.predictedDiameters))
                      .sort(([a], [b]) => parseInt(a) - parseInt(b))
                      .map(([diameter, count]) => {
                        const diameterValue = Math.round(parseFloat(diameter));
                        return (
                          <div key={diameter} className="diameter-item">
                            <span className="diameter-label right-align">{diameterValue}</span>
                            <span className="diameter-count">{count}</span>
                          </div>
                        );
                      })}
                  </div>
                ) : (
                  <p>No hay datos de diámetro</p>
                )}
              </div>

              <div className="modal-actions">
                <button 
                  className="export-pdf-btn no-print"
                  onClick={(e) => {
                    e.stopPropagation();
                    exportToPDF(selectedCapture);
                  }}
                >
                  Exportar como PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isMapModalOpen && (
        <div className="modal-overlay" onClick={() => setIsMapModalOpen(false)}>
          <div className="modal-content map-modal" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setIsMapModalOpen(false)}>×</button>
            <h2>Ubicación de las Capturas</h2>
            
            <div className="map-container">
              <MapContainer
				  center={
					filteredCaptures.find(c => c.coordenadas?.latitud && c.coordenadas?.longitud)
					  ? [
						  filteredCaptures.find(c => c.coordenadas?.latitud && c.coordenadas?.longitud).coordenadas.latitud,
						  filteredCaptures.find(c => c.coordenadas?.latitud && c.coordenadas?.longitud).coordenadas.longitud
						]
					  : [-33.4489, -70.6693] // Centro por defecto (Santiago)
				  }
                zoom={10}
                style={{ height: '600px', width: '100%' }}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                />
                
                {filteredCaptures
                  .filter(capture => capture.coordenadas?.latitud && capture.coordenadas?.longitud)
                  .map((capture) => (
                    <Marker
                      key={capture.id}
                      position={[capture.coordenadas.latitud, capture.coordenadas.longitud]}
                    >
                      <Popup>
                        <div style={{ fontSize: '14px' }}>
                          <strong>Descripción:</strong> {capture.textoBreve || 'N/A'}<br />
                          <strong>Usuario:</strong> {capture.userEmail || 'Desconocido'}<br />
                          <strong>Fecha:</strong> {capture.fechaHoraCaptura 
                            ? new Date(capture.fechaHoraCaptura.toDate()).toLocaleString('es-ES') 
                            : 'N/A'}<br />
                          <strong>Largo Nominal:</strong> {capture.largoNominal || 'N/A'} m<br />
                          <strong>Trozos:</strong> {capture.predictedTrozosCount || 0}<br />
                          <strong>Volumen Total:</strong> {capture.predictedVolume?.toFixed(3) || '0.000'} m³
                        </div>
                      </Popup>
                    </Marker>
                  ))}
              </MapContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const groupDiameters = (diameters) => {
  const grouped = {};
  diameters.forEach(d => {
    const rounded = Math.round(d * 10) / 10;
    const key = rounded.toFixed(1);
    grouped[key] = (grouped[key] || 0) + 1;
  });
  return grouped;
};

export default DashboardScreen;