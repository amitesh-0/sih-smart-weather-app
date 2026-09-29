"""
Bluesky Weather Scraper
------------------------
Searches Bluesky for weather-related posts (rain, flood, storm, heatwave,
cyclone), filters for India-relevance, and converts them into the same
JSON schema used by mock_generator.py — so both sources feed the same
ingestion pipeline.

Usage:
    python3 bluesky_scraper.py --limit 25 --out bluesky_reports.json
    python3 bluesky_scraper.py --limit 25 --post-url http://localhost:8000/api/reports
"""

import argparse
import json
import os
import re
import uuid
from datetime import datetime, timezone, timedelta

import requests
from dotenv import load_dotenv
from atproto import Client

# Load .env from project root (script lives in scrapers/, .env is one level up)
load_dotenv(dotenv_path=os.path.join(os.path.dirname(__file__), "..", ".env"))

# Local folder where downloaded images get saved (relative to project root)
IMAGES_DIR = os.path.join(os.path.dirname(__file__), "..", "data", "images")
os.makedirs(IMAGES_DIR, exist_ok=True)

# ---------------------------------------------------------------------------
# 1. CONFIG
# ---------------------------------------------------------------------------

WEATHER_KEYWORDS = ["rain", "flood", "storm", "heatwave", "cyclone", "heavy rain", "today"]

# Only keep posts from within this many days of "now" — filters out old
# posts (e.g. a 5-year-old tweet resurfacing in search) that aren't useful
# for a live/recent weather-reporting feed.
MAX_POST_AGE_DAYS = 30

