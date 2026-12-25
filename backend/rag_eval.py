"""Retrieval check. Run from backend/: python rag_eval.py (2 embedding requests, made-up data)."""
import re

from dotenv import find_dotenv, load_dotenv

load_dotenv(find_dotenv())

from rag import embed  # noqa: E402

DOCS = [
    "Built a library management system using Java and MySQL.",
    "Completed an internship at a startup, writing REST APIs in Flask.",
    "Bachelor of Engineering in Computer Science, CGPA 8.4.",
    "Won second prize in a college hackathon for a farming app.",
    "Certified in AWS Cloud Fundamentals.",
    "Volunteered to teach basic computer skills to school children.",
    "Designed app screens in Figma for a food delivery project.",
    "Skills: Python, C++, Git and Linux.",
]
# question, index of the document that answers it
QUESTIONS = [
    ("What database work have I done?", 0), ("Where did I get industry experience?", 1),
    ("What are my marks?", 2), ("Have I won anything?", 3), ("Do I know cloud computing?", 4),
    ("Have I done social service?", 5), ("Any UI design experience?", 6), ("Which version control tool do I know?", 7),
]


def metrics(rankings):
    """rankings: (ordered document numbers, correct number). Returns recall@1, recall@3, MRR."""
    ranks = [order.index(want) + 1 for order, want in rankings]
    n = len(ranks)
    return sum(r == 1 for r in ranks) / n, sum(r <= 3 for r in ranks) / n, sum(1 / r for r in ranks) / n


def order(scores):
    return sorted(range(len(scores)), key=lambda i: -scores[i])


def words(text):
    return set(re.findall(r"[a-z0-9+]+", text.lower()))


def main():
    docs = embed(DOCS, "RETRIEVAL_DOCUMENT")
    queries = embed([q for q, _ in QUESTIONS], "RETRIEVAL_QUERY")
    norm = lambda v: sum(x * x for x in v) ** 0.5
    cosine = lambda a, b: sum(x * y for x, y in zip(a, b)) / (norm(a) * norm(b))
    results = {
        "Word overlap": [(order([len(words(q) & words(d)) for d in DOCS]), want) for q, want in QUESTIONS],
        "Embeddings": [(order([cosine(v, d) for d in docs]), want) for v, (_, want) in zip(queries, QUESTIONS)],
    }
    print("| Method | Recall@1 | Recall@3 | MRR |\n|---|---|---|---|")
    for name, rankings in results.items():
        print("| {} | {:.2f} | {:.2f} | {:.2f} |".format(name, *metrics(rankings)))


if __name__ == "__main__":
    main()
