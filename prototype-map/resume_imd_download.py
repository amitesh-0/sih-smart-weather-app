import os
import glob
import datetime
import imdlib as imd

data_dir = './imd_data_realtime'
os.makedirs(data_dir, exist_ok=True)
end_date = '2026-08-28'
end_dt = datetime.datetime.strptime(end_date, '%Y-%m-%d')

variables = ['rain', 'tmax', 'tmin']

def get_latest_date(var):
    if var == 'rain':
        files = glob.glob(os.path.join(data_dir, 'rain_ind0.25_*.grd'))
    elif var == 'tmax':
        files = glob.glob(os.path.join(data_dir, 'max*.grd'))
    elif var == 'tmin':
        files = glob.glob(os.path.join(data_dir, 'min*.grd'))
    
    if not files:
        return '2026-01-01'
    
    latest = None
    for f in files:
        base = os.path.basename(f)
        try:
            if var == 'rain':
                # format: rain_ind0.25_YY_MM_DD.grd
                parts = base.replace('.grd', '').split('_')
                yy, mm, dd = parts[-3], parts[-2], parts[-1]
                dt = datetime.datetime.strptime(f"20{yy}-{mm}-{dd}", '%Y-%m-%d')
            else:
                # format: maxMMDDYYYY.grd or minMMDDYYYY.grd
                date_str = base[3:11]
                dt = datetime.datetime.strptime(date_str, '%m%d%Y')
            
            if latest is None or dt > latest:
                latest = dt
        except:
            pass
    
    if latest:
        next_dt = latest + datetime.timedelta(days=1)
        if next_dt > end_dt:
            return None # Already up to date
        return next_dt.strftime('%Y-%m-%d')
    return '2026-01-01'

all_data = {}

for variable in variables:
    start_date = get_latest_date(variable)
    print(f"\n=============================================")
    if start_date is None:
        print(f"Data for {variable} is already up to date ({end_date}).")
    else:
        print(f"Resuming IMD realtime {variable} data ({start_date} to {end_date})...")
        try:
            imd.get_real_data(variable, start_date, end_date, file_dir=data_dir)
            print(f"Download complete for {variable}.")
        except Exception as e:
            print(f"Error processing data for {variable}: {e}")
    
    print(f"=============================================")

# After downloading everything, try opening the entire 2026 range and converting to CSV
for variable in variables:
    try:
        print(f"Opening full downloaded {variable} data to convert to CSV...")
        data = imd.open_real_data(variable, '2026-01-01', end_date, file_dir=data_dir)
        csv_file = f'imd_{variable}_2026_realtime_grid.csv'
        data.to_csv(csv_file)
        print(f"Success! CSV saved to: {os.path.abspath(csv_file)}")
    except Exception as e:
        print(f"Error converting {variable} to CSV: {e}")
