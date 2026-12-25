"""Accuracy check for JD matching. Run from backend/: python evaluate.py (3 Gemini calls)."""
import json

from dotenv import find_dotenv, load_dotenv

load_dotenv(find_dotenv())

from chat import gemini  # noqa: E402
from match import PROMPT, norm  # noqa: E402

# (job description, resume, skills the resume shows, skills it does not show)
CASES = [
    ("Needs Python, SQL, Docker and React.",
     "Built a Flask API in Python.\nWrote SQL queries for a library database.\nMade a portfolio site with React.",
     ["python", "sql", "react"], ["docker"]),
    ("Looking for Java, Git, AWS and communication skills.",
     "Developed a Java billing app.\nUsed Git for team projects.\nPresented project demos to 60 students, showing communication skills.",
     ["java", "git", "communication"], ["aws"]),
    ("Requires C++, Kubernetes, Excel and machine learning.",
     "Solved 200 problems in C++.\nPrepared monthly reports in Excel.",
     ["c++", "excel"], ["kubernetes", "machine learning"]),
]


def scores(tp, fp, fn):
    precision = tp / (tp + fp) if tp + fp else 0.0
    recall = tp / (tp + fn) if tp + fn else 0.0
    f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
    return precision, recall, f1


def main():
    tp = fp = fn = real = quoted = 0
    for jd, resume, have, _ in CASES:
        raw = gemini(PROMPT, [("user", f"JOB DESCRIPTION:\n{jd}\n\nRESUME:\n{resume}")], json_reply=True)
        found = []
        for s in json.loads(raw)["skills"]:
            evidence = str(s.get("evidence") or "")
            if not evidence:
                continue
            quoted += 1
            if norm(evidence) in norm(resume):
                real += 1
                found.append(str(s["skill"]).lower())
        hits = [skill for skill in have if any(skill in f for f in found)]
        tp += len(hits)
        fn += len(have) - len(hits)
        fp += sum(not any(skill in f for skill in have) for f in found)
    p, r, f1 = scores(tp, fp, fn)
    print(f"Precision {p:.2f}  Recall {r:.2f}  F1 {f1:.2f}")
    print(f"Faithfulness (quoted evidence really in resume) {real / quoted if quoted else 0:.2f}")


if __name__ == "__main__":
    main()
