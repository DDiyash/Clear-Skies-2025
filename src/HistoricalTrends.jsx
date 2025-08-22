// src/HistoricalTrends.jsx
import React, { useState } from "react";
import Plot from "react-plotly.js";

const HistoricalTrends = ({ data }) => {

    if (!data || data.length === 0) {
        return <p>Loading historical data...</p>;
    }

  const [selectedStation, setSelectedStation] = useState("All");

  const stations = [...new Set(data.map(d => d.station_name))];

  // filter if station selected
  const filtered = selectedStation === "All"
    ? data
    : data.filter(d => d.station_name === selectedStation);

  return (
    <div className="section-container">
      {/* Left: Plot */}
        <h2>Historical Trends</h2>
        <Plot
          data={[
            {
              x: filtered.map(d => d.date),
              y: filtered.map(d => d.PM2_5),
              type: "scatter",
              mode: "lines",
              name: "PM2.5",
            },
            {
              x: filtered.map(d => d.date),
              y: filtered.map(d => d.PM10),
              type: "scatter",
              mode: "lines",
              name: "PM10",
            },
            {
              x: filtered.map(d => d.date),
              y: filtered.map(d => d.CO2),
              type: "scatter",
              mode: "lines",
              name: "CO2",
            },
          ]}
          layout={{
            title: "Pollution Trends",
            xaxis: { title: "Date" },
            yaxis: { title: "Concentration" },
            autosize: true,
          }}
          style={{ width: "100%", height: "100%" }}
        />
      

      {/* Right: Controls */}
      <div className="controls-section">
        <h3>Select Station</h3>
        <select
          onChange={(e) => setSelectedStation(e.target.value)}
          value={selectedStation}
        >
          <option value="All">All</option>
          {stations.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};

export default HistoricalTrends;
