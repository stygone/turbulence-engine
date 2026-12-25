// Compares forecasts with pilot reports (aviationweather.gov) by lead time. Usage: node validate.js [days] [leads, comma separated]
const T=require('./engine.js'),{retry}=require('./build.js'),H=36e5,p=n=>String(n).padStart(2,'0');
const DAYS=+process.argv[2]||6,LEADS=(process.argv[3]||'12,24,36,48').split(',').map(Number);
const auc=(P,N)=>{const a=[...P.map(v=>[v,1]),...N.map(v=>[v,0])].sort((x,y)=>x[0]-y[0]);let r=0;for(let i=0;i<a.length;){let j=i;while(j<a.length&&a[j][0]===a[i][0])j++;for(let k=i;k<j;k++)if(a[k][1])r+=(i+j+1)/2;i=j}return P.length&&N.length?((r-P.length*(P.length+1)/2)/P.length/N.length).toFixed(3):'n/a'};
const cls=t=>/SEV|EXTM/.test(t)||t==='MOD'?'M':t==='NEG'?'N':t==='LGT'?'L':'';
async function reports(vt){const o=new Map();for(const off of[-.5,.5,1.5])for(const box of['15,-140,65,-50','25,-50,75,60','-60,60,60,180']){const d=new Date(vt+off*H),u=`https://aviationweather.gov/api/data/pirep?format=json&bbox=${box}&age=1&date=${d.getUTCFullYear()}${p(d.getUTCMonth()+1)}${p(d.getUTCDate())}_${p(d.getUTCHours())}${p(d.getUTCMinutes())}`;
  const j=await retry(async()=>{const r=await fetch(u);if(r.status===204)return[];if(!r.ok)throw Error('reports '+r.status);return r.json()});for(const x of j)if(x.fltLvl>=240&&x.fltLvl<=450&&cls(x.tbInt1))o.set(x.rawOb,{...x,box});await new Promise(r=>setTimeout(r,700))}return[...o.values()]}
(async()=>{const seen=new Set(),R=[],end=Math.floor((Date.now()-3*H)/(24*H))*24*H;
  for(let d=0;d<DAYS;d++)for(const h of[0,12,18]){const vt=end-d*24*H+h*H-24*H,obs=(await reports(vt)).filter(x=>!seen.has(x.rawOb)&&seen.add(x.rawOb));if(!obs.length)continue;
    for(const L of LEADS){try{const F=await retry(()=>T.load(vt-L*H,L),2);for(const x of obs)R.push({L,c:cls(x.tbInt1),box:x.box,s:T.score(T.sample(F,x.lat,x.lon,x.fltLvl),x.fltLvl)})}catch(e){console.log('skip',new Date(vt).toISOString(),L,e.message)}}
    console.log(new Date(vt).toISOString(),obs.length)}
  const line=(n,A)=>{const g=c=>A.filter(x=>x.c===c).map(x=>x.s),M=g('M'),N=g('N'),Lt=g('L');console.log(n,`moderate+ ${M.length}, light ${Lt.length}, calm ${N.length} | vs calm ${auc(M,N)} | vs calm or light ${auc(M,[...N,...Lt])}`)};
  for(const L of LEADS){const A=R.filter(x=>x.L===L);line(`lead ${L} h`,A);line(`   outside North America`,A.filter(x=>x.box!=='15,-140,65,-50'))}})();
