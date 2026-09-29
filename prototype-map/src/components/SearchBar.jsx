import React, { useState } from 'react';

const SearchBar = ({ onSearch, isLoading, error }) => {
  const [query, setQuery] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim()) {
      onSearch(query.trim());
    }
  };

  return (
    <div className="search-bar-container">
      <form onSubmit={handleSubmit} className="search-form">
        <input 
          type="text" 
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search city or state (e.g. Delhi)"
          className="search-input"
          disabled={isLoading}
        />
        <button type="submit" disabled={isLoading} className="search-button">
          {isLoading ? 'Searching...' : 'Search'}
        </button>
      </form>
      {error && (
        <div className="search-error">
          <p><strong>API Error:</strong> {error}</p>
        </div>
      )}
    </div>
  );
};

export default SearchBar;
