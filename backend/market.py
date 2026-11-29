import math
import re
import yfinance as yf
from fastapi import HTTPException

PERIODS = {'5d', '1mo', '3mo', '6mo', '1y', '5y'}

def symbol(value: str) -> str:
    value = value.strip().upper()
    if not re.fullmatch(r'[A-Z0-9.^=-]{1,20}', value):
        raise HTTPException(400, 'Invalid ticker symbol')
    return value

def history(ticker: str, period: str = '1mo') -> dict:
    ticker = symbol(ticker)
    if period not in PERIODS:
        raise HTTPException(400, 'Unsupported period')
    try:
        stock = yf.Ticker(ticker)
        frame = stock.history(period=period)
        if frame.empty:
            raise HTTPException(404, f'No history for {ticker}')
        points = [{'date': d.date().isoformat(), 'price': round(float(row['Close']), 4)} for d, row in frame.iterrows() if math.isfinite(float(row['Close']))]
        return {'ticker': ticker, 'period': period, 'currency': stock.fast_info.get('currency'), 'data': points}
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(502, 'Market data unavailable') from exc

def comparison(tickers: list[str], period: str = '1mo') -> dict:
    if not 2 <= len(tickers) <= 5:
        raise HTTPException(400, 'Compare 2 to 5 tickers')
    names = [symbol(t) for t in tickers]
    if len(set(names)) != len(names):
        raise HTTPException(400, 'Duplicate ticker')
    series = [history(t, period) for t in names]
    result = []
    for item in series:
        prices = item['data']
        first, last = prices[0]['price'], prices[-1]['price']
        result.append({'ticker': item['ticker'], 'currency': item['currency'], 'first_close': first, 'last_close': last, 'return_pct': round((last / first - 1) * 100, 2) if first else None, 'data': prices})
    return {'period': period, 'stocks': result, 'note': 'Returns compare the first and last available closing prices in the selected period; not investment advice.'}

def news(ticker: str, limit: int = 6) -> dict:
    ticker = symbol(ticker)
    try:
        raw = yf.Ticker(ticker).news or []
        items = []
        for entry in raw:
            content = entry.get('content', entry)
            title = content.get('title') or entry.get('title')
            link = (content.get('canonicalUrl') or content.get('clickThroughUrl') or {}).get('url') if isinstance(content.get('canonicalUrl') or content.get('clickThroughUrl'), dict) else content.get('canonicalUrl') or content.get('clickThroughUrl')
            link = link or entry.get('link')
            if title and isinstance(link, str) and link.startswith(('https://', 'http://')):
                provider = content.get('provider') or {}
                items.append({'title': title, 'url': link, 'publisher': provider.get('displayName') if isinstance(provider, dict) else entry.get('publisher'), 'published_at': content.get('pubDate') or entry.get('providerPublishTime')})
            if len(items) >= limit:
                break
        return {'ticker': ticker, 'articles': items}
    except Exception as exc:
        raise HTTPException(502, 'News provider unavailable') from exc
