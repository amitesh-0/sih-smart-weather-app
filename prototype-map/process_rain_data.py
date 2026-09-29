import pandas as pd
import json
import numpy as np
from scipy.interpolate import griddata
import os
import sys
import subprocess
import urllib.request
import geopandas as gpd
from shapely.geometry import Point
from shapely.ops import unary_union
import time

# Create output directory
output_dir = 'public/rain_data'
os.makedirs(output_dir, exist_ok=True)

print("Loading IMD CSV...")
df = pd.read_csv('imd_rain_2025_grid.csv')
valid_data = df[df['rain'] > -999.0]
dates = valid_data['time'].unique()

print(f"Found {len(dates)} unique dates.")

# 1. Download and Load GeoJSON Boundary
geojson_path = "india_state.geojson"
if not os.path.exists(geojson_path):
    print("Downloading India GeoJSON...")
    urllib.request.urlretrieve("https://raw.githubusercontent.com/geohacker/india/master/state/india_state.geojson", geojson_path)

print("Loading geographic boundaries...")
india = gpd.read_file(geojson_path)
if hasattr(india, 'union_all'):
    india_boundary = india.union_all()
else:
    india_boundary = india.unary_union

# 2. Create Master Dense Grid (0.2 degrees)
print("Creating dense master grid...")
grid_lon, grid_lat = np.mgrid[68.0:98.0:150j, 8.0:38.0:150j]
flattened_lon = grid_lon.flatten()
flattened_lat = grid_lat.flatten()

# 3. Clip the Master Grid to India (DO THIS ONCE!)
print(f"Clipping {len(flattened_lon)} grid points to India landmass (this takes a moment)...")
start_time = time.time()
valid_indices = []
for i in range(len(flattened_lon)):
    if india_boundary.contains(Point(flattened_lon[i], flattened_lat[i])):
        valid_indices.append(i)

clipped_lon = flattened_lon[valid_indices]
clipped_lat = flattened_lat[valid_indices]
print(f"Kept {len(clipped_lon)} valid points inside India (took {time.time() - start_time:.2f}s).")

# 4. Interpolate and save each day
print("Starting daily interpolation...")
for i, date_str in enumerate(dates):
    day_data = valid_data[valid_data['time'] == date_str]
    
    # Original sparse points for this day
    points = day_data[['lon', 'lat']].values
    values = day_data['rain'].values
    
    # Interpolate directly onto our clipped points
    interpolated_values = griddata(points, values, (clipped_lon, clipped_lat), method='linear')
    
    # Build JSON array
    results = []
    for idx in range(len(clipped_lon)):
        rain_val = interpolated_values[idx]
        if not np.isnan(rain_val) and rain_val > -900:
            results.append({
                "lon": round(float(clipped_lon[idx]), 3),
                "lat": round(float(clipped_lat[idx]), 3),
                "rain": round(float(rain_val), 2)
            })
            
    # Save file
    filename = f"{output_dir}/rain_{date_str}.json"
    with open(filename, 'w') as f:
        json.dump(results, f)
        
    if i % 10 == 0 or i == len(dates) - 1:
        print(f"Processed {i+1}/{len(dates)}: {date_str} -> {filename}")

print("Successfully processed all 365 days of data!")
