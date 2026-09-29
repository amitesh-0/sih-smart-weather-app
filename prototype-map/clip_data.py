import pandas as pd
import json
import os
import sys
import subprocess
import urllib.request

def install(package):
    subprocess.check_call([sys.executable, "-m", "pip", "install", package])

try:
    import geopandas as gpd
    from shapely.geometry import Point
except ImportError:
    print("Installing geopandas and shapely...")
    install('geopandas')
    install('shapely')
    import geopandas as gpd
    from shapely.geometry import Point

# 1. Download the India state boundary geojson
url = "https://raw.githubusercontent.com/geohacker/india/master/state/india_state.geojson"
geojson_path = "india_state.geojson"
if not os.path.exists(geojson_path):
    print("Downloading India GeoJSON...")
    urllib.request.urlretrieve(url, geojson_path)

# 2. Load the boundary
print("Loading boundaries...")
india = gpd.read_file(geojson_path)
# Dissolve all states into a single polygon for faster checking
india_boundary = india.unary_union

# 3. Load the dense points we generated earlier
print("Loading dense points...")
with open('public/imd_temp_data.json', 'r') as f:
    dense_points = json.load(f)

# 4. Filter points to only those inside India
print(f"Filtering {len(dense_points)} points to landmass...")
filtered_points = []
for p in dense_points:
    point = Point(p['lon'], p['lat'])
    if india_boundary.contains(point):
        filtered_points.append(p)

print(f"Kept {len(filtered_points)} points inside India.")

# 5. Save the clipped points
with open('public/imd_temp_data.json', 'w') as f:
    json.dump(filtered_points, f)

print("Done! Data is strictly clipped to the boundary.")
