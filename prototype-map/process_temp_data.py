import pandas as pd
import json
import numpy as np
from scipy.interpolate import griddata
import os
import sys
import subprocess

def install(package):
    subprocess.check_call([sys.executable, "-m", "pip", "install", package])

try:
    import scipy
except ImportError:
    print("Installing scipy...")
    install('scipy')

print("Loading CSV...")
df = pd.read_csv('imd_tmax_2025_grid.csv')

print("Filtering out nodata (99.9)...")
valid_data = df[df['tmax'] < 99.0]

# Pick May 15th
may_data = valid_data[valid_data['time'] == '2025-05-15']
if not may_data.empty:
    day_data = may_data
else:
    day_data = valid_data[valid_data['time'] == valid_data['time'].iloc[0]]

# Extract points and values
points = day_data[['lon', 'lat']].values
values = day_data['tmax'].values

print(f"Original valid data points: {len(points)}")

# Create a denser grid (0.2 degrees instead of 1.0 degree)
grid_lon, grid_lat = np.mgrid[
    68.0:98.0:150j, # 30 degrees spread ~ 150 points (0.2 deg resolution)
    8.0:38.0:150j   # 30 degrees spread ~ 150 points (0.2 deg resolution)
]

print("Interpolating data onto a denser grid for a smoother surface...")
# Interpolate using linear or cubic interpolation
grid_temp = griddata(points, values, (grid_lon, grid_lat), method='linear')

# Format as JSON array of objects
results = []
for i in range(grid_lon.shape[0]):
    for j in range(grid_lon.shape[1]):
        temp = grid_temp[i, j]
        # Only include valid interpolated points
        if not np.isnan(temp):
            results.append({
                "lon": round(float(grid_lon[i, j]), 3),
                "lat": round(float(grid_lat[i, j]), 3),
                "temp": round(float(temp), 2)
            })

print(f"Saving {len(results)} dense points to public/imd_temp_data.json...")
with open('public/imd_temp_data.json', 'w') as f:
    json.dump(results, f)

print("Done!")
