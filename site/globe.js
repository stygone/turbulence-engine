// A small WebGL2 globe for the turbulence pages, written for this site: Earth with day and night, rough air as
// layers of haze, a flight path with a plane, and pins. No library. Returns null when WebGL2 is not available.
window.Globe=function(cv,{land,airports,shift=()=>[0,0],fade=()=>[-2,-1],still=false,onframe,only=false,min=.16,max=5}){
const gl=cv.getContext('webgl2',{alpha:true,antialias:(devicePixelRatio||1)<1.6,premultipliedAlpha:true,powerPreference:'low-power'});if(!gl)return null;
const D=Math.PI/180,calm=still||matchMedia('(prefers-reduced-motion:reduce)').matches;
// vectors
const V=(a,b)=>{const p=a*D,l=b*D;return[Math.cos(p)*Math.sin(l),Math.sin(p),Math.cos(p)*Math.cos(l)]},add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),nor=a=>mul(a,1/(len(a)||1)),mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const north=t=>{const n=add([0,1,0],t,-t[1]);return len(n)<1e-4?[1,0,0]:nor(n)};
const slerp=(a,b,t)=>{const c=Math.min(1,Math.max(-1,dot(a,b))),w=Math.acos(c);if(w<1e-5)return b;const s=Math.sin(w);return s<1e-4?nor(mix(a,b,t)):add(mul(a,Math.sin((1-t)*w)/s),b,Math.sin(t*w)/s)};
// shaders
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,'#version 300 es\nprecision highp float;precision highp sampler3D;\n'+s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
const prog=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.bindAttribLocation(p,0,'p');gl.bindAttribLocation(p,1,'c');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i--;){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n)}return{p,u}};
let E,M;try{
E=prog(`in vec2 p;out vec2 q;void main(){q=p;gl_Position=vec4(p,0.,1.);}`,`in vec2 q;out vec4 o;
uniform vec3 C,X,Y,Z,S,P;uniform vec2 K,H,F;uniform float px,T,mx,haze,shadow,ch,ft;uniform sampler2D land,ga,gb;uniform sampler3D nz;
vec2 uv(vec3 n){return vec2(atan(n.x,n.z)*.159154943+.5,.5-asin(clamp(n.y,-1.,1.))*.318309886);}
vec2 hit(vec3 d,float r){float b=dot(C,d),c=dot(C,C)-r*r,h=b*b-c;if(h<0.)return vec2(-1.);h=sqrt(h);return vec2(-b-h,-b+h);}
vec4 air(vec3 w,float k,float fade){vec3 n=normalize(w);vec2 t=uv(n);float v=mix(textureLod(ga,t,0.).r,textureLod(gb,t,0.).r,mx);if(v<.17)return vec4(0.);
 float s=mix(texture(nz,n*5.+vec3(T*.006,0.,T*.004)).r*.6+texture(nz,n*17.-vec3(0.,T*.012,0.)).r*.4,texture(nz,n*21.+vec3(0.,k*.9,T*.01)).r*.6+texture(nz,n*67.+vec3(T*.02,k*2.,0.)).r*.4,ch);
 float e=v+(s-.5)*mix(.2,.62,ch)-abs(k-.45)*.2;float a=smoothstep(.27,.6,e)*fade;
 vec3 c=mix(vec3(.62,.84,1.),vec3(1.,.74,.16),smoothstep(.4,.5,v));c=mix(c,vec3(1.,.3,.18),smoothstep(.56,.68,v));
 return vec4(c,a*mix(.13,.34,smoothstep(.36,.6,v))*mix(1.,.62,ch));}
float field(vec3 w){vec2 t=uv(normalize(w));return mix(textureLod(ga,t,0.).r,textureLod(gb,t,0.).r,mx);}
void main(){if(q.x*.5+.5<F.x){o=vec4(0.);return;}vec3 d=normalize(X*(q.x-H.x)*K.x+Y*(q.y-H.y)*K.y+Z);vec2 g=hit(d,1.);vec3 col=vec3(0.);float al=0.;
 float b=-dot(C,d);vec3 near=C+d*max(b,0.);float m=length(near);
 if(g.x>0.){vec3 n=C+d*g.x;float lod=log2(max(1.,g.x*px*652./max(.12,-dot(n,d))));vec4 l=textureLod(land,uv(n),lod);
  float w=clamp(.5+.5*(l.r-.5)/max(.02,.22-lod*.01),0.,1.);float day=smoothstep(-.14,.22,dot(n,S));float up=max(0.,dot(n,S));
  vec3 sea=mix(vec3(.028,.07,.19),mix(vec3(.10,.33,.78),vec3(.17,.47,.93),up),day),gr=mix(vec3(.075,.14,.32),mix(vec3(.66,.77,.94),vec3(.93,.96,1.),up),day);
  col=mix(sea,gr,w);float coast=1.-abs(l.r-.5)*2.;col=mix(col,mix(vec3(.25,.42,.8),vec3(.45,.65,.97),day),coast*.45*step(lod,3.));
  col+=vec3(1.,.8,.45)*l.g*(1.-day)*1.5;vec3 r=reflect(d,n);col+=vec3(1.,.95,.85)*pow(max(0.,dot(r,S)),60.)*(1.-w)*.35*day;
  float rim=pow(1.-max(0.,-dot(n,d)),3.);col=mix(col,mix(vec3(.14,.3,.7),vec3(.62,.82,1.),day),rim*.75);
  float sd=length(n-P);col*=1.-shadow*.45*smoothstep(1.,.2,sd/(shadow*.05+1e-5));al=1.;}
 else{float day=smoothstep(-.3,.3,dot(normalize(near),S));float a=exp(-(m-1.)*26.)*.75*step(0.,b)*mix(.5,1.,day);col=mix(vec3(.25,.45,.95),vec3(.72,.88,1.),day)*a;al=a;}
 float top=0.;if(haze>0.){for(int i=0;i<3;i++){vec2 h=hit(d,1.006+haze*float(i)*.5);float t=h.x>0.?h.x:h.y;if(t>0.)top=max(top,field(C+d*t));}}
 if(top>.2){const int N=13;float jt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 c=vec3(0.);float a=0.;
  for(int i=N-1;i>=0;i--){float k=(float(i)+jt)/float(N);vec2 h=hit(d,1.006+haze*k);if(h.x>0.){vec3 w=C+d*h.x;vec4 s=air(w,k,smoothstep(.02,.3,-dot(normalize(w),d)));c+=(1.-a)*s.rgb*s.a;a+=(1.-a)*s.a;}else if(h.y>0.&&g.x<=0.&&dot(C,C)<(1.006+haze*k)*(1.006+haze*k)){vec4 s=air(C+d*h.y,k,.5);c+=(1.-a)*s.rgb*s.a;a+=(1.-a)*s.a;}if(a>.97)break;}
  col=col*(1.-a)+c;al=al*(1.-a)+a;}
 o=vec4(col,al)*smoothstep(F.x,F.y,q.x*.5+.5)*smoothstep(1.,1.-ft,q.y);}`);
M=prog(`in vec3 p;in vec4 c;out vec4 k;out vec3 w;uniform mat4 VP;uniform vec3 O,A,B,G;uniform float s,bend;
void main(){float z=abs(p.z);vec3 q=p;q.y+=bend*z*z*step(.06,z);w=O+(A*q.x+B*q.y+G*q.z)*s;k=c;gl_Position=VP*vec4(w,1.);}`,`in vec4 k;in vec3 w;out vec4 o;uniform vec3 C,S;uniform float lit,free,W;uniform vec2 F;
void main(){vec3 d=w-C;float L=length(d);d/=L;if(free<.5){float b=dot(C,d),h=b*b-dot(C,C)+.9992;if(h>0.&&-b-sqrt(h)>0.&&-b-sqrt(h)<L)discard;}
 vec3 c=k.rgb;if(lit>.5){vec3 n=normalize(cross(dFdx(w),dFdy(w)));float f=dot(n,S)*.5+.5;c*=mix(.5,1.08,f);}
 o=vec4(c*k.a,k.a)*smoothstep(F.x,F.y,gl_FragCoord.x/W);}`)}catch(e){console.error(e);return null}
