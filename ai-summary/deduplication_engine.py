import numpy as np
from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity

class IncidentClusterEngine:
    def __init__(self, similarity_threshold: float = 0.65):
        print("Loading sentence embedding model...")
        self.model = SentenceTransformer("all-MiniLM-L6-v2")
        self.similarity_threshold = similarity_threshold
        self.clusters = []

    def process_incoming_report(self, report_id: int, text: str):
        new_vector = self.model.encode([text])

        best_match_cluster = None
        highest_score = 0.0

        # Compare against existing incident clusters
        for cluster in self.clusters:
            score = float(cosine_similarity(new_vector, cluster["representative_vector"])[0][0])
            if score > highest_score:
                highest_score = score
                if score >= self.similarity_threshold:
                    best_match_cluster = cluster

        if best_match_cluster is not None:
            best_match_cluster["reports"].append({"id": report_id, "text": text})
            best_match_cluster["report_count"] += 1
            return {
                "report_id": report_id,
                "cluster_id": best_match_cluster["cluster_id"],
                "status": "DUPLICATE_GROUPED",
                "similarity_score": round(highest_score, 3),
                "total_reports_in_incident": best_match_cluster["report_count"]
            }
        else:
            new_cluster_id = len(self.clusters) + 1
            new_cluster = {
                "cluster_id": new_cluster_id,
                "representative_vector": new_vector,
                "reports": [{"id": report_id, "text": text}],
                "report_count": 1
            }
            self.clusters.append(new_cluster)
            return {
                "report_id": report_id,
                "cluster_id": new_cluster_id,
                "status": "NEW_INCIDENT_CREATED",
                "highest_similarity_to_others": round(highest_score, 3),
                "total_reports_in_incident": 1
            }

if __name__ == "__main__":
    engine = IncidentClusterEngine(similarity_threshold=0.65)

    incoming_stream = [
        (101, "Severe waterlogging near Silk Board junction, cars submerged."),
        (102, "Temperature crossed 45C in Delhi today, extreme heatwave!"),
        (103, "Silk Board area flooded with deep water, traffic totally stuck!"),
        (104, "Water logging at Silk Board junction, vehicles cannot move."),
        (105, "Dense fog causing zero visibility on Eastern Peripheral Expressway.")
    ]

    print("\n--- Processing Live Stream ---")
    for r_id, post in incoming_stream:
        result = engine.process_incoming_report(r_id, post)
        print(f"Report [{r_id}]: {post}")
        if result["status"] == "DUPLICATE_GROUPED":
            print(f"-> Action: {result['status']} | Grouped into Cluster ID: {result['cluster_id']} | Sim Score: {result['similarity_score']}")
        else:
            print(f"-> Action: {result['status']} | Created Cluster ID: {result['cluster_id']}")
        print("-" * 60)