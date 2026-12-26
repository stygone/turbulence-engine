// Builds the public forecast: 1-degree world grids, 3 flight levels, every 3 h for two days, then every 6 h, about 4.5 days ahead.
const fs=require('fs'),zlib=require('zlib'),T=require('./engine.js');
const FL=[300,340,380],H=36e5,NI=360,NJ=181,OUT='out';
const retry=async(fn,n=4)=>{for(let i=1;;i++)try{return await fn()}catch(e){if(i>=n)throw e;await new Promise(r=>setTimeout(r,5000*i))}};
async function latest(now){for(let c=Math.floor(now/(6*H))*6*H,i=0;i<6;i++,c-=6*H){const r=await fetch(T.url(c,114)+'.idx',{method:'HEAD'}).catch(()=>0);if(r&&r.ok)return c}throw Error('no complete GFS cycle found')}
function grid(F){const out=new Uint8Array(FL.length*NI*NJ);let o=0;
  for(const fl of FL)for(let j=0;j<NJ;j++)for(let i=0;i<NI;i++){const v=T.score(T.sample(F,90-j,i,fl),fl);if(!(v>=0&&v<=1))throw Error(`bad value at ${90-j},${i}`);out[o++]=Math.round(v*250)}return out}
async function main(){const now=Date.now(),c=await latest(now),first=Math.max(3,Math.floor((now-c)/H/3)*3),times=[];fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT,{recursive:true});
  for(let f=first;f<=first+108;f+=f<first+48?3:6){const F=await retry(()=>T.load(c,f)),g=grid(F),valid=new Date(c+f*H).toISOString(),file=`t${String(f).padStart(3,'0')}.bin.gz`;
    let s=0,hi=0;for(const v of g){s+=v;if(v>150)hi++}const mean=s/g.length/250;if(mean<.03||mean>.8)throw Error('implausible mean '+mean);
    fs.writeFileSync(`${OUT}/${file}`,zlib.gzipSync(g,{level:9}));const T1={valid,lead:f,file};times.push(T1);
    // clouds are only for the picture: the forecast goes on without them
    try{const c2=await retry(()=>T.clouds(c,f),2);if(c2){T1.clouds=`c${String(f).padStart(3,'0')}.bin.gz`;fs.writeFileSync(`${OUT}/${T1.clouds}`,zlib.gzipSync(Uint8Array.from(c2,v=>Math.round(v*250)),{level:9}));const m=c2.reduce((a,b)=>a+b)/c2.length;if(m<.05||m>.95)throw Error('implausible clouds '+m);console.log('  clouds',m.toFixed(2))}else console.log('  no cloud field')}catch(e){delete T1.clouds;console.log('  clouds failed:',e.message)}
    console.log(valid,'mean',mean.toFixed(3),'above 0.6:',(100*hi/g.length).toFixed(1)+'%')}
  fs.writeFileSync(`${OUT}/index.json`,JSON.stringify({version:1,cycle:new Date(c).toISOString(),built:new Date().toISOString(),levels:FL,ni:NI,nj:NJ,order:'level, then rows 90N to 90S, then 0E to 359E',scale:250,source:'NOAA/NCEP GFS',notForNavigation:true,times},null,1))}
module.exports={grid,FL,NI,NJ,retry};if(require.main===module)main().catch(e=>{console.error(e);process.exit(1)});