// textures
const tex=(u,t=gl.TEXTURE_2D)=>{const x=gl.createTexture();gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(t,x);return x};
gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
{const n=32,b=new Uint8Array(n**3);let s=7;for(let i=0;i<b.length;i++){s=s*1103515245+12345&0x7fffffff;b[i]=s>>16&255}tex(3,gl.TEXTURE_3D);gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,n,n,n,0,gl.RED,gl.UNSIGNED_BYTE,b);for(const k of['WRAP_S','WRAP_T','WRAP_R'])gl.texParameteri(gl.TEXTURE_3D,gl['TEXTURE_'+k],gl.REPEAT);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)}
if(land){const w=Math.min(4096,gl.getParameter(gl.MAX_TEXTURE_SIZE)),h=w/2,o=document.createElement('canvas');o.width=w;o.height=h;const g=o.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,w,h);g.fillStyle='#f00';for(const s of[-360,0,360])for(const L of land){g.beginPath();for(let i=0;i<L.length;i+=2)g.lineTo((L[i]+s+180)/360*w,(90-L[i+1])/180*h);g.fill()}
 g.globalCompositeOperation='lighter';for(const a of airports||[]){const x=(a[5]+180)/360*w,y=(90-a[4])/180*h,r=(a[6]?9:4)*w/4096,q=1/Math.max(.2,Math.cos(a[4]*D));g.save();g.translate(x,y);g.scale(q,1);const f=g.createRadialGradient(0,0,0,0,0,r);f.addColorStop(0,a[6]?'rgba(0,255,0,.9)':'rgba(0,255,0,.45)');f.addColorStop(.3,'rgba(0,255,0,.28)');f.addColorStop(1,'rgba(0,255,0,0)');g.fillStyle=f;g.fillRect(-r,-r,2*r,2*r);g.restore()}
 tex(0);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,o);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)}
