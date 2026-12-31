// Ranking of a whole year: every route of the daily list and every route with its own page, both directions, four departures
// a day, from archived GFS forecasts made a day earlier, with the same model as the daily forecast. Runs in .github/workflows/year.yml.
//   node year.js collect 2026 3    one month  -> year-parts/2026-03.json
//   node year.js merge 2026        all months -> year-2026.json (read by build-site.js) and a summary for the log
const fs=require('fs'),RT=require('./site/route.js'),B=require('./routes-busy.js'),{R}=require('./routes.js');
const H=36e5,DAY=24*H,STEP=6*H,key=(a,b)=>[a,b].sort().join('-'),iso=t=>new Date(t).toISOString().slice(0,10);
const PAIRS=[...new Map([...B,...R].map(r=>[key(...r),r])).values()];
const ROUGH=10; // minutes: a departure counts as bumpy from here on
const monthRange=(y,m)=>[Date.UTC(y,m-1,1),Date.UTC(y,m,1)];
// the forecast for a moment, made by the 00 UTC run of the day before: 24, 30, 36 or 42 hours ahead. back: older runs, when one is missing
const source=(t,back=0)=>{const c=Math.floor(t/DAY)*DAY-DAY*(1+back);return{c,f:(t-c)/H}};
// share of the flight, climb and descent included, inside areas where thunderstorms are possible (chance 0.10 and more, as on the website). S: grids by time step
const STORM=25,inStorm=(f,S,T,dep)=>{let n=0;for(const p of f.pts){const i=Math.max(0,Math.min(T.length-1,Math.round((dep+p.m*6e4-T[0])/STEP))),j=Math.round(90-p.lat),x=((Math.round(p.lon)%360)+360)%360;if(S[i][j*360+x]>=STORM)n++}return n/f.pts.length};
// sums of one month. grid(t) gives the forecast grid for a moment, with the thunderstorm grid as its property storm, or null when there is none
async function collect(y,m,IXof,grid,AIR,until=Infinity){const by=Object.fromEntries(AIR.map(a=>[a[0],a])),[t0,t1]=monthRange(y,m),o={v:1,y,m,days:0,skipped:[],r:{},d:[]},keep=new Map();
  const get=async t=>{if(!keep.has(t))keep.set(t,await grid(t));return keep.get(t)};
  // seven steps: the last departure at 18 UTC may fly for 18 hours
  for(let d=t0;d<Math.min(t1,until);d+=DAY){for(const k of keep.keys())if(k<d)keep.delete(k);
    const T=Array.from({length:7},(_,i)=>d+i*STEP),G=[];for(const t of T)G.push(await get(t));
    if(G.some(g=>!g)){o.skipped.push(iso(d));continue}
    const IX=IXof(T),day=[];
    for(const[a,b]of PAIRS){let s=0,mi=0,n=0,hit=0,tot=0,st=0;const ST=G.every(g=>g.storm)&&G.map(g=>g.storm);for(const[x,z]of[[a,b],[b,a]]){const p=by[x],q=by[z];for(let k=0;k<4;k++){const f=RT.forecast(IX,i=>G[i],[p[4],p[5]],[q[4],q[5]],d+k*STEP),r=f.seg.filter(s=>s.c>=2).reduce((n,s)=>n+s.to-s.from,0);s+=r/f.min;mi+=r;tot=f.min;n++;if(ST)st+=inStorm(f,ST,T,d+k*STEP);if(r>=ROUGH)hit++}}
      const e=o.r[key(a,b)]=o.r[key(a,b)]||{n:0,s:0,m:0,h:0,t:Math.round(tot),c:0,cn:0};if(ST){e.c+=st;e.cn+=n}e.n+=n;e.s+=s;e.m+=mi;e.h+=hit;if(monthsOK({k:key(a,b),a,b},AIR))day.push([key(a,b),s/n])}
    day.sort((a,b)=>b[1]-a[1]);o.days++;o.d.push([iso(d),+(day.reduce((n,x)=>n+x[1],0)/day.length).toFixed(4),day[0][0],+day[0][1].toFixed(3)])}
  for(const e of Object.values(o.r)){e.s=+e.s.toFixed(4);e.m=+e.m.toFixed(1);e.c=+e.c.toFixed(4)}return o}
