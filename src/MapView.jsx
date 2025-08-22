import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, CircleMarker, Polyline, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix Leaflet icons
import iconRetina from 'leaflet/dist/images/marker-icon-2x.png';
import icon from 'leaflet/dist/images/marker-icon.png';
import shadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: iconRetina,
  iconUrl: icon,
  shadowUrl: shadow,
});

// AQI-style color function for PM2.5
function getColorForPM25(pm25) {
  if (pm25 <= 30) return "green";
  if (pm25 <= 60) return "yellow";
  if (pm25 <= 90) return "orange";
  if (pm25 <= 120) return "red";
  if (pm25 <= 250) return "purple";
  return "maroon";
}



// Component for picking start/end points
function LocationPicker({ start, end, setStart, setEnd, setButtonText }) {
  useMapEvents({
    click(e) {
      const { lat, lng } = e.latlng;
      if (!start) {
        setStart([lng, lat]);
        setButtonText("Select end point");
        alert("Start point selected!");
      } else if (!end) {
        setEnd([lng, lat]);
        setButtonText("Fetch routes");
        alert("End point selected!");
      }
    },
  });
  return null;
}

const MapView = ({ start, end, setStart, setEnd, routes, bestRoute, setButtonText,aiCorridors  }) => {
  const position = [28.459497, 77.026638]; // Gurugram
  const bounds = [
    [28.3800, 76.9400],
    [28.5200, 77.1200]
  ];

  const [points, setPoints] = useState([]); // Pollution points

  useEffect(() => {
    fetch('/gurugram_pollution_json.json')
      .then(res => res.json())
      .then(data => setPoints(data))
      .catch(console.error);
  }, []);

  const fetchAIMobilityPlan = async () => {
  const res = await fetch("http://127.0.0.1:8000/ai/mobility_plan", {
    method: "POST"
  });
  const data = await res.json();

    // Draw AI routes
    data.ai_suggested_routes.forEach(route => {
      L.polyline(route.map(([lat, lng]) => [lat, lng]), {
        color: "blue",
        weight: 4,
        dashArray: "6,6"
      }).addTo(map);
    });
  };


  return (
    <MapContainer
      center={position}
      zoom={13}
      style={{ height: "80vh", width: "93%" , marginLeft: "80px", borderTopLeftRadius: "15px", borderBottomLeftRadius: "15px"}}
      maxBounds={bounds}
      maxBoundsViscosity={1.0}
      minZoom={11}
      maxZoom={25}
    >
      <TileLayer
        attribution='&copy; <a href="http://osm.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <LocationPicker start={start} end={end} setStart={setStart} setEnd={setEnd} setButtonText={setButtonText} />

      {/* Start/End Markers */}
      {start && <Marker position={[start[1], start[0]]}><Popup>Start</Popup></Marker>}
      {end && <Marker position={[end[1], end[0]]}><Popup>End</Popup></Marker>}

      {/* Pollution Circles */}
      {points.map((entry, idx) => (
        <CircleMarker
          key={idx}
          center={[entry.latitude, entry.longitude]}
          radius={5}
          color={getColorForPM25(entry.PM2_5)}
          fillColor={getColorForPM25(entry.PM2_5)}
          fillOpacity={0.9}
        >
          <Popup>
            <div>
              <b>Station:</b> {entry.station_name}<br/>
              <b>PM2.5:</b> {entry.PM2_5}<br/>
              <b>PM10:</b> {entry.PM10}
            </div>
          </Popup>
        </CircleMarker>
      ))}

      {/* Routes */}
      {/* Interpolated Route Preview */}
      {/* Interpolated Route Preview with colors */}
      {routes.map((route, idx) => (
        <React.Fragment key={idx}>
          {route.geometry?.coordinates && (
            <Polyline
              positions={route.geometry.coordinates.map(c => [c[1], c[0]])}
              color={route === bestRoute ? "green" : "blue"}
            />
          )}

          {/* Safe popup for interpolated points */}
          {Array.isArray(route.interpolated) && route.interpolated.length > 0 && (
            <Popup position={[route.interpolated[0][1], route.interpolated[0][0]]}>
              Interpolated path of Route {idx + 1} <br />
              Avg PM₂.₅:{" "}
              {typeof route.pollutionScore === "number"
                ? route.pollutionScore.toFixed(2)
                : "N/A"}
            </Popup>
          )}
        </React.Fragment>
      ))}



          

      
      {aiCorridors.map((coords, idx) => (
      <Polyline
        key={`ai-${idx}`}
        positions={coords.map(([lon, lat]) => [lat, lon])}
        color="blue"
        weight={5}
        dashArray="6,6"
      />
    ))}
    </MapContainer>
  );
};

export default MapView;
