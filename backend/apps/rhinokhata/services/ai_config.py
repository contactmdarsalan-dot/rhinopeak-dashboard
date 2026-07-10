from __future__ import annotations

import json
import os
import urllib.request
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable


def _load_env() -> None:
    env_path = Path(__file__).resolve().parents[3] / ".env"
    if not env_path.exists():
        return
    try:
        with open(env_path, encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, _, value = line.partition("=")
                key = key.strip()
                value = value.strip().strip('"').strip("'")
                if key and key not in os.environ:
                    os.environ[key] = value
    except Exception:
        pass


_load_env()


@dataclass
class AIProviderConfig:
    local_url: str = ""
    local_model: str = "gemma4:12b"
    local_vision_model: str = "gemma4:12b"
    gemini_api_key: str = ""
    embedding_model: str = "nomic-embed-text"
    vector_db_path: str = "./chroma_data"
    rag_top_k: int = 8

    @property
    def gemini_available(self) -> bool:
        return bool(self.gemini_api_key)

    @property
    def ollama_available(self) -> bool:
        return bool(self.local_url)


def get_ai_config() -> AIProviderConfig:
    return AIProviderConfig(
        local_url=os.environ.get("LOCAL_AI_URL", "").strip().rstrip("/"),
        local_model=os.environ.get("LOCAL_AI_MODEL", "gemma4:12b").strip(),
        local_vision_model=os.environ.get("LOCAL_AI_VISION_MODEL", "gemma4:12b").strip(),
        gemini_api_key=os.environ.get("GEMINI_API_KEY", "").strip(),
        embedding_model=os.environ.get("EMBEDDING_MODEL", "nomic-embed-text").strip(),
        vector_db_path=os.environ.get("VECTOR_DB_PATH", "").strip() or "./chroma_data",
        rag_top_k=int(os.environ.get("RAG_TOP_K", "8")),
    )


def call_ollama_generate(
    prompt: str,
    model: str | None = None,
    system_prompt: str | None = None,
    format_json: bool = True,
    temperature: float = 0.05,
    top_k: int = 20,
    top_p: float = 0.9,
    timeout: int = 60,
) -> str | None:
    cfg = get_ai_config()
    if not cfg.ollama_available:
        return None
    actual_model = model or cfg.local_model
    payload: dict[str, Any] = {
        "model": actual_model,
        "prompt": prompt,
        "stream": False,
        "options": {
            "temperature": temperature,
            "top_k": top_k,
            "top_p": top_p,
        },
    }
    if format_json:
        payload["format"] = "json"
    if system_prompt:
        payload["system"] = system_prompt

    try:
        req = urllib.request.Request(
            f"{cfg.local_url}/api/generate",
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            result = json.loads(resp.read().decode("utf-8"))
        return result.get("response", "")
    except Exception as e:
        print(f"[AIConfig] Ollama generate error: {e}")
        return None


def call_ollama_vision(
    image_bytes: bytes,
    prompt: str,
    model: str | None = None,
    temperature: float = 0.05,
    timeout: int = 60,
) -> str | None:
    cfg = get_ai_config()
    if not cfg.ollama_available:
        return None
    actual_model = model or cfg.local_vision_model
    import base64
    b64data = base64.b64encode(image_bytes).decode("ascii")
    payload = {
        "model": actual_model,
        "prompt": prompt,
        "images": [b64data],
        "stream": False,
        "options": {"temperature": temperature},
    }
    try:
        req = urllib.request.Request(
            f"{cfg.local_url}/api/generate",
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            result = json.loads(resp.read().decode("utf-8"))
        return result.get("response", "")
    except Exception as e:
        print(f"[AIConfig] Ollama vision error: {e}")
        return None


def call_gemini_vision(
    image_bytes: bytes,
    prompt: str,
    mime_type: str = "image/jpeg",
    timeout: int = 30,
) -> str | None:
    cfg = get_ai_config()
    if not cfg.gemini_available:
        return None
    import base64
    b64data = base64.b64encode(image_bytes).decode("ascii")
    payload = {
        "contents": [{
            "parts": [
                {"text": prompt},
                {"inline_data": {"mime_type": mime_type, "data": b64data}},
            ]
        }],
        "generationConfig": {
            "temperature": 0.05,
            "maxOutputTokens": 2048,
            "topP": 0.8,
        },
    }
    try:
        req = urllib.request.Request(
            f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={cfg.gemini_api_key}",
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            result = json.loads(resp.read().decode("utf-8"))
        return result["candidates"][0]["content"]["parts"][0]["text"].strip()
    except Exception as e:
        print(f"[AIConfig] Gemini vision error: {e}")
        return None


def call_ollama_chat(
    messages: list[dict[str, str]],
    model: str | None = None,
    temperature: float = 0.1,
    top_k: int = 20,
    top_p: float = 0.9,
    timeout: int = 30,
) -> str | None:
    cfg = get_ai_config()
    if not cfg.ollama_available:
        return None
    actual_model = model or cfg.local_model
    payload = {
        "model": actual_model,
        "messages": messages,
        "stream": False,
        "options": {"temperature": temperature, "top_k": top_k, "top_p": top_p},
    }
    try:
        req = urllib.request.Request(
            f"{cfg.local_url}/api/chat",
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            result = json.loads(resp.read().decode("utf-8"))
        return (result.get("message") or {}).get("content", "")
    except Exception as e:
        print(f"[AIConfig] Ollama chat error: {e}")
        return None


def parse_json_response(text: str | None) -> dict | list | None:
    if not text:
        return None
    text = text.strip()
    if text.startswith("```"):
        start = text.find("{")
        if start == -1:
            start = text.find("[")
        end = text.rfind("}")
        if end == -1:
            end = text.rfind("]")
        if start >= 0 and end >= 0:
            text = text[start:end + 1]
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        return None


def health_check_ollama() -> dict[str, Any]:
    cfg = get_ai_config()
    if not cfg.ollama_available:
        return {"available": False, "url": "", "error": "LOCAL_AI_URL not configured"}
    try:
        req = urllib.request.Request(f"{cfg.local_url}/api/tags")
        with urllib.request.urlopen(req, timeout=5) as resp:
            result = json.loads(resp.read().decode("utf-8"))
        models = [m["name"] for m in result.get("models", [])]
        has_target = any(cfg.local_model in m for m in models)
        has_vision = any(cfg.local_vision_model in m for m in models)
        return {
            "available": True,
            "url": cfg.local_url,
            "models": models,
            "hasTargetModel": has_target,
            "hasVisionModel": has_vision,
            "targetModel": cfg.local_model,
            "visionModel": cfg.local_vision_model,
        }
    except Exception as e:
        return {"available": False, "url": cfg.local_url, "error": str(e)}


def health_check_all() -> dict[str, Any]:
    cfg = get_ai_config()
    ollama = health_check_ollama()
    return {
        "ollama": ollama,
        "gemini": {"available": cfg.gemini_available, "hasKey": bool(cfg.gemini_api_key)},
        "embeddingModel": cfg.embedding_model,
    }
