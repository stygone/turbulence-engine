// A plane above the clouds whose wings bend with the load. Own WebGL2 code, no library.
// Jet(canvas, {sky:true}) gives a function: set(load in g, shaking from 0 to 1). Returns null without WebGL2.
window.JetKit={vs:`in vec4 p;in vec3 n;uniform mat4 VP,R;uniform float bend;out vec3 l,w,m;flat out float id;
void main(){vec3 q=p.xyz;float z=abs(q.z);id=p.w;l=q;vec3 k=n;if(p.w>.5&&p.w<3.5){float e=max(0.,z-.045);q.y+=bend*e*e;k.z-=2.*bend*e*sign(q.z)*k.y;}w=(R*vec4(q,1.)).xyz;m=mat3(R)*k;gl_Position=VP*vec4(w,1.);}`,
fs:`in vec3 l,w,m;flat in float id;out vec4 o;uniform vec3 C,L;
float box(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
float on(float d){float a=fwidth(d)*.8+1e-6;return 1.-smoothstep(-a,a,d);}
#ifdef NEAR
float hh1(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh1(i),hh1(i+vec2(1,0)),f.x),mix(hh1(i+vec2(0,1)),hh1(i+1.),f.x),f.y);}
#endif
void main(){vec3 v=normalize(C-w),n=normalize(m);if(dot(n,v)<0.)n=-n;vec3 W=vec3(.955,.965,.985),B=vec3(.075,.27,.72),Y=vec3(1.,.74,.16),K=vec3(.035,.06,.12),c=W;float gloss=.5,ao=1.;
 if(id<.5){float t=smoothstep(-.02,-.42,l.x),cy=.036*pow(clamp((-.2-l.x)/.3,0.,1.),1.6),wave=-.026+.115*t*t-.006*sin((l.x+.1)*16.)*(1.-t);
  c=mix(c,vec3(.80,.84,.90),on(l.y-cy+.034));if(l.x<.06)c=mix(c,B,on(wave-l.y+.004)*smoothstep(.06,-.05,l.x)*step(l.x,.06)*step(-.62,l.x)*on(l.x+.17+(.05-l.y)*.9));
  c=mix(c,Y,on(abs(l.y-wave)-.0022*smoothstep(.36,.1,l.x))*step(l.x,.36));
  float x=l.x/.0128,win=box(vec2((fract(x)-.5)*.0128,l.y-.0165),vec2(.0033,.0050),.0028);float ok=step(-.30,l.x)*step(l.x,.352)*step(.012,abs(l.x-.085));c=mix(c,K,on(win)*ok);gloss=mix(gloss,1.,on(win)*ok);
  for(int i=0;i<3;i++){float dx=i==0?.374:i==1?.085:-.322;c=mix(c,vec3(.62,.68,.78),on(abs(box(vec2(l.x-dx,l.y-.007),vec2(.0072,.0165),.003))-.0005));}
  float a=l.y-(.0175-(l.x-.452)*.16),hh=.0072-(l.x-.452)*.07;float ck=max(abs(a)-hh,max(.4465-l.x,l.x-.4795));float post=min(abs(l.z)-.0009,abs(l.x-.4575-abs(l.y-.02)*.25)-.0009);float g=on(ck)*(1.-on(post));c=mix(c,K,g);gloss=mix(gloss,1.3,g);}
 else if(id<1.5){float z=abs(l.z);c=vec3(.80,.845,.905);float q=(z-.03)/.45,le=.150-.300*q,ch=q<.35?mix(.205,.115,q/.35):mix(.115,.042,(q-.35)/.65),t=(le-l.x)/ch;c=mix(c,vec3(.93,.95,.98),on(t-.09));c=mix(c,vec3(.60,.66,.75),on(abs(t-.70)-.006)*step(z,.40)*step(.06,z));c=mix(c,vec3(.60,.66,.75),on(abs(abs(z-.235)-.075)-.0006)*step(.70,t));
#ifdef NEAR
  if(free>.5){c=vec3(.70,.745,.81);float s=z-.03,bw=smoothstep(.0,.02,.462-z);
   c*=.955+.09*vn(vec2(z*46.,l.x*9.))+.05*(vn(vec2(z*900.,l.x*40.))-.5);
   float pn=floor(z/.0305),pt=floor(t/.27);c*=.985+.035*hh1(vec2(pn,pt+5.));
   // ribs, long seams and their rivets
   float rb=abs(fract(z/.0305)-.5)*.0305,rib=.01525-rb,sm=min(abs(t-.36),abs(t-.23))*ch,box2=step(.10,t)*step(t,.60)*bw;c=mix(c,vec3(.47,.52,.60),on(rib-.00022)*.62*box2);c=mix(c,vec3(.47,.52,.60),on(sm-.00020)*.55*bw);
   vec2 rv=vec2(abs(rib-.0013),(fract(l.x/.0021)-.5)*.0021);c=mix(c,vec3(.50,.55,.63),on(length(rv)-.00030)*.55*box2);rv=vec2((fract(z/.0021)-.5)*.0021,abs(sm-.0012));c=mix(c,vec3(.50,.55,.63),on(length(rv)-.00030)*.50*bw*step(.12,t));
   // polished leading edge in pieces
   float le2=on((t-.088)*ch);c=mix(c,vec3(.86,.89,.93)*(.92+.12*vn(vec2(z*300.,t*60.))),le2);gloss=mix(gloss,1.25,le2);c=mix(c,vec3(.20,.24,.31),on(abs(t-.090)*ch-.00034)*.85);c=mix(c,vec3(.30,.34,.42),on(abs(fract((z+.012)/.094)-.5)*.094-.0466<0.?1.:.0-1.)*0.);float sj=abs(fract((z+.02)/.094)-.5)*.094;c=mix(c,vec3(.28,.32,.40),on(sj-.00030)*le2);
   // spoilers
   float sp1=step(.075,z)*step(z,.318),su=fract((z-.075)/.0486),sid=floor((z-.075)/.0486);float sb=max(abs(t-.695)-.085,(abs(su-.5)-.482)*.0486/ch);float ins=on(sb*ch)*sp1;c=mix(c,vec3(.735,.775,.835)*(.96+.07*hh1(vec2(sid,2.))),ins);c=mix(c,vec3(.22,.26,.33),on(abs(sb*ch)-.00042)*sp1*.90);c*=1.-.22*ins*smoothstep(.62,.61,t)*.0;c*=1.-.20*smoothstep(.0045,.0,abs(t-.786)*ch)*sp1;
   // flaps and aileron
   float fl=step(z,.330)*step(.060,z),ai=step(.338,z)*step(z,.436);c=mix(c,vec3(.62,.665,.735),on((.785-t)*ch)*fl);c=mix(c,vec3(.13,.16,.21),on(abs(t-.786)*ch-.00075)*fl);c=mix(c,vec3(.66,.705,.775),on((.715-t)*ch)*ai);c=mix(c,vec3(.15,.18,.24),on(abs(t-.715)*ch-.00055)*ai);c=mix(c,vec3(.15,.18,.24),on(abs(abs(z-.387)-.049)-.00050)*step(.715,t));c=mix(c,vec3(.15,.18,.24),on(abs(z-.332)-.0006)*step(.70,t));
   c=mix(c,vec3(.40,.45,.53),on(abs(t-.90)*ch-.00025)*.5*fl);
   // limits for the feet and the words
   float wl=on(abs(t-.602)*ch-.00055)*step(.06,z)*step(z,.436);c=mix(c,vec3(.16,.18,.22),wl);for(int i=0;i<3;i++){float zc=i==0?.150:i==1?.247:.372;vec2 tq=vec2((l.z-sign(l.z)*zc)/.040,(t-.545)*ch/.0072);if(abs(tq.x)<.5&&abs(tq.y)<.5)c=mix(c,vec3(.17,.19,.24),texture(ns,vec2(tq.x+.5,tq.y+.5)).r*.88);}
   // small lids and a filler cap
   for(int i=0;i<4;i++){vec2 e2=vec2(z-(.115+.092*float(i)),(t-.47)*ch);float ov=length(e2*vec2(1.,1.9))-.0068;c=mix(c,vec3(.50,.55,.63),on(abs(ov)-.00025)*.7);float an=atan(e2.y*1.9,e2.x),r8=length(e2*vec2(1.,1.9))-.0060;c=mix(c,vec3(.52,.57,.65),on(max(abs(r8)-.0003,abs(fract(an*2.546)-.5)*.0025-.0004))*.6);}
   // streaks of dirt behind the gaps
   float dr=vn(vec2(z*420.,1.))*vn(vec2(z*90.,4.));c*=1.-.24*dr*smoothstep(.60,.80,t)*(1.-.5*t)*bw-.10*dr*smoothstep(.09,.2,t)*smoothstep(.45,.2,t);
   ao=1.-.35*smoothstep(.0035,.0,abs(t-.792)*ch)*fl;
   c=mix(c,B,on(.4625-z+.006*sin(l.x*60.)*.0));c=mix(c,Y,on(abs(z-.4600)-.0012));gloss=mix(gloss,.8,step(.4625,z));}
  else
#endif
  {c=mix(c,B,on(.4785-z));ao=mix(.62,1.,smoothstep(.045,.085,z));}}
 else if(id<2.5){c=mix(W,vec3(.70,.75,.82),on(.118-l.x));c=mix(c,Y,on(abs(l.x-.066)-.0016));ao=mix(.72,1.,smoothstep(-.03,-.05,l.y));}
 else if(id<3.5){float r=length(vec2(l.y+.0665,abs(l.z)-.152)),a=atan(l.y+.0665,abs(l.z)-.152);c=mix(vec3(.05,.07,.12),vec3(.34,.40,.50),pow(.5+.5*sin(a*22.+r*90.),3.)*.8);c=mix(c,vec3(.86),on(r-.0062));gloss=.2;ao=.55+.45*smoothstep(.028,.01,r);}
 else if(id<4.5){c=mix(B,vec3(.05,.19,.56),smoothstep(.06,.2,l.y));float f=l.y-.118-(l.x+.44)*.55;c=mix(c,Y,on(abs(f-.004*sin(l.x*70.))-.0042));}
 else{c=vec3(.84,.88,.93);ao=mix(.7,1.,smoothstep(.01,.03,abs(l.z)));}
 float d=max(0.,dot(n,L)),up=n.y*.5+.5;vec3 amb=mix(vec3(.60,.69,.84),vec3(.36,.52,.86),up)*.80;vec3 r=reflect(-v,n);float fr=pow(1.-max(0.,dot(n,v)),4.);
 vec3 env=mix(vec3(.90,.94,1.),mix(vec3(.62,.80,1.),vec3(.10,.30,.75),smoothstep(0.,.8,r.y)),smoothstep(-.06,.08,r.y));
 vec3 e=c*(amb*ao+vec3(1.,.95,.86)*d*.86*mix(.75,1.,ao));e=mix(e,env,(.05+.55*fr)*min(1.,gloss*1.3));e+=vec3(1.,.96,.88)*pow(max(0.,dot(r,L)),70.)*gloss*.9;
 o=vec4(e,1.);}`,
mesh(k0){
// surfaces: f(u,v) gives a place, normals come from its neighbours
const A=[];const surf=(id,nu,nv,f)=>{nu=Math.max(3,Math.round(nu*k0));nv=Math.max(8,Math.round(nv*k0));const G=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const u=i/nu,v=j/nv,e=1e-3,a=f(Math.min(1,u+e),v),b=f(Math.max(0,u-e),v),c=f(u,v+e),d=f(u,v-e),x=a.map((k,q)=>k-b[q]),y=c.map((k,q)=>k-d[q]);let n=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],m=Math.hypot(...n);n=m>1e-12?n.map(k=>k/m):[1,0,0];G.push([...f(u,v),id,...n])}
 const w=nv+1;for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=G[i*w+j],b=G[i*w+j+1],c=G[(i+1)*w+j],d=G[(i+1)*w+j+1];A.push(...a,...c,...b,...b,...c,...d)}};
