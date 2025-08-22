// components/ExposureCalculator.jsx
import React, { useState, useMemo } from "react";

const ExposureCalculator = ({ data }) => {
  const [station, setStation] = useState("");
  const [hours, setHours] = useState([8, 9, 10]);
  const [result, setResult] = useState(null);

  // Extract unique station names from data
  const stationNames = useMemo(
    () => [...new Set(data.map(d => d.station_name))],
    [data]
  );

  function calculate() {
  const filtered = data.filter(
    d => d.station_name === station && hours.includes(Number(d.hour)) // convert hour to number
  );

  if (filtered.length === 0) {
    setResult(null);
    return;
  }

  const validValues = filtered
    .map(d => Number(d.PM2_5))     // convert string → number
    .filter(v => !isNaN(v));       // remove invalid values

  if (validValues.length === 0) {
    setResult(null);
    return;
  }

  const avg = validValues.reduce((a, b) => a + b, 0) / validValues.length;
  setResult(avg);
}


  return (
    <div className="exposure">
      <h2>Exposure Calculator</h2>

      <label>
        Select Station:
        <select
          value={station}
          onChange={e => setStation(e.target.value)}
        >
          <option value="">-- Choose a station --</option>
          {stationNames.map(name => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </label>

      <button onClick={calculate} disabled={!station}>
        Calculate
      </button>

      {result !== null && (
        <p>Your avg exposure: {result.toFixed(2)} µg/m³</p>
      )}
    </div>
  );
};

export default ExposureCalculator;
