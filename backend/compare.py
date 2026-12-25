"""Compare three ways of finding a job's skills in a resume. Run from backend/: python compare.py
Gemini replies are saved in .compare_cache.json, so after a 429 just run it again later."""
import json
import re
import time
from pathlib import Path

from dotenv import find_dotenv, load_dotenv

load_dotenv(find_dotenv())

from chat import gemini  # noqa: E402
from evaluate import scores  # noqa: E402
from match import PROMPT, model, norm  # noqa: E402

THRESHOLD = 0.45  # chosen before seeing results; do not tune it on these same cases
# resume text, skills it shows, skills it does not show. Made-up data: check the labels yourself.
CASES = [
    ("Built REST APIs with Flask in Python.", "python|rest api", "java|docker"),
    ("Wrote joins and stored procedures on a MySQL database.", "sql", "mongodb|python"),
    ("Created responsive pages using React and Tailwind.", "react|css", "angular|aws"),
    ("Packaged the app into containers and ran them with Docker Compose.", "docker", "kubernetes|java"),
    ("Trained a random forest model with scikit-learn to predict house prices.", "machine learning|python", "excel|react"),
    ("Managed team code through branches and pull requests on GitHub.", "git", "jira|sql"),
    ("Deployed a website on Amazon EC2 and stored images in S3.", "aws", "azure|docker"),
    ("Developed an Android billing app in Java.", "java|android", "javascript|ios"),
    ("Made pivot tables and VLOOKUP sheets for monthly sales.", "excel", "power bi|python"),
    ("Led a group of five students to finish the project on time.", "leadership|teamwork", "public speaking|c++"),
    ("Solved 300 data structure problems in C++.", "c++|data structures", "java|react"),
    ("Designed app screens and prototypes in Figma.", "figma|ui design", "photoshop|sql"),
    ("Built a chatbot that sends prompts to a large language model API.", "llm|api", "pytorch|kubernetes"),
    ("Wrote unit tests with pytest and fixed the failures.", "testing|python", "selenium|java"),
    ("Explained our final year project to an audience of 200.", "communication|public speaking", "leadership|sql"),
    ("Cleaned survey data with pandas and plotted charts in matplotlib.", "data analysis|python", "tableau|spark"),
    ("Set up a pipeline that builds and tests every commit with GitHub Actions.", "ci/cd", "terraform|react"),
    ("Created server routes with Express and Node.", "node.js", "django|python"),
    ("Configured Linux servers and wrote shell scripts for backups.", "linux|bash", "windows server|aws"),
    ("Stored product documents in MongoDB collections.", "mongodb|nosql", "oracle|excel"),
]


def keyword(resume, skills):
    return {s for s in skills if re.search(rf"(?<![\w+]){re.escape(s)}(?![\w+])", resume.lower())}


def embedding(resume, skills):
    sims = model().encode(skills, normalize_embeddings=True) @ model().encode([resume], normalize_embeddings=True).T
    return {s for s, row in zip(skills, sims) if row[0] >= THRESHOLD}


CACHE = Path(__file__).parent / ".compare_cache.json"


def skill_list(data):
    """Gemini sometimes sends a bare list, or wraps the object in a list."""
    if isinstance(data, list) and data and isinstance(data[0], dict) and "skills" in data[0]:
        data = data[0]
    return data["skills"] if isinstance(data, dict) else data


def app_method(resume, skills):
    """The app's rule: Gemini quotes evidence, and it counts only if it is really in the resume."""
    cache = json.loads(CACHE.read_text()) if CACHE.exists() else {}
    key = f"{resume}|{skills}"
    if key not in cache:
        raw = gemini(PROMPT, [("user", f"JOB DESCRIPTION:\nRequires {', '.join(skills)}.\n\nRESUME:\n{resume}")], json_reply=True)
        cache[key] = skill_list(json.loads(raw))
        CACHE.write_text(json.dumps(cache))
        time.sleep(6)  # stay under the per-minute limit
    found = [str(x["skill"]).lower() for x in cache[key] if x.get("evidence") and norm(x["evidence"]) in norm(resume)]
    return {s for s in skills if any(s in f for f in found)}


def evaluate_method(method):
    tp = fp = fn = 0
    for resume, have, lack in CASES:
        have, lack = have.split("|"), lack.split("|")
        found = method(resume, have + lack)
        tp += len(found & set(have))
        fp += len(found & set(lack))
        fn += len(set(have) - found)
    return scores(tp, fp, fn)


def main():
    lines = [f"# Skill matching comparison ({len(CASES)} made-up cases)", "", "| Method | Precision | Recall | F1 |", "|---|---|---|---|"]
    for name, method in [("Keywords", keyword), ("Embeddings", embedding), ("Gemini with checked evidence", app_method)]:
        try:
            p, r, f1 = evaluate_method(method)
            lines.append(f"| {name} | {p:.2f} | {r:.2f} | {f1:.2f} |")
        except Exception as e:  # show what finished; run again for the rest
            lines.append(f"| {name} | not finished | | |")
            print(f"{name} stopped: {getattr(e, 'detail', e)}")
    report = "\n".join(lines) + "\n"
    print(report)
    (Path(__file__).parent.parent / "EVALUATION.md").write_text(report)


if __name__ == "__main__":
    main()
