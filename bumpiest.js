// Daily list "Bumpiest flights today": well-known routes, both directions, four departures in the next 24 hours, cruising part only.
const RT=require('./site/route.js'),B=require('./routes-busy.js');
function rank(IX,G,AIR){const by=Object.fromEntries(AIR.map(a=>[a[0],a])),t0=Math.ceil(Math.max(Date.parse(IX.built),Date.parse(IX.times[0].valid))/108e5)*108e5,o=[];
  for(const[a,b]of B)for(const[x,y]of[[a,b],[b,a]]){const p=by[x],q=by[y];if(!p||!q)throw Error('airport '+x+' '+y);const P=[p[4],p[5]],Q=[q[4],q[5]];let min=0,worst=null,peak=0,mean=0,tot=0;
    for(let k=0;k<4;k++){const t=t0+k*216e5,f=RT.forecast(IX,G,P,Q,t),m=f.seg.filter(s=>s.c>=2).reduce((n,s)=>n+s.to-s.from,0),c=f.pts.filter(p=>p.v!==null);min+=m/4;mean+=c.reduce((n,p)=>n+p.v,0)/c.length/4;peak=Math.max(peak,f.max);tot=f.min;if(!worst||m>worst.m)worst={m,t}}
    o.push({a:x,b:y,min,tot,share:min/tot,mean,peak,t:worst.t})}
  return{from:t0,to:t0+4*216e5,n:o.length,bumpy:o.filter(x=>x.min>0).length,rows:o}}
// one row for each pair of airports, so that a route does not fill two places
const one=r=>{const s=new Set();return r.filter(x=>{const k=[x.a,x.b].sort().join();return s.has(k)?false:s.add(k)})};
const top=(R,n=20)=>one(R.rows.filter(x=>x.min>=5).sort((a,b)=>b.share-a.share||b.mean-a.mean)).slice(0,n);
const calm=(R,n=10)=>one(R.rows.filter(x=>x.peak<2&&x.tot>=150).sort((a,b)=>a.mean-b.mean)).slice(0,n);
module.exports={rank,top,calm};
// Monthly sums, one entry for each day, so that a ranking of the month and of the year can be made from our own numbers.
function remember(H,R){H=H&&H.v===1?H:{v:1,last:'',months:{},days:[]};const d=new Date(R.from).toISOString().slice(0,10);if(d<=H.last)return H;H.last=d;const m=H.months[d.slice(0,7)]=H.months[d.slice(0,7)]||{n:0,s:{}};m.n++;
  const p={};for(const x of R.rows){const k=[x.a,x.b].sort().join('-');(p[k]=p[k]||[]).push(x.share)}for(const k in p)m.s[k]=+((m.s[k]||0)+p[k].reduce((a,b)=>a+b)/p[k].length).toFixed(3);
  H.days.push([d,...top(R,5).map(x=>[x.a,x.b,Math.round(x.min),Math.round(x.tot)])]);H.days=H.days.slice(-400);return H}
const month=(H,n=10)=>{const k=Object.keys(H.months).sort().pop(),m=H.months[k];return{k,n:m.n,rows:Object.entries(m.s).map(([r,s])=>[r.split('-'),s/m.n]).sort((a,b)=>b[1]-a[1]).slice(0,n)}};
Object.assign(module.exports,{remember,month});
