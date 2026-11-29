'use client';
import { useEffect, useRef, useState } from 'react';
import StockChart from './StockChart';
import CompareChart from './CompareChart';
import NewsPanel from './NewsPanel';

type Extra = {kind:'chart'|'compare'|'news';tickers:string[];period:string};
type Msg = {role:'user'|'assistant';text:string;extra?:Extra};
type Thread = {id:string;title:string;messages?:Msg[]};
const API=process.env.NEXT_PUBLIC_API_URL||'http://localhost:8000';
const periods=['5d','1mo','3mo','6mo','1y','5y'];
function detect(text:string):Extra|undefined {
  const matches=[...text.toUpperCase().matchAll(/\$([A-Z]{1,6})\b|\b(AAPL|TSLA|MSFT|NVDA|GOOGL|GOOG|AMZN|META|NFLX|AMD|INTC|SPY|QQQ)\b/g)].map(m=>m[1]||m[2]);
  const tickers=[...new Set(matches)];
  const period=periods.find(p=>new RegExp(`\\b${p}\\b`,'i').test(text))||(/6 months/i.test(text)?'6mo':/3 months/i.test(text)?'3mo':/year/i.test(text)?'1y':'1mo');
  if(/\b(compare|comparison|versus|vs\.?|against)\b/i.test(text)&&tickers.length>=2)return {kind:'compare',tickers:tickers.slice(0,5),period};
  if(/\b(news|headlines|articles)\b/i.test(text)&&tickers.length)return {kind:'news',tickers:[tickers[0]],period};
  if(/\b(chart|graph|history|historical|performance|trend|plot)\b/i.test(text)&&tickers.length)return {kind:'chart',tickers:[tickers[0]],period};
  return undefined;
}
export default function Home(){
 const freshIds=useRef(new Set<string>());
 const [threads,setThreads]=useState<Thread[]>([]);
 const [active,setActive]=useState('');
 const [input,setInput]=useState('');
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [loading,setLoading]=useState(true);
 const current=threads.find(t=>t.id===active);
 useEffect(()=>{fetch(`${API}/threads`).then(r=>{if(!r.ok)throw Error('Cannot load chats');return r.json();}).then((rows:Thread[])=>{setThreads(rows);if(rows.length)setActive(rows[0].id);}).catch(()=>setError('Could not load saved chats. Check backend.')).finally(()=>setLoading(false));},[]);
 useEffect(()=>{if(!active||freshIds.current.has(active))return;const controller=new AbortController();fetch(`${API}/threads/${active}`,{signal:controller.signal}).then(r=>{if(!r.ok)throw Error('Could not load conversation');return r.json();}).then((row:Thread)=>setThreads(prev=>prev.map(t=>t.id===row.id?{...t,messages:row.messages?.map((m,i,all)=>m.role==='assistant'?{...m,extra:detect(all.slice(0,i).reverse().find(x=>x.role==='user')?.text||'')}:m)}:t))).catch(e=>{if(e.name!=='AbortError')setError(e.message);});return()=>controller.abort();},[active]);
 const newChat=()=>{setActive('');setError('');setInput('');};
 const send=async(text=input)=>{
  if(!text.trim()||busy)return;
  setBusy(true);setError('');setInput('');
  const id=active||crypto.randomUUID();
  if(!active){freshIds.current.add(id);setActive(id);setThreads(t=>[{id,title:text.slice(0,60),messages:[]},...t]);}
  setThreads(t=>t.map(x=>x.id===id?{...x,messages:[...(x.messages||[]),{role:'user',text}]}:x));
  try{
   const r=await fetch(`${API}/chat`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:text,thread_id:id})});
   if(!r.ok)throw Error(`Agent request failed (${r.status})`);
   const data=await r.json();
   freshIds.current.delete(id);
   setThreads(t=>t.map(x=>x.id===id?{...x,messages:[...(x.messages||[]),{role:'assistant',text:String(data.answer),extra:detect(text)}]}:x));
  }catch(e){setError(e instanceof Error?e.message:'Request failed');}
  finally{setBusy(false);}
 };
 const remove=async(id:string)=>{if(!confirm('Delete this conversation?'))return;try{const r=await fetch(`${API}/threads/${id}`,{method:'DELETE'});if(!r.ok)throw Error('Delete failed');setThreads(t=>t.filter(x=>x.id!==id));if(active===id)setActive('');}catch{setError('Could not delete conversation');}};
 return <div className="shell"><aside><div className="brand">◈ Finance AI</div><button className="new" onClick={newChat}>＋ New chat</button><div className="history">{threads.map(t=><div className={'thread '+(t.id===active?'selected':'')} key={t.id}><button className="thread-title" onClick={()=>setActive(t.id)}>{t.title}</button><button className="delete" aria-label={`Delete ${t.title}`} onClick={()=>remove(t.id)}>×</button></div>)}</div></aside><main><header><strong>Finance Chatbot</strong><span className="status">● AI assistant</span></header><section className="messages">{!current?.messages?.length?<div className="welcome"><div className="logo">◈</div><h1>Ask about the markets</h1><p>Explore stock prices, company news, charts and comparisons.</p><div className="suggestions">{['Show $MSFT price history for 1mo','Latest news about $NVDA','Compare $AAPL vs $MSFT for 6mo'].map(s=><button key={s} onClick={()=>send(s)}>{s} ↗</button>)}</div>{loading&&<p>Loading saved chats…</p>}</div>:current.messages.map((m,i)=><div className={'bubble '+m.role} key={i}><div className="who">{m.role==='user'?'You':'Finance AI'}</div><div className="body">{m.text}</div>{m.extra?.kind==='chart'&&<StockChart ticker={m.extra.tickers[0]} initialPeriod={m.extra.period}/>}{m.extra?.kind==='compare'&&<CompareChart tickers={m.extra.tickers} initialPeriod={m.extra.period}/>}{m.extra?.kind==='news'&&<NewsPanel ticker={m.extra.tickers[0]}/>}</div>)}{busy&&<div className="typing">Finance AI is thinking…</div>}</section>{error&&<div className="error-banner" role="alert">{error}</div>}<form onSubmit={e=>{e.preventDefault();send();}}><input value={input} onChange={e=>setInput(e.target.value)} placeholder="Ask about a stock or company…" aria-label="Message"/><button disabled={busy||!input.trim()} type="submit">Send ↑</button></form><footer>Market data may be delayed. For information only, not investment advice.</footer></main></div>;
}
