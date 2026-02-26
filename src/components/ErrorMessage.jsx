export default function ErrorMessage({ message }) {
    return (
        <div className="error-container">
            <div className="error-card glass-card">
                <div className="error-icon">🌩️</div>
                <p className="error-title">City not found</p>
                <p className="error-msg">{message ?? 'Please check the city name and try again.'}</p>
            </div>
        </div>
    );
}
