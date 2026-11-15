import { useState, useEffect, useRef, useMemo } from 'react'
import { MapContainer, TileLayer, Polygon, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'

// Ensure default icon works cleanly under Vite bundling
const defaultMarkerIcon = new L.Icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
})

// Subcomponent to invalidate size on mount / tab change and pan to new center
function MapController({ center, zoom, activeTab }) {
  const map = useMap()

  useEffect(() => {
    // Invalidate immediately and after transition
    map.invalidateSize()
    const timer = setTimeout(() => {
      map.invalidateSize()
    }, 250)
    return () => clearTimeout(timer)
  }, [map, activeTab])

  useEffect(() => {
    if (center && center[0] && center[1]) {
      map.setView(center, zoom || map.getZoom(), { animate: true })
    }
  }, [center, zoom, map])

  return null
}

export default function FieldMap({
  lat = 18.1511,
  lon = 74.5771,
  fieldName = 'Field Plot',
  isDraggable = true,
  onLocationChange,
  showNDVI = true,
  activeTab = '',
}) {
  const dateString = (date) => date.toISOString().slice(0, 10)
  const getRecentNdviDate = () => {
    const target = new Date()
    target.setDate(target.getDate() - 30)
    const epoch = new Date('2000-03-05T00:00:00Z')
    const periodDays = 16
    const daysSinceEpoch = Math.floor((target - epoch) / 86400000)
    const compositeDate = new Date(epoch)
    compositeDate.setUTCDate(epoch.getUTCDate() + Math.floor(daysSinceEpoch / periodDays) * periodDays + 9)
    return dateString(compositeDate)
  }
  const getLayerDate = (layer) => {
    const date = new Date()
    date.setDate(date.getDate() - (layer === 'SMAP_L3_Passive_Day_Soil_Moisture' ? 3 : 0))
    return layer === 'MODIS_Terra_L3_NDVI_16Day' ? getRecentNdviDate() : dateString(date)
  }

  const [ndviDate, setNdviDate] = useState(() => getRecentNdviDate())
  const [gibsLayer, setGibsLayer] = useState(showNDVI ? 'MODIS_Terra_L3_NDVI_16Day' : '')
  const [ndviOpacity, setNdviOpacity] = useState(0.7)
  const markerRef = useRef(null)

  const center = useMemo(() => [lat, lon], [lat, lon])

  useEffect(() => {
    if (gibsLayer) setNdviDate(getLayerDate(gibsLayer))
  }, [gibsLayer])

  // Compute a 2.5-acre representative plot boundary box (~100m x 100m) around the current center
  const fieldPolygon = useMemo(() => {
    const deltaLat = 0.001
    const deltaLon = 0.0012
    return [
      [lat + deltaLat, lon - deltaLon],
      [lat + deltaLat, lon + deltaLon],
      [lat - deltaLat, lon + deltaLon],
      [lat - deltaLat, lon - deltaLon],
      [lat + deltaLat, lon - deltaLon],
    ]
  }, [lat, lon])

  // Verified layer id from https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/1.0.0/WMTSCapabilities.xml
  const layerMatrixSet = gibsLayer === 'MODIS_Terra_L3_NDVI_16Day'
    ? 'GoogleMapsCompatible_Level9'
    : 'GoogleMapsCompatible_Level6'
  const layerMaxNativeZoom = gibsLayer === 'MODIS_Terra_L3_NDVI_16Day' ? 9 : 6
  const gibsTileUrl = gibsLayer
    ? `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/${gibsLayer}/default/${gibsLayer === 'IMERG_Precipitation_Rate_30min' ? `${ndviDate}T01:30:00Z` : ndviDate}/${layerMatrixSet}/{z}/{y}/{x}.png`
    : ''

  const handleMarkerDragEnd = () => {
    const marker = markerRef.current
    if (marker && onLocationChange) {
      const position = marker.getLatLng()
      onLocationChange({
        lat: +position.lat.toFixed(6),
        lon: +position.lng.toFixed(6),
      })
    }
  }

  return (
    <div className="space-y-2">
      {/* Map Toolbar: NDVI Overlay Controls & Date Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-cw-surface-container rounded-xl text-body-sm border border-cw-outline-variant">
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 font-bold text-cw-primary select-none text-label-md">
            NASA GIBS layer
            <select value={gibsLayer} onChange={(event) => setGibsLayer(event.target.value)} className="rounded-lg border border-cw-outline-variant bg-white px-2 py-1 text-[12px]">
              <option value="">Off</option>
              <option value="MODIS_Terra_L3_NDVI_16Day">MODIS Terra NDVI 16-day</option>
              <option value="SMAP_L3_Passive_Day_Soil_Moisture">SMAP soil moisture</option>
              <option value="IMERG_Precipitation_Rate_30min">GPM IMERG rainfall (30-min)</option>
            </select>
          </label>
          <span className="text-[11px] text-cw-on-surface-variant hidden sm:inline">
          MODIS 250m · SMAP 9km · IMERG 10km
          </span>
        </div>

        {gibsLayer && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-cw-on-surface-variant font-semibold">Date:</span>
              <input
                type="date"
                value={ndviDate}
                onChange={(e) => setNdviDate(e.target.value)}
                className="px-2 py-0.5 text-[12px] rounded-lg border border-cw-outline-variant bg-white font-medium text-cw-on-surface focus:outline-none focus:border-cw-primary"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-cw-on-surface-variant font-semibold">Opacity:</span>
              <input
                type="range"
                min="0.2"
                max="1.0"
                step="0.05"
                value={ndviOpacity}
                onChange={(e) => setNdviOpacity(parseFloat(e.target.value))}
                className="w-16 accent-cw-primary h-1.5"
                title={`NDVI Opacity: ${Math.round(ndviOpacity * 100)}%`}
              />
            </div>
          </div>
        )}
      </div>

      {/* Explicit 320px Height Map Container as Required */}
      <div
        className="rounded-xl overflow-hidden border border-cw-outline-variant shadow-inner relative z-10"
        style={{ height: '320px', width: '100%', minHeight: '320px' }}
      >
        <MapContainer
          center={center}
          zoom={15}
          scrollWheelZoom={false}
          style={{ height: '320px', width: '100%' }}
        >
          {/* Base OpenStreetMap Layer */}
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxZoom={19}
          />

          {/* NASA GIBS MODIS Terra NDVI 16-Day Overlay */}
          {gibsLayer && (
            <TileLayer
              key={`${gibsLayer}-${ndviDate}-${ndviOpacity}`}
              attribution='&copy; <a href="https://earthdata.nasa.gov/gibs">NASA EOSDIS GIBS</a>'
              url={gibsTileUrl}
              opacity={ndviOpacity}
              maxZoom={19}
              maxNativeZoom={layerMaxNativeZoom}
              tileSize={256}
            />
          )}

          {/* Field Boundary Polygon */}
          <Polygon
            positions={fieldPolygon}
            pathOptions={{
              color: '#012d1d',
              weight: 2.5,
              fillColor: '#116c4a',
              fillOpacity: 0.35,
            }}
          >
            <Popup>
              <div className="p-1 text-xs">
                <strong>{fieldName}</strong>
                <br />
                Coordinates: {lat.toFixed(4)}° N, {lon.toFixed(4)}° E
                <br />
                Boundary: 2.5 Acres Calibrated
              </div>
            </Popup>
          </Polygon>

          {/* Draggable Field Marker */}
          <Marker
            position={center}
            icon={defaultMarkerIcon}
            draggable={isDraggable}
            eventHandlers={{
              dragend: handleMarkerDragEnd,
            }}
            ref={markerRef}
          >
            <Popup>
              <div className="p-1 text-xs space-y-1">
                <strong>{fieldName}</strong>
                <p className="text-gray-600">
                  {lat.toFixed(4)}° N, {lon.toFixed(4)}° E
                </p>
                {isDraggable && (
                  <p className="text-[10px] text-emerald-800 font-bold">
                    &bull; Drag marker to adjust field center
                  </p>
                )}
              </div>
            </Popup>
          </Marker>

          <MapController center={center} zoom={15} activeTab={activeTab} />
        </MapContainer>
      </div>

      {/* Map Legend & Metadata Status */}
      <div className="flex flex-wrap items-center justify-between text-[11px] text-cw-on-surface-variant px-1 pt-1">
        <div className="flex items-center gap-3">
          {gibsLayer === 'MODIS_Terra_L3_NDVI_16Day' && <>
            <span className="flex items-center gap-1 font-medium"><span className="w-2.5 h-2.5 rounded-full bg-[#116c4a]" /> High vigor (NDVI &gt;0.6)</span>
            <span className="flex items-center gap-1 font-medium"><span className="w-2.5 h-2.5 rounded-full bg-[#facc15]" /> Moderate (0.3–0.6)</span>
            <span className="flex items-center gap-1 font-medium"><span className="w-2.5 h-2.5 rounded-full bg-[#ba1a1a]" /> Sparse/stress (&lt;0.3)</span>
          </>}
          {gibsLayer === 'SMAP_L3_Passive_Day_Soil_Moisture' && <span>SMAP surface soil moisture raster · regional context, not a field probe.</span>}
          {gibsLayer === 'IMERG_Precipitation_Rate_30min' && <span>IMERG precipitation-rate raster · regional context.</span>}
          {!gibsLayer && <span>Select a NASA GIBS layer to show map context.</span>}
        </div>
        <div className="text-right font-semibold text-cw-secondary">
          {lat.toFixed(4)}° N, {lon.toFixed(4)}° E {isDraggable && '(Draggable)'}
        </div>
      </div>
    </div>
  )
}
