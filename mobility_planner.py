# ai_models/mobility_planner.py
import numpy as np
from sklearn.cluster import KMeans

def _nearest_neighbor_order(points_xy):
    """Greedy order of points by nearest neighbor (fast & simple)."""
    if len(points_xy) <= 1:
        return list(range(len(points_xy)))
    pts = np.array(points_xy)
    n = len(pts)
    used = np.zeros(n, dtype=bool)
    order = [0]
    used[0] = True
    for _ in range(n - 1):
        cur = order[-1]
        dists = np.linalg.norm(pts[~used] - pts[cur], axis=1)
        next_idx_in_unseen = int(np.argmin(dists))
        # map back to original index
        unseen_indices = np.where(~used)[0]
        nxt = int(unseen_indices[next_idx_in_unseen])
        used[nxt] = True
        order.append(nxt)
    return order

def suggest_green_corridors(
    sensors,
    percentile=0.4,
    n_clusters=6,
    random_state=42,
):
    """
    sensors: list[dict] like {"lat": ..., "lon": ..., "pm25": ...}
    percentile: take this lower portion of pollution as candidate nodes (e.g., 0.4 = lowest 40%)
    n_clusters: number of corridor hubs to form
    returns: list of corridor polylines, each a list[[lon,lat], ...]
    """
    if len(sensors) < max(3, n_clusters):
        # Not enough data — make a simple fallback line through all low pm points
        pts = [[s["lon"], s["lat"]] for s in sensors]
        return [pts] if pts else []

    pm = np.array([s["pm25"] for s in sensors])
    thr = np.quantile(pm, percentile)
    low = [s for s in sensors if s["pm25"] <= thr]

    if len(low) < n_clusters:
        n_clusters = max(2, len(low))

    X = np.array([[s["lon"], s["lat"]] for s in low], dtype=float)

    # If clustering would fail (e.g., too few unique points), fall back
    if len(np.unique(X, axis=0)) < max(2, n_clusters):
        pts = [[s["lon"], s["lat"]] for s in low]
        return [pts] if pts else []

    kmeans = KMeans(n_clusters=n_clusters, n_init=10, random_state=random_state)
    kmeans.fit(X)
    centers = kmeans.cluster_centers_  # [[lon,lat], ...]

    # order hubs into a corridor with a simple nearest-neighbor tour
    order = _nearest_neighbor_order(centers)
    ordered_centers = centers[order]

    # Single “backbone” corridor (you could split into multiple later)
    corridor = [[float(lon), float(lat)] for lon, lat in ordered_centers]
    return [corridor]