// forecast grids: value(lat,lon) at whole degrees, smoothed to a finer texture
const GT=new Map();function gridTex(key,value){if(GT.has(key))return GT.get(key);const w=360,h=181,a=new Float32Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++)a[j*w+i]=value(90-j,i-180);
 const W=1080,H=542,t=new Float32Array(W*h),o=new Uint8Array(W*H),B=f=>[(1-f)**3/6,(3*f**3-6*f*f+4)/6,(-3*f**3+3*f*f+3*f+1)/6,f**3/6];
 for(let i=0;i<W;i++){const x=(i+.5)/W*360,k=Math.floor(x),b=B(x-k);for(let j=0;j<h;j++)t[j*W+i]=b[0]*a[j*w+(k+359)%360]+b[1]*a[j*w+k%360]+b[2]*a[j*w+(k+1)%360]+b[3]*a[j*w+(k+2)%360]}
 for(let j=0;j<H;j++){const y=(j+.5)/H*180,k=Math.floor(y),b=B(y-k),r=q=>Math.max(0,Math.min(180,k+q))*W;for(let i=0;i<W;i++)o[j*W+i]=255*Math.max(0,Math.min(1,b[0]*t[r(-1)+i]+b[1]*t[r(0)+i]+b[2]*t[r(1)+i]+b[3]*t[r(2)+i]))}
 const x=tex(1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,W,H,0,gl.RED,gl.UNSIGNED_BYTE,o);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 if(GT.size>10){const f=GT.keys().next().value;if(GT.get(f)!==ga&&GT.get(f)!==gb){gl.deleteTexture(GT.get(f));GT.delete(f)}}GT.set(key,x);return x}
