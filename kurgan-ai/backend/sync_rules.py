from __future__ import annotations

import json
import re
from datetime import datetime, timezone
from pathlib import Path

import requests
from bs4 import BeautifulSoup

TOPICS = [
    {"id": 207, "title": "Регламент наказаний", "url": "https://forum.kurgan-rp.ru/t/207/1"},
    {"id": 208, "title": "Общие правила проекта", "url": "https://forum.kurgan-rp.ru/t/208/1"},
]
OUT = Path(__file__).resolve().parent / "data" / "rules.json"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; KurganAI-RuleIndexer/0.3; public forum rules)",
    "Accept": "application/json, text/html;q=0.9, */*;q=0.8",
}
SECTION_HEADERS = {
    "kick", "блокировка репорта", "mute", "jail", "warn",
    "блокировка аккаунта", "регламент наказаний форума",
}
PENALTY_RE = re.compile(
    r"\b(kick|warn|mute|jail)\b|блокиров|деморган|предупрежден|бан|штраф|"
    r"отбирается|снятие",
    flags=re.IGNORECASE,
)


def clean(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def allowed_rule(text: str) -> bool:
    # Keep the teen-facing index limited to general, non-restricted rule topics.
    blocked = r"drugs|наркотик|алкогол|стрельб|стрелять|оруж|тайзер|пистолет|взрывчат|нож|казино|ставк|рулетк|gun|убивать|убийств|напад|shoot|kill|\\bdm\\b|\\bdb\\b"
    return not re.search(blocked, text, flags=re.IGNORECASE)


def extract_lines(html: str) -> list[str]:
    soup = BeautifulSoup(html, "html.parser")
    nodes = soup.select("p, li, h1, h2, h3")
    lines = [clean(line) for node in nodes for line in node.get_text(chr(10), strip=True).splitlines()]
    if not lines:
        lines = [clean(line) for line in soup.get_text(chr(10), strip=True).splitlines()]
    return [line for line in lines if line]


def make_rule_records(lines: list[str], topic: dict, title: str, post_number: str | int) -> list[dict]:
    assembled: list[tuple[str, str]] = []
    if topic["id"] == 207:
        section = "Регламент наказаний"
        pending: list[str] = []
        for line in lines:
            if not allowed_rule(line):
                pending = []
                continue
            if line.casefold() in SECTION_HEADERS:
                pending = []
                section = line
                continue
            if "|" in line:
                pending = []
                assembled.append((section, line))
                continue
            if PENALTY_RE.search(line):
                if pending:
                    assembled.append((section, " ".join(pending) + " | " + line))
                    pending = []
                continue
            pending.append(line)
    else:
        assembled = [("Общие правила проекта", line) for line in lines if len(line) >= 8 and allowed_rule(line)]

    records = []
    for index, (category, text) in enumerate(assembled, start=1):
        if len(text) < 8 or not allowed_rule(text):
            continue
        records.append({
            "id": f"{topic['id']}-{post_number}-{index}",
            "topic_id": topic["id"],
            "title": title,
            "category": category,
            "text": text,
            "post_number": str(post_number),
            "url": f"https://forum.kurgan-rp.ru/t/{topic['id']}/{post_number}",
        })
    return records


def records_from_html(html: str, topic: dict) -> tuple[str, list[dict]]:
    soup = BeautifulSoup(html, "html.parser")
    title_node = soup.select_one("h1")
    title = clean(title_node.get_text(" ", strip=True)) if title_node else topic["title"]
    records = []
    posts = soup.select("article[data-post-id], .topic-post article, article")
    for fallback_number, post in enumerate(posts, start=1):
        cooked = post.select_one(".cooked") or post
        post_number = post.get("data-post-number") or post.get("data-post-id") or fallback_number
        lines = extract_lines(str(cooked))
        records.extend(make_rule_records(lines, topic, title, post_number))
    return title, records


def fetch_topic(topic: dict) -> tuple[dict, list[dict]]:
    session = requests.Session()
    response = session.get(f"https://forum.kurgan-rp.ru/t/{topic['id']}.json", headers=HEADERS, timeout=30)
    response.raise_for_status()
    payload = None
    try:
        if response.text.strip():
            payload = response.json()
    except requests.exceptions.JSONDecodeError:
        payload = None

    if isinstance(payload, dict) and payload.get("post_stream", {}).get("posts"):
        title = payload.get("title") or topic["title"]
        records = []
        for post in payload["post_stream"]["posts"]:
            lines = extract_lines(post.get("cooked", ""))
            number = post.get("post_number", 1)
            records.extend(make_rule_records(lines, topic, title, number))
        if not records:
            raise RuntimeError(f"Forum topic {topic['id']} contained no allowed rule records.")
        return {"id": topic["id"], "title": title, "url": topic["url"]}, records

    # Some forum configurations disable the public JSON endpoint; try the regular public topic page.
    html_response = session.get(topic["url"], headers=HEADERS, timeout=30)
    html_response.raise_for_status()
    title, records = records_from_html(html_response.text, topic)
    if not records:
        raise RuntimeError(
            f"Forum topic {topic['id']} returned no readable allowed posts (JSON and HTML fallback). "
            "Existing rule index was left unchanged."
        )
    return {"id": topic["id"], "title": title, "url": topic["url"]}, records


def main():
    all_rules = []
    topic_meta = []
    for topic in TOPICS:
        meta, rules = fetch_topic(topic)
        topic_meta.append(meta)
        all_rules.extend(rules)

    seed_path = OUT.parent / "seed_penalties.json"
    seed_rules = []
    if seed_path.exists():
        seed_payload = json.loads(seed_path.read_text(encoding="utf-8"))
        seed_rules = seed_payload.get("rules", [])

    fetched_penalties = [
        rule for rule in all_rules
        if rule.get("topic_id") == 207 and "|" in str(rule.get("text", ""))
    ]
    if len(fetched_penalties) < 15:
        # Keep the verified seed set rather than replacing precise penalty pairs with fragments.
        all_rules = [rule for rule in all_rules if rule.get("topic_id") != 207] + seed_rules

    # Deduplicate while preserving the newest source record first.
    deduped = {}
    for rule in all_rules:
        deduped[rule.get("id", json.dumps(rule, ensure_ascii=False))] = rule
    all_rules = list(deduped.values())

    if not all_rules:
        raise RuntimeError("No rules were fetched; refusing to overwrite the existing index.")

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({
        "source": "https://forum.kurgan-rp.ru/t/207/1",
        "synced_at": datetime.now(timezone.utc).isoformat(),
        "topics": topic_meta,
        "rules": all_rules,
    }, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Indexed {len(all_rules)} allowed records from {len(topic_meta)} topics")


if __name__ == "__main__":
    main()
