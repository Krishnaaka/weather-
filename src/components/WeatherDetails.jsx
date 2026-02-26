export default function WeatherDetails({ data }) {
    const { humidity, windSpeed, feelsLike, visibility } = data;

    const tiles = [
        { icon: '💧', value: `${humidity}%`, label: 'Humidity' },
        { icon: '💨', value: `${windSpeed} km/h`, label: 'Wind Speed' },
        { icon: '🌡️', value: `${feelsLike}°C`, label: 'Feels Like' },
        { icon: '👁️', value: visibility ? `${visibility} km` : '—', label: 'Visibility' },
    ];

    return (
        <div className="weather-details">
            {tiles.map(({ icon, value, label }) => (
                <div key={label} className="detail-tile">
                    <div className="detail-icon">{icon}</div>
                    <div className="detail-value">{value}</div>
                    <div className="detail-label">{label}</div>
                </div>
            ))}
        </div>
    );
}
