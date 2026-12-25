import httpx

import chat


def test_backup_model_and_reuse(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test")
    monkeypatch.setenv("GEMINI_MODEL", "main-model")
    monkeypatch.setenv("GEMINI_FALLBACK_MODEL", "backup-model")
    chat.cache.clear()
    calls = []

    def post(url, **kwargs):
        calls.append(url)
        request = httpx.Request("POST", url)
        if "main-model" in url:
            return httpx.Response(429, request=request)
        body = {"candidates": [{"content": {"parts": [{"text": '{"ok": 1}'}]}}]}
        return httpx.Response(200, json=body, request=request)

    monkeypatch.setattr(chat.httpx, "post", post)
    ask = lambda: chat.gemini("s", [("user", "hi")], json_reply=True, reuse=True)
    assert ask() == ask() == '{"ok": 1}'
    assert len(calls) == 2  # main refused, backup answered, second ask came from the cache
    chat.cache.clear()


def test_backup_answers_when_main_times_out(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test")
    monkeypatch.setenv("GEMINI_MODEL", "main-model")
    monkeypatch.setenv("GEMINI_FALLBACK_MODEL", "backup-model")

    def post(url, **kwargs):
        request = httpx.Request("POST", url)
        if "main-model" in url:
            raise httpx.ReadTimeout("slow", request=request)
        body = {"candidates": [{"content": {"parts": [{"text": "hi"}]}}]}
        return httpx.Response(200, json=body, request=request)

    monkeypatch.setattr(chat.httpx, "post", post)
    assert chat.gemini("s", [("user", "hi")]) == "hi"
