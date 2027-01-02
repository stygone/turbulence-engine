// Route logic shared by the page and the tests: great circle, timing, sampling, stretches of similar air.
(function(root){
const R=6371,rad=Math.PI/180;
function dist(a,b){const p=a[0]*rad,q=b[0]*rad,s=Math.sin((q-p)/2)**2+Math.cos(p)*Math.cos(q)*Math.sin((b[1]-a[1])*rad/2)**2;return 2*R*Math.asin(Math.sqrt(s))}
function along(a,b,t){const d=dist(a,b)/R;if(d<1e-6)return a;const A=Math.sin((1-t)*d)/Math.sin(d),B=Math.sin(t*d)/Math.sin(d),p=a[0]*rad,l=a[1]*rad,q=b[0]*rad,m=b[1]*rad;
  const x=A*Math.cos(p)*Math.cos(l)+B*Math.cos(q)*Math.cos(m),y=A*Math.cos(p)*Math.sin(l)+B*Math.cos(q)*Math.sin(m),z=A*Math.sin(p)+B*Math.sin(q);return[Math.atan2(z,Math.hypot(x,y))/rad,Math.atan2(y,x)/rad]}
const EDGE=200,EDGEMIN=25,SPEED=850; // km of climb or descent, minutes for it, cruise km/h
const total=D=>2*EDGEMIN+(D-2*EDGE)/SPEED*60;
const minute=(d,D)=>d<EDGE?d/EDGE*EDGEMIN:d>D-EDGE?total(D)-(D-d)/EDGE*EDGEMIN:EDGEMIN+(d-EDGE)/SPEED*60;
const level=D=>D<900?320:D<3000?355:350;
// wall-clock time at an airport to UTC
function toUTC(date,time,tz){const w=Date.parse(date+'T'+time+':00Z');let u=w;for(let i=0;i<2;i++){const f={};for(const p of new Intl.DateTimeFormat('en-GB',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).formatToParts(u))f[p.type]=p.value;u+=w-Date.parse(`${f.year}-${f.month}-${f.day}T${f.hour}:${f.minute}:00Z`)}return u}
function value(ix,g,fl,lat,lon){const L=ix.levels,k=Math.max(0,Math.min(L.length-2,L.findIndex(x=>x>fl)-1<0?L.length-2:L.findIndex(x=>x>fl)-1)),w=Math.max(0,Math.min(1,(fl-L[k])/(L[k+1]-L[k])));
  const y=Math.max(0,Math.min(180,90-lat)),x=((lon%360)+360)%360,j=Math.min(179,Math.floor(y)),i=Math.floor(x),fy=y-j,fx=x-i,at=(q,jj,ii)=>g[(q*ix.nj+jj)*ix.ni+ii%ix.ni]/ix.scale,
  b=q=>(at(q,j,i)*(1-fx)+at(q,j,i+1)*fx)*(1-fy)+(at(q,j+1,i)*(1-fx)+at(q,j+1,i+1)*fx)*fy;return b(k)*(1-w)+b(k+1)*w}
const CUT=[.28,.45,.62]; // calm, light, bumpy, rough: set against pilot reports, December 2026
const cat=v=>v<CUT[0]?0:v<CUT[1]?1:v<CUT[2]?2:3;
// grid(i) returns the decoded grid of time step i
function forecast(ix,grid,a,b,dep){const D=dist(a,b),fl=level(D),T=ix.times.map(t=>Date.parse(t.valid)),n=Math.max(12,Math.ceil(D/30)),pts=[];
  for(let q=0;q<=n;q++){const d=D*q/n,m=minute(d,D),t=dep+m*6e4,[lat,lon]=along(a,b,q/n),cruise=d>=EDGE&&d<=D-EDGE;let i=0;while(i<T.length-2&&T[i+1]<=t)i++;const w=Math.max(0,Math.min(1,(t-T[i])/(T[i+1]-T[i])));
    const v=value(ix,grid(i),fl,lat,lon)*(1-w)+(w?value(ix,grid(i+1),fl,lat,lon)*w:0);pts.push({d,m,lat,lon,cruise,v:cruise?v:null,c:cruise?cat(v):-1})}
  // drop single-point flickers, then join
  for(let i=1;i<pts.length-1;i++)if(pts[i].c>=0&&pts[i-1].c===pts[i+1].c&&pts[i-1].c>=0)pts[i].c=pts[i-1].c;
  const seg=[];for(const p of pts){const s=seg[seg.length-1];if(s&&s.c===p.c){s.to=p.m;s.pts.push(p)}else{if(s)s.to=p.m;seg.push({c:p.c,from:p.m,to:p.m,pts:[p]})}}
  return{D,fl,min:total(D),pts,seg,max:Math.max(...pts.map(p=>p.c))}}
// the sun as seen from a point: height above the horizon and compass direction, both in degrees
function sun(t,lat,lon){const d=new Date(t),n=(t-Date.UTC(d.getUTCFullYear(),0,0))/864e5,g=2*Math.PI*(n-81)/365,dec=23.44*Math.sin(g)*rad,eq=9.87*Math.sin(2*g)-7.53*Math.cos(g)-1.5*Math.sin(g),H=(((t%864e5)/36e5-12)*15+eq/4+lon)*rad,p=lat*rad;
  return{el:Math.asin(Math.sin(p)*Math.sin(dec)+Math.cos(p)*Math.cos(dec)*Math.cos(H))/rad,az:(Math.atan2(-Math.sin(H)*Math.cos(dec),Math.cos(p)*Math.sin(dec)-Math.sin(p)*Math.cos(dec)*Math.cos(H))/rad+360)%360}}
const bearing=(a,b)=>{const p=a[0]*rad,q=b[0]*rad,l=(b[1]-a[1])*rad;return(Math.atan2(Math.sin(l)*Math.cos(q),Math.cos(p)*Math.sin(q)-Math.sin(p)*Math.cos(q)*Math.cos(l))/rad+360)%360};
// what a passenger gets from the sun: the first sunset or sunrise at cruising height, or the side of the daylight. right: true or false
function sunshow(F,dep){const S=[];for(let i=0;i<F.pts.length-1;i++){const p=F.pts[i],q=F.pts[i+1];if(p.c<0)continue;const s=sun(dep+p.m*6e4,p.lat,p.lon);S.push({m:p.m,el:s.el,r:Math.sin((s.az-bearing([p.lat,p.lon],[q.lat,q.lon]))*rad)})}
  const LOW=-3;for(let i=1;i<S.length;i++)if((S[i-1].el>LOW)!==(S[i].el>LOW))return{k:S[i].el>LOW?'rise':'set',m:S[i].m,right:S[i].r>0,edge:Math.abs(S[i].r)};
  if(!S.length)return null;if(S[0].el<=LOW)return{k:'dark'};const right=S.filter(x=>x.r>0).length/S.length;return right>.35&&right<.65?{k:'over'}:{k:'day',right:right>=.5}}
const covered=(ix,dep,D)=>dep>=Date.parse(ix.times[0].valid)-36e5&&dep+total(D)*6e4<=Date.parse(ix.times[ix.times.length-1].valid)+36e5;
root.RT={sun,bearing,sunshow,dist,along,minute,total,toUTC,value,cat,forecast,covered,CUT}})(typeof window==='undefined'?globalThis:window);
if(typeof module!=='undefined')module.exports=globalThis.RT;