# India-relevance + location extraction: post must explicitly name a known
# Indian city or state to be kept. This does two things at once:
#   1. Filters out generic/irrelevant posts (quotes, other countries' news)
#   2. Gives us a real lat/lon to plot instead of leaving it null
CITIES = {
    # Delhi
    "delhi": {"lat": 28.7041, "lon": 77.1025, "state": "Delhi", "country": "India"},
    "chandigarh": {"lat": 30.7333, "lon": 76.7794, "state": "Punjab/Haryana", "country": "India"},

    # Maharashtra
    "mumbai": {"lat": 19.0760, "lon": 72.8777, "state": "Maharashtra", "country": "India"},
    "thane": {"lat": 19.2183, "lon": 72.9781, "state": "Maharashtra", "country": "India"},
    "pune": {"lat": 18.5204, "lon": 73.8567, "state": "Maharashtra", "country": "India"},
    "raigad": {"lat": 18.2406, "lon": 73.1305, "state": "Maharashtra", "country": "India"},
    "ratnagiri": {"lat": 16.9902, "lon": 73.3120, "state": "Maharashtra", "country": "India"},
    "kolhapur": {"lat": 16.7050, "lon": 74.2433, "state": "Maharashtra", "country": "India"},

    # Gujarat
    "ahmedabad": {"lat": 23.0225, "lon": 72.5714, "state": "Gujarat", "country": "India"},
    "surat": {"lat": 21.1702, "lon": 72.8311, "state": "Gujarat", "country": "India"},
    "vadodara": {"lat": 22.3072, "lon": 73.1812, "state": "Gujarat", "country": "India"},
    "rajkot": {"lat": 22.3039, "lon": 70.8022, "state": "Gujarat", "country": "India"},
    "bharuch": {"lat": 21.7051, "lon": 72.9959, "state": "Gujarat", "country": "India"},

    # Rajasthan
    "jaipur": {"lat": 26.9124, "lon": 75.7873, "state": "Rajasthan", "country": "India"},
    "jodhpur": {"lat": 26.2389, "lon": 73.0243, "state": "Rajasthan", "country": "India"},
    "kota": {"lat": 25.2138, "lon": 75.8648, "state": "Rajasthan", "country": "India"},
    "ajmer": {"lat": 26.4499, "lon": 74.6399, "state": "Rajasthan", "country": "India"},

    # Madhya Pradesh
    "bhopal": {"lat": 23.2599, "lon": 77.4126, "state": "Madhya Pradesh", "country": "India"},
    "indore": {"lat": 22.7196, "lon": 75.8577, "state": "Madhya Pradesh", "country": "India"},
    "ujjain": {"lat": 23.1765, "lon": 75.7885, "state": "Madhya Pradesh", "country": "India"},
    "jabalpur": {"lat": 23.1815, "lon": 79.9864, "state": "Madhya Pradesh", "country": "India"},

    # Odisha
    "bhubaneswar": {"lat": 20.2961, "lon": 85.8245, "state": "Odisha", "country": "India"},
    "cuttack": {"lat": 20.4625, "lon": 85.8828, "state": "Odisha", "country": "India"},
    "puri": {"lat": 19.8135, "lon": 85.8312, "state": "Odisha", "country": "India"},
    "balasore": {"lat": 21.4942, "lon": 86.9317, "state": "Odisha", "country": "India"},

    # West Bengal
    "kolkata": {"lat": 22.5726, "lon": 88.3639, "state": "West Bengal", "country": "India"},
    "howrah": {"lat": 22.5958, "lon": 88.2636, "state": "West Bengal", "country": "India"},
    "darjeeling": {"lat": 27.0410, "lon": 88.2663, "state": "West Bengal", "country": "India"},
    "jalpaiguri": {"lat": 26.5416, "lon": 88.7191, "state": "West Bengal", "country": "India"},

    # Assam
    "guwahati": {"lat": 26.1445, "lon": 91.7362, "state": "Assam", "country": "India"},
    "dibrugarh": {"lat": 27.4728, "lon": 94.9120, "state": "Assam", "country": "India"},
    "silchar": {"lat": 24.8333, "lon": 92.7789, "state": "Assam", "country": "India"},
    "barpeta": {"lat": 26.3220, "lon": 91.0064, "state": "Assam", "country": "India"},

    # Bihar
    "patna": {"lat": 25.5941, "lon": 85.1376, "state": "Bihar", "country": "India"},
    "muzaffarpur": {"lat": 26.1225, "lon": 85.3906, "state": "Bihar", "country": "India"},
    "darbhanga": {"lat": 26.1542, "lon": 85.8918, "state": "Bihar", "country": "India"},
    "bhagalpur": {"lat": 25.2445, "lon": 86.9718, "state": "Bihar", "country": "India"},

    # Uttar Pradesh
    "lucknow": {"lat": 26.8467, "lon": 80.9462, "state": "Uttar Pradesh", "country": "India"},
    "varanasi": {"lat": 25.3176, "lon": 82.9739, "state": "Uttar Pradesh", "country": "India"},
    "prayagraj": {"lat": 25.4358, "lon": 81.8463, "state": "Uttar Pradesh", "country": "India"},
    "gorakhpur": {"lat": 26.7606, "lon": 83.3732, "state": "Uttar Pradesh", "country": "India"},

    # Uttarakhand
    "dehradun": {"lat": 30.3165, "lon": 78.0322, "state": "Uttarakhand", "country": "India"},
    "haridwar": {"lat": 29.9457, "lon": 78.1642, "state": "Uttarakhand", "country": "India"},
    "nainital": {"lat": 29.3919, "lon": 79.4542, "state": "Uttarakhand", "country": "India"},
    "chamoli": {"lat": 30.4000, "lon": 79.3200, "state": "Uttarakhand", "country": "India"},
    "pithoragarh": {"lat": 29.5828, "lon": 80.2181, "state": "Uttarakhand", "country": "India"},

    # Himachal Pradesh
    "shimla": {"lat": 31.1048, "lon": 77.1734, "state": "Himachal Pradesh", "country": "India"},
    "mandi": {"lat": 31.7084, "lon": 76.9319, "state": "Himachal Pradesh", "country": "India"},
    "kullu": {"lat": 31.9576, "lon": 77.1095, "state": "Himachal Pradesh", "country": "India"},
    "kangra": {"lat": 32.0998, "lon": 76.2691, "state": "Himachal Pradesh", "country": "India"},
    "chamba": {"lat": 32.5556, "lon": 76.1260, "state": "Himachal Pradesh", "country": "India"},

    # Jammu & Kashmir
    "srinagar": {"lat": 34.0837, "lon": 74.7973, "state": "Jammu & Kashmir", "country": "India"},
    "jammu": {"lat": 32.7266, "lon": 74.8570, "state": "Jammu & Kashmir", "country": "India"},
    "anantnag": {"lat": 33.7311, "lon": 75.1487, "state": "Jammu & Kashmir", "country": "India"},
    "kathua": {"lat": 32.3701, "lon": 75.5233, "state": "Jammu & Kashmir", "country": "India"},

    # Jharkhand
    "ranchi": {"lat": 23.3441, "lon": 85.3096, "state": "Jharkhand", "country": "India"},
    "jamshedpur": {"lat": 22.8046, "lon": 86.2029, "state": "Jharkhand", "country": "India"},
    "dhanbad": {"lat": 23.7957, "lon": 86.4304, "state": "Jharkhand", "country": "India"},

    # Chhattisgarh
    "raipur": {"lat": 21.2514, "lon": 81.6296, "state": "Chhattisgarh", "country": "India"},
    "bilaspur": {"lat": 22.0797, "lon": 82.1391, "state": "Chhattisgarh", "country": "India"},
    "durg": {"lat": 21.1904, "lon": 81.2849, "state": "Chhattisgarh", "country": "India"},
    "bastar": {"lat": 19.1074, "lon": 81.9550, "state": "Chhattisgarh", "country": "India"},

    # Karnataka
    "bengaluru": {"lat": 12.9716, "lon": 77.5946, "state": "Karnataka", "country": "India"},
    "bangalore": {"lat": 12.9716, "lon": 77.5946, "state": "Karnataka", "country": "India"},
    "mangaluru": {"lat": 12.9141, "lon": 74.8560, "state": "Karnataka", "country": "India"},
    "udupi": {"lat": 13.3409, "lon": 74.7421, "state": "Karnataka", "country": "India"},
    "kodagu": {"lat": 12.3375, "lon": 75.8069, "state": "Karnataka", "country": "India"},

    # Kerala
    "wayanad": {"lat": 11.6854, "lon": 76.1320, "state": "Kerala", "country": "India"},
    "idukki": {"lat": 9.8560, "lon": 76.9700, "state": "Kerala", "country": "India"},
    "kozhikode": {"lat": 11.2588, "lon": 75.7804, "state": "Kerala", "country": "India"},
    "kannur": {"lat": 11.8745, "lon": 75.3704, "state": "Kerala", "country": "India"},
    "ernakulam": {"lat": 9.9816, "lon": 76.2999, "state": "Kerala", "country": "India"},
    "kochi": {"lat": 9.9312, "lon": 76.2673, "state": "Kerala", "country": "India"},

    # Tamil Nadu
    "chennai": {"lat": 13.0827, "lon": 80.2707, "state": "Tamil Nadu", "country": "India"},
    "coimbatore": {"lat": 11.0168, "lon": 76.9558, "state": "Tamil Nadu", "country": "India"},
    "nilgiris": {"lat": 11.4064, "lon": 76.6932, "state": "Tamil Nadu", "country": "India"},
    "madurai": {"lat": 9.9252, "lon": 78.1198, "state": "Tamil Nadu", "country": "India"},

    # Andhra Pradesh
    "vijayawada": {"lat": 16.5062, "lon": 80.6480, "state": "Andhra Pradesh", "country": "India"},
    "visakhapatnam": {"lat": 17.6868, "lon": 83.2185, "state": "Andhra Pradesh", "country": "India"},
    "tirupati": {"lat": 13.6288, "lon": 79.4192, "state": "Andhra Pradesh", "country": "India"},
    "nellore": {"lat": 14.4426, "lon": 79.9865, "state": "Andhra Pradesh", "country": "India"},

    # Telangana
    "hyderabad": {"lat": 17.3850, "lon": 78.4867, "state": "Telangana", "country": "India"},
    "warangal": {"lat": 17.9689, "lon": 79.5941, "state": "Telangana", "country": "India"},
    "khammam": {"lat": 17.2473, "lon": 80.1514, "state": "Telangana", "country": "India"},

    # Sikkim
    "gangtok": {"lat": 27.3389, "lon": 88.6065, "state": "Sikkim", "country": "India"},
    "namchi": {"lat": 27.1667, "lon": 88.3667, "state": "Sikkim", "country": "India"},
    "mangan": {"lat": 27.5167, "lon": 88.5333, "state": "Sikkim", "country": "India"},

    # Arunachal Pradesh
    "itanagar": {"lat": 27.0844, "lon": 93.6053, "state": "Arunachal Pradesh", "country": "India"},
    "tawang": {"lat": 27.5859, "lon": 91.8594, "state": "Arunachal Pradesh", "country": "India"},
    "east siang": {"lat": 28.0667, "lon": 95.3333, "state": "Arunachal Pradesh", "country": "India"},

    # Meghalaya
    "shillong": {"lat": 25.5788, "lon": 91.8933, "state": "Meghalaya", "country": "India"},
    "east khasi hills": {"lat": 25.5788, "lon": 91.8933, "state": "Meghalaya", "country": "India"},
    "west garo hills": {"lat": 25.5138, "lon": 90.2201, "state": "Meghalaya", "country": "India"},

    # Tripura
    "agartala": {"lat": 23.8315, "lon": 91.2868, "state": "Tripura", "country": "India"},
    "unakoti": {"lat": 24.3167, "lon": 92.0167, "state": "Tripura", "country": "India"},
    "gomati": {"lat": 23.5167, "lon": 91.5167, "state": "Tripura", "country": "India"},

    # Manipur
    "imphal": {"lat": 24.8170, "lon": 93.9368, "state": "Manipur", "country": "India"},
    "churachandpur": {"lat": 24.3333, "lon": 93.6833, "state": "Manipur", "country": "India"},

    # Nepal (neighboring country — added for cross-border disaster coverage,
    # e.g. glacial-lake floods, landslides affecting the Himalayan region)
    "nepal": {"lat": 28.3949, "lon": 84.1240, "state": "Nepal", "country": "Nepal"},
    "kathmandu": {"lat": 27.7172, "lon": 85.3240, "state": "Nepal", "country": "Nepal"},
    "pokhara": {"lat": 28.2096, "lon": 83.9856, "state": "Nepal", "country": "Nepal"},
    "chitwan": {"lat": 27.5291, "lon": 84.3542, "state": "Nepal", "country": "Nepal"},
    "rasuwa": {"lat": 28.1167, "lon": 85.3167, "state": "Nepal", "country": "Nepal"},
    "sindhupalchok": {"lat": 27.9500, "lon": 85.6833, "state": "Nepal", "country": "Nepal"},
    "dolakha": {"lat": 27.6833, "lon": 86.1667, "state": "Nepal", "country": "Nepal"},
    "kavre": {"lat": 27.5833, "lon": 85.5500, "state": "Nepal", "country": "Nepal"},
    "makwanpur": {"lat": 27.4167, "lon": 85.0333, "state": "Nepal", "country": "Nepal"},
    "biratnagar": {"lat": 26.4525, "lon": 87.2718, "state": "Nepal", "country": "Nepal"},
    "nepalgunj": {"lat": 28.0500, "lon": 81.6167, "state": "Nepal", "country": "Nepal"},
    "butwal": {"lat": 27.7000, "lon": 83.4500, "state": "Nepal", "country": "Nepal"},
    "dharan": {"lat": 26.8125, "lon": 87.2833, "state": "Nepal", "country": "Nepal"},
}

