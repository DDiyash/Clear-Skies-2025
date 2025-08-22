// components/ScenarioExplorer.jsx
import React, { useState } from "react";

const ScenarioExplorer = ({ data }) => {
  const [scenario, setScenario] = useState("rainy");

  function computeScenario() {
    // filter based on scenario
    const filtered =
      scenario === "rainy"
        ? data.filter(d => d.rainy_or_not === "Rainy")
        : data.filter(d => d.rainy_or_not === "Not Rainy");

    if (filtered.length === 0) {
      return "No data available for this scenario.";
    }

    // compute averages safely
    const avgPM25 =
      filtered.reduce((a, b) => a + parseFloat(b.PM2_5 || 0), 0) /
      filtered.length;
    const avgPM10 =
      filtered.reduce((a, b) => a + parseFloat(b.PM10 || 0), 0) /
      filtered.length;
    const avgCO2 =
      filtered.reduce((a, b) => a + parseFloat(b.CO2 || 0), 0) /
      filtered.length;

    return `Avg PM2.5 = ${avgPM25.toFixed(2)}, Avg PM10 = ${avgPM10.toFixed(
      2
    )}, Avg CO₂ = ${avgCO2.toFixed(2)}`;
  }

  return (
    <div className="scenario">
      <h2>Scenario Explorer</h2>
      <select value={scenario} onChange={e => setScenario(e.target.value)}>
        <option value="rainy">Rainy</option>
        <option value="nonrainy">Non-Rainy</option>
      </select>
      <p>{computeScenario()}</p>
    </div>
  );
};

export default ScenarioExplorer;
