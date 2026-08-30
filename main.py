from fastapi import FastAPI
from pydantic import BaseModel
from typing import Optional, List
import spacy
import requests
from transformers import pipeline
from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity

app = FastAPI(
    title="SIH National Weather Big Data Analytics - AI Verification Engine",
    description="NLP Classification, Deduplication, and Trust Scoring for Disaster Management",
    version="1.0"
)

# ----------------- INITIALIZE AI MODELS -----------------
print("Initializing AI & NLP Engines...")
nlp_ner = spacy.load("en_core_web_sm")
nlp_classifier = pipeline("zero-shot-classification", model="valhalla/distilbart-mnli-12-3")
embed_model = SentenceTransformer("all-MiniLM-L6-v2")

# In-memory storage for incident clusters
INCIDENT_CLUSTERS = []

CANDIDATE_LABELS = [
    "Heavy Rainfall",
    "Urban Flooding",
    "Heatwave",
    "Dense Fog",
    "Dust Storm",
    "Landslide",
    "Severe Thunderstorm",
    "Normal Weather"
]

# ----------------- DATA SCHEMAS -----------------
class AccountMetadata(BaseModel):
    account_age_days: int = 180
    is_verified: bool = False
    is_bot_behavior: bool = False
    claimed_location: Optional[str] = None

class WeatherReportRequest(BaseModel):
    report_id: int
    text: str
    account_meta: Optional[AccountMetadata] = AccountMetadata()

# ----------------- HELPER LOGIC -----------------
def extract_location(text: str) -> Optional[str]:
    doc = nlp_ner(text)
    for ent in doc.ents:
        if ent.label_ in ["GPE", "LOC"]:
            return ent.text
    return None

def fetch_live_weather(city_name: str):
    try:
        geo_url = f"https://geocoding-api.open-meteo.com/v1/search?name={city_name}&count=1&language=en&format=json"
        geo_res = requests.get(geo_url, timeout=4).json()
        if not geo_res.get("results"):
            return None
        
        lat = geo_res["results"][0]["latitude"]
        lon = geo_res["results"][0]["longitude"]

        weather_url = f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&current=temperature_2m,precipitation&timezone=auto"
        weather_res = requests.get(weather_url, timeout=4).json()
        return weather_res.get("current", {})
    except Exception:
        return None

def deduplicate_and_cluster(report_id: int, text: str, threshold: float = 0.65):
    global INCIDENT_CLUSTERS
    new_vector = embed_model.encode([text])

    best_match_cluster = None
    highest_score = 0.0

    for cluster in INCIDENT_CLUSTERS:
        score = float(cosine_similarity(new_vector, cluster["representative_vector"])[0][0])
        if score > highest_score:
            highest_score = score
            if score >= threshold:
                best_match_cluster = cluster

    if best_match_cluster is not None:
        best_match_cluster["report_count"] += 1
        return {
            "cluster_id": best_match_cluster["cluster_id"],
            "status": "DUPLICATE_GROUPED",
            "similarity_score": round(highest_score, 3),
            "cluster_volume": best_match_cluster["report_count"]
        }
    else:
        new_cluster_id = len(INCIDENT_CLUSTERS) + 1
        INCIDENT_CLUSTERS.append({
            "cluster_id": new_cluster_id,
            "representative_vector": new_vector,
            "report_count": 1
        })
        return {
            "cluster_id": new_cluster_id,
            "status": "NEW_INCIDENT_CREATED",
            "similarity_score": 1.0,
            "cluster_volume": 1
        }

def compute_trust(text: str, event: str, meta: AccountMetadata, location: Optional[str]):
    weather_score = 0
    account_score = 0
    reasons = []

    # Meteorological Check
    weather_data = fetch_live_weather(location) if location else None
    if weather_data:
        temp = weather_data.get("temperature_2m", 0)
        precip = weather_data.get("precipitation", 0)

        if event in ["Heavy Rainfall", "Urban Flooding"]:
            if precip > 0.5:
                weather_score = 60
                reasons.append(f"Live radar confirms rain ({precip} mm) in {location}")
            else:
                weather_score = 25
                reasons.append(f"No current heavy rain reported in {location}")
        elif event == "Heatwave":
            if temp >= 38.0:
                weather_score = 60
                reasons.append(f"High temp verified ({temp}°C) in {location}")
            else:
                weather_score = 15
                reasons.append(f"Claimed heatwave, but current temp in {location} is {temp}°C")
        else:
            weather_score = 40
    else:
        weather_score = 30
        reasons.append("Location data unavailable for instant live cross-check")

    # Account Check
    if meta.is_bot_behavior:
        account_score = 0
        reasons.append("Bot activity detected")
    else:
        if meta.is_verified:
            account_score += 20
            reasons.append("Verified account authority")
        if meta.account_age_days > 180:
            account_score += 20
        elif meta.account_age_days > 30:
            account_score += 10
        else:
            reasons.append("Fresh account created recently")

    total_score = min(weather_score + account_score, 100)
    return {
        "trust_score": total_score,
        "credibility_level": "HIGH" if total_score >= 75 else "MODERATE" if total_score >= 45 else "LOW / FAKE RISK",
        "audit_reasons": reasons
    }

# ----------------- API ENDPOINTS -----------------
@app.post("/analyze-report")
def analyze_weather_report(payload: WeatherReportRequest):
    # 1. NLP Classification
    clf_res = nlp_classifier(payload.text, candidate_labels=CANDIDATE_LABELS, multi_label=True)
    detected_events = [
        {"label": label, "confidence": round(score * 100, 2)}
        for label, score in zip(clf_res["labels"], clf_res["scores"])
        if score >= 0.40
    ]
    primary_event = detected_events[0]["label"] if detected_events else "Unclassified"

    # 2. Location Extraction
    location = extract_location(payload.text) or payload.account_meta.claimed_location

    # 3. Deduplication & Grouping
    cluster_info = deduplicate_and_cluster(payload.report_id, payload.text)

    # 4. Trust & Fake Detection
    trust_info = compute_trust(payload.text, primary_event, payload.account_meta, location)

    return {
        "report_id": payload.report_id,
        "input_text": payload.text,
        "extracted_location": location,
        "primary_event": primary_event,
        "all_detected_events": detected_events,
        "deduplication": cluster_info,
        "verification": trust_info
    }

@app.get("/")
def health_check():
    return {"status": "AI Verification Service is running."}