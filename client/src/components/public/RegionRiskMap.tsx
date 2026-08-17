import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Waves, Droplet, Bell, AlertTriangle, Navigation, CheckCircle2 } from 'lucide-react';
import { calculateHaversineDistanceKm } from '../../utils/geo';

interface Region {
    id: string;
    name: string;
    state: string;
    code: string;
    latitude: number;
    longitude: number;
    river_name: string;
    warning_level_m: number;
    danger_level_m: number;
    current_score: number | null;
    current_category: 'Low' | 'Medium' | 'High' | 'Critical' | null;
    current_river_level: number | null;
    current_rainfall_24h: number | null;
}

interface UserLocation {
    latitude: number;
    longitude: number;
    city?: string;
    state?: string;
    nearestRegionId?: string;
    distanceKm?: number;
}

interface RegionRiskMapProps {
    regions: Region[];
    userLocation?: UserLocation | null;
    onSelectRegionForAlerts: (regionId: string) => void;
}

// Leaflet controller to smoothly fly to user location or selected region
const MapFlyTo: React.FC<{ center: [number, number]; zoom?: number }> = ({ center, zoom = 7 }) => {
    const map = useMap();
    useEffect(() => {
        if (center && center[0] && center[1]) {
            map.flyTo(center, zoom, { duration: 1.5 });
        }
    }, [center, zoom, map]);
    return null;
};

// Create color-coded regional marker icon
function createCustomMarkerIcon(category: string | null) {
    let color = '#10B981'; // Green
    if (category === 'Medium') color = '#F59E0B'; // Amber
    if (category === 'High') color = '#F97316';   // Orange
    if (category === 'Critical') color = '#EF4444'; // Red

    const svgHtml = `
        <div style="position: relative; width: 34px; height: 34px; display: flex; align-items: center; justify-content: center;">
            <div style="position: absolute; width: 34px; height: 34px; border-radius: 50%; background-color: ${color}; opacity: 0.35; animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
            <div style="position: relative; width: 26px; height: 26px; border-radius: 50%; background-color: ${color}; border: 2.5px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.35); display: flex; align-items: center; justify-content: center;">
                <div style="width: 9px; height: 9px; border-radius: 50%; background-color: white;"></div>
            </div>
        </div>
    `;

    return L.divIcon({
        html: svgHtml,
        className: 'custom-leaflet-marker',
        iconSize: [34, 34],
        iconAnchor: [17, 17]
    });
}

// User "You Are Here" Marker Icon
function createUserMarkerIcon() {
    const svgHtml = `
        <div style="position: relative; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center;">
            <div style="position: absolute; width: 36px; height: 36px; border-radius: 50%; background-color: #00A8E8; opacity: 0.4; animation: ping 1.5s infinite;"></div>
            <div style="position: relative; width: 28px; height: 28px; border-radius: 50%; background-color: #00A8E8; border: 3px solid white; box-shadow: 0 3px 10px rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center;">
                <div style="width: 10px; height: 10px; border-radius: 50%; background-color: white;"></div>
            </div>
        </div>
    `;

    return L.divIcon({
        html: svgHtml,
        className: 'user-leaflet-marker',
        iconSize: [36, 36],
        iconAnchor: [18, 18]
    });
}

// SOS Rescue Marker Icon
function createSosMarkerIcon() {
    const svgHtml = `
        <div style="position: relative; width: 38px; height: 38px; display: flex; align-items: center; justify-content: center;">
            <div style="position: absolute; width: 38px; height: 38px; border-radius: 50%; background-color: #DC2626; opacity: 0.6; animation: ping 1s infinite;"></div>
            <div style="position: relative; width: 28px; height: 28px; border-radius: 50%; background-color: #DC2626; border: 2.5px solid white; box-shadow: 0 3px 12px rgba(220,38,38,0.7); display: flex; align-items: center; justify-content: justify-center; text-align: center;">
                <span style="color: white; font-size: 10px; font-weight: 900; line-height: 28px; width: 100%;">SOS</span>
            </div>
        </div>
    `;

    return L.divIcon({
        html: svgHtml,
        className: 'sos-leaflet-marker',
        iconSize: [38, 38],
        iconAnchor: [19, 19]
    });
}

