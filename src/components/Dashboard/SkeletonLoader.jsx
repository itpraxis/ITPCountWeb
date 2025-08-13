// src/components/Dashboard/SkeletonLoader.jsx
import React from 'react';
import './SkeletonLoader.css';

const SkeletonLoader = ({ count = 5 }) => {
  return (
    <div className="skeleton-container">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="skeleton-item">
          <div className="skeleton-header">
            <div className="skeleton-avatar" />
            <div className="skeleton-title" />
            <div className="skeleton-date" />
          </div>
          
          <div className="skeleton-image" />
          
          <div className="skeleton-content">
            <div className="skeleton-text" style={{ width: '80%' }} />
            <div className="skeleton-text" style={{ width: '60%' }} />
            <div className="skeleton-text" style={{ width: '90%' }} />
          </div>
          
          <div className="skeleton-actions">
            <div className="skeleton-button" style={{ width: '80px' }} />
            <div className="skeleton-button" style={{ width: '100px' }} />
          </div>
        </div>
      ))}
    </div>
  );
};

export default SkeletonLoader;