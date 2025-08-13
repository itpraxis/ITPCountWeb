// src/utils/pagination.js
export const paginate = (items, currentPage, itemsPerPage) => {
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const totalPages = Math.ceil(items.length / itemsPerPage);
  
  return {
    items: items.slice(startIndex, endIndex),
    currentPage,
    totalPages,
    hasPrevious: currentPage > 1,
    hasNext: currentPage < totalPages,
    startIndex,
    endIndex
  };
};

export const filterAndSortCaptures = (captures, filters) => {
  let filtered = [...captures];
  
  if (filters.searchTerm) {
    const searchTerm = filters.searchTerm.toLowerCase();
    filtered = filtered.filter(capture => 
      (capture.textoBreve || '').toLowerCase().includes(searchTerm) ||
      (capture.userEmail || '').toLowerCase().includes(searchTerm)
    );
  }
  
  if (filters.dateRange?.start && filters.dateRange?.end) {
    // Log para depuración
    console.log("🔍 Filtro de fechas aplicado:");
    console.log("  Rango:", filters.dateRange);
    
    // Convertir a UTC para evitar desfase de zona horaria
    const startDate = new Date(Date.UTC(
      parseInt(filters.dateRange.start.substring(0, 4)),
      parseInt(filters.dateRange.start.substring(5, 7)) - 1,
      parseInt(filters.dateRange.start.substring(8, 10)),
      0, 0, 0, 0
    ));
    
    const endDate = new Date(Date.UTC(
      parseInt(filters.dateRange.end.substring(0, 4)),
      parseInt(filters.dateRange.end.substring(5, 7)) - 1,
      parseInt(filters.dateRange.end.substring(8, 10)),
      23, 59, 59, 999
    ));
    
    console.log("  Fecha inicio (UTC):", startDate.toISOString());
    console.log("  Fecha fin (UTC):", endDate.toISOString());
    
    filtered = filtered.filter(capture => {
      const captureDate = capture.fechaHoraCaptura ? capture.fechaHoraCaptura.toDate() : null;
      if (!captureDate) return false;
      
      // Convertir la fecha de captura a UTC para comparación
      const captureUTC = new Date(Date.UTC(
        captureDate.getFullYear(),
        captureDate.getMonth(),
        captureDate.getDate(),
        captureDate.getHours(),
        captureDate.getMinutes(),
        captureDate.getSeconds(),
        captureDate.getMilliseconds()
      ));
      
      return captureUTC >= startDate && captureUTC <= endDate;
    });
    
    console.log("  Registros después del filtro:", filtered.length);
  }
  
  // Ordenar por createdAt o fechaHoraCaptura
  filtered.sort((a, b) => {
    const dateA = (a.createdAt || a.fechaHoraCaptura)?.seconds || 0;
    const dateB = (b.createdAt || b.fechaHoraCaptura)?.seconds || 0;
    return dateB - dateA;
  });
  
  return filtered;
};