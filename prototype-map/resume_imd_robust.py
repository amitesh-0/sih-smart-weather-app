import os
import glob
import datetime
import imdlib as imd
import time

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
                # format: maxDDMMYYYY.grd or minDDMMYYYY.grd
                date_str = base[3:11]
                dt = datetime.datetime.strptime(date_str, '%d%m%Y')
            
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


for variable in variables:
    while True:
        start_date = get_latest_date(variable)
        if start_date is None:
            print(f"Data for {variable} is already up to date ({end_date}).")
            break
            
        print(f"\n=============================================")
        print(f"Resuming IMD realtime {variable} data ({start_date} to {end_date})...")
        try:
            # We will download one by one or chunk by chunk?
            # get_real_data handles the loop internally, but if it fails, it crashes.
            # So let's loop day by day ourselves to easily retry individual days!
            curr_dt = datetime.datetime.strptime(start_date, '%Y-%m-%d')
            while curr_dt <= end_dt:
                curr_str = curr_dt.strftime('%Y-%m-%d')
                print(f"Fetching {variable} for {curr_str}...")
                success = False
                retries = 3
                for attempt in range(retries):
                    try:
                        imd.get_real_data(variable, curr_str, curr_str, file_dir=data_dir)
                        success = True
                        break
                    except Exception as e:
                        print(f"Attempt {attempt+1} failed for {curr_str}: {e}")
                        time.sleep(2)
                
                if not success:
                    print(f"Could not fetch {curr_str} after {retries} retries. Stopping variable {variable} to prevent infinite loop.")
                    break # Skip to next variable if server is totally dead
                
                curr_dt += datetime.timedelta(days=1)
            
            break # If we finished the while loop, we are done with this variable
        except Exception as e:
            print(f"Error processing data for {variable}: {e}")
            break
            
    print(f"=============================================")

# Convert what we successfully downloaded to CSV
for variable in variables:
    try:
        start_dt = '2026-01-01'
        # Get actual latest date successfully downloaded to avoid open_real_data crashing
        latest = get_latest_date(variable)
        if latest is None:
            actual_end = end_date
        else:
            latest_dt = datetime.datetime.strptime(latest, '%Y-%m-%d') - datetime.timedelta(days=1)
            actual_end = latest_dt.strftime('%Y-%m-%d')
            
        if actual_end < start_dt:
            continue
            
        print(f"Opening {variable} data ({start_dt} to {actual_end}) to convert to CSV...")
        data = imd.open_real_data(variable, start_dt, actual_end, file_dir=data_dir)
        csv_file = f'imd_{variable}_2026_realtime_grid.csv'
        data.to_csv(csv_file)
        print(f"Success! CSV saved to: {os.path.abspath(csv_file)}")
    except Exception as e:
        print(f"Error converting {variable} to CSV: {e}")
