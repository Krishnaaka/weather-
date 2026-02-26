import { useState } from 'react';

export default function SearchBar({ onSearch, loading }) {
  const [value, setValue] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const city = value.trim();
    if (city) onSearch(city);
  };

  return (
    <form className="search-bar" onSubmit={handleSubmit}>
      <input
        id="city-input"
        className="search-input"
        type="text"
        placeholder="Search city… e.g. London, Tokyo"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        autoComplete="off"
        spellCheck="false"
        disabled={loading}
      />
      <button
        id="search-btn"
        className="search-btn"
        type="submit"
        disabled={loading || !value.trim()}
      >
        {loading ? 'Loading…' : 'Search'}
      </button>
    </form>
  );
}