let ga=null,gb=null,mx=0;
// meshes: 7 floats a vertex (place, colour)
const mesh=()=>{const v=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);gl.vertexAttribPointer(1,4,gl.FLOAT,false,28,12);return{v,b,n:0,set(a){gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);this.n=a.length/7}}};
const quad=mesh();quad.set([-1,-1,0,0,0,0,0,3,-1,0,0,0,0,0,-1,3,0,0,0,0,0]);
const tube=mesh(),thin=mesh(),wall=mesh(),pinM=mesh(),plane=mesh();
{const a=[],W=[.97,.98,1,1],BL=[.16,.4,.86,1],GR=[.72,.79,.9,1],t=(p,q,r,c)=>a.push(...p,...c,...q,...c,...r,...c),f4=(p,q,r,s,c)=>{t(p,q,r,c);t(p,r,s,c)};
 // body: rings from nose to tail
 const R=[[.5,.002,0],[.485,.022,-.004],[.45,.041,-.002],[.39,.052,0],[.2,.054,0],[-.18,.054,0],[-.34,.042,.01],[-.45,.022,.024],[-.5,.006,.03]],n=14;for(let i=0;i<R.length-1;i++)for(let k=0;k<n;k++){const P=(r,q)=>{const g=q/n*6.2832;return[r[0],r[2]+r[1]*Math.cos(g),r[1]*Math.sin(g)]};f4(P(R[i],k),P(R[i+1],k),P(R[i+1],k+1),P(R[i],k+1),i===0&&k<14?W:(i===1&&(k<2||k>11)?[.1,.17,.32,1]:W))}
 const slab=(P,th,c)=>{const u=P.map(p=>[p[0],p[1]+th,p[2]]),l=P.map(p=>[p[0],p[1]-th,p[2]]);f4(...u,c);f4(...l,c);for(let i=0;i<4;i++){const j=(i+1)%4;f4(u[i],u[j],l[j],l[i],c)}};
 for(const s of[1,-1]){for(let i=0;i<8;i++){const L=q=>[.13-.27*q,-.018+.028*q,s*(.04+.46*q)],K=q=>[-.075-.115*q-(q<.35?(.35-q)*.12:0),-.018+.028*q,s*(.04+.46*q)],p=i/8,q=(i+1)/8;slab([L(p),L(q),K(q),K(p)],.006*(1-p*.7),i>6?BL:GR)}
  // the raised wing tip, engine and tailplane
  f4([-.14,.01,s*.5],[-.19,.01,s*.5],[-.225,.055,s*.515],[-.2,.055,s*.515],BL);
  const ex=.095,ey=-.052,ez=s*.17;for(let k=0;k<10;k++){const g=k/10*6.2832,h=(k+1)/10*6.2832,r=.026,P=(x,q,z)=>[x,ey+z*Math.cos(q),ez+z*Math.sin(q)];f4(P(ex,g,r),P(ex-.1,g,r*.7),P(ex-.1,h,r*.7),P(ex,h,r),W);t([ex-.004,ey,ez],P(ex,g,r),P(ex,h,r),[.1,.16,.3,1])}
  slab([[-.395,.03,s*.012],[-.475,.04,s*.17],[-.515,.04,s*.17],[-.49,.03,s*.012]],.003,GR)}
 for(const s of[.004,-.004])f4([-.33,.045,s],[-.455,.19,s],[-.51,.19,s],[-.485,.035,s],BL);
 plane.set(a)}
// view: a point on the ground, distance, tilt from straight down, turn from north
let view={t:V(50,-30),d:1.6,tilt:.5,turn:0,lift:0},goal=null,drag={x:0,y:0},free=false;
const RGB=[[.95,.97,1],[.56,.82,1],[1,.76,.18],[1,.34,.22]];let route=null,fly=0,chase=0,chaseGoal=0,pins=[],sun=[.4,.3,.85],hazeOn=1,cam=null,dirty=true,vis=true;
const rise=m=>{const t=Math.max(0,Math.min(1,m/25,(route.min-m)/25));return t*t*(3-2*t)};
const at=m=>{const P=route.p;let i=0,j=P.length-1;while(j-i>1){const k=i+j>>1;P[k].m<=m?i=k:j=k}const a=P[i],b=P[j],f=Math.max(0,Math.min(1,(m-a.m)/((b.m-a.m)||1)));return{v:slerp(a.v,b.v,f),c:f<.5?a.c:b.c}};
const AMP=[0,.25,.75,1.4];
function setRoute(F){if(!F){route=null;return}route={min:F.min,p:F.pts.map(p=>({m:p.m,c:p.c,v:V(p.lat,p.lon)}))};const A=route.p[0].v,B=route.p[route.p.length-1].v,an=Math.acos(Math.max(-1,Math.min(1,dot(A,B))));route.an=an;route.h=Math.max(.012,Math.min(.075,an*.07));
 for(const Q of[1,0]){const N=Q?700:1800,a=[],w=[],r=Math.max(.0011,Math.min(.0055,an*.0052))*(Q?1:.16),pos=[];let am=0;for(let i=0;i<=N;i++){const m=i/N*F.min,q=at(m),c=Math.max(0,q.c);am+=(AMP[c]-am)*.15;const x=i/N*Math.max(1,an)*(Q?170:900),wob=am*r*1.5*(Math.sin(x)+.6*Math.sin(x*1.7+1.3));pos.push({u:q.v,p:mul(q.v,1.002+route.h*rise(m)+wob),c:q.c})}
 let last=null,lw=null;const n=7;for(let i=0;i<=N;i++){const f=nor(add(pos[Math.min(N,i+1)].p,pos[Math.max(0,i-1)].p,-1)),s=nor(cross(f,pos[i].u)),u=cross(s,f),k=RGB[Math.max(0,pos[i].c)],al=1,ring=[];for(let j=0;j<n;j++){const g=j/n*6.2832,b=pos[i].c<0?.65:1;ring.push([...add(add(pos[i].p,s,Math.cos(g)*r*b),u,Math.sin(g)*r*b),...k,al])}
  if(last&&!(pos[i].c<0&&i%6>3))for(let j=0;j<n;j++){const h=(j+1)%n;a.push(...last[j],...ring[j],...ring[h],...last[j],...ring[h],...last[h])}last=ring;
  const c=pos[i].c,q=c>=2?.5:c===1?.2:.1,top=[...pos[i].p,...k.map(x=>x),q],bot=[...mul(pos[i].u,1.001),...k,q*.12];if(lw)w.push(...lw[0],...lw[1],...bot,...lw[0],...bot,...top);lw=[top,bot]}
 if(Q){tube.set(a);wall.set(w)}else thin.set(a)}}