export const RegionRiskMap: React.FC<RegionRiskMapProps> = ({ regions, userLocation, onSelectRegionForAlerts }) => {
    const defaultCenter: [number, number] = [22.5937, 78.9629];
    const [selectedRegion, setSelectedRegion] = React.useState<Region | null>(null);

    // Map fly center state
    const [flyCenter, setFlyCenter] = React.useState<[number, number]>(defaultCenter);
    const [flyZoom, setFlyZoom] = React.useState<number>(5);

    useEffect(() => {
        if (userLocation) {
            setFlyCenter([userLocation.latitude, userLocation.longitude]);
            setFlyZoom(7);

            // Auto-select nearest region
            if (userLocation.nearestRegionId) {
                const near = regions.find(r => r.id === userLocation.nearestRegionId);
                if (near) setSelectedRegion(near);
            }
        }
    }, [userLocation, regions]);

    return (
        <div className="w-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col md:flex-row min-h-[500px]">
            {/* Interactive Leaflet Map View */}
            <div className="w-full md:w-2/3 h-[420px] md:h-[540px] relative z-0">
                <MapContainer
                    center={defaultCenter}
                    zoom={5}
                    scrollWheelZoom={false}
                    className="w-full h-full"
                >
                    <MapFlyTo center={flyCenter} zoom={flyZoom} />

                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />

                    {/* Monitored Regional Basin Markers */}
                    {regions.map((region) => {
                        const icon = createCustomMarkerIcon(region.current_category);
                        const isCritical = region.current_category === 'Critical';

                        return (
                            <React.Fragment key={region.id}>
                                <Marker
                                    position={[region.latitude, region.longitude]}
                                    icon={icon}
                                    eventHandlers={{
                                        click: () => {
                                            setSelectedRegion(region);
                                            setFlyCenter([region.latitude, region.longitude]);
                                            setFlyZoom(8);
                                        }
                                    }}
                                >
                                    <Popup>
                                        <div className="p-1 max-w-xs font-sans">
                                            <p className="font-bold text-sm text-brand-navy">{region.name}</p>
                                            <p className="text-xs text-slate-500">{region.river_name} River Basin</p>
                                            <div className="mt-2 flex items-center justify-between">
                                                <span className={`px-2 py-0.5 rounded text-[11px] font-bold text-white ${
                                                    region.current_category === 'Critical' ? 'bg-red-600' :
                                                    region.current_category === 'High' ? 'bg-orange-500' :
                                                    region.current_category === 'Medium' ? 'bg-amber-500' : 'bg-emerald-600'
                                                }`}>
                                                    {region.current_category || 'Low'} Risk ({region.current_score ?? 0}/100)
                                                </span>
                                            </div>
                                        </div>
                                    </Popup>
                                </Marker>

                                {isCritical && (
                                    <Circle
                                        center={[region.latitude, region.longitude]}
                                        radius={35000}
                                        pathOptions={{ color: '#EF4444', fillColor: '#EF4444', fillOpacity: 0.2 }}
                                    />
                                )}
                            </React.Fragment>
                        );
                    })}

                    {/* User "You Are Here" Marker */}
                    {userLocation && (
                        <Marker
                            position={[userLocation.latitude, userLocation.longitude]}
                            icon={createUserMarkerIcon()}
                        >
                            <Popup>
                                <div className="p-1 max-w-xs font-sans">
                                    <p className="font-bold text-xs text-brand-cyan uppercase">Your Location</p>
                                    <p className="text-sm font-bold text-slate-800">{userLocation.city ? `${userLocation.city}, ${userLocation.state}` : 'Detected Position'}</p>
                                    {userLocation.distanceKm !== undefined && (
                                        <p className="text-xs text-slate-500 mt-1">
                                            {userLocation.distanceKm} km to nearest river basin
                                        </p>
                                    )}
                                </div>
                            </Popup>
                        </Marker>
                    )}
                </MapContainer>
            </div>

            {/* Sidebar Region Detail Panel */}
            <div className="w-full md:w-1/3 p-6 bg-slate-50 dark:bg-slate-900 border-t md:border-t-0 md:border-l border-slate-200 dark:border-slate-800 flex flex-col justify-between">
                {selectedRegion ? (
                    <div>
                        <div className="flex items-center justify-between mb-4">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Selected Basin</span>
                            <span className={`px-3 py-1 rounded-full text-xs font-bold text-white shadow-sm ${
                                selectedRegion.current_category === 'Critical' ? 'bg-red-600' :
                                selectedRegion.current_category === 'High' ? 'bg-orange-500' :
                                selectedRegion.current_category === 'Medium' ? 'bg-amber-500' : 'bg-emerald-600'
                            }`}>
                                {selectedRegion.current_category || 'Low'} Risk ({selectedRegion.current_score ?? 0}/100)
                            </span>
                        </div>

                        <h3 className="text-xl font-bold text-brand-navy dark:text-white">{selectedRegion.name}</h3>
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">{selectedRegion.state} • {selectedRegion.code}</p>

                        {userLocation && (
                            <div className="mt-3 p-2.5 bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 rounded-xl text-xs flex items-center space-x-2 text-sky-900 dark:text-sky-200">
                                <Navigation className="w-4 h-4 text-brand-cyan shrink-0" />
                                <span>
                                    <strong>{calculateHaversineDistanceKm(userLocation.latitude, userLocation.longitude, selectedRegion.latitude, selectedRegion.longitude)} km</strong> from your detected location
                                </span>
                            </div>
                        )}

                        <div className="mt-5 space-y-4">
                            {/* River Level Stats */}
                            <div className="p-3.5 bg-white dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center justify-between">
                                <div className="flex items-center space-x-3">
                                    <div className="p-2 bg-blue-50 dark:bg-blue-950/50 text-brand-cyan rounded-lg">
                                        <Waves className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">River Water Level</p>
                                        <p className="text-base font-bold text-slate-800 dark:text-slate-100">
                                            {selectedRegion.current_river_level ? `${selectedRegion.current_river_level}m` : 'Normal'}
                                        </p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-[10px] text-slate-400 font-medium">Danger Mark</p>
                                    <p className="text-xs font-bold text-red-600 dark:text-red-400">{selectedRegion.danger_level_m}m</p>
                                </div>
                            </div>

                            {/* 24h Rainfall Stats */}
                            <div className="p-3.5 bg-white dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center justify-between">
                                <div className="flex items-center space-x-3">
                                    <div className="p-2 bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400 rounded-lg">
                                        <Droplet className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">24-Hour Precipitation</p>
                                        <p className="text-base font-bold text-slate-800 dark:text-slate-100">
                                            {selectedRegion.current_rainfall_24h ?? 0} mm
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <button
                            onClick={() => onSelectRegionForAlerts(selectedRegion.id)}
                            className="mt-6 w-full py-2.5 px-4 bg-brand-navy hover:bg-brand-darkBlue dark:bg-brand-cyan dark:hover:bg-sky-400 text-white dark:text-brand-navy font-semibold text-sm rounded-xl shadow transition-colors flex items-center justify-center space-x-2"
                        >
                            <Bell className="w-4 h-4 text-amber-300 dark:text-brand-navy" />
                            <span>Subscribe to SMS Alerts for {selectedRegion.name.split(' ')[0]}</span>
                        </button>
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center text-center h-full py-12 text-slate-400">
                        <AlertTriangle className="w-10 h-10 mb-3 text-slate-300 dark:text-slate-700" />
                        <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">Interactive Map View</p>
                        <p className="text-xs text-slate-400 dark:text-slate-500 max-w-xs mt-1">
                            Click "Use My Current Location" or click any marker on the map to fly to regional river basins and inspect gauge levels.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};
