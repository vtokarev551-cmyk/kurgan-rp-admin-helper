from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

ROOT = Path(__file__).resolve().parent
DATA_FILE = ROOT / "data" / "rules.json"
SOURCE_URL = "https://forum.kurgan-rp.ru/t/207/1"

app = FastAPI(title="Kurgan AI API", version="0.2.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Restrict to the deployed app origin before public launch.
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

STOP_WORDS = {
    "что", "это", "как", "для", "при", "или", "если", "так", "там", "тут",
    "дают", "будет", "можно", "нужно", "какое", "какая", "какой", "какие",
    "за", "по", "на", "в", "и", "а", "но", "не", "из", "к", "с", "от",
    "the", "what", "for", "and", "you", "are",
}


def load_rules() -> dict[str, Any]:
    if not DATA_FILE.exists():
        return {"source": SOURCE_URL, "synced_at": None, "rules": []}
    try:
        return json.loads(DATA_FILE.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return {"source": SOURCE_URL, "synced_at": None, "rules": []}


def terms(text: str) -> set[str]:
    return {
        word.lower().replace("ё", "е")
        for word in re.findall(r"[a-zA-Zа-яА-ЯёЁ0-9_+-]{2,}", text)
        if word.lower().replace("ё", "е") not in STOP_WORDS
    }


def search_rules(query: str, limit: int = 8) -> list[dict[str, Any]]:
    data = load_rules()
    query_terms = terms(query)
    if not query_terms:
        return []
    scored: list[tuple[float, dict[str, Any]]] = []
    for rule in data.get("rules", []):
        title = str(rule.get("title", ""))
        body = str(rule.get("text", ""))
        category = str(rule.get("category", ""))
        rule_terms = terms(" ".join((title, body, category)))
        overlap = query_terms & rule_terms
        if not overlap:
            continue
        # Give title matches more weight than incidental body matches.
        title_terms = terms(title)
        score = len(overlap) + 1.5 * len(query_terms & title_terms)
        score += len(overlap) / max(1, len(query_terms))
        item = dict(rule)
        item["relevance"] = round(score, 3)
        item["matched_terms"] = sorted(overlap)
        scored.append((score, item))
    scored.sort(key=lambda pair: pair[0], reverse=True)
    return [item for _, item in scored[:limit]]


class SearchRequest(BaseModel):
    query: str = Field(min_length=2, max_length=500)
    limit: int = Field(default=8, ge=1, le=20)


class ChatRequest(BaseModel):
    message: str = Field(min_length=2, max_length=2000)


class EvidenceRequest(BaseModel):
    description: str = Field(min_length=5, max_length=8000)


def citation_for(item: dict[str, Any]) -> dict[str, Any]:
    return {
        "title": item.get("title") or "Пункт правил",
        "text": item.get("text", ""),
        "url": item.get("url") or SOURCE_URL,
        "post_number": item.get("post_number"),
        "topic_id": item.get("topic_id"),
        "matched_terms": item.get("matched_terms", []),
        "relevance": item.get("relevance", 0),
    }


@app.get("/health")
def health():
    data = load_rules()
    return {
        "ok": True,
        "version": "0.2.0",
        "rules_count": len(data.get("rules", [])),
        "synced_at": data.get("synced_at"),
        "forum_topics": data.get("topics", []),
    }


@app.get("/sources")
def sources():
    data = load_rules()
    return {
        "source": data.get("source", SOURCE_URL),
        "synced_at": data.get("synced_at"),
        "topics": data.get("topics", []),
        "rules_count": len(data.get("rules", [])),
    }


@app.post("/search")
def search(body: SearchRequest):
    matches = search_rules(body.query, body.limit)
    return {
        "query": body.query,
        "matches": [citation_for(item) for item in matches],
        "notice": "Сверьте найденный пункт с актуальной редакцией официального сообщения.",
    }


@app.post("/chat")
def chat(body: ChatRequest):
    matches = search_rules(body.message, 5)
    if not matches:
        return {
            "answer": (
                "Не нашёл подтверждённого совпадения в загруженной базе правил. "
                "Не буду придумывать наказание. Попробуй переформулировать вопрос "
                "или проверь форум напрямую."
            ),
            "citations": [],
            "confidence": "insufficient",
            "rules_count": len(load_rules().get("rules", [])),
        }

    citations = [citation_for(item) for item in matches]
    best = citations[0]
    if best["relevance"] < 2:
        answer = (
            "Нашёл только слабое совпадение. Это не подтверждает конкретное наказание; "
            "посмотри выделенный фрагмент и полный текст сообщения на форуме."
        )
        confidence = "low"
    else:
        answer = (
            "Нашёл подходящий фрагмент в базе форума. Ниже выделен текст найденного "
            "сообщения. Если в нём указано наказание, сверяй срок и условия с полной "
            "публикацией по ссылке — поиск не заменяет контекст правил."
        )
        confidence = "medium"
    return {
        "answer": answer,
        "citations": citations,
        "confidence": confidence,
        "synced_at": load_rules().get("synced_at"),
        "rules_count": len(load_rules().get("rules", [])),
    }


@app.post("/evidence/analyze")
def analyze_evidence(body: EvidenceRequest):
    matches = search_rules(body.description, 8)
    return {
        "summary": "Это только поиск похожих формулировок; он не устанавливает факт нарушения.",
        "possible_rules": [citation_for(item) for item in matches],
        "source_warning": "Не загружайте личные данные третьих лиц. Подлинность изображений и видео здесь не проверяется.",
    }
