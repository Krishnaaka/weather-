import { useState, useEffect, useRef, memo } from 'react';

// Map of state names → capital cities
const STATE_CAPITALS = {
    'Andhra Pradesh': 'Amaravati',
    'Arunachal Pradesh': 'Itanagar',
    'Assam': 'Dispur',
    'Bihar': 'Patna',
    'Chhattisgarh': 'Raipur',
    'Goa': 'Panaji',
    'Gujarat': 'Gandhinagar',
    'Haryana': 'Chandigarh',
    'Himachal Pradesh': 'Shimla',
    'Jharkhand': 'Ranchi',
    'Karnataka': 'Bangalore',
    'Kerala': 'Thiruvananthapuram',
    'Madhya Pradesh': 'Bhopal',
    'Maharashtra': 'Mumbai',
    'Manipur': 'Imphal',
    'Meghalaya': 'Shillong',
    'Mizoram': 'Aizawl',
    'Nagaland': 'Kohima',
    'Odisha': 'Bhubaneswar',
    'Punjab': 'Chandigarh',
    'Rajasthan': 'Jaipur',
    'Sikkim': 'Gangtok',
    'Tamil Nadu': 'Chennai',
    'Telangana': 'Hyderabad',
    'Tripura': 'Agartala',
    'Uttar Pradesh': 'Lucknow',
    'Uttarakhand': 'Dehradun',
    'West Bengal': 'Kolkata',
    'Andaman and Nicobar Islands': 'Port Blair',
    'Chandigarh': 'Chandigarh',
    'Dadra and Nagar Haveli and Daman and Diu': 'Silvassa',
    'Delhi': 'New Delhi',
    'Jammu & Kashmir': 'Srinagar',
    'Jammu and Kashmir': 'Srinagar',
    'Ladakh': 'Leh',
    'Lakshadweep': 'Kavaratti',
    'Puducherry': 'Puducherry',
};

// Simple Mercator projection
function projectPoint([lon, lat], bounds, svgW, svgH, padding = 20) {
    const { minLon, maxLon, minLat, maxLat } = bounds;
    const scaleX = (svgW - padding * 2) / (maxLon - minLon);
    const scaleY = (svgH - padding * 2) / (maxLat - minLat);
    const scale = Math.min(scaleX, scaleY);
    const offsetX = (svgW - (maxLon - minLon) * scale) / 2;
    const offsetY = (svgH - (maxLat - minLat) * scale) / 2;
    return [
        offsetX + (lon - minLon) * scale,
        svgH - offsetY - (lat - minLat) * scale,
    ];
}

function getBounds(features) {
    let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity;
    for (const f of features) {
        const geom = f.geometry;
        const polys = geom.type === 'Polygon'
            ? [geom.coordinates]
            : geom.coordinates; // MultiPolygon
        for (const poly of polys) {
            for (const ring of poly) {
                for (const [lon, lat] of ring) {
                    if (lon < minLon) minLon = lon;
                    if (lon > maxLon) maxLon = lon;
                    if (lat < minLat) minLat = lat;
                    if (lat > maxLat) maxLat = lat;
                }
            }
        }
    }
    return { minLon, maxLon, minLat, maxLat };
}

function coordsToPath(rings, bounds, W, H) {
    return rings.map((ring) =>
        ring.map(([lon, lat], i) => {
            const [x, y] = projectPoint([lon, lat], bounds, W, H);
            return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
        }).join(' ') + ' Z'
    ).join(' ');
}

function featureToPath(feature, bounds, W, H) {
    const geom = feature.geometry;
    if (!geom) return '';
    if (geom.type === 'Polygon') {
        return coordsToPath(geom.coordinates, bounds, W, H);
    }
    if (geom.type === 'MultiPolygon') {
        return geom.coordinates.map((poly) => coordsToPath(poly, bounds, W, H)).join(' ');
    }
    return '';
}

