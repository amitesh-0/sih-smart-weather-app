import os

variables = ['rain', 'tmax', 'tmin']

for var in variables:
    file_2025 = f'imd_{var}_2025_grid.csv'
    file_2026 = f'imd_{var}_2026_realtime_grid.csv'
    combined_file = f'imd_{var}_2025_2026_combined.csv'
    
    print(f"Combining {var} data...")
    if not os.path.exists(file_2025) or not os.path.exists(file_2026):
        print(f"Missing files for {var}, skipping...")
        continue
        
    try:
        with open(combined_file, 'w') as fout:
            # Write 2025 data (includes header)
            with open(file_2025, 'r') as f2025:
                for line in f2025:
                    fout.write(line)
            
            # Write 2026 data (skip header)
            with open(file_2026, 'r') as f2026:
                # Skip first line (header)
                next(f2026)
                for line in f2026:
                    fout.write(line)
        print(f"Successfully combined {var} into {combined_file}")
    except Exception as e:
        print(f"Error combining {var}: {e}")