# Precompiled word-boundary patterns for each city. Plain substring matching
# ("kota" in text) caused false positives — e.g. "kota" matches inside
# "daKOTA", "puri" matches inside "PURIfied". \b ensures we only match the
# city as a whole word (or whole phrase, for multi-word names like
# "east siang"), not as part of an unrelated longer word.
CITY_PATTERNS = {
    city_key: re.compile(r"\b" + re.escape(city_key) + r"\b")
    for city_key in CITIES
}


def extract_city(text_lower):
    """Return (city_name, lat, lon, state, country) if a known city is mentioned
    as a whole word/phrase, else None."""
    for city_key, pattern in CITY_PATTERNS.items():
        if pattern.search(text_lower):
            info = CITIES[city_key]
            return city_key.title(), info["lat"], info["lon"], info["state"], info["country"]
    return None

# crude weather_type classification based on keyword found in text
WEATHER_TYPE_MAP = {
    "cyclone": "cyclone",
    "flood": "flood",
    "storm": "storm",
    "heatwave": "heatwave",
    "heavy rain": "rain",
    "rain": "rain",
}


def classify_weather_type(text_lower):
    for kw, wtype in WEATHER_TYPE_MAP.items():
        if kw in text_lower:
            return wtype
    return "rain"  # fallback


