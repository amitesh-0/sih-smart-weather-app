import os
import imdlib as imd
import datetime

data_dir = './imd_data_daily'
os.makedirs(data_dir, exist_ok=True)

start_date = '2026-01-01'
end_date = '2026-01-10'

variables = ['rain']
for variable in variables:
    try:
        print(f"Downloading {variable} for {start_date} to {end_date}")
        imd.get_data(variable, start_date, end_date, fn_format='yearwise', file_dir=data_dir)
        print("Success with yearwise fn_format?")
    except Exception as e:
        print(f"Error yearwise: {e}")

    try:
        imd.get_real_data(variable, start_date, end_date, file_dir=data_dir)
        print("Success with get_real_data")
    except Exception as e:
        print(f"Error get_real_data: {e}")