function setPins(P){pins=P;const a=[];for(const p of P){const u=V(p.lat,p.lon),n=north(u),e=cross(n,u),k=p.k||RGB[p.c],r=p.r||.004,t=mul(u,1+p.h),T=1.001;for(const d of[n,e]){const o=mul(d,r*.22);for(const s of[1])a.push(...add(mul(u,T),o,-1),...k,.35,...add(mul(u,T),o),...k,.35,...add(t,o),...k,.9,...add(mul(u,T),o,-1),...k,.35,...add(t,o),...k,.9,...add(t,o,-1),...k,.9)}
  const X=[add(t,n,r),add(t,e,r),add(t,n,-r),add(t,e,-r)],up=add(t,u,r),dn=add(t,u,-r);for(let i=0;i<4;i++){const j=(i+1)%4;for(const z of[up,dn])a.push(...X[i],...k,1,...X[j],...k,1,...z,...k,1)}}pinM.set(a);dirty=true}
// where the camera is
function camera(){const s=shift(),t=view.t;let n=north(t);const e=cross(n,t);/* west-pointing */const tn=view.turn+drag.x*0;n=nor(add(mul(n,Math.cos(tn)),e,-Math.sin(tn)));const L=mul(t,1-view.lift),c=add(add(L,t,view.d*Math.cos(view.tilt)),n,-view.d*Math.sin(view.tilt));let C=c,Z=nor(add(L,c,-1)),U=nor(add(mul(n,Math.cos(view.tilt)),t,Math.sin(view.tilt)));
 if(chase>0&&route){const q=at(fly),a=at(Math.min(route.min,fly+.5)).v,z=at(Math.max(0,fly-.5)).v,f=nor(add(a,z,-1)),h=1.002+route.h*rise(fly),P=mul(q.v,h),k=route.h*2.6+.02,c2=add(add(P,f,-k*1.5),q.v,k*.8),l=add(add(P,f,k*.9),q.v,-k*.18),e2=chase*chase*(3-2*chase);const side=cross(f,q.v);C=mix(c,add(c2,side,k*.25),e2);const zz=nor(add(l,add(c2,side,k*.25),-1));Z=nor(mix(Z,zz,e2));U=nor(mix(U,q.v,e2))}
 const X=nor(cross(Z,U));U=cross(X,Z);const w=cv.width,h=cv.height,f=Math.tan((32+chase*16)*D/2),asp=w/h,ky=asp<1?f/asp:f,kx=ky*asp,H=[s[0]*(1-chase*.0),s[1]];
 const ne=.004,fa=12,A=(fa+ne)/(ne-fa),Bz=2*fa*ne/(ne-fa),r=(v,k)=>v.map(x=>x/k),x=r(X,kx),y=r(U,ky);
 // clip = [x.w + Hx*z, y.w + Hy*z, depth, z] with z along the view
 const o=v=>-dot(v,C),z=Z,m=[x[0]+H[0]*z[0],y[0]+H[1]*z[0],-A*z[0],z[0],x[1]+H[0]*z[1],y[1]+H[1]*z[1],-A*z[1],z[1],x[2]+H[0]*z[2],y[2]+H[1]*z[2],-A*z[2],z[2],o(x)+H[0]*o(z),o(y)+H[1]*o(z),-A*o(z)+Bz,o(z)];
 cam={C,X,Y:U,Z,K:[kx,ky],H,m,px:2*ky/h}}
