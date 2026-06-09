# Interview Prep Studio

Local-first desktop workspace for **company-by-company interview prep**. It connects your **real project summaries** and **resume/background** to each role, job description, and questions—so answers stay grounded in what you actually built.

## What it does

- **Dashboard:** Prep cards per company (status, progress, interview date, top project matches).
- **Company workspace:** Overview, snapshots, questions, answer editor, relevant projects, practice notes.
- **Projects / background:** Import or edit **HOS Project Explainer**-style project JSON; recommendations use these snapshots.
- **Settings:** OpenAI (optional), resume/profile, full data export/import, reset to sample data.
- **AI:** With a saved API key, uses **OpenAI Chat Completions** for rewrites, STAR answers, outlines, and (on refresh) project match scoring. **Without a key**, the app uses a **mock coach** so every flow still works.

## How to run

```bash
cd "Interview-Prep Studio"
npm install
npm run tauri dev
```

Web-only UI (uses browser `localStorage` instead of the desktop file):

```bash
npm run dev
```

Production desktop build (if `tauri build` complains about `CI`, use `CI=false`):

```bash
CI=false npm run tauri build
```

## How persistence works

- **Tauri (desktop):** All state is stored as **one JSON file** (`app-store.json`) under the OS **application data** directory for this app (via Rust `load_persisted_store` / `save_persisted_store`). Writes use a temp file + rename for safer saves.
- **Browser (`npm run dev`):** The same logical document is stored in **`localStorage`** under `interview-prep-studio.root.v2`.
- **Legacy:** Older `localStorage` keys from the MVP may be **migrated once** when detected.

There is **no** cloud sync, **no** SQLite in this release, and **no** account system.

## Author

**zayzyyazy** — https://github.com/zayzyyazy

## Configure OpenAI

1. Open **Settings**.
2. Paste your **API key**, choose a **model** (default `gpt-4.1-mini`), click **Save**.
3. Use **Test connection** to verify the key and model.

The key is **only** stored in your local store (same JSON as the rest of the app). It is **masked** in the UI and must not be pasted into logs or screenshots you share.

**Exports** of “all data” JSON **include** the saved key—treat export files like secrets.

## Import HOS Project Explainer JSON

1. In **Projects / Background**, click **Import JSON**.
2. Choose a file that is a **JSON array** of project objects with at least `id` and `title`, and fields like `shortDescription`, `goals`, `features`, `techStack`, `challenges`, `outcomes`, `lessons`, `tags` (see `sample-project-explainer-import.json` in this repo).

Imports **merge by `id`**: existing projects with the same id are updated.

## Where local data lives (conceptually)

| Environment | Location |
|-------------|----------|
| Tauri macOS | App support / app data area for `com.zay.interview-prep-studio` → `app-store.json` |
| Tauri Windows | Roaming/local app data for the same identifier |
| `npm run dev` | Browser `localStorage` key `interview-prep-studio.root.v2` |

Exact OS paths change by platform and version; use your OS “open app data folder” tools if you need the path.

## Known limitations

- **OpenAI:** Uses **chat completions** only (no streaming, no embeddings, no vector DB).
- **Security:** API key is **not** in OS keychain—local file / localStorage only.
- **Web build:** Not a substitute for the desktop app if you care about the same on-disk file as Tauri.
- **Large exports:** Everything is one JSON document; very large resumes or many projects increase file size and save time.

## Sample import file

See **`sample-project-explainer-import.json`** at the repo root for a valid array you can import on **Projects / Background**.
