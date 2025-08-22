//App.jsx
import React, { useState, useEffect } from 'react';
import MapView from './MapView';
import './App.css';
import Particles from './Particles';
import HistoricalTrends from './HistoricalTrends';
//import dataset from "/cleaned_gurugram.json";
import SeasonalExplorer from "./SeasonalExplorer";
import ExposureCalculator from "./ExposureCalculator";
import ScenarioExplorer from "./ScenarioExplorer";


function App() {
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(null);
  const [routes, setRoutes] = useState([]);
  const [bestRoute, setBestRoute] = useState(null);
  const [pollutionPoints, setPollutionPoints] = useState([]);
  const [buttonText, setButtonText] = useState("Select start point");
  const [dataset, setDataset] = useState([]);
  const [d,setD] = useState([]);
  const [aiCorridors, setAICorridors] = useState([]);


  function removeDuplicateRoutes(routes) {
  const seen = new Set();
  const unique = [];
  

  

  routes.forEach(route => {
    const coordsKey = route.geometry.coordinates
      .map(([lon, lat]) => `${lon.toFixed(5)},${lat.toFixed(5)}`)
      .join("|");

    if (!seen.has(coordsKey)) {
      seen.add(coordsKey);
      unique.push(route);
    }
  });
  return unique;
  }


  // Load pollution points
  useEffect(() => {
    fetch('/gurugram_pollution_json.json')
      .then(res => res.json())
      .then(data => setPollutionPoints(data))
      .catch(console.error);
  }, []);

  useEffect(() => {
    fetch('/cleaned_gurugram1.json')
      .then(res => res.json())
      .then(data => setDataset(data))
      .catch(console.error);
  }, []);

  useEffect(() => {
    fetch('/cleaned_gurugram3.json')
      .then(res => res.json())
      .then(data => setD(data))
      .catch(console.error);
  }, []);

  



const getRouteScore = async (coordinates) => {
  try {
    const response = await fetch("http://localhost:8000/score_route", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ coordinates }),
    });

    if (!response.ok) throw new Error("Failed to score route");

    const data = await response.json();

    return {
      avg: data.avg_pm25,
      interpolated: data.interpolated, // <-- from backend
    };
  } catch (err) {
    console.error("Error scoring route:", err);
    return { avg: Infinity, interpolated: [] };
  }
};




  
const fetchRoutes = async () => {
  if (!start || !end) {
    return alert("Please select start and end points!");
  }
  console.log("Fetching routes...");
  try {
    const apiKey = import.meta.env.VITE_ORS_KEY; // store in .env
    const response = await fetch(
      `https://api.openrouteservice.org/v2/directions/driving-car/geojson`,
      {
        method: "POST",
        headers: {
          "Authorization": apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          coordinates: [start, end], // [lon, lat]
          alternative_routes: { target_count: 3, share_factor: 0.6, weight_factor: 1.2 }
        }),
      }
    );

    if (!response.ok) {
      throw new Error("Failed to fetch routes");
    }

    const data = await response.json();
    let fetchedRoutes = data.features;

    // Call backend for each route pollution score
    /*let scoredRoutes = await Promise.all(
      fetchedRoutes.map(async (route) => {
        const score = await getRouteScore(route.geometry.coordinates);
        return { ...route, pollutionScore: score };
      })
    );*/

    let scoredRoutes = await Promise.all(
      fetchedRoutes.map(async (route) => {
        const result = await getRouteScore(route.geometry.coordinates);
        return {
          ...route,
          pollutionScore: result.avg,
          interpolated: result.interpolated, // store interpolated coords
        };
      })
    );
    

    setRoutes(fetchedRoutes);
    // Remove duplicates (if needed)
    //scoredRoutes = removeDuplicateRoutes(scoredRoutes);

    scoredRoutes.forEach((route, idx) => {
    console.log(`Route ${idx + 1}:`);
    console.log("Original coords:", route.geometry.coordinates.length);
    console.log("Interpolated coords:", route.interpolated?.length || "not interpolated");
    });

    // Assign route numbers
    scoredRoutes.forEach((r, idx) => (r.routeNumber = idx + 1));
    

    // Sort routes by pollution score (lowest = best)
    scoredRoutes.sort((a, b) => a.pollutionScore - b.pollutionScore);

    setRoutes(scoredRoutes);
    setBestRoute(scoredRoutes[0]);
  } catch (err) {
      console.error("Error fetching routes:", err);
      alert("Could not fetch routes. Check console.");
    }
  };


  /*const handleReset = () => {
    setStart(null);
    setEnd(null);
    setRoutes([]);
    setBestRoute(null);
    setButtonText("Select start point");
  };*/

  const fetchAIMobilityPlan = async () => {
    try {
      const res = await fetch("http://127.0.0.1:8000/ai/mobility_plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ percentile: 0.4, n_clusters: 6 }),
      });
      if (!res.ok) throw new Error("AI mobility plan failed");
      const data = await res.json();
      setAICorridors(data.corridors || []);
    } catch (e) {
      console.error(e);
      alert("AI mobility planning failed (backend running?)");
    }
  };

  const handleReset = () => {
    setStart(null);
    setEnd(null);
    setRoutes([]);
    setBestRoute(null);
    setButtonText("Select start point");
    setAICorridors([]); // clear AI overlays
  };

  return (
    <div style={{ position: "relative", width: "100%", minHeight: "100vh" }}>
      {/* Background Particles */}
      <div style={{ position: "absolute", inset: 0, zIndex: 0 }}>
        <Particles particleColors={["#00ffff", "#fdfafdff"]} />
      </div>

      {/* Foreground content */}
      <div style={{ position: "relative", zIndex: 1 }} className="app-container">
        <h1>CleanRoute</h1>
        <h3>Choosing Healthier Paths</h3>

        <div className="map-sidebar-container">
          <div style={{ width: "70%" }}>
            <MapView
              start={start}
              end={end}
              setStart={setStart}
              setEnd={setEnd}
              routes={routes}
              bestRoute={bestRoute}
              setButtonText={setButtonText}
              aiCorridors={aiCorridors} 
            />
          </div>

          <div className="sidebar">
            <p className="sidebar-content">Routes Information</p>
            <button
              className="route-btn"
              onClick={fetchRoutes}
              disabled={buttonText !== "Fetch routes"}
            >
              {buttonText}
            </button>
            <button className="reset-btn" onClick={handleReset}>
              Reset
            </button>

            {/* NEW: AI button */}
            <button
              className="route-btn"
              onClick={fetchAIMobilityPlan}
              disabled={routes.length === 0}
            >
              AI Mobility Plan
            </button>


            {routes.length > 0 &&
              routes.map((route) => (
                <div
                  key={route.routeNumber}
                  className={`route-opt ${route.routeNumber === bestRoute?.routeNumber ? "best" : ""}`}

                >
                  <b>Route {route.routeNumber}</b>
                  <br />
                  Distance:{" "}
                  {(route.properties.summary.distance / 1000).toFixed(2)} km
                  <br />
                 PM₂.₅ Score: {isFinite(route.pollutionScore)
                  ? route.pollutionScore.toFixed(2)
                  : "N/A"}

                </div>
              ))}
          </div>
        </div>

        {/* Dashboard below */}
        <div className="dashboard">
          <HistoricalTrends data={dataset} />
          <SeasonalExplorer data={dataset} />
          <ExposureCalculator data={d} />
          <ScenarioExplorer data={d} />
        </div>
      </div>
    </div>
  );
}

export default App;