function project(v){const m=cam.m,w=m[3]*v[0]+m[7]*v[1]+m[11]*v[2]+m[15];if(w<=0)return null;const d=add(v,cam.C,-1),L=len(d),u=mul(d,1/L),b=dot(cam.C,u),h=b*b-dot(cam.C,cam.C)+.998;if(h>0&&-b-Math.sqrt(h)>0&&-b-Math.sqrt(h)<L)return null;return[(m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12]+0)/w*.5*cv.clientWidth+cv.clientWidth/2,cv.clientHeight/2-(m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13])/w*.5*cv.clientHeight]}
let scale=Math.min(devicePixelRatio||1,1.75),slow=0,last=0,raf=0,t0=performance.now();
function size(){const w=Math.max(2,Math.round(cv.clientWidth*scale)),h=Math.max(2,Math.round(cv.clientHeight*scale));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}}
function draw(now){size();camera();const T=calm?3:(now-t0)/1000,c=cam;gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
 let q=null,P=[0,0,0],ps=0;if(route){q=at(fly);ps=Math.max(.028,Math.min(.12,route.an*.125))*(1-chase)+chase*(route.h*1.15+.012);P=mul(q.v,1.002+route.h*rise(fly)+ps*.05)}
 gl.useProgram(E.p);let u=E.u;for(const k of'CXYZ')gl.uniform3fv(u[k],c[k]);gl.uniform3fv(u.S,sun);gl.uniform3fv(u.P,q?q.v:[9,9,9]);gl.uniform1f(u.shadow,q?ps*9:0);gl.uniform2fv(u.K,c.K);gl.uniform2fv(u.H,c.H);gl.uniform1f(u.px,c.px);gl.uniform1f(u.T,T);const fd=fade();gl.uniform2fv(u.F,fd);gl.uniform1f(u.ft,fd[2]||1e-4);gl.uniform1f(u.ch,chase);gl.uniform1f(u.mx,mx);gl.uniform1f(u.haze,ga&&hazeOn?(route?route.h*1.25+.004:.04):0);
 for(const[n,i]of[['land',0],['ga',1],['gb',2],['nz',3]])gl.uniform1i(u[n],i);if(ga){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,ga);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,gb||ga)}
 gl.bindVertexArray(quad.v);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.enable(gl.DEPTH_TEST);gl.useProgram(M.p);u=M.u;gl.uniformMatrix4fv(u.VP,false,c.m);gl.uniform3fv(u.C,c.C);gl.uniform3fv(u.S,nor(add(mul(c.Y,1),c.Z,-.5)));gl.uniform1f(u.free,0);gl.uniform2fv(u.F,fd);gl.uniform1f(u.W,cv.width);const base=()=>{gl.uniform3f(u.O,0,0,0);gl.uniform3f(u.A,1,0,0);gl.uniform3f(u.B,0,1,0);gl.uniform3f(u.G,0,0,1);gl.uniform1f(u.s,1);gl.uniform1f(u.bend,0)};base();
 if(route){gl.uniform1f(u.lit,0);if(chase<.3){gl.depthMask(false);gl.bindVertexArray(wall.v);gl.drawArrays(gl.TRIANGLES,0,wall.n);gl.depthMask(true)}gl.uniform1f(u.lit,1);const tb=chase>.45?thin:tube;gl.bindVertexArray(tb.v);gl.drawArrays(gl.TRIANGLES,0,tb.n);
  const a=at(Math.min(route.min,fly+.6)),b=at(Math.max(0,fly-.6)),pa=mul(a.v,1.002+route.h*rise(Math.min(route.min,fly+.6))),pb=mul(b.v,1.002+route.h*rise(Math.max(0,fly-.6)));let f=nor(add(pa,pb,-1));const sd=nor(cross(f,q.v));let up=cross(sd,f);const k=calm?0:[0,.35,1,2][Math.max(0,q.c)]*(chase>.5?1:.7),j=(x,y)=>k*(Math.sin(T*x)+Math.sin(T*y+1.7));const ro=j(5.1,7.7)*.075,pi=j(6.3,9.1)*.03,bo=j(7.9,11.3)*.02*ps;up=nor(add(up,sd,ro));f=nor(add(f,up,pi));const sd2=nor(cross(f,up));up=cross(sd2,f);
  gl.uniform3fv(u.O,add(P,q.v,bo));gl.uniform3fv(u.A,f);gl.uniform3fv(u.B,up);gl.uniform3fv(u.G,sd2);gl.uniform1f(u.s,ps);gl.uniform1f(u.bend,.14+j(8.7,12.1)*.07);gl.bindVertexArray(plane.v);gl.drawArrays(gl.TRIANGLES,0,plane.n)}
 if(pins.length){base();gl.uniform1f(u.lit,0);gl.bindVertexArray(pinM.v);gl.drawArrays(gl.TRIANGLES,0,pinM.n)}onframe&&onframe(project)}