def is_likely_bot(user_handle, text):
    """
    Filter out automated/aggregator accounts posting multi-region roundups
    (weather bots, news aggregators) — these aren't citizen reports of a
    specific local event, just scheduled data dumps or news digests.
    """
    handle_lower = user_handle.lower()
    text_lower = text.lower()

    bot_handle_hints = ["weatherreport", "weatherbot", "wxbot", "climatebot",
                         "weatherstation", "weatherupdate", "newsupdate"]
    if any(hint in handle_lower for hint in bot_handle_hints):
        return True

    # Aggregator/bot language: "LIVE update", "alert:", scheduled digest phrasing
    aggregator_phrases = ["live photos update", "live update", "alert:",
                          "weather update:", "news update", "daily digest",
                          "roundup", "bulletin"]
    if any(phrase in text_lower for phrase in aggregator_phrases):
        return True

    # Multi-region list pattern: posts separated by ';' or '|' listing many
    # places are roundups, not a single citizen report of one local event.
    separator_count = text.count(";") + text.count("|")
    if separator_count >= 2:
        return True

    # Known Indian cities mentioned (redundant safety net, still useful)
    city_mentions = sum(1 for city in CITIES.keys() if city in text_lower)
    if city_mentions >= 3:
        return True

    # Broad region/state names in one post (states aren't in CITIES dict,
    # so this catches "MP UP Rajasthan Mumbai" style multi-state dumps)
    state_names = ["madhya pradesh", " mp ", " up ", "rajasthan", "punjab",
                   "haryana", "bihar", "gujarat", "karnataka", "kerala",
                   "telangana", "odisha", "assam", "west bengal"]
    state_mentions = sum(1 for s in state_names if s in text_lower)
    if state_mentions >= 2:
        return True

    return False


