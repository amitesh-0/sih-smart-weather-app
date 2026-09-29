import spacy
import requests

class TrustVerificationEngine:
    def __init__(self):
        print("Loading NLP entity recognizer...")
        self.nlp = spacy.load("en_core_web_sm")

    def extract_location(self, text: str) -> str:
        doc = self.nlp(text)
        # Extract GPE (Geopolitical Entity: cities, states, countries) or LOC (Locations)
        for ent in doc.ents:
            if ent.label_ in ["GPE", "LOC"]:
                return ent.text
        return None

    def fetch_live_weather(self, city_name: str):
        """Fetches live weather metrics using Open-Meteo geocoding & forecast API."""
        try:
            # Step A: Geocode city name to lat/long
            geo_url = f"https://geocoding-api.open-meteo.com/v1/search?name={city_name}&count=1&language=en&format=json"
            geo_res = requests.get(geo_url, timeout=5).json()
            
            if not geo_res.get("results"):
                return None
            
            lat = geo_res["results"][0]["latitude"]
            lon = geo_res["results"][0]["longitude"]

            # Step B: Get current conditions
            weather_url = f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&current=temperature_2m,precipitation,weather_code&timezone=auto"
            weather_res = requests.get(weather_url, timeout=5).json()
            
            return weather_res.get("current", {})
        except Exception:
            return None

    def calculate_trust_score(self, post_text: str, detected_event: str, account_meta: dict) -> dict:
        """
        Calculates a Trust Score from 0 to 100%.
        - Meteorological Check: Max 60 points
        - Source Credibility: Max 40 points
        """
        weather_score = 0
        account_score = 0
        reasons = []

        # --- 1. METEOROLOGICAL VALIDATION (60 pts) ---
        location = self.extract_location(post_text) or account_meta.get("claimed_location")
        weather_data = self.fetch_live_weather(location) if location else None

        if weather_data:
            temp = weather_data.get("temperature_2m", 0)
            precip = weather_data.get("precipitation", 0)

            if detected_event in ["Heavy Rainfall", "Urban Flooding"]:
                if precip > 0.5:
                    weather_score = 60
                    reasons.append(f"Confirmed precipitation ({precip} mm) in {location}")
                else:
                    # In real floods, radar might show low rain right now if water already pooled
                    weather_score = 25
                    reasons.append(f"No heavy rain recorded currently in {location} (Requires secondary verification)")

            elif detected_event == "Heatwave":
                if temp >= 38.0:
                    weather_score = 60
                    reasons.append(f"Confirmed high temperature ({temp}°C) in {location}")
                else:
                    weather_score = 15
                    reasons.append(f"Reported heatwave, but current temp in {location} is only {temp}°C (Suspicious)")
            else:
                weather_score = 40  # Default neutral for non-quantifiable events
        else:
            weather_score = 30
            reasons.append("Could not retrieve precise live meteorological ground-truth.")

        # --- 2. ACCOUNT CREDIBILITY VALIDATION (40 pts) ---
        acc_age_days = account_meta.get("account_age_days", 0)
        is_bot = account_meta.get("is_bot_behavior", False)
        is_verified = account_meta.get("is_verified", False)

        if is_bot:
            account_score = 0
            reasons.append("Account flagged for automated bot/spam patterns (-40 pts)")
        else:
            if is_verified:
                account_score += 20
                reasons.append("Verified account authority (+20 pts)")
            if acc_age_days > 180:
                account_score += 20
                reasons.append("Established account > 6 months old (+20 pts)")
            elif acc_age_days > 30:
                account_score += 10
                reasons.append("New account (< 6 months old)")
            else:
                account_score += 0
                reasons.append("Fresh account created recently (High Risk)")

        total_trust = min(weather_score + account_score, 100)

        return {
            "location_detected": location,
            "trust_score": total_trust,
            "confidence_level": "HIGH" if total_trust >= 75 else "MODERATE" if total_trust >= 45 else "LOW / FAKE RISK",
            "breakdown": {
                "weather_validation_points": f"{weather_score}/60",
                "account_credibility_points": f"{account_score}/40"
            },
            "audit_log": reasons
        }

if __name__ == "__main__":
    verifier = TrustVerificationEngine()

    test_cases = [
        {
            "text": "Temperature crossed 45 degrees in Delhi today, extreme heatwave!",
            "event": "Heatwave",
            "account": {"account_age_days": 400, "is_verified": True, "is_bot_behavior": False}
        },
        {
            "text": "Massive floods in Mumbai right now, sea water entered all houses!",
            "event": "Urban Flooding",
            "account": {"account_age_days": 2, "is_verified": False, "is_bot_behavior": True}
        }
    ]

    for case in test_cases:
        print("\n" + "="*50)
        print(f"Analyzing Post: \"{case['text']}\"")
        res = verifier.calculate_trust_score(case["text"], case["event"], case["account"])
        import json
        print(json.dumps(res, indent=2))