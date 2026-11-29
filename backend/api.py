import logging
import os
import sqlite3
from datetime import datetime, timezone
from threading import Lock
from uuid import UUID, uuid4
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from langchain_core.messages import HumanMessage, AIMessage
from agent import agent, DB_PATH
from market import history, comparison, news

logger = logging.getLogger(__name__)
app = FastAPI(title='Finance Chatbot API')
origins = os.getenv('FRONTEND_ORIGIN', 'http://localhost:3000').split(',')
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=False, allow_methods=['GET','POST','DELETE'], allow_headers=['Content-Type'])
lock = Lock()  # serialize SQLite checkpointer writes in local single-process deployment
metadata = sqlite3.connect(str(DB_PATH), check_same_thread=False)
with metadata:
    metadata.execute('CREATE TABLE IF NOT EXISTS threads (id TEXT PRIMARY KEY, title TEXT NOT NULL, created_at TEXT NOT NULL)')

class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    thread_id: str | None = None

@app.get('/health')
def health():
    return {'status': 'ok'}

@app.post('/chat')
def chat(body: ChatRequest):
    try:
        thread_id = str(UUID(body.thread_id)) if body.thread_id else str(uuid4())
    except ValueError:
        raise HTTPException(400, 'Invalid thread ID')
    with lock:
        try:
            result = agent.invoke({'messages': [HumanMessage(content=body.message)]}, config={'configurable': {'thread_id': thread_id}})
            answer = result['messages'][-1].content
            with metadata:
                metadata.execute('INSERT OR IGNORE INTO threads(id,title,created_at) VALUES(?,?,?)', (thread_id, body.message[:60], datetime.now(timezone.utc).isoformat()))
            return {'thread_id': thread_id, 'answer': answer if isinstance(answer, str) else str(answer)}
        except Exception as exc:
            logger.exception('Agent invocation failed')
            raise HTTPException(502, 'Agent request failed. Check backend logs.') from exc

@app.get('/threads')
def list_threads():
    with lock:
        rows = metadata.execute('SELECT id,title,created_at FROM threads ORDER BY created_at DESC').fetchall()
    return [{'id': r[0], 'title': r[1], 'created_at': r[2]} for r in rows]

@app.get('/threads/{thread_id}')
def read_thread(thread_id: UUID):
    with lock:
        row = metadata.execute('SELECT title FROM threads WHERE id=?', (str(thread_id),)).fetchone()
        if not row:
            raise HTTPException(404, 'Thread not found')
        state = agent.get_state({'configurable': {'thread_id': str(thread_id)}})
        messages = []
        for msg in state.values.get('messages', []):
            if isinstance(msg, (HumanMessage, AIMessage)) and isinstance(msg.content, str) and msg.content:
                messages.append({'role': 'user' if isinstance(msg, HumanMessage) else 'assistant', 'text': msg.content})
    return {'id': str(thread_id), 'title': row[0], 'messages': messages}

@app.delete('/threads/{thread_id}')
def delete_thread(thread_id: UUID):
    with lock:
        with metadata:
            metadata.execute('DELETE FROM threads WHERE id=?', (str(thread_id),))
        # Checkpoint rows remain in the DB; deleted IDs are not exposed or reused.
    return {'deleted': True}

@app.get('/stocks/{ticker}/history')
def stock_history(ticker: str, period: str = '1mo'):
    return history(ticker, period)

@app.get('/stocks/compare')
def compare(tickers: str = Query(description='Comma-separated tickers'), period: str = '1mo'):
    return comparison([t.strip() for t in tickers.split(',')], period)

@app.get('/stocks/{ticker}/news')
def stock_news(ticker: str):
    return news(ticker)
