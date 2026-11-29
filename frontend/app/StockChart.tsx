'use client';
import { useEffect, useState } from 'react';
import { ResponsiveContainer, LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip } from 'recharts';

type Point = {date:string; price:number};
type Response = {ticker:string; period:string; currency?:string|null; data:Point[]};
const periods = ['5d','1mo','3mo','6mo','1y','5y'] as const;
export default function StockChart({ticker, initialPeriod='1mo'}:{ticker:string;initialPeriod?:string}) {
 const [period,setPeriod]=useState(initialPeriod);
 const [result,setResult]=useState<Response|null>(null);
 const [error,setError]=useState('');
 const [loading,setLoading]=useState(false);
 useEffect(()=>{
  const controller=new AbortController();
  setLoading(true);setError('');setResult(null);
  fetch(`${process.env.NEXT_PUBLIC_API_URL||'http://localhost:8000'}/stocks/${encodeURIComponent(ticker)}/history?period=${encodeURIComponent(period)}`,{signal:controller.signal})
   .then(async r=>{if(!r.ok)throw new Error(`Could not load chart (${r.status}). Check the backend history endpoint.`);return r.json() as Promise<Response>;})
   .then(data=>{if(!data.data?.length)throw new Error('No historical prices available.');setResult(data);})
   .catch(e=>{if(e.name!=='AbortError')setError(e.message||'Chart unavailable');})
   .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
  return ()=>controller.abort();
 },[ticker,period]);
 return <div className="stock-chart"><div className="chart-heading"><strong>{ticker} price history</strong><div className="periods">{periods.map(p=><button type="button" key={p} className={period===p?'active':''} onClick={()=>setPeriod(p)}>{p}</button>)}</div></div>
  {loading&&<div className="chart-note">Loading prices…</div>}
  {error&&<div className="chart-error" role="alert">{error}</div>}
  {result&&<><div className="chart-meta">Closing prices · {result.currency||'Currency unavailable'}</div><div className="chart-canvas"><ResponsiveContainer width="100%" height="100%"><LineChart data={result.data} margin={{top:12,right:16,bottom:4,left:0}}><CartesianGrid stroke="#2b3b51" strokeDasharray="3 4"/><XAxis dataKey="date" tickFormatter={v=>String(v).slice(5,10)} minTickGap={25} stroke="#9baac1" fontSize={11}/><YAxis domain={['auto','auto']} stroke="#9baac1" fontSize={11} width={62}/><Tooltip labelFormatter={v=>String(v).slice(0,10)} formatter={v=>[Number(v).toFixed(2), 'Close']} contentStyle={{background:'#17253b',border:'1px solid #40516b',borderRadius:10,color:'#e9edf7'}}/><Line dataKey="price" type="monotone" stroke="#62d9b5" strokeWidth={2} dot={false} activeDot={{r:4}} isAnimationActive={false}/></LineChart></ResponsiveContainer></div></>}
 </div>;
}
