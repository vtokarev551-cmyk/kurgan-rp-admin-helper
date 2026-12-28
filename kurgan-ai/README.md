# Kurgan AI — v0.1 architecture

Kurgan AI extends the existing Kurgan RP Admin Helper with a browser app and a Windows desktop shell.

## Modules

- **Web UI**: static HTML/CSS/JS prototype in `web/`; can later be migrated to Next.js.
- **API**: FastAPI in `backend/`.
- **Knowledge base**: normalized rule records with source URL, topic ID, post number, and sync timestamp.
- **Retrieval**: keyword search first; embeddings/reranking can be added later.
- **Chat**: answers only from retrieved records and always returns citations. It must say when evidence is insufficient.
- **Evidence review**: extracts/searches user-provided descriptions or transcripts and maps them to possible rules. It does not decide guilt or issue sanctions.
- **Sync**: scheduled GitHub Actions job refreshes public Discourse topics and records the source update time.
- **Windows overlay**: planned Tauri shell around the same web UI. Keep it read-only and independent of game memory/processes; use only if permitted by game rules.

## Initial source

- Penalty regulation: https://forum.kurgan-rp.ru/t/207/1
- Rules category: https://forum.kurgan-rp.ru/c/3
- General project rules: https://forum.kurgan-rp.ru/t/208

The forum itself says regulations may change. Cached records are not authoritative; show sync time and link users to the current source.

## Run locally

```bash
cd kurgan-ai/backend
python -m venv .venv
# activate the virtual environment
pip install -r requirements.txt
uvicorn app:app --reload
```

Open `kurgan-ai/web/index.html` in a browser and set the API base URL to `http://127.0.0.1:8000` in the UI if prompted.

## Next milestones

1. Confirm the full set of official topics to index.
2. Run sync and review parsed records for accuracy.
3. Add authentication, rate limiting, and server-side AI provider integration.
4. Add upload/transcription pipeline for screenshots and video, with privacy controls.
5. Package the web UI in Tauri for Windows and test overlay compatibility.

Never commit API keys, private player data, cookies, or forum credentials.
