from flask import Flask, request, jsonify
import random, math

app = Flask(__name__)

def distance(a, b):
    return math.sqrt((a[0]-b[0])**2 + (a[1]-b[1])**2)

def initialize_centroids(points, k):
    return random.sample(points, k) if len(points) >= k else [
        [random.uniform(0, 640), random.uniform(0, 480)] for _ in range(k)
    ]

def assign_clusters(points, centroids):
    assignments = []
    for p in points:
        distances = [distance(p, c) for c in centroids]
        assignments.append(distances.index(min(distances)))
    return assignments

def update_centroids(points, assignments, k, old_centroids):
    new_centroids = [[0, 0] for _ in range(k)]
    counts = [0] * k
    for p, c in zip(points, assignments):
        new_centroids[c][0] += p[0]
        new_centroids[c][1] += p[1]
        counts[c] += 1
    for i in range(k):
        if counts[i] > 0:
            new_centroids[i][0] /= counts[i]
            new_centroids[i][1] /= counts[i]
        else:
            new_centroids[i] = old_centroids[i]
    return new_centroids

@app.route("/kmeans", methods=["POST"])
def kmeans():
    data = request.get_json()
    points = data["points"]
    k = int(data["k"])
    max_iter = int(data.get("maxIter", 50))

    centroids = initialize_centroids(points, k)
    for _ in range(max_iter):
        assignments = assign_clusters(points, centroids)
        new_centroids = update_centroids(points, assignments, k, centroids)
        # Check for convergence with tolerance
        converged = True
        for nc, oc in zip(new_centroids, centroids):
            if distance(nc, oc) > 1e-6:
                converged = False
                break
        if converged:
            break
        centroids = new_centroids

    return jsonify({"centroids": centroids, "assignments": assignments})

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
