"""Tests the Gemini models in .env and lists the ones your key can see. Never prints the key."""
import os

import httpx
from dotenv import find_dotenv, load_dotenv

load_dotenv(find_dotenv())
BASE = "https://generativelanguage.googleapis.com/v1beta/models"
headers = {"x-goog-api-key": os.getenv("GEMINI_API_KEY", "")}

for label, name in [("Main", os.getenv("GEMINI_MODEL", "gemini-3.6-flash")), ("Backup", os.getenv("GEMINI_FALLBACK_MODEL"))]:
    if not name:
        print(f"{label}: not set")
        continue
    try:
        r = httpx.post(f"{BASE}/{name}:generateContent", headers=headers,
                       json={"contents": [{"parts": [{"text": "Hi"}]}]}, timeout=60)
        detail = "OK" if r.status_code == 200 else r.json().get("error", {}).get("message", r.text)[:300]
        print(f"{label} [{name}]: {r.status_code} {detail}")
    except (httpx.HTTPError, ValueError) as e:
        print(f"{label} [{name}]: no usable reply ({type(e).__name__})")

try:
    models = httpx.get(BASE, headers=headers, params={"pageSize": 200}, timeout=60).json().get("models", [])
    print("Flash models your key can see:")
    for m in models:
        if "flash" in m["name"] and "generateContent" in m.get("supportedGenerationMethods", []):
            print("  " + m["name"].removeprefix("models/"))
except (httpx.HTTPError, ValueError) as e:
    print(f"Could not list models ({type(e).__name__})")