function getStateName(props) {
    return (
        props.NAME_1 || props.ST_NM || props.name || props.NAME || props.state || ''
    );
}

// ── Component ──────────────────────────────────────────────────────────────
const SVG_W = 500;
const SVG_H = 580;

function IndiaMap({ onStateClick, activeState }) {
    const [features, setFeatures] = useState([]);
    const [bounds, setBounds] = useState(null);
    const [hover, setHover] = useState(null);   // { name, x, y }
    const [loadError, setLoadError] = useState(false);

    useEffect(() => {
        fetch('/india-states.geojson')
            .then((r) => {
                if (!r.ok) throw new Error('fetch failed');
                return r.json();
            })
            .then((geo) => {
                const feats = geo.features ?? [];
                setFeatures(feats);
                setBounds(getBounds(feats));
            })
            .catch(() => setLoadError(true));
    }, []);

    if (loadError) {
        return (
            <div className="india-map-wrapper">
                <p style={{ color: 'var(--error)', textAlign: 'center', marginTop: 24 }}>
                    Could not load India map data.
                </p>
            </div>
        );
    }

    if (!bounds || features.length === 0) {
        return (
            <div className="india-map-wrapper">
                <div className="loading-container" style={{ marginTop: 32 }}>
                    <div className="spinner" />
                    <p className="loading-text">Loading India map…</p>
                </div>
            </div>
        );
    }

    return (
        <div className="india-map-wrapper">
            <div className="map-title">
                <span className="map-title-icon">🗺️</span>
                <span>Click a state to get its weather</span>
            </div>

            <div className="map-container">
                <svg
                    viewBox={`0 0 ${SVG_W} ${SVG_H}`}
                    width="100%"
                    style={{ display: 'block' }}
                    aria-label="Map of India"
                >
                    <defs>
                        <filter id="glow">
                            <feGaussianBlur stdDeviation="3" result="blur" />
                            <feMerge>
                                <feMergeNode in="blur" />
                                <feMergeNode in="SourceGraphic" />
                            </feMerge>
                        </filter>
                    </defs>

                    {features.map((f, i) => {
                        const name = getStateName(f.properties);
                        const isActive = activeState === name;
                        const d = featureToPath(f, bounds, SVG_W, SVG_H);
                        if (!d) return null;
                        return (
                            <path
                                key={i}
                                d={d}
                                fill={isActive ? '#7c83fd' : 'rgba(124,131,253,0.2)'}
                                stroke="rgba(255,255,255,0.35)"
                                strokeWidth="0.6"
                                strokeLinejoin="round"
                                style={{
                                    cursor: 'pointer',
                                    transition: 'fill 0.2s',
                                    filter: isActive ? 'url(#glow)' : 'none',
                                }}
                                onMouseEnter={(e) => setHover({ name, x: e.clientX, y: e.clientY })}
                                onMouseLeave={() => setHover(null)}
                                onMouseMove={(e) => setHover((h) => h ? { ...h, x: e.clientX, y: e.clientY } : h)}
                                onClick={() => {
                                    const capital = STATE_CAPITALS[name] || name;
                                    onStateClick(name, capital);
                                }}
                            >
                                <title>{name}</title>
                            </path>
                        );
                    })}
                </svg>
            </div>

            {activeState && (
                <p className="map-active-state">
                    📍 Showing weather for <strong>{activeState}</strong>
                </p>
            )}

            {/* Tooltip */}
            {hover && (
                <div
                    className="map-tooltip"
                    style={{
                        position: 'fixed',
                        left: hover.x + 14,
                        top: hover.y - 44,
                        pointerEvents: 'none',
                        zIndex: 999,
                    }}
                >
                    <strong>{hover.name}</strong>
                    {STATE_CAPITALS[hover.name] && (
                        <span style={{ opacity: 0.7 }}> · {STATE_CAPITALS[hover.name]}</span>
                    )}
                </div>
            )}
        </div>
    );
}

export default memo(IndiaMap);
