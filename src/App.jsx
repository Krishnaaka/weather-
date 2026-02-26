import { useState, useCallback } from 'react';
import SearchBar from './components/SearchBar';
import WeatherCard from './components/WeatherCard';
import WeatherDetails from './components/WeatherDetails';
import LoadingSpinner from './components/LoadingSpinner';
import ErrorMessage from './components/ErrorMessage';
import IndiaMap from './components/IndiaMap';
import './index.css';

// ── Open-Meteo: 100% free, no API key needed ──────────────────────────────
const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast';

const WEATHER_PARAMS = [
  'temperature_2m',
  'relative_humidity_2m',
  'apparent_temperature',
  'wind_speed_10m',
  'visibility',
  'weather_code',
].join(',');

async function fetchWeatherForCity(city) {
  // 1) Geocode city → lat/lon
  const geoRes = await fetch(
    `${GEO_URL}?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
  );
  if (!geoRes.ok) throw new Error('Geocoding service unavailable. Try again later.');
  const geoData = await geoRes.json();

  if (!geoData.results?.length) {
    throw new Error(`City "${city}" not found. Check the spelling and try again.`);
  }

  const { name, country, country_code, latitude, longitude } = geoData.results[0];

  // 2) Fetch current weather
  const wxRes = await fetch(
    `${WEATHER_URL}?latitude=${latitude}&longitude=${longitude}&current=${WEATHER_PARAMS}&wind_speed_unit=kmh&timezone=auto`
  );
  if (!wxRes.ok) throw new Error('Weather service unavailable. Try again later.');
  const wxData = await wxRes.json();

  const cur = wxData.current;
  return {
    name,
    country,
    country_code,
    temp: Math.round(cur.temperature_2m),
    feelsLike: Math.round(cur.apparent_temperature),
    humidity: cur.relative_humidity_2m,
    windSpeed: Math.round(cur.wind_speed_10m),
    visibility: cur.visibility != null ? (cur.visibility / 1000).toFixed(1) : null,
    weatherCode: cur.weather_code,
  };
}

// ── WMO Weather Code → { emoji, label } ──────────────────────────────────
export function decodeWeatherCode(code) {
  if (code === 0) return { emoji: '☀️', label: 'Clear sky' };
  if (code === 1) return { emoji: '🌤️', label: 'Mainly clear' };
  if (code === 2) return { emoji: '⛅', label: 'Partly cloudy' };
  if (code === 3) return { emoji: '☁️', label: 'Overcast' };
  if ([45, 48].includes(code)) return { emoji: '🌫️', label: 'Fog' };
  if ([51, 53, 55].includes(code)) return { emoji: '🌦️', label: 'Drizzle' };
  if ([56, 57].includes(code)) return { emoji: '🌨️', label: 'Freezing drizzle' };
  if ([61, 63, 65].includes(code)) return { emoji: '🌧️', label: 'Rain' };
  if ([66, 67].includes(code)) return { emoji: '🌨️', label: 'Freezing rain' };
  if ([71, 73, 75, 77].includes(code)) return { emoji: '❄️', label: 'Snow' };
  if ([80, 81, 82].includes(code)) return { emoji: '🌧️', label: 'Rain showers' };
  if ([85, 86].includes(code)) return { emoji: '🌨️', label: 'Snow showers' };
  if (code === 95) return { emoji: '⛈️', label: 'Thunderstorm' };
  if ([96, 99].includes(code)) return { emoji: '⛈️', label: 'Thunderstorm with hail' };
  return { emoji: '🌡️', label: 'Unknown' };
}

// ── App ───────────────────────────────────────────────────────────────────
export default function App() {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('search');
  const [activeState, setActiveState] = useState(null);

  const search = useCallback(async (city) => {
    setLoading(true);
    setError(null);
    setWeather(null);
    try {
      const data = await fetchWeatherForCity(city);
      setWeather(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleStateClick = useCallback((stateName, capital) => {
    setActiveState(stateName);
    search(capital);
  }, [search]);

  const hasData = weather && !loading && !error;

  return (
    <div className="app">
      <header className="app-header">
        <h1 className="app-title">☁️ WeatherNow</h1>
        <p className="app-subtitle">Real-time weather for any city on Earth</p>
      </header>

      {/* Tab Toggle */}
      <div className="tab-bar">
        <button
          id="tab-search"
          className={`tab-btn ${activeTab === 'search' ? 'tab-active' : ''}`}
          onClick={() => setActiveTab('search')}
        >
          🔍 Search City
        </button>
        <button
          id="tab-india"
          className={`tab-btn ${activeTab === 'india' ? 'tab-active' : ''}`}
          onClick={() => setActiveTab('india')}
        >
          🇮🇳 India Map
        </button>
      </div>

      {activeTab === 'search' && (
        <SearchBar onSearch={search} loading={loading} />
      )}

      {activeTab === 'india' && (
        <IndiaMap onStateClick={handleStateClick} activeState={activeState} />
      )}

      {loading && <LoadingSpinner />}
      {error && !loading && <ErrorMessage message={error} />}

      {hasData && (
        <section className="weather-section" aria-label="Weather results">
          <WeatherCard data={weather} />
          <WeatherDetails data={weather} />
        </section>
      )}

      {!loading && !error && !weather && activeTab === 'search' && (
        <div className="empty-state">
          <span className="empty-state-icon">🌍</span>
          <p className="empty-state-text">Search a city to see live weather</p>
        </div>
      )}
    </div>
  );
}
