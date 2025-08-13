// src/components/Dashboard/PaginationControls.jsx
import React from 'react';
import { IoChevronBack, IoChevronForward } from 'react-icons/io5';
import './PaginationControls.css';

const PaginationControls = ({ 
  currentPage, 
  totalPages, 
  onPageChange, 
  isLoading,
  position = "bottom"
}) => {
  const handlePrevious = () => {
    if (currentPage > 1 && !isLoading) {
      onPageChange(currentPage - 1);
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages && !isLoading) {
      onPageChange(currentPage + 1);
    }
  };

  const getPageNumbers = () => {
    const pages = [];
    const total = Math.min(totalPages, 5);
    
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= 3; i++) pages.push(i);
        pages.push('...');
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1);
        pages.push('...');
        for (let i = totalPages - 2; i <= totalPages; i++) pages.push(i);
      } else {
        pages.push(1);
        pages.push('...');
        pages.push(currentPage - 1);
        pages.push(currentPage);
        pages.push(currentPage + 1);
        pages.push('...');
        pages.push(totalPages);
      }
    }
    
    return pages;
  };

  return (
    <div className={`pagination-controls ${position}`}>
      <button 
        className="pagination-btn prev" 
        onClick={handlePrevious}
        disabled={currentPage === 1 || isLoading}
      >
        <IoChevronBack /> Anterior
      </button>
      
      <div className="page-numbers">
        {getPageNumbers().map((page, index) => (
          page === '...' ? (
            <span key={`dots-${index}`} className="pagination-dots">...</span>
          ) : (
            <button
              key={page}
              className={`pagination-btn page ${currentPage === page ? 'active' : ''}`}
              onClick={() => !isLoading && onPageChange(page)}
              disabled={isLoading}
            >
              {page}
            </button>
          )
        ))}
      </div>
      
      <button 
        className="pagination-btn next" 
        onClick={handleNext}
        disabled={currentPage === totalPages || isLoading}
      >
        Siguiente <IoChevronForward />
      </button>
    </div>
  );
};

export default PaginationControls;