// r: route -> [share of the flight, minutes, length, share of departures with a rough stretch, [share in each month, null without data], [share with thunderstorms possible in each month]]
function merge(y,parts){const P=[...parts].sort((a,b)=>a.m-b.m);if(!P.length)throw Error('no months');if(P.some(p=>p.y!==y)||new Set(P.map(p=>p.m)).size!==P.length)throw Error('months do not fit');
  const days=P.reduce((n,p)=>n+p.days,0),o={v:1,y,days,full:P.length===12&&P.every(p=>p.days+p.skipped.length===(monthRange(y,p.m)[1]-monthRange(y,p.m)[0])/DAY),from:P.find(p=>p.days).d[0][0],to:P.filter(p=>p.days).pop().d.at(-1)[0],skipped:P.flatMap(p=>p.skipped),routes:0,r:{},months:Array(12).fill(null),worst:null};
  for(const k of new Set(P.flatMap(p=>Object.keys(p.r)))){let n=0,s=0,m=0,h=0,t=0;const M=Array(12).fill(null),C=Array(12).fill(null);for(const p of P){const e=p.r[k];if(!e)continue;n+=e.n;s+=e.s;m+=e.m;h+=e.h;t=e.t;M[p.m-1]=+(e.s/e.n).toFixed(4);if(e.cn)C[p.m-1]=+(e.c/e.cn).toFixed(4)}o.r[k]=[+(s/n).toFixed(4),+(m/n).toFixed(1),t,+(h/n).toFixed(3),M,C]}
  o.routes=Object.keys(o.r).length;for(const p of P)if(p.days)o.months[p.m-1]=+(p.d.reduce((n,d)=>n+d[1],0)/p.d.length).toFixed(4);
  o.worst=P.flatMap(p=>p.d).sort((a,b)=>b[1]-a[1])[0];return o}
