from __future__ import annotations

import json
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

ROOT = Path(__file__).resolve().parent
DATA_FILE = ROOT / "data" / "rules.json"
SOURCE_URL = "https://forum.kurgan-rp.ru/t/207/1"

app = FastAPI(title="Kurgan AI API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Restrict to the deployed UI origin before public launch.
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


def load_rules() -> dict[str, Any]:
    if not DATA_FILE.exists():
        return {"source": SOURCE_URL, "synced_at": None, "rules": []}
    return json.loads(DATA_FILE.read_text(encoding="utf-8"))


def terms(text: str) -> set[str]:
    return {w.lower() for w in re.findall(r"[a-zA-Zа-яА-ЯёЁ0-9_+-]{2,}", text)}


def search_rules(query: str, limit: int = 8) -> list[dict[str, Any]]:
    data = load_rules()
    query_terms = terms(query)
    scored = []
    for rule in data.get("rules", []):
        haystack = " ".join([
            str(rule.get("title", "")),
            str(rule.get("text", "")),
            str(rule.get("category", "")),
        ])
        rule_terms = terms(haystack)
        score = len(query_terms & rule_terms)
        if score:
            scored.append((score, rule))
    scored.sort(key=lambda item: item[0], reverse=True)
    return [dict(item[1], relevance=item[0]) for item in scored[:limit]]


class SearchRequest(BaseModel):
    query: str = Field(min_length=2, max_length=500)
    limit: int = Field(default=8, ge=1, le=20)


class ChatRequest(BaseModel):
    message: str = Field(min_length=2, max_length=2000)


class EvidenceRequest(BaseModel):
    description: str = Field(min_length=5, max_length=8000)


@app.get("/health")
def health():
    data = load_rules()
    return {"ok": True, "version": "0.1.0", "rules_count": len(data.get("rules", [])),
            "synced_at": data.get("synced_at")}


@app.get("/sources")
def sources():
    data = load_rules()
    return {"source": data.get("source", SOURCE_URL),
            "synced_at": data.get("synced_at"),
            "topics": data.get("topics", [])}


@app.post("/search")
def search(body: SearchRequest):
    matches = search_rules(body.query, body.limit)
    return {"query": body.query, "matches": matches,
            "notice": "Сверяйте результат с актуальной редакцией официального источника."}


@app.post("/chat")
def chat(body: ChatRequest):
    matches = search_rules(body.message, 5)
    if not matches:
        return {
            "answer": "В локальной базе не найдено достаточно подходящих пунктов. Уточните формулировку или проверьте официальные правила.",
            "citations": [],
            "confidence": "insufficient",
        }

    citations = [{
        "title": item.get("title", "Пункт правил"),
        "text": item.get("text", ""),
        "url": item.get("url", SOURCE_URL),
        "post_number": item.get("post_number"),
    } for item in matches]

    summary = "\n".join(
        f"• {c['title']}: {c['text']}" for c in citations[:3]
    )
    return {
        "answer": "Нашёл совпадения в базе правил. Это справочная подсказка, а не решение администрации. Проверьте контекст и актуальную редакцию источника.\n\n" + summary,
        "citations": citations,
        "confidence": "medium" if matches[0].get("relevance", 0) >= 2 else "low",
    }


@app.post("/evidence/analyze")
def analyze_evidence(body: EvidenceRequest):
    matches = search_rules(body.description, 8)
    return {
        "summary": "Ниже — возможные совпадения текста описания с пунктами базы. Это не подтверждает факт нарушения.",
        "possible_rules": matches,
        "missing_context": [
            "Полная последовательность событий и временные отметки",
            "Первоначальный файл/ссылка на материал, если он доступен",
            "Контекст до и после описанного эпизода",
        ],
        "source_warning": "Не загружайте личные данные третьих лиц. ИИ не устанавливает подлинность скриншотов и видео.",
    }
