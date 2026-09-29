import pandas as pd
import json
import numpy as np
from scipy.interpolate import griddata
import os
import sys
import time
import geopandas as gpd
from shapely.geometry import Point
from shapely.prepared import prep

def main():
    start_total = time.time()
    
    # 1. Ensure target directories exist
    temp_output_dir = 'public/data'
    rain_output_dir = 'public/rain_data'
    os.makedirs(temp_output_dir, exist_ok=True)
    os.makedirs(rain_output_dir, exist_ok=True)
    
    # 2. Master Grid clipping
    geojson_path = "india_state.geojson"
    print("Loading geographic boundaries...")
    india = gpd.read_file(geojson_path)
    if hasattr(india, 'union_all'):
        india_boundary = india.union_all()
    else:
        india_boundary = india.unary_union
        
    print("Pre-preparing boundary geometry for fast point-in-polygon checks...")
    prep_boundary = prep(india_boundary)

    print("Creating dense master grid (0.2 deg resolution)...")
    grid_lon, grid_lat = np.mgrid[68.0:98.0:150j, 8.0:38.0:150j]
    flattened_lon = grid_lon.flatten()
    flattened_lat = grid_lat.flatten()

    print(f"Clipping {len(flattened_lon)} grid points to India landmass...")
    t0 = time.time()
    valid_indices = [
        i for i in range(len(flattened_lon))
        if prep_boundary.contains(Point(flattened_lon[i], flattened_lat[i]))
    ]
    clipped_lon = flattened_lon[valid_indices]
    clipped_lat = flattened_lat[valid_indices]
    print(f"Retained {len(clipped_lon)} valid points inside India (took {time.time() - t0:.2f}s).")

    # 3. Process Temperature (imd_tmax_2026_realtime_grid.csv)
    print("\n--- Processing 2026 Temperature Data ---")
    tmax_csv = 'imd_tmax_2026_realtime_grid.csv'
    if os.path.exists(tmax_csv):
        df_temp = pd.read_csv(tmax_csv)
        valid_temp = df_temp[df_temp['tmax'] < 99.0]
        temp_dates = sorted(valid_temp['time'].unique())
        print(f"Found {len(temp_dates)} dates for temperature ({temp_dates[0]} to {temp_dates[-1]}).")
        
        t_start = time.time()
        for i, date_str in enumerate(temp_dates):
            day_data = valid_temp[valid_temp['time'] == date_str]
            pts = day_data[['lon', 'lat']].values
            vals = day_data['tmax'].values
            
            interp = griddata(pts, vals, (clipped_lon, clipped_lat), method='linear')
            
            results = []
            for idx in range(len(clipped_lon)):
                val = interp[idx]
                if not np.isnan(val):
                    results.append({
                        "lon": round(float(clipped_lon[idx]), 3),
                        "lat": round(float(clipped_lat[idx]), 3),
                        "temp": round(float(val), 2)
                    })
            
            filename = f"{temp_output_dir}/temp_{date_str}.json"
            with open(filename, 'w') as f:
                json.dump(results, f)
                
            if (i + 1) % 25 == 0 or (i + 1) == len(temp_dates):
                elapsed = time.time() - t_start
                rate = (i + 1) / elapsed
                print(f"Temp [{i+1}/{len(temp_dates)}] {date_str} ({rate:.1f} days/s)")
    else:
        print(f"Warning: {tmax_csv} not found!")

    # 4. Process Rainfall (imd_rain_2026_realtime_grid.csv)
    print("\n--- Processing 2026 Rainfall Data ---")
    rain_csv = 'imd_rain_2026_realtime_grid.csv'
    if os.path.exists(rain_csv):
        df_rain = pd.read_csv(rain_csv)
        valid_rain = df_rain[df_rain['rain'] > -999.0]
        rain_dates = sorted(valid_rain['time'].unique())
        print(f"Found {len(rain_dates)} dates for rainfall ({rain_dates[0]} to {rain_dates[-1]}).")
        
        r_start = time.time()
        for i, date_str in enumerate(rain_dates):
            day_data = valid_rain[valid_rain['time'] == date_str]
            pts = day_data[['lon', 'lat']].values
            vals = day_data['rain'].values
            
            interp = griddata(pts, vals, (clipped_lon, clipped_lat), method='linear')
            
            results = []
            for idx in range(len(clipped_lon)):
                val = interp[idx]
                if not np.isnan(val) and val > -900:
                    results.append({
                        "lon": round(float(clipped_lon[idx]), 3),
                        "lat": round(float(clipped_lat[idx]), 3),
                        "rain": round(float(val), 2)
                    })
            
            filename = f"{rain_output_dir}/rain_{date_str}.json"
            with open(filename, 'w') as f:
                json.dump(results, f)
                
            if (i + 1) % 25 == 0 or (i + 1) == len(rain_dates):
                elapsed = time.time() - r_start
                rate = (i + 1) / elapsed
                print(f"Rain [{i+1}/{len(rain_dates)}] {date_str} ({rate:.1f} days/s)")
    else:
        print(f"Warning: {rain_csv} not found!")

    print(f"\nAll 2026 processing completed in {time.time() - start_total:.2f} seconds!")

if __name__ == '__main__':
    main()