MEASUREMENT_PATTERN = re.compile(r"(\d+(?:\.\d+)?)\s?(mm|cm|°c|kmph|km/h|mph)\b", re.IGNORECASE)


def extract_measurement(text):
    """Return the first weather measurement found, e.g. '508.9mm', or None."""
    match = MEASUREMENT_PATTERN.search(text)
    if match:
        value, unit = match.groups()
        return f"{value}{unit}"
    return None


def is_actual_weather_report(text_lower):
    """
    Try to keep only posts describing an actual, current weather condition
    or hazard — not personal memories, opinions, jokes, or metaphorical use
    of weather words ("this heatwave of emotions"). Two checks:

      1. REJECT if it reads like a personal reflection/nostalgia post
      2. REQUIRE at least one concrete weather/hazard signal (a measurement,
         an official alert term, or a hazard-specific word)

    This is heuristic, not perfect — it trades some recall for precision.
    """
    # 1. Reject personal-reflection / nostalgia language
    reflection_phrases = [
        "i miss", "remember when", "back then", "used to", "reminds me",
        "nostalgia", "throwback", "years ago", "when i was", "growing up",
        "childhood", "good old days", "takes me back", "it took me ages",
        "if you want the rainbow", "the way i see it",
    ]
    if any(phrase in text_lower for phrase in reflection_phrases):
        return False

    # 1b. Reject commercial/promotional content — ads, shops, deliveries that
    # happen to mention a weather word (e.g. a "monsoon-themed cake" post).
    commercial_signals = [
        "www.", ".in/", ".com/", "order now", "shop now", "buy now",
        "dm to order", "delivery", "bakery", "cake", "discount", "% off",
        "sale", "book now", "for orders", "customised", "customized",
        "price:", "₹", "rs.", "contact us", "whatsapp", "swipe up",
    ]
    if any(term in text_lower for term in commercial_signals):
        return False

    # 2. Require a concrete weather/hazard signal
    # Measurement patterns (decimal-aware): "45mm", "508.9 mm", "38°c", "60 kmph"
    has_measurement = bool(re.search(r"\d+(?:\.\d+)?\s?(mm|cm|°c|kmph|km/h|mph)\b", text_lower))

    hazard_terms = [
        "imd", "red alert", "orange alert", "python3 scrapers/data/bluesky_scraper.py --limit 100 --pages 5 --out data/bluesky_reports.jsonyellow alert", "warning",
        "waterlogged", "waterlogging", "landslide", "cyclone", "flood",
        "flooding", "rainfall record", "rainfall recorded", "record rainfall",
        "rainfall", "downpour", "gusty wind", "heavy rain", "visibility",
        "evacuat", "school closed", "schools shut", "flight delayed",
        "flights cancelled", "train cancelled", "trains delayed", "road closed",
        "power outage", "disruption", "advisory", "monsoon", "hailstorm",
        "thunderstorm", "heat wave", "heatwave", "cold wave", "fog", "smog",
        "aqi", "shatters", "highest since",
    ]
    has_hazard_term = any(term in text_lower for term in hazard_terms)

    return has_measurement or has_hazard_term


IST_OFFSET = timedelta(hours=5, minutes=30)

# Persisted across runs so the same post isn't re-collected (and its image
# re-downloaded under a new filename) every time the scraper is run again.
SEEN_URIS_FILE = os.path.join(os.path.dirname(__file__), "..", "data", "seen_bluesky_uris.json")