const mix=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2;
// body
surf(0,90,56,(u,v)=>{const s=u<.3?u/.3*.17:u<.6?.17+(u-.3)/.3*.5:.67+(u-.6)/.4*.33,x=.5-s;let r=.053,c=0;if(s<.13){const k=1-s/.13;r*=Math.pow(Math.max(0,1-Math.pow(k,2.1)),.62);c=-.0105*k*k}if(s>.66){const k=(s-.66)/.34;r*=1-.93*Math.pow(k,1.55);c=.037*Math.pow(k,1.5)}return[x,c+r*Math.cos(v*TAU),r*Math.sin(v*TAU)*.985]});
// wing and tail sections
const foil=(v,t)=>{const a=v*TAU,x=(1+Math.cos(a))/2,h=5*t*(.2969*Math.sqrt(x)-.126*x-.3516*x*x+.2843*x**3-.1036*x**4);return[x,(Math.sin(a)>=0?1:-1)*Math.abs(h)]};
for(const s of[1,-1]){
 surf(1,64,44,(u,v)=>{const q=u,z=.03+.45*Math.min(q,.955)+(q>.955?(q-.955)*.32:0),k=Math.max(0,(q-.90)/.10),ch=(q<.35?mix(.205,.115,q/.35):mix(.115,.042,(q-.35)/.65))*(1-.35*k*k),le=.150-.300*q-.03*k*k,[x,y]=foil(v,mix(.135,.09,q));return[le-x*ch,-.027+.034*q+.062*k*k+y*ch+.012*Math.sin(Math.PI*x)*ch,s*(z)]});
 for(const q of[.70,.77,.84,.90,.935]){const z=.03+.45*Math.min(q,.955),k=Math.max(0,(q-.90)/.10),ch=mix(.115,.042,(q-.35)/.65)*(1-.35*k*k),x0=.150-.300*q-.03*k*k-ch,y0=-.027+.034*q+.062*k*k;surf(1,2,8,(u,v)=>[x0+.002-u*.013,y0+.00045*Math.cos(v*TAU)-.001*u,s*(z+.00045*Math.sin(v*TAU))])}
 // engine, fan, spinner, pylon
 const ey=-.0665,ez=.152,pr=[[.158,.0265],[.163,.0285],[.160,.0312],[.145,.0338],[.115,.0350],[.075,.0325],[.045,.0262],[.02,.0205]];
 surf(2,42,36,(u,v)=>{const k=u*(pr.length-1),i=Math.min(pr.length-2,Math.floor(k)),f=k-i,g=q=>pr[Math.max(0,Math.min(pr.length-1,q))],cr=j=>{const a=g(i-1)[j],b=g(i)[j],c=g(i+1)[j],d=g(i+2)[j];return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)))};return[cr(0),ey+cr(1)*Math.cos(v*TAU),s*(ez+cr(1)*Math.sin(v*TAU))]});
 surf(3,6,36,(u,v)=>[.146+.012*Math.max(0,1-u*4.4),ey+.028*u*Math.cos(v*TAU),s*(ez+.028*u*Math.sin(v*TAU))]);
 surf(2,10,24,(u,v)=>[.03-.045*u,ey+.017*(1-u*.96)*Math.cos(v*TAU),s*(ez+.017*(1-u*.96)*Math.sin(v*TAU))]);
 surf(2,8,20,(u,v)=>{const[x,y]=foil(v,.08);return[mix(.122,.062,u)-x*.125,mix(ey+.028,-.023,u),s*(ez+y*.125)]});
 for(const q of[.20,.42,.60]){const z=.03+.45*q,ch=q<.35?mix(.205,.115,q/.35):mix(.115,.042,(q-.35)/.65),x0=.150-.300*q-ch*.62,y0=-.027+.034*q-(q<.3?.0125:.007);surf(1,16,12,(u,v)=>{const r=.0052*Math.pow(Math.sin(Math.PI*Math.min(.999,Math.max(.001,u))),.7);return[x0-u*ch*.62,y0+r*Math.cos(v*TAU)-.002*u,s*z+r*.62*Math.sin(v*TAU)]})}
 surf(5,24,28,(u,v)=>{const[x,y]=foil(v,.1),ch=mix(.098,.036,u);return[-.385-.092*u-x*ch,.026+.016*u+y*ch,s*(.008+.158*u)]})}
