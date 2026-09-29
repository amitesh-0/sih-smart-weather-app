import json
import os
import random
from datetime import datetime, timedelta
from faker import Faker

fake = Faker('en_IN')

# Indian Geographic Boundaries
LAT_MIN, LAT_MAX = 8.4, 37.6
LON_MIN, LON_MAX = 68.7, 97.25

CITIES = [
    "Mumbai", "Delhi", "Bengaluru", "Chennai", "Kolkata", 
    "Hyderabad", "Ahmedabad", "Pune", "Patna", "Bhubaneswar", "Guwahati"
]

WEATHER_TAGS = [
    ["extreme_weather", "heavy_rain", "flood"],
    ["heatwave", "high_temperature"],
    ["cyclone", "storm", "wind_warning"],
    ["urban_waterlogging"],
    ["normal_rain"]
]

SAMPLE_TEXTS = [
    "Heavy downpour since last 2 hours. Waterlogging is starting near the main junction.",
    "Extremely high temperature today, cross-checked it's touching nearly 45°C!",
    "Gusty winds and sudden dark clouds rolling in. Looks like a severe storm is approaching.",
    "Continuous rain has caused minor flooding in low-lying areas here.",
    "Weather is quite pleasant suddenly after a brief spell of thunder showers."
]

def generate_mock_reports(num_reports=500):
    os.makedirs("data", exist_ok=True)
    reports = []
    
    start_time = datetime.now() - timedelta(days=7)

    for i in range(1, num_reports + 1):
        random_time = start_time + timedelta(seconds=random.randint(0, 604800))
        
        # PostgreSQL & Queue friendly flat/structured schema
        report = {
            "report_id": f"mock_rep_{i:04d}",
            "source": "mock_generator",
            "title": f"Weather update from {random.choice(CITIES)}",
            "description": random.choice(SAMPLE_TEXTS),
            "latitude": round(random.uniform(LAT_MIN, LAT_MAX), 6),  # Float for PostGIS/PG Numeric
            "longitude": round(random.uniform(LON_MIN, LON_MAX), 6), # Float for PostGIS/PG Numeric
            "city": random.choice(CITIES),
            "image_url": f"https://picsum.photos/seed/weather_{i}/600/400",
            "tags": random.choice(WEATHER_TAGS),
            "upvotes": random.randint(5, 1200),
            "comments_count": random.randint(0, 150),
            "created_at": random_time.isoformat()  # Standard ISO timestamp for PostgreSQL TIMESTAMP field
        }
        reports.append(report)

    file_path = "data/mock_weather_reports.json"
    with open(file_path, "w", encoding="utf-8") as f:
        json.dump(reports, f, indent=4, ensure_ascii=False)

    print(f"Successfully generated {num_reports} backend-compatible mock reports and saved to {file_path}!")

if __name__ == "__main__":
    generate_mock_reports(500)