// Turbulence engine: reads NOAA GFS (public domain) in small byte ranges. No dependencies, runs in browser and Node 20+.
(function(root){
const BASE='https://noaa-gfs-bdp-pds.s3.amazonaws.com/';
const LEVELS=[150,200,250,300,350,400,450,500], VARS=['UGRD','VGRD','TMP','HGT'];
const p=(n,l=2)=>String(n).padStart(l,'0');
function url(cycle,f,res='0p50'){const d=new Date(cycle),h=p(d.getUTCHours());return `${BASE}gfs.${d.getUTCFullYear()}${p(d.getUTCMonth()+1)}${p(d.getUTCDate())}/${h}/atmos/gfs.t${h}z.pgrb2.${res}.f${p(f,3)}`}
function parseIdx(t){const a=t.trim().split('\n').map(l=>l.split(':'));return a.map((x,i)=>({v:x[3],lev:x[4],t:x[5]||'',from:+x[1],to:i+1<a.length?+a[i+1][1]-1:''}))}
function decode(buf){ // one GRIB2 message, data template 5.0 or 5.3
  const b=new Uint8Array(buf),dv=new DataView(buf);let o=16,g={},s5,s7;
  if(dv.getUint32(0)!==0x47524942)throw Error('not GRIB');
  while(o<b.length-4){const len=dv.getUint32(o),n=b[o+4];
    if(n===3){g.ni=dv.getUint32(o+30);g.nj=dv.getUint32(o+34)}
    if(n===5)s5=o; if(n===6&&b[o+5]!==255)throw Error('bitmap'); if(n===7)s7=o; o+=len}
  const sm16=x=>{const u=dv.getUint16(x);return u&0x8000?-(u&0x7fff):u};
  const N=dv.getUint32(s5+5),T=dv.getUint16(s5+9),R=dv.getFloat32(s5+11),E=2**sm16(s5+15),D=10**-sm16(s5+17),nb=b[s5+19];
  let pos=(s7+5)*8;
  const bits=n=>{let v=0;while(n>0){const r=8-(pos&7),t=Math.min(r,n);v=v*(1<<t)+((b[pos>>3]>>(r-t))&((1<<t)-1));pos+=t;n-=t}return v};
  const align=()=>{pos=(pos+7)&~7}; const out=new Float32Array(N);
  if(T===0){for(let i=0;i<N;i++)out[i]=(R+bits(nb)*E)*D;g.data=out;return g}
  if(T!==3)throw Error('template '+T); if(b[s5+22]!==0)throw Error('missing values');
  const NG=dv.getUint32(s5+31),rw=b[s5+35],bw=b[s5+36],rl=dv.getUint32(s5+37),li=b[s5+41],last=dv.getUint32(s5+42),bl=b[s5+46],ord=b[s5+47],ne=b[s5+48];
  const sg=()=>{const s=bits(1),v=bits(ne*8-1);return s?-v:v};
  const h=[];for(let i=0;i<ord;i++)h.push(sg());const mn=sg();
  const ref=[],w=[],L=[];for(let i=0;i<NG;i++)ref.push(bits(nb));align();for(let i=0;i<NG;i++)w.push(rw+bits(bw));align();for(let i=0;i<NG;i++)L.push(rl+li*bits(bl));align();L[NG-1]=last;
  const x=new Float64Array(N);let k=0;for(let i=0;i<NG;i++)for(let j=0;j<L[i];j++)x[k++]=ref[i]+(w[i]?bits(w[i]):0);
  if(k!==N)throw Error('count '+k+' '+N);
  if(ord===1){x[0]=h[0];for(let i=1;i<N;i++)x[i]+=mn+x[i-1]}else{x[0]=h[0];x[1]=h[1];for(let i=2;i<N;i++)x[i]+=mn+2*x[i-1]-x[i-2]}
  for(let i=0;i<N;i++)out[i]=(R+x[i]*E)*D; g.data=out;return g}
async function load(cycle,f,res){const u=url(cycle,f,res),ix=parseIdx(await(await fetch(u+'.idx')).text()),F={};let bytes=0;
  await Promise.all(LEVELS.flatMap(l=>VARS.map(async v=>{const e=ix.find(e=>e.v===v&&e.lev===l+' mb');const r=await fetch(u,{headers:{Range:`bytes=${e.from}-${e.to}`}});if(r.status!==206)throw Error('http '+r.status);const a=await r.arrayBuffer();bytes+=a.byteLength;const g=decode(a);F.ni=g.ni;F.nj=g.nj;F[v+l]=g.data})));F.bytes=bytes;return F}
// share of the sky covered by low and middle clouds, 0 to 1, every whole degree; null when the file has no such field
async function clouds(cycle,f){const u=url(cycle,f),ix=parseIdx(await(await fetch(u+'.idx')).text()),got=[];
  for(const[v,lev]of[['LCDC','low cloud layer'],['MCDC','middle cloud layer']]){const e=ix.find(e=>e.v===v&&e.lev===lev&&/fcst/.test(e.t))||ix.find(e=>e.v===v&&e.lev===lev);if(!e)continue;const r=await fetch(u,{headers:{Range:`bytes=${e.from}-${e.to}`}});if(r.status!==206)throw Error('http '+r.status);got.push(decode(await r.arrayBuffer()))}
  if(!got.length)return null;const{ni}=got[0],k=ni/360,o=new Float32Array(360*181);for(let j=0;j<181;j++)for(let i=0;i<360;i++)o[j*360+i]=Math.max(...got.map(g=>Math.max(0,Math.min(100,g.data[j*k*ni+i*k]))))/100;return o}
// indices for the layer between two neighbouring levels at one grid point (rows go from 90N to 90S)
function indices(F,i,j,k){const {ni,nj}=F,d=360/ni,lat=90-j*d;j=Math.max(1,Math.min(nj-2,j));const A=LEVELS[k],B=LEVELS[k+1];
  const at=(v,ii,jj)=>{const q=jj*ni+((ii%ni)+ni)%ni;return(F[v+A][q]+F[v+B][q])/2},q=j*ni+((i%ni)+ni)%ni;
  const dy=2*d*111195,dx=dy*Math.max(.05,Math.cos(lat*Math.PI/180));
  const ux=(at('UGRD',i+1,j)-at('UGRD',i-1,j))/dx,uy=(at('UGRD',i,j-1)-at('UGRD',i,j+1))/dy,vx=(at('VGRD',i+1,j)-at('VGRD',i-1,j))/dx,vy=(at('VGRD',i,j-1)-at('VGRD',i,j+1))/dy;
  const dz=F['HGT'+A][q]-F['HGT'+B][q],du=F['UGRD'+A][q]-F['UGRD'+B][q],dv=F['VGRD'+A][q]-F['VGRD'+B][q],S=Math.hypot(du,dv)/dz;
  const th=(T,P)=>T*(1000/P)**.2857,ta=th(F['TMP'+A][q],A),tb=th(F['TMP'+B][q],B),N2=9.81/((ta+tb)/2)*(ta-tb)/dz;
  const DEF=Math.hypot(ux-vy,vx+uy),DIV=ux+vy,W=Math.hypot(at('UGRD',i,j),at('VGRD',i,j));
  return{S,DEF,TI1:S*DEF,TI2:S*(DEF-DIV),iRi:S*S/Math.max(N2,1e-6),W,DIV:Math.abs(DIV),WDEF:W*DEF,VORT:Math.abs(vx-uy),N2:-N2}}
const flToMb=fl=>{const m=fl*30.48;return m<11000?1013.25*(1-2.25577e-5*m)**5.25588:226.32*Math.exp(-(m-11000)/6341.6)};
function sample(F,lat,lon,fl){const d=360/F.ni,P=flToMb(fl),i0=Math.round(((lon%360)+360)%360/d),j0=Math.round((90-lat)/d);
  let k=0;while(k<LEVELS.length-2&&LEVELS[k+1]<P)k++;const o={};let n=0;
  for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++){const r=indices(F,i0+a,j0+c,k);for(const z in r)o[z]=(o[z]||0)+r[z];n++}for(const z in o)o[z]/=n;return o}
// logistic model fitted on 4,620 US pilot reports, 20-25 Dec 2026, FL240-450, forecasts 9-18 h ahead.
// Chance that a pilot who reports conditions reports moderate or worse. NOT the share of all flights.
const MODEL={b:-.7343,mu:[-4.9283,-9.6957,-14.6534,-1.2299,-10.6567,.8697,6.9642,2.5369,-.4421],sd:[.6293,.5664,1.0069,1.3526,.5958,.2869,8.9561,1.6638,.8377],w:[.4525,.128,.3752,-.1073,.2779,.0782,.0195,-.3836,.0599]};
function score(x,fl){const f=[Math.log(x.S+1e-4),Math.log(x.DEF+1e-6),Math.log(x.TI1+1e-9),Math.log(x.iRi+1e-3),Math.log(x.DIV+1e-6),x.W/50,x.TI2*1e7,-x.N2*1e4,(fl-350)/50];
  let s=MODEL.b;f.forEach((v,i)=>s+=MODEL.w[i]*(v-MODEL.mu[i])/MODEL.sd[i]);return 1/(1+Math.exp(-s))}
root.TE={clouds,score,url,parseIdx,decode,load,indices,sample,flToMb,LEVELS}})(typeof window==='undefined'?globalThis:window);
if(typeof module!=='undefined')module.exports=globalThis.TE;