surf(4,28,32,(u,v)=>{const[x,y]=foil(v,.1),ch=mix(.158,.062,Math.pow(u,.85));return[-.318-.135*u-x*ch,.034+.158*u,y*ch]});
surf(4,10,20,(u,v)=>{const[x,y]=foil(v,.1);return[-.24-.085*u-x*.2*(1-u*.4),.036+.03*u,y*.07]});
return new Float32Array(A)}};
window.Jet=function(cv,opt={}){
const gl=cv.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true,powerPreference:'low-power'});if(!gl)return null;
const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const x=gl.createShader(t);gl.shaderSource(x,'#version 300 es\nprecision highp float;'+s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));gl.attachShader(p,x)}gl.bindAttribLocation(p,0,'p');gl.bindAttribLocation(p,1,'n');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i--;){const a=gl.getActiveUniform(p,i).name;u[a]=gl.getUniformLocation(p,a)}return{p,u}};
let S,P;try{
S=prog('in vec4 p;out vec2 q;void main(){q=p.xy;gl_Position=vec4(p.xy,.9999,1.);}',`in vec2 q;out vec4 o;uniform float T,asp,hz;uniform vec2 sn;
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fb(vec2 p,float d){float a=.5,s=0.,w=0.;for(int i=0;i<7;i++){float k=a*smoothstep(30.,8.,d*float(i)*.62);s+=k*ns(p);w+=k;p=mat2(1.6,1.2,-1.2,1.6)*p+7.;a*=.5;}return s/w;}
void main(){float y=q.y-hz;vec3 zen=vec3(.03,.12,.42),mid=vec3(.13,.40,.86),hor=vec3(.80,.90,1.);float u=max(0.,y);
 vec3 c=mix(hor,mix(mid,zen,smoothstep(.15,1.35,u)),1.-exp(-u*4.2));vec2 sp=(q-sn)*vec2(asp,1.);float sd=length(sp);c+=vec3(1.,.95,.82)*(.55*exp(-sd*3.2)+.5*exp(-sd*13.));
 if(y<.02){float d=.62/max(.02,.03-y);vec2 w=vec2(q.x*asp*d*.62,d)+T*vec2(.16,-.12);float n=fb(w*1.9,d),m=fb(w*1.9+vec2(.13,.11),d),k=smoothstep(.38,.56,n);
  vec3 sea=mix(vec3(.05,.21,.55),vec3(.16,.42,.82),smoothstep(0.,14.,d)),cl=mix(vec3(.52,.66,.90),vec3(1.),clamp(.62+(n-m)*4.2+(n-.5)*.7,0.,1.));
  vec3 g=mix(sea,cl,k);g=mix(g,hor,1.-exp(-max(0.,d-2.)*.085));c=mix(g,c,smoothstep(-.012,.012,y));}
 o=vec4(c,1.);}`);
P=prog(JetKit.vs,JetKit.fs)}catch(e){console.error(e);return null}
const A=JetKit.mesh(1);
const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,A,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,28,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,28,16);const N=A.length/7;
const qd=gl.createVertexArray();gl.bindVertexArray(qd);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,0,1,3,-1,0,1,-1,3,0,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
const nor=a=>{const l=Math.hypot(...a);return a.map(x=>x/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;let fine=1,slow=0,load=1,shake=0,b=.32,bv=0,sh=0,T=0,last=0,vis=false,raf=0;
function draw(){const W0=cv.clientWidth,H0=cv.clientHeight;if(!W0||!H0)return;const r=Math.min(devicePixelRatio||1,1.6)*fine,w=Math.round(W0*r),h=Math.round(H0*r);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
 gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);const asp=w/h,V=opt.view?opt.view(W0,H0):{x:0,y:0,s:1};
 if(opt.sky){gl.disable(gl.DEPTH_TEST);gl.useProgram(S.p);gl.uniform1f(S.u.T,T);gl.uniform1f(S.u.asp,asp);gl.uniform1f(S.u.hz,V.hz??-.05);gl.uniform2fv(S.u.sn,V.sun||[.78,(V.hz??-.05)+.62]);gl.bindVertexArray(qd);gl.drawArrays(gl.TRIANGLES,0,3)}
 gl.enable(gl.DEPTH_TEST);const el=.17,di=2.7,C=[di*Math.cos(el),di*Math.sin(el),0],Z=nor(C.map(x=>-x)),X=nor(cross(Z,[0,1,0])),Y=cross(X,Z),f=1/Math.tan(.21)*V.s,ne=.5,fa=8,a=(fa+ne)/(ne-fa),bb=2*fa*ne/(ne-fa),kx=f/asp;
 const m=(q)=>{const x=X[q],y=Y[q],z=Z[q];return[kx*x+V.x*z,f*y+V.y*z,-a*z,z]},t=[-dot(X,C),-dot(Y,C),-dot(Z,C)];
 const VP=[...m(0),...m(1),...m(2),kx*t[0]+V.x*t[2],f*t[1]+V.y*t[2],-a*t[2]+bb,t[2]];
 const s1=Math.sin(T*9.1)+.6*Math.sin(T*14.7+1)+.4*Math.sin(T*23.3+2),s2=Math.sin(T*7.3+2)+.5*Math.sin(T*12.9),s3=Math.sin(T*5.9+4)+.5*Math.sin(T*11.3+1);
 const yaw=opt.yaw??-.62,pit=.035+.006*Math.sin(T*.7)+sh*.012*s2,rol=.05+.012*Math.sin(T*.5)+sh*.03*s3,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pit),sp=Math.sin(pit),cr=Math.cos(rol),sr=Math.sin(rol);
 const F=[cy*cp,sp,-sy*cp],u0=[-cy*sp,cp,sy*sp],sd=[sy,0,cy],U=u0.map((x,i)=>x*cr+sd[i]*sr),G=sd.map((x,i)=>x*cr-u0[i]*sr),O=[0,.006*Math.sin(T*.9)+sh*.016*s1-.05*b,0];
 gl.useProgram(P.p);gl.uniformMatrix4fv(P.u.VP,false,VP);gl.uniformMatrix4fv(P.u.R,false,[...F,0,...U,0,...G,0,...O,1]);gl.uniform3fv(P.u.C,C);gl.uniform3fv(P.u.L,nor([.55,.8,.62]));gl.uniform1f(P.u.bend,b);gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,N)}
