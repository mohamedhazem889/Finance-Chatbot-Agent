import os
import sqlite3
from pathlib import Path
from dotenv import load_dotenv
from langchain_core.tools import tool
from langchain_groq import ChatGroq
from langgraph.prebuilt import create_react_agent
from langgraph.checkpoint.sqlite import SqliteSaver
from market import history, comparison, news
import yfinance as yf

load_dotenv()
DB_PATH = Path(os.getenv('DATABASE_PATH', str(Path(__file__).resolve().parent / 'finance.db')))
DB_PATH.parent.mkdir(parents=True, exist_ok=True)

@tool
def get_price(ticker: str) -> dict:
    """Get the latest available closing price, not a live quote."""
    result = history(ticker, '5d')
    return {'ticker': result['ticker'], 'latest_close': result['data'][-1], 'currency': result['currency']}

@tool
def get_summary(ticker: str) -> dict:
    """Get basic public company information."""
    info = yf.Ticker(ticker.strip().upper()).info
    return {'ticker': ticker.upper(), 'name': info.get('shortName'), 'sector': info.get('sector'), 'market_cap': info.get('marketCap'), 'currency': info.get('currency'), 'pe_ratio': info.get('trailingPE')}

@tool
def get_history(ticker: str, period: str = '1mo') -> dict:
    """Get historical closing prices for a ticker. Period: 5d, 1mo, 3mo, 6mo, 1y, 5y."""
    result = history(ticker, period)
    return {**result, 'data': result['data'][-20:], 'note': 'Full history available in stock chart.'}

@tool
def compare_stocks(tickers: list[str], period: str = '1mo') -> dict:
    """Compare the percentage price change of 2 to 5 ticker symbols over the same period."""
    result = comparison(tickers, period)
    return {'period': period, 'stocks': [{k: v for k, v in s.items() if k != 'data'} for s in result['stocks']]}

@tool
def get_financial_news(ticker: str) -> dict:
    """Get recent publicly available finance headlines with links for a ticker. News can be incomplete or delayed."""
    return news(ticker)

if not os.getenv('GROQ_API_KEY'):
    raise RuntimeError('Set GROQ_API_KEY in backend/.env')

connection = sqlite3.connect(str(DB_PATH), check_same_thread=False)
checkpointer = SqliteSaver(connection)
model = ChatGroq(model=os.getenv('GROQ_MODEL', 'openai/gpt-oss-20b'), temperature=0)
agent = create_react_agent(model, [get_price, get_summary, get_history, compare_stocks, get_financial_news], checkpointer=checkpointer, prompt='You are a finance research assistant. Use tools for market facts, label closing prices as delayed not live, include dates, use citations with direct news links when available, do not invent sources, and avoid personalized investment advice. Clearly distinguish price returns from total returns.')