def load_seen_uris():
    if os.path.exists(SEEN_URIS_FILE):
        try:
            with open(SEEN_URIS_FILE, "r", encoding="utf-8") as f:
                return set(json.load(f))
        except (json.JSONDecodeError, OSError):
            return set()
    return set()


def save_seen_uris(uris):
    os.makedirs(os.path.dirname(SEEN_URIS_FILE), exist_ok=True)
    with open(SEEN_URIS_FILE, "w", encoding="utf-8") as f:
        json.dump(sorted(uris), f)


def to_ist_string(dt_obj):
    """Convert a timezone-aware UTC datetime to a readable IST string."""
    if dt_obj is None:
        return None
    ist_time = dt_obj + IST_OFFSET
    return ist_time.strftime("%Y-%m-%d %H:%M:%S IST")


def is_recent_enough(created_at_str, max_age_days=MAX_POST_AGE_DAYS):
    """
    Parse a Bluesky post's created_at timestamp and check it falls within
    the last `max_age_days` days. Returns False (reject) if the timestamp
    is missing, malformed, or too old — keeps out stale/resurfaced posts.
    """
    if not created_at_str:
        return False
    try:
        # Bluesky timestamps are ISO 8601, e.g. "2026-08-26T11:34:04.092Z"
        ts = created_at_str.replace("Z", "+00:00")
        post_time = datetime.fromisoformat(ts)
        if post_time.tzinfo is None:
            post_time = post_time.replace(tzinfo=timezone.utc)
    except (ValueError, TypeError):
        return False

    now = datetime.now(timezone.utc)
    age = now - post_time

    # reject anything older than max_age_days, and anything "from the future"
    # (clock skew edge case) by more than a day
    if age > timedelta(days=max_age_days) or age < -timedelta(days=1):
        return False
    return True


def estimate_severity(text_lower):
    """Very rough heuristic severity scoring based on alarming words."""
    high_signal = ["severe", "extreme", "warning", "alert", "evacuat", "death",
                   "dead", "missing", "destroyed", "damage", "trapped", "stranded"]
    score = sum(1 for w in high_signal if w in text_lower)
    if score >= 3:
        return 5
    elif score == 2:
        return 4
    elif score == 1:
        return 3
    return 2


def extract_image_urls(post):
    """
    Pull full-size image URLs out of a Bluesky post's embed, if any.
    Returns a list of remote URLs (may be empty if the post has no images,
    or if the embed is a different type like a quote-post or external link).
    """
    urls = []
    embed = getattr(post, "embed", None)
    if embed is None:
        return urls

    # Direct image embed: app.bsky.embed.images#view
    images = getattr(embed, "images", None)
    if images:
        for img in images:
            fullsize = getattr(img, "fullsize", None)
            if fullsize:
                urls.append(fullsize)

    # Quote post with media attached: app.bsky.embed.recordWithMedia#view
    media = getattr(embed, "media", None)
    if media is not None:
        media_images = getattr(media, "images", None)
        if media_images:
            for img in media_images:
                fullsize = getattr(img, "fullsize", None)
                if fullsize:
                    urls.append(fullsize)

    return urls


def download_image(url, report_id, city_name=None, weather_type=None, date_str=None, index=0):
    """
    Download a single image to IMAGES_DIR, with a human-readable filename
    that includes city, weather type, and date — e.g.
    "Mumbai_flood_2026-08-26_9d63c35d_0.jpg" — so files are identifiable
    at a glance instead of a bare UUID. A short id fragment is kept for
    uniqueness in case multiple posts share the same city/type/date.
    Returns the local file path (relative, for storing in JSON) or None on failure.
    """
    try:
        resp = requests.get(url, timeout=10)
        resp.raise_for_status()

        content_type = resp.headers.get("content-type", "")
        ext = ".jpg"
        if "png" in content_type:
            ext = ".png"
        elif "webp" in content_type:
            ext = ".webp"
        elif "gif" in content_type:
            ext = ".gif"

        # Build a readable label, falling back gracefully if fields are missing
        label_parts = []
        if city_name:
            label_parts.append(re.sub(r"[^A-Za-z0-9]+", "", city_name))
        if weather_type:
            label_parts.append(re.sub(r"[^A-Za-z0-9]+", "", weather_type))
        if date_str:
            label_parts.append(date_str)  # already YYYY-MM-DD, safe for filenames
        label = "_".join(label_parts) if label_parts else "report"

        short_id = report_id.split("-")[0]  # first chunk of the uuid, for uniqueness
        filename = f"{label}_{short_id}_{index}{ext}"
        local_path = os.path.join(IMAGES_DIR, filename)

        with open(local_path, "wb") as f:
            f.write(resp.content)

        return os.path.join("data", "images", filename)

    except Exception as e:
        print(f"    [WARN] failed to download image {url}: {e}")
        return None


