import { decodeWeatherCode } from '../App';

export default function WeatherCard({ data }) {
    const { name, country, temp, weatherCode } = data;
    const { emoji, label } = decodeWeatherCode(weatherCode);

    return (
        <div className="weather-card glass-card">
            <p className="weather-location">
                {name}{country ? `, ${country}` : ''}
            </p>
            <span className="weather-emoji" aria-label={label}>{emoji}</span>
            <p className="weather-temp">{temp}°C</p>
            <p className="weather-desc">{label}</p>
        </div>
    );
}
