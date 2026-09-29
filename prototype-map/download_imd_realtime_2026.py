import os
import imdlib as imd

data_dir = './imd_data_realtime'
os.makedirs(data_dir, exist_ok=True)

start_date = '2026-01-01'
end_date = '2026-08-28' # Up to yesterday

variables = ['rain', 'tmax', 'tmin']

for variable in variables:
    print(f"\n=============================================")
    print(f"Processing IMD realtime {variable} data ({start_date} to {end_date})...")
    print(f"=============================================")
    try:
        # Download real-time data
        print("Downloading...")
        # get_real_data returns an IMD object directly
        data = imd.get_real_data(variable, start_date, end_date, file_dir=data_dir)
        print(f"Download complete for {variable}.")
        
        # Convert the grid to a CSV file
        csv_file = f'imd_{variable}_2026_realtime_grid.csv'
        print(f"Saving to {csv_file}...")
        data.to_csv(csv_file)
        print(f"Success! Saved to: {os.path.abspath(csv_file)}")
        
    except Exception as e:
        print(f"Error processing data for {variable}: {e}")
