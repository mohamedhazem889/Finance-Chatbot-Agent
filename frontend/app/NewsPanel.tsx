'use client';
import {useEffect,useState} from 'react';
const API=process.env.NEXT_PUBLIC_API_URL||'http://localhost:8000';
type Article={title:string;url:string;publisher?:string;published_at?:string|number};
export default function NewsPanel({ticker}:{ticker:string}){
 const [articles,setArticles]=useState<Article[]>([]);const [error,setError]=useState('');const [loading,setLoading]=useState(true);
 useEffect(()=>{const c=new AbortController();setLoading(true);setError('');fetch(`${API}/stocks/${encodeURIComponent(ticker)}/news`,{signal:c.signal}).then(r=>{if(!r.ok)throw Error('News unavailable');return r.json();}).then(d=>setArticles(d.articles||[])).catch(e=>{if(e.name!=='AbortError')setError(e.message);}).finally(()=>{if(!c.signal.aborted)setLoading(false);});return()=>c.abort();},[ticker]);
 return <div className="stock-chart"><strong>Latest {ticker} headlines</strong>{loading&&<p>Loading news…</p>}{error&&<p className="chart-error">{error}</p>}{!loading&&!error&&!articles.length&&<p>No linked articles available from the data provider.</p>}{articles.map((a,i)=><div className="news-item" key={i}><a href={a.url} target="_blank" rel="noopener noreferrer">{a.title} ↗</a><div className="chart-meta">{a.publisher||'Publisher unavailable'} · {a.published_at?(typeof a.published_at==='number'?new Date(a.published_at*1000):new Date(a.published_at)).toLocaleDateString():'Date unavailable'}</div></div>)}</div>;
}
