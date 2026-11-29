# Finance AI Chatbot

**A full-stack AI-powered finance research assistant** built with Next.js, FastAPI, LangGraph, Groq, Yahoo Finance, and SQLite.

Explore historical stock prices, visualize trends, compare stocks, review financial headlines, and continue conversations after restarting the app.

> **Status:** Local-development project. Not deployed publicly.

## Screenshots

### Chat interface

A clean, dark-themed chat interface with quick-start prompts and a conversation sidebar.

![Finance AI Chat Interface](docs/Chat-interface.png)

### Interactive stock chart

View historical closing prices for a ticker and switch between supported periods: `5d`, `1mo`, `3mo`, `6mo`, `1y`, and `5y`.

![AAPL 6-Month Stock Chart](docs/Stock-chart.png)

### Stock comparison

Compare multiple ticker symbols and review their historical price-return analysis.

![AAPL vs MSFT Stock Comparison](docs/Stock-comparison.png)

## Features

- **AI financial assistant:** LangGraph agent powered by Groq.
- **Market research tools:** Latest available closing prices, company summaries, and historical price data.
- **Interactive charts:** Visualize stock history using Yahoo Finance data.
- **Stock comparisons:** Compare 2–5 tickers by price change over a selected period.
- **Financial news:** View available finance headlines and article links.
- **Persistent chat history:** Save conversation threads and LangGraph checkpoints in SQLite.
- **Full-stack interface:** Next.js frontend connected to a FastAPI backend.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js, React, TypeScript, Recharts |
| Backend | FastAPI, Python |
| Agent orchestration | LangGraph, LangChain |
| LLM provider | Groq |
| Market data | Yahoo Finance (`yfinance`) |
| Persistence | SQLite + LangGraph SQLite checkpointer |

## Architecture

```text
User
  |
  v
Next.js Frontend (localhost:3000)
  |
  v
FastAPI Backend (localhost:8000)
  |                 |
  v                 v
LangGraph Agent    SQLite Chat History
  |
  +--> Groq LLM
  |
  +--> Finance Tools --> Yahoo Finance
```

## Getting started

### Requirements

- Python 3.12
- Node.js and npm
- Groq API key

### 1. Run the backend

Open PowerShell in the repository root:

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `backend/.env` and set `GROQ_API_KEY` to your own key.

Then run:

```powershell
.\.venv\Scripts\python.exe -m uvicorn api:app --reload --port 8000
```

### 2. Run the frontend

Open a second PowerShell terminal in the repository root:

```powershell
cd frontend
Copy-Item .env.local.example .env.local
npm install
npm run dev
```

Open **http://localhost:3000**.

FastAPI documentation is available at **http://localhost:8000/docs**.

## Example prompts

```text
Show $AAPL price history for 6mo
Latest news about $NVDA
Compare $AAPL vs $MSFT for 1y
What is the latest available closing price of $TSLA?
```

**Tip:** Use `$TICKER` notation for reliable chart, news, and comparison panel detection. The UI also recognizes some common ticker symbols without `$`.

## API reference

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/health` | Health check |
| POST | `/chat` | Chat with the agent |
| GET | `/threads` | List saved conversations |
| GET | `/threads/{uuid}` | Load a conversation |
| DELETE | `/threads/{uuid}` | Remove conversation from list |
| GET | `/stocks/{ticker}/history?period=1mo` | Historical prices |
| GET | `/stocks/{ticker}/news` | Financial headlines |
| GET | `/stocks/compare?tickers=AAPL,MSFT&period=6mo` | Stock comparison |

Example chat request:

```json
{
  "message": "Show $AAPL price history for 6mo",
  "thread_id": null
}
```

## Project structure

```text
Finance-Chatbot-Agent/
├── backend/
│   ├── agent.py
│   ├── api.py
│   ├── market.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── app/
│   │   ├── page.tsx
│   │   ├── StockChart.tsx
│   │   ├── CompareChart.tsx
│   │   ├── NewsPanel.tsx
│   │   └── style.css
│   ├── package.json
│   └── .env.local.example
├── docs/
│   ├── chat-interface.png
│   ├── stock-chart.png
│   └── stock-comparison.png
├── .gitignore
└── README.md
```

## Important notes

- This project is intended for **local development and demonstration**, not a public multi-user deployment.
- Market data may be delayed or unavailable. Closing prices are **not live quotes**.
- News availability depends on Yahoo Finance.
- Comparisons use **price returns**, not total returns including dividends.
- Chat history is currently shared across users of the same server. Add authentication and per-user access controls before public deployment.
- Deleting a conversation removes it from the thread list, but historical LangGraph checkpoints remain in SQLite.
- Run the local SQLite checkpointer with a single backend worker.
- Never commit `backend/.env`, `frontend/.env.local`, or SQLite database files.

## Disclaimer

This application provides financial information for research and educational purposes only. It does not provide personalized investment advice.
