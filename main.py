from fastapi import FastAPI
from pydantic import BaseModel
from typing import List, Optional
import math
import json
import numpy as np
from shapely.geometry import LineString, Point
from ml_models.mobility_planner import suggest_green_corridors
from fastapi.middleware.cors import CORSMiddleware
import sys
import os

#sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

app=FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],  # or ["*"] for all
    allow_credentials=True,
    allow_methods=["*"],  # allow POST, GET, OPTIONS, etc
    allow_headers=["*"],
)

#load data file
def load_sensors_from_json(path='C:/D_Drive/AI-GIS/ai-gis-app/public/cleaned_gurugram3.json'):
    with open(path,'r') as f:
        data=json.load(f)

        sensors=[]
        for item in data:
            sensors.append({
                "lat":float(item["latitude"]),
                "lon":float(item["longitude"]),
                "pm25":float(item["PM2_5"])
            })

        return sensors

print("data loaded")
sensors=load_sensors_from_json()

class RouteRequest(BaseModel):
    coordinates: List[List[float]]

def idw(point: Point, power=2):
    num,den=0,0
    for s in sensors:
        dist=point.distance(Point(s["lon"],s["lat"]))*111000
        w=1/((dist+1e-6)**power)
        num+=w*s["pm25"]
        den+=w
    return num/den

def sample_route(coords,spacing=100):
    line=LineString(coords)
    length=line.length*111000
    n=max(1,math.ceil(length/spacing))
    points=[line.interpolate(i/n,normalized=True) for i in range (n+1)]
    return points

@app.post("/score_route")
def score_route(route: RouteRequest):
    points = sample_route(route.coordinates, spacing=100)
    pm_vals = [idw(pt) for pt in points]
    avg_pm25 = float(np.mean(pm_vals))

    interpolated_points = [
        {"lat": pt.y, "lng": pt.x, "pm25": float(pm)}
        for pt, pm in zip(points, pm_vals)
    ]

    return {"avg_pm25": avg_pm25, "interpolated": interpolated_points}

print("scores calculated")

class AIMobilityRequest(BaseModel):
    percentile: Optional[float] = 0.4  # use lowest 40% pollution points
    n_clusters: Optional[int] = 6

@app.post("/ai/mobility_plan")
def ai_mobility_plan(req: AIMobilityRequest):
    corridors = suggest_green_corridors(
        sensors=sensors,
        percentile=req.percentile,
        n_clusters=req.n_clusters,
    )
    # Return a simple structure: list of polylines (each [[lon,lat],...])
    return {"corridors": corridors}