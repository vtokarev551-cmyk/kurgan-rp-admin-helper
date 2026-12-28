from __future__ import annotations

import json
import re
from datetime import datetime, timezone
from pathlib import Path

import requests

TOPICS = [
    {"id": 207, "title": "Регламент наказаний", "url": "https://forum.kurgan-rp.ru/t/207/1"},
    {"id": 208, "title": "Общие правила проекта", "url": "https://forum.kurgan-rp.ru/t/208/1"},
]
OUT = Path(__file__).resolve().parent / "data" / "rules.json"
HEADERS = {"User-Agent": "KurganAI-RuleIndexer/0.1 (public forum rules)"}


def clean(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def main():
    all_rules = []
    topic_meta = []
    for topic in TOPICS:
        api_url = f"https://forum.kurgan-rp.ru/t/{topic['id']}.json"
        response = requests.get(api_url, headers=HEADERS, timeout=25)
        response.raise_for_status()
        payload = response.json()
        posts = payload.get("post_stream", {}).get("posts", [])
        topic_meta.append({
            "id": topic["id"],
            "title": payload.get("title") or topic["title"],
            "url": topic["url"],
        })
        for post in posts:
            cooked = post.get("cooked", "")
            # Keep each meaningful paragraph/list item as a separately citable record.
            from bs4 import BeautifulSoup
            soup = BeautifulSoup(cooked, "html.parser")
            chunks = [clean(node.get_text(" ", strip=True))
                      for node in soup.select("p, li, h1, h2, h3")]
            chunks = [chunk for chunk in chunks if len(chunk) >= 8]
            for index, chunk in enumerate(chunks, start=1):
                all_rules.append({
                    "id": f"{topic['id']}-{post.get('post_number', 1)}-{index}",
                    "topic_id": topic["id"],
                    "title": topic_meta[-1]["title"],
                    "category": "Правила проекта",
                    "text": chunk,
                    "post_number": post.get("post_number"),
                    "url": f"https://forum.kurgan-rp.ru/t/{topic['id']}/{post.get('post_number', 1)}",
                })

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({
        "source": "https://forum.kurgan-rp.ru/t/207/1",
        "synced_at": datetime.now(timezone.utc).isoformat(),
        "topics": topic_meta,
        "rules": all_rules,
    }, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Indexed {len(all_rules)} paragraphs from {len(topic_meta)} topics")


if __name__ == "__main__":
    main()
