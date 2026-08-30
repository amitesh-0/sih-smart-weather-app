import json
from transformers import pipeline

def build_classifier():
    print("Loading AI model (downloading weights if first run)...")
    # Using a fast zero-shot model
    classifier = pipeline(
        "zero-shot-classification",
        model="valhalla/distilbart-mnli-12-3"
    )
    return classifier

def classify_weather_report(text: str, classifier, threshold: float = 0.4):
    candidate_labels = [
        "Heavy Rainfall",
        "Urban Flooding",
        "Heatwave",
        "Dense Fog",
        "Dust Storm",
        "Landslide",
        "Severe Thunderstorm",
        "Normal Weather"
    ]

    result = classifier(
        text,
        candidate_labels=candidate_labels,
        multi_label=True
    )

    detected_events = [
        {"label": label, "confidence": round(score * 100, 2)}
        for label, score in zip(result["labels"], result["scores"])
        if score >= threshold
    ]

    return {
        "text": text,
        "primary_event": detected_events[0]["label"] if detected_events else "Normal Weather",
        "detected_events": detected_events
    }

if __name__ == "__main__":
    nlp_model = build_classifier()

    test_posts = [
        "Waterlogging near Silk Board junction! Cars are completely submerged and traffic is at a standstill.",
        "Temperature crossed 45 degrees today, intense heat with dry winds blowing since noon.",
        "Low visibility on the highway early morning due to thick smog and mist, multiple vehicle collisions reported."
    ]

    for post in test_posts:
        output = classify_weather_report(post, nlp_model)
        print("\n" + "=" * 50)
        print(json.dumps(output, indent=2))