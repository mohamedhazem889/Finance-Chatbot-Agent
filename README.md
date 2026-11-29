# Finance AI Chatbot

Full-stack finance research assistant using **Next.js**, **FastAPI**, **LangGraph**, **Groq**, **Yahoo Finance**, and **SQLite**.

## Features
- Closing price, company summary and historical price tools
- Interactive stock price charts (5d, 1mo, 3mo, 6mo, 1y, 5y)
- Stock comparison of 2–5 tickers using relative price change
- Financial news headlines with links (Yahoo Finance availability varies)
- Persistent LangGraph conversation checkpoints and chat list in SQLite

## Run on Windows PowerShell

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
# Set GROQ_API_KEY in backend/.env
.\.venv\Scripts\python.exe -m uvicorn api:app --reload --port 8000
```

Open a second PowerShell terminal:

```powershell
cd frontend
Copy-Item .env.local.example .env.local
npm install
npm run dev
```

Visit http://localhost:3000. API docs: http://localhost:8000/docs.

## Example prompts
- `Show $MSFT price history for 1mo`
- `Latest news about $NVDA`
- `Compare $AAPL vs $MSFT for 6mo`

**Tip:** Use `$TICKER` notation for automatic chart/news/comparison panels. The front-end recognizes some common bare tickers too. Charts use API data, not LLM-generated figures.

## API endpoints
- `GET /health`
- `POST /chat` — `{ "message": "...", "thread_id": "optional UUID" }`
- `GET /threads`, `GET /threads/{uuid}`, `DELETE /threads/{uuid}`
- `GET /stocks/{ticker}/history?period=1mo`
- `GET /stocks/{ticker}/news`
- `GET /stocks/compare?tickers=AAPL,MSFT&period=6mo`

## Notes and limitations
- `backend/finance.db` contains conversation data and is ignored by Git. Do not commit it.
- Chat data is shared across users of this server. **Local development only** until you add authentication and per-user authorization.
- Deleting a conversation hides it from the chat list, but historical LangGraph checkpoints remain in SQLite; do not use for sensitive information.
- The SQLite checkpointer is serialized using a process-local lock. Run a **single worker**; for multi-worker production use a managed DB/checkpointer.
- News links and completeness depend on Yahoo Finance; some symbols return no articles.
- Auto chart/news/compare display is triggered by keywords and ticker symbols in the user's message; arbitrary company names are not resolved to symbols.
- Yahoo Finance data may be delayed or unavailable. This is informational, not financial advice.

## Publish to GitHub

Create an **empty** repository on GitHub (without generating a README or .gitignore), then from the project root:

```powershell
git init
git add .
git status
git commit -m "Initial commit: Finance AI chatbot"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/finance-chatbot-agent.git
git push -u origin main
```

Replace `YOUR_USERNAME` with your GitHub username. Before `git commit`, confirm `git status` does **not** list `.env`, `.env.local`, `finance.db`, `.venv`, `node_modules`, or `.next`.

If you ever committed a real API key, removing it from the latest commit is not sufficient: revoke/rotate the key and remove it from Git history.

## Suggested GitHub repository description

> Full-stack AI finance research assistant built with LangGraph, Groq, FastAPI, Next.js, Yahoo Finance, interactive charts, stock comparison, financial news, and SQLite chat history.

## Verification checklist

- Backend: `GET http://localhost:8000/health` returns `{"status":"ok"}`.
- Frontend: `http://localhost:3000` loads.
- Charts: `Show $AAPL price history for 6mo`.
- News: `Latest news about $NVDA`.
- Comparison: `Compare $AAPL vs $MSFT for 1y`.
- History: send messages, restart backend, refresh page, confirm messages remain.

**Security:** This is a local-development demo, not a multi-user production service. Authentication, per-user isolation, database retention/deletion, and rate limits are needed before public deployment.