# ---------------------------------------------------------------------------
# 2. FETCH + CONVERT
# ---------------------------------------------------------------------------

def login_with_retry(max_retries=3, delay_seconds=3):
    """Login to Bluesky with a few retries — transient network timeouts happen."""
    import time
    for attempt in range(1, max_retries + 1):
        try:
            client = Client()
            client.login(
                os.getenv("BLUESKY_HANDLE"),
                os.getenv("BLUESKY_APP_PASSWORD"),
            )
            return client
        except Exception as e:
            print(f"  [WARN] login attempt {attempt}/{max_retries} failed: {e}")
            if attempt < max_retries:
                time.sleep(delay_seconds)
    raise RuntimeError("Could not log in to Bluesky after multiple attempts.")


def search_page_with_retry(client, query, limit, cursor=None, max_retries=2, delay_seconds=2):
    """Fetch a single page of search results (with retry), optionally continuing from a cursor."""
    import time
    params = {"q": query, "limit": limit}
    if cursor:
        params["cursor"] = cursor
    for attempt in range(1, max_retries + 1):
        try:
            return client.app.bsky.feed.search_posts(params=params)
        except Exception as e:
            print(f"  [WARN] search attempt {attempt}/{max_retries} for '{query}' failed: {e}")
            if attempt < max_retries:
                time.sleep(delay_seconds)
    return None


def search_with_retry(client, query, limit, max_pages=3):
    """
    Fetch up to `max_pages` pages of results for a query, following Bluesky's
    pagination cursor. This widens the candidate pool per query (previously
    capped at a single page of `limit` results), which surfaces more distinct
    posts — including more posts that happen to carry photos.
    Returns a combined list of posts (may be empty).
    """
    all_posts = []
    cursor = None
    for page in range(max_pages):
        page_result = search_page_with_retry(client, query, limit, cursor=cursor)
        if page_result is None:
            break
        all_posts.extend(page_result.posts)
        cursor = getattr(page_result, "cursor", None)
        if not cursor or not page_result.posts:
            break  # no more pages available
    return all_posts