const rows=Y=>Object.entries(Y.r).map(([k,[s,m,t,h,M,C]])=>({k,a:k.slice(0,3),b:k.slice(4),share:s,min:m,tot:t,hit:h,months:M,storms:C||Array(12).fill(null)})).sort((x,y)=>y.share-x.share||y.min-x.min);
// bumpiest and calmest month of a route, or null when the year is not complete or the months hardly differ
function season(M){if(!M||M.some(v=>v===null))return null;const hi=Math.max(...M),lo=Math.min(...M);return hi-lo<.02||hi<lo*1.5?null:{hi:M.indexOf(hi),lo:M.indexOf(lo)}}
// the month with the most thunderstorm areas, or null when months are missing or none stands out
function stormy(C){if(!C||C.some(v=>v===null))return null;const hi=Math.max(...C);return hi<.03||hi<Math.min(...C)*1.5?null:C.indexOf(hi)}
const REGION={na:'US CA MX PR CU DO',eu:'GB FR DE ES IT IE PT TR PL IS NL GR SE DK NO FI AT CH',as:'JP KR SG HK IN TH CN PH MV LK ID MY TW VN',sa:'BR CO PE AR CL PA CW',oc:'AU NZ FJ',af:'ZA RE MA CI EG KE ET NG',me:'AE QA IL SA'},OF={};for(const r in REGION)for(const c of REGION[r].split(' '))OF[c]=r;
// na, eu, as, sa, oc: both ends there; atl: North America and Europe; other routes have no list of their own. Hawaii and the Canaries count with their country
const region=(x,AIR)=>{const[p,q]=[x.a,x.b].map(c=>OF[AIR.find(a=>a[0]===c)[3]]);if(!p||!q)throw Error('region of '+x.k);return p===q?(['na','eu','as','sa','oc'].includes(p)?p:null):[p,q].sort().join()==='eu,na'?'atl':null};
// ranked, with months, only where pilot reports allow a check: both ends in North America or Europe. Elsewhere the model is not proven; over East Asia
// it gives almost no rough air in winter, although studies find the most there (Lee and others 2023, doi 10.1029/2022JD037679)
const monthsOK=(x,AIR)=>['na','atl','eu'].includes(region(x,AIR));
const csv=(Y,AIR)=>['airport_1,airport_2,rough_share_percent,rough_minutes_average,flight_minutes,departures_with_10_rough_minutes_percent,'+['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'].join()+','+['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'].map(m=>'storms_'+m).join(),...rows(Y).filter(x=>!AIR||monthsOK(x,AIR)).map(x=>[x.a,x.b,(x.share*100).toFixed(1),x.min,x.tot,(x.hit*100).toFixed(0),...x.months.map(v=>v===null||AIR&&!monthsOK(x,AIR)?'':(v*100).toFixed(1)),...x.storms.map(v=>v===null?'':(v*100).toFixed(1))].join())].join('\n')+'\n';
module.exports={PAIRS,ROUGH,source,collect,merge,rows,season,stormy,region,monthsOK,csv,monthRange};
if(require.main===module)(async()=>{const[,,what,ys,ms]=process.argv,y=+ys,AIR=JSON.parse(fs.readFileSync('site/airports.json'));if(!(y>2020&&y<2100))throw Error('year?');
  if(what==='collect'){const M=require('./model.js'),T=require('./engine.js'),{grids,FL,NI,NJ}=require('./build.js'),m=+ms;if(!(m>=1&&m<=12))throw Error('month?');
    const has=async(c,f)=>{for(let i=0;i<3;i++){try{const r=await fetch(T.url(c,f)+'.idx',{method:'HEAD'});if(r.ok)return true;if(r.status===404||r.status===403)return false}catch(e){}await new Promise(r=>setTimeout(r,3000))}return false};
    let n=0;const grid=async t=>{for(let back=0;back<3;back++){const{c,f}=source(t,back);if(!await has(c,f))continue;try{const{air:g,storm}=grids(await M.load(c,f,5));g.storm=storm;let s=0;for(const v of g)s+=v;const mean=s/g.length/250;if(mean<.03||mean>.8)throw Error('implausible mean '+mean);if(++n%10===1)console.log(new Date(t).toISOString(),'+'+f+' h','mean',mean.toFixed(3),Math.round(process.uptime())+' s');return g}catch(e){console.log(new Date(t).toISOString(),'+'+f+' h failed:',e.message)}}console.log(new Date(t).toISOString(),'missing');return null};
    const IXof=T=>({times:T.map(t=>({valid:new Date(t).toISOString()})),levels:FL,ni:NI,nj:NJ,scale:250});
    if(Date.UTC(y,m-1,1)>Date.now())return console.log('month has not begun');
    const o=await collect(y,m,IXof,grid,AIR,Date.now()+DAY);if(!o.days)throw Error('no day could be calculated');fs.mkdirSync('year-parts',{recursive:true});fs.writeFileSync(`year-parts/${y}-${String(m).padStart(2,'0')}.json`,JSON.stringify(o));console.log(o.days,'days, skipped:',o.skipped.join()||'none')}
  else if(what==='merge'){const Y=merge(y,fs.readdirSync('year-parts').filter(f=>f.startsWith(y+'-')).map(f=>JSON.parse(fs.readFileSync('year-parts/'+f))));if(Y.skipped.length>18)throw Error('too many days without data: '+Y.skipped.length);fs.writeFileSync(`year-${y}.json`,JSON.stringify(Y));
    const X=rows(Y);console.log(Y.days,'days',Y.from,'to',Y.to,'full:',Y.full,'skipped:',Y.skipped.join()||'none','\nmonths',Y.months.join(' '),'\nwithout storm data:',X.filter(x=>x.storms.some(v=>v===null)).length,'routes\nworst day',Y.worst.join(' '));const K=X.filter(x=>monthsOK(x,AIR));console.log('ranked',K.length,'of',X.length);for(const x of K.slice(0,25))console.log(x.k,(x.share*100).toFixed(1)+'%',x.min+' of '+x.tot+' min',(x.hit*100).toFixed(0)+'% of departures','months '+x.months.map(v=>v===null?'-':(v*100).toFixed(0)).join(' '),'storms '+x.storms.map(v=>v===null?'-':(v*100).toFixed(0)).join(' '));console.log('calmest:',K.slice(-10).map(x=>x.k+' '+(x.share*100).toFixed(1)).join(', '))}
  else throw Error('collect or merge?')})().catch(e=>{console.error(e);process.exit(1)});
