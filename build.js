// Builds the public forecast: 1-degree world grids, 3 flight levels, every 3 h for two days, then every 6 h, about 4.5 days ahead.
const fs=require('fs'),zlib=require('zlib'),T=require('./engine.js'),M=require('./model.js');
const FL=[300,340,380],H=36e5,NI=360,NJ=181,OUT='out';
const retry=async(fn,n=4)=>{for(let i=1;;i++)try{return await fn()}catch(e){if(i>=n)throw e;await new Promise(r=>setTimeout(r,5000*i))}};
async function latest(now){for(let c=Math.floor(now/(6*H))*6*H,i=0;i<6;i++,c-=6*H){const r=await fetch(T.url(c,114)+'.idx',{method:'HEAD'}).catch(()=>0);if(r&&r.ok)return c}throw Error('no complete GFS cycle found')}
// the model gives the share of pilot reports that would be moderate or worse; these steps bring it to the scale of
// the website, so that each colour covers as much of the sky as before
const STEPS=[[0,0],[.28,.2],[.412,.28],[.636,.45],[.792,.62],[1,1]],scale=p=>{let i=1;while(i<STEPS.length-1&&STEPS[i][0]<p)i++;const[a,b]=STEPS[i-1],[c,d]=STEPS[i];return b+(d-b)*(p-a)/(c-a)};
function grids(F){const N=NI*NJ,air=new Uint8Array(FL.length*N),storm=new Uint8Array(N);for(let j=0;j<NJ;j++)for(let i=0;i<NI;i++){const x=i*2,y=j*2,o=M.column(F,x,y);storm[j*NI+i]=Math.round(M.storm(o)*250);FL.forEach((fl,k)=>{const v=scale(M.turb(M.features(F,x,y,fl,o)));if(!(v>=0&&v<=1))throw Error(`bad value at ${90-j},${i}`);air[(k*NJ+j)*NI+i]=Math.round(v*250)})}return{air,storm}}
async function main(){const now=Date.now(),c=await latest(now),first=Math.max(3,Math.floor((now-c)/H/3)*3),times=[];fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT,{recursive:true});
  for(let f=first;f<=first+108;f+=f<first+48?3:6){const F=await retry(()=>M.load(c,f,5)),{air:g,storm}=grids(F),valid=new Date(c+f*H).toISOString(),file=`t${String(f).padStart(3,'0')}.bin.gz`;
    let s=0,hi=0;for(const v of g){s+=v;if(v>150)hi++}const mean=s/g.length/250;if(mean<.03||mean>.8)throw Error('implausible mean '+mean);
    fs.writeFileSync(`${OUT}/${file}`,zlib.gzipSync(g,{level:9}));const T1={valid,lead:f,file,storms:`s${String(f).padStart(3,'0')}.bin.gz`};times.push(T1);let sh=0;for(const v of storm)if(v>=25)sh++;if(sh/storm.length>.3)throw Error('implausible storms '+sh/storm.length);fs.writeFileSync(`${OUT}/${T1.storms}`,zlib.gzipSync(storm,{level:9}));console.log('  storms on',(100*sh/storm.length).toFixed(1)+'%');
    // clouds are only for the picture: the forecast goes on without them
    try{const c2=await retry(()=>T.clouds(c,f),2);if(c2){T1.clouds=`c${String(f).padStart(3,'0')}.bin.gz`;fs.writeFileSync(`${OUT}/${T1.clouds}`,zlib.gzipSync(Uint8Array.from(c2,v=>Math.round(v*250)),{level:9}));const m=c2.reduce((a,b)=>a+b)/c2.length;if(m<.05||m>.95)throw Error('implausible clouds '+m);console.log('  clouds',m.toFixed(2))}else console.log('  no cloud field')}catch(e){delete T1.clouds;console.log('  clouds failed:',e.message)}
    console.log(valid,'mean',mean.toFixed(3),'above 0.6:',(100*hi/g.length).toFixed(1)+'%')}
  fs.writeFileSync(`${OUT}/index.json`,JSON.stringify({version:1,cycle:new Date(c).toISOString(),built:new Date().toISOString(),levels:FL,ni:NI,nj:NJ,order:'level, then rows 90N to 90S, then 0E to 359E',scale:250,source:'NOAA/NCEP GFS',notForNavigation:true,times},null,1))}
module.exports={latest,grids,scale,FL,NI,NJ,retry};if(require.main===module)main().catch(e=>{console.error(e);process.exit(1)});
