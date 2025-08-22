// src/SeasonalExplorer.jsx
import React from "react";
import dayjs from "dayjs";
import Plot from "react-plotly.js";

const SeasonalExplorer = ({ data }) => {
  // group by month
  const monthly = {};
  data.forEach(d => {
    const m = dayjs(d.month).month() + 1;  
    if (!monthly[m]) monthly[m] = [];
    monthly[m].push(Number(d.PM2_5));       // ensure numeric
  });

  const months = Object.keys(monthly); // ["1","2",...,"12"]
  const avgPM = months.map(m =>
    monthly[m].length > 0
      ? monthly[m].reduce((a, b) => a + b, 0) / monthly[m].length
      : 0 // or null if you want no bar for missing months
  );

  return (
    <div className='section-container'>
      <h2>Seasonal Patterns</h2>
      <Plot
        data={[{
          x: months,
          y: avgPM,
          type: "bar",
          name: "PM2.5 Avg",
        }]}
        layout={{
          title: { text: "Average PM2.5 by Month", font: { size: 20 } },
           xaxis: {
            title: { text: "Month" },
            tickmode: "linear",
            dtick: 1
            },
            yaxis: {
            title: { text: "PM2.5 Concentration (µg/m³)" }
            },
            autosize: true,
        }}
        
      />

    </div>
  );
};

export default SeasonalExplorer;