def fetch_bluesky_reports(limit_per_keyword=25, india_only=True, download_images=True,
                           max_age_days=MAX_POST_AGE_DAYS, pages_per_query=3):
    client = login_with_retry()
    print(f"Logged in as: {client.me.handle}")

    reports = []
    seen_uris = set()  # avoid duplicate posts within this run
    previously_collected = load_seen_uris()  # avoid re-collecting posts from earlier runs
    print(f"Loaded {len(previously_collected)} previously-collected post(s) — these will be skipped.")

    if india_only:
        # Search city+keyword combos directly — much higher hit rate than
        # generic keyword search + post-hoc filtering, since most global
        # "flood"/"rain" results won't mention an Indian city at all.
        search_queries = [
            f"{city} {kw}"
            for city in CITIES.keys()
            for kw in WEATHER_KEYWORDS
        ]
    else:
        search_queries = WEATHER_KEYWORDS

    for query in search_queries:
        print(f"Searching Bluesky for '{query}'...")
        posts = search_with_retry(client, query, limit_per_keyword, max_pages=pages_per_query)
        if not posts:
            print(f"  [SKIP] no results for '{query}'")
            continue

        for post in posts:
            uri = post.uri
            if uri in seen_uris:
                continue
            if uri in previously_collected:
                continue  # already collected + saved in an earlier run

            text = post.record.text or ""
            text_lower = text.lower()

            city_info = extract_city(text_lower)
            if india_only and not city_info:
                continue  # search matched but text doesn't actually name the city

            if is_likely_bot(post.author.handle, text):
                continue  # skip automated weather-bot roundup posts

            if not is_actual_weather_report(text_lower):
                continue  # skip personal reflections / posts with no concrete weather signal

            if not is_recent_enough(post.record.created_at, max_age_days=max_age_days):
                continue  # skip stale/old posts (older than max_age_days)

            seen_uris.add(uri)

            if city_info:
                city_name, lat, lon, state, country = city_info
            else:
                city_name, lat, lon, state, country = None, None, None, None, None

            report_id = str(uuid.uuid4())
            weather_type = classify_weather_type(text_lower)

            # Parse the post's real creation time once — used for filename date,
            # the UTC/IST timestamp fields, and the recency check.
            try:
                post_dt_utc = datetime.fromisoformat(post.record.created_at.replace("Z", "+00:00"))
                if post_dt_utc.tzinfo is None:
                    post_dt_utc = post_dt_utc.replace(tzinfo=timezone.utc)
                post_date = post_dt_utc.strftime("%Y-%m-%d")
            except (ValueError, TypeError):
                post_dt_utc = None
                post_date = "unknown-date"

            # --- image extraction + download ---
            photo_local_path = None
            image_urls = extract_image_urls(post)
            if image_urls:
                if download_images:
                    print(f"    Found {len(image_urls)} image(s), downloading...")
                    photo_local_path = download_image(
                        image_urls[0], report_id,
                        city_name=city_name, weather_type=weather_type, date_str=post_date,
                    )
                else:
                    photo_local_path = image_urls[0]  # keep remote URL only

            report = {
                "id": report_id,
                "timestamp_utc": post.record.created_at,  # exact original post time, UTC (as given by Bluesky)
                "timestamp_ist": to_ist_string(post_dt_utc),  # same time, human-readable IST
                "scraped_at": datetime.now(timezone.utc).isoformat(),  # when THIS script pulled the post
                "lat": lat,
                "lon": lon,
                "location_name": city_name,
                "state": state,
                "country": country,
                "weather_type": weather_type,
                "severity": estimate_severity(text_lower),
                "measurement": extract_measurement(text),
                "description_text": text.replace("\n", " ").strip(),
                "photo_url": photo_local_path,
                "source": "bluesky",
                "user_handle": post.author.handle,
                "is_mock": False,
                "source_url": f"https://bsky.app/profile/{post.author.handle}/post/{uri.split('/')[-1]}",
            }
            reports.append(report)

    print(f"\nTotal relevant reports collected: {len(reports)}")

    # Persist this run's collected URIs so future runs skip them (no duplicate
    # reports or re-downloaded images for posts we've already seen).
    save_seen_uris(previously_collected | seen_uris)

    return reports


# ---------------------------------------------------------------------------
# 3. OUTPUT HANDLERS
# ---------------------------------------------------------------------------

def write_to_file(reports, path):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(reports, f, indent=2, ensure_ascii=False)
    print(f"[OK] Wrote {len(reports)} reports to {path}")


def post_to_api(reports, url, batch_size=25):
    try:
        import requests
    except ImportError:
        print("[ERROR] 'requests' not installed. Run: pip install requests")
        return

    for i in range(0, len(reports), batch_size):
        chunk = reports[i:i + batch_size]
        try:
            resp = requests.post(url, json={"reports": chunk}, timeout=10)
            print(f"[POST] batch {i}-{i+len(chunk)} -> status {resp.status_code}")
        except Exception as e:
            print(f"[ERROR] batch {i}-{i+len(chunk)} failed: {e}")


# ---------------------------------------------------------------------------
# 4. CLI
# ---------------------------------------------------------------------------

def main():
    parser = argparse.ArgumentParser(description="Scrape weather-related posts from Bluesky.")
    parser.add_argument("--limit", type=int, default=25,
                         help="Max posts to fetch per keyword (default: 25)")
    parser.add_argument("--all-regions", action="store_true",
                         help="Disable India-relevance filter (keep all matching posts)")
    parser.add_argument("--out", type=str, default="bluesky_reports.json",
                         help="Output JSON file path")
    parser.add_argument("--post-url", type=str, default=None,
                         help="If set, POST results to this ingestion API URL")
    parser.add_argument("--no-download-images", action="store_true",
                         help="Keep remote image URLs instead of downloading them locally")
    parser.add_argument("--max-age-days", type=int, default=MAX_POST_AGE_DAYS,
                         help=f"Only keep posts within this many days old (default: {MAX_POST_AGE_DAYS})")
    parser.add_argument("--pages", type=int, default=3,
                         help="Pages of results to fetch per query, widens the candidate pool (default: 3)")

    args = parser.parse_args()

    reports = fetch_bluesky_reports(
        limit_per_keyword=args.limit,
        india_only=not args.all_regions,
        download_images=not args.no_download_images,
        max_age_days=args.max_age_days,
        pages_per_query=args.pages,
    )

    write_to_file(reports, args.out)

    if args.post_url:
        post_to_api(reports, args.post_url)


if __name__ == "__main__":
    main()