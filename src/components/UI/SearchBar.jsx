// src/components/UI/SearchBar.jsx
import React, { useState, useEffect } from 'react';
import { FaSearch } from 'react-icons/fa';
import './SearchBar.css';

const SearchBar = ({ onSearch, value = '', placeholder = "Buscar..." }) => {
  const [searchTerm, setSearchTerm] = useState(value);
  const [isTyping, setIsTyping] = useState(false);
  
  useEffect(() => {
    setSearchTerm(value);
  }, [value]);
  
  useEffect(() => {
    if (searchTerm === '') {
      onSearch('');
      setIsTyping(false);
      return;
    }
    
    setIsTyping(true);
    
    const handler = setTimeout(() => {
      onSearch(searchTerm);
      setIsTyping(false);
    }, 500);
    
    return () => {
      clearTimeout(handler);
    };
  }, [searchTerm, onSearch]);
  
  const handleChange = (e) => {
    setSearchTerm(e.target.value);
  };
  
  return (
    <div className="search-bar">
      <FaSearch className="search-icon" />
      <input
        type="text"
        placeholder={placeholder}
        value={searchTerm}
        onChange={handleChange}
        className={isTyping ? 'typing' : ''}
      />
      {isTyping && <div className="search-loading" />}
    </div>
  );
};

export default SearchBar;