// frames: only while the globe can be seen; without motion only after a change
function tick(now){raf=0;if(only||!vis||document.hidden)return;const dt=now-last;let busy=false;
 if(goal){const k=calm?1:1-Math.exp(-Math.min(60,dt)/230);view.t=slerp(view.t,goal.t,k);for(const q of['d','tilt','turn','lift'])view[q]+=(goal[q]-view[q])*k;busy=true;if(dot(view.t,goal.t)>.9999999&&Math.abs(view.d-goal.d)<.0005&&Math.abs(view.turn-goal.turn)<.001)goal=null}
 if(chase!==chaseGoal){const s=calm?1:Math.min(60,dt)/1300;chase=chaseGoal>chase?Math.min(chaseGoal,chase+s):Math.max(chaseGoal,chase-s);busy=true}
 if(calm?dirty||busy:dt>22||busy||dirty){dirty=false;const a=performance.now();draw(now);last=now;if(dt<400&&dt>46){if(++slow>14&&scale>.7){scale*=.78;slow=0}}else slow=Math.max(0,slow-1)}
 if(!calm||busy||dirty)raf=requestAnimationFrame(tick)}
const wake=()=>{dirty=true;if(!raf)raf=requestAnimationFrame(tick)};
new IntersectionObserver(e=>{vis=e[0].isIntersecting;if(vis)wake()},{rootMargin:'60px'}).observe(cv);document.addEventListener('visibilitychange',wake);new ResizeObserver(wake).observe(cv);
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();cv.dispatchEvent(new Event('globe-lost'))});
// turning by hand
{let p=null,moved=0;const mv=e=>{if(!p)return;const x=e.clientX-p[0],y=e.clientY-p[1];moved+=Math.abs(x)+Math.abs(y);p=[e.clientX,e.clientY];if(chaseGoal)return;goal=null;const k=view.d*cam.K[1]*2/cv.clientHeight*1.05,n0=north(view.t),e0=cross(n0,view.t),n=add(mul(n0,Math.cos(view.turn)),e0,-Math.sin(view.turn)),r=cross(n,view.t);let t=nor(add(add(view.t,r,-x*k),n,y*k));if(Math.abs(t[1])<.985)view.t=t;wake()};
 cv.addEventListener('pointerdown',e=>{p=[e.clientX,e.clientY];moved=0;cv.setPointerCapture?.(e.pointerId)});cv.addEventListener('pointermove',mv);const up=e=>{if(p&&moved<7&&e.type==='pointerup'){const r=cv.getBoundingClientRect();api.onpick?.(e.clientX-r.left,e.clientY-r.top)}p=null};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 cv.tabIndex=0;cv.addEventListener('keydown',e=>{const k={ArrowLeft:[1,0],ArrowRight:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(k){e.preventDefault();p=[0,0];moved=0;mv({clientX:k[0]*50,clientY:k[1]*50});p=null}else if(e.key==='+'||e.key==='=')api.zoom(.75);else if(e.key==='-')api.zoom(1.33)})}
const api={wake,project,V,
 grids(ka,va,kb,vb,f){ga=gridTex(ka,va);gb=vb?gridTex(kb,vb):ga;mx=f||0;wake()},
 sun(t){const d=new Date(t),n=(t-Date.UTC(d.getUTCFullYear(),0,0))/864e5,g=2*Math.PI*(n-81)/365,dec=23.44*Math.sin(g),eq=9.87*Math.sin(2*g)-7.53*Math.cos(g)-1.5*Math.sin(g),h=(t%864e5)/36e5;sun=V(dec,-15*(h-12)-eq/4);wake()},
 route(F){setRoute(F);wake()},pins:P=>{setPins(P);wake()},
 fly(m){fly=m;wake()},chase(on){chaseGoal=on?1:0;wake()},get chasing(){return chaseGoal>0},
 look(lat,lon,d,tilt=.45,turn=0,lift=0,jump){goal={t:V(lat,lon),d,tilt,turn,lift};if(jump){view={...goal};goal=null}wake()},
 // the whole route, turned so that it runs across the view
 frame(jump){if(!route)return;const A=route.p[0].v,B=route.p[route.p.length-1].v,m=at(route.min/2).v,f=nor(add(B,A,-1)),n=north(m),e=cross(m,n);/* e points west */let a=Math.atan2(dot(f,n),-dot(f,e));if(a>Math.PI/2)a-=Math.PI;if(a<-Math.PI/2)a+=Math.PI;const a0=a;a=Math.max(-.9,Math.min(.9,a));const wide=cv.clientWidth/cv.clientHeight,room=api.room||.8,c=2*Math.sin(route.an/2),q=Math.abs(a0-a),fit=Math.max(Math.cos(q)/Math.min(1.25,wide<1?1:wide*room),Math.sin(q)/(wide<1?.8*Math.min(1,1/wide):.5)),d=Math.max(.3,c/2/Math.tan(16*D)*fit*1.3+c*.15);goal={t:m,d:Math.min(4.6,d),tilt:Math.max(.12,.72-route.an*.32),turn:-a,lift:(1-Math.cos(route.an/2))*.7};if(jump){view={...goal};goal=null}wake()},
 zoom(k){const g=goal||{...view};goal={...g,d:Math.max(min,Math.min(max,g.d*k))};wake()},get view(){return view},
 pick(x,y,r=22){let b=null,m=r;for(const p of pins){const q=project(mul(V(p.lat,p.lon),1+p.h));if(q){const d=Math.hypot(q[0]-x,q[1]-y);if(d<m){m=d;b=p}}}return b},
 place(x,y){const u=(x/cv.clientWidth*2-1-cam.H[0])*cam.K[0],v=(1-y/cv.clientHeight*2-cam.H[1])*cam.K[1],d=nor(add(add(mul(cam.X,u),cam.Y,v),cam.Z)),b=dot(cam.C,d),h=b*b-dot(cam.C,cam.C)+1;if(h<0)return null;const n=add(cam.C,d,-b-Math.sqrt(h));return[Math.asin(n[1])/D,Math.atan2(n[0],n[2])/D]},
 // the plane alone, seen from the front, with bending wings
 model(bend,turn,pitch=.12){size();const w=cv.width,h=cv.height;gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);const f=.122,ky=w/h>1.9?f:f*1.9/(w/h),kx=ky*w/h,ne=.1,fa=9,A=(fa+ne)/(ne-fa),B=2*fa*ne/(ne-fa),C=[2.55*Math.cos(pitch),2.55*Math.sin(pitch),0],Z=nor(mul(C,-1)),X=nor(cross(Z,[0,1,0])),Y=cross(X,Z),o=v=>-dot(v,C),x=mul(X,1/kx),y=mul(Y,1/ky);gl.useProgram(M.p);const u=M.u;gl.uniformMatrix4fv(u.VP,false,[x[0],y[0],-A*Z[0],Z[0],x[1],y[1],-A*Z[1],Z[1],x[2],y[2],-A*Z[2],Z[2],o(x),o(y),-A*o(Z)+B,o(Z)]);
  gl.uniform3fv(u.C,C);gl.uniform3fv(u.S,nor([.5,1,.35]));gl.uniform1f(u.free,1);gl.uniform2f(u.F,-2,-1);gl.uniform1f(u.W,w);gl.uniform1f(u.lit,1);gl.uniform3f(u.O,0,-.05-bend*.05,0);gl.uniform3f(u.A,Math.cos(turn),0,Math.sin(turn));gl.uniform3f(u.B,0,1,0);gl.uniform3f(u.G,-Math.sin(turn),0,Math.cos(turn));gl.uniform1f(u.s,1);gl.uniform1f(u.bend,bend);gl.disable(gl.BLEND);gl.bindVertexArray(plane.v);gl.drawArrays(gl.TRIANGLES,0,plane.n)}};
return api};

// the plane whose wings bend with the load: Jet(canvas) gives a function that takes the load in g
window.Jet=function(cv){const G=Globe(cv,{only:true});if(!G)return null;let b=.16,to=.16,v=0,r=0,l=0;const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,go=n=>{const d=Math.min(.03,(n-l)/1000);l=n;v+=((to-b)*140-v*7)*d;b+=v*d;G.model(b,-.5);r=Math.abs(to-b)+Math.abs(v)>.0015?requestAnimationFrame(go):0};new ResizeObserver(()=>G.model(b,-.5)).observe(cv);
return g=>{to=g*.16;if(calm){b=to;G.model(b,-.5);return}if(!r){l=performance.now();r=requestAnimationFrame(go)}}};
