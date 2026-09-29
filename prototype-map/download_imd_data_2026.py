import os
import sys
import subprocess

def install(package):
    subprocess.check_call([sys.executable, "-m", "pip", "install", package])

try:
    import imdlib as imd
except ImportError:
    print("Installing imdlib...")
    install('imdlib')
    import imdlib as imd

data_dir = './imd_data'
os.makedirs(data_dir, exist_ok=True)

start_yr = 2026
end_yr = 2026

# imdlib officially supports these 3 variables
variables = ['rain', 'tmax', 'tmin']

for variable in variables:
    print(f"\n=============================================")
    print(f"Processing IMD {variable} gridded data for India (Year: {start_yr})...")
    print(f"=============================================")
    try:
        # 1. Download the gridded binary files
        imd.get_data(variable, start_yr, end_yr, fn_format='yearwise', file_dir=data_dir)
        print(f"Download complete for {variable}.")
        
        # 2. Open the downloaded gridded data
        print(f"Opening gridded data and converting to CSV...")
        data = imd.open_data(variable, start_yr, end_yr, 'yearwise', data_dir)
        
        # 3. Convert the grid to a CSV file
        csv_file = f'imd_{variable}_2026_grid.csv'
        data.to_csv(csv_file)
        print(f"Success! The gridded data has been saved to: {os.path.abspath(csv_file)}")
        
    except Exception as e:
        print(f"Error processing data for {variable}: {e}")