const BEND=g=>.12+.20*g;
function go(n){raf=0;const dt=n-last,d=Math.min(.033,dt/1000||.016);last=n;if(dt>30&&dt<400){if(++slow>10&&fine>.45){fine*=.8;slow=0}}else slow=Math.max(0,slow-1);T+=d;sh+=(shake-sh)*d*3;const w=Math.sin(T*8.3)+.5*Math.sin(T*13.1+1),to=BEND(shake?1+(load-1)*Math.max(-.7,w*.75):load);bv+=((to-b)*90-bv*(shake?7:5))*d;b+=bv*d;draw();const calm=!opt.sky&&!shake&&Math.abs(to-b)+Math.abs(bv)+sh<.002;if(vis&&!calm)raf=requestAnimationFrame(go)}
const wake=()=>{if(still||document.hidden){b=BEND(load);sh=0;draw();return}if(!raf&&vis){last=performance.now();raf=requestAnimationFrame(go)}};
new IntersectionObserver(e=>{vis=e[e.length-1].isIntersecting;if(vis)wake()}).observe(cv);new ResizeObserver(()=>{if(!raf)draw()}).observe(cv);document.addEventListener('visibilitychange',()=>{if(!document.hidden&&vis)wake()});cv.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(raf);cv.hidden=true});
return Object.assign((g,s=0)=>{load=g;shake=s;wake()},{snap(){draw();return cv}})};
