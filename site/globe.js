// A small WebGL2 globe for the turbulence pages, written for this site: Earth with day and night, rough air as
// layers of haze, a flight path with a plane, and pins. No library. Returns null when WebGL2 is not available.
window.Globe=function(cv,{land,airports,shift=()=>[0,0],fade=()=>[-2,-1],win=null,still=false,onframe,only=false,pics='',min=.16,max=5}){
const gl=cv.getContext('webgl2',{alpha:true,antialias:(devicePixelRatio||1)<1.6,premultipliedAlpha:true,powerPreference:'low-power'});if(!gl)return null;
const D=Math.PI/180,calm=still||matchMedia('(prefers-reduced-motion:reduce)').matches;
// vectors
const V=(a,b)=>{const p=a*D,l=b*D;return[Math.cos(p)*Math.sin(l),Math.sin(p),Math.cos(p)*Math.cos(l)]},add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),nor=a=>mul(a,1/(len(a)||1)),mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const north=t=>{const n=add([0,1,0],t,-t[1]);return len(n)<1e-4?[1,0,0]:nor(n)};
const slerp=(a,b,t)=>{const c=Math.min(1,Math.max(-1,dot(a,b))),w=Math.acos(c);if(w<1e-5)return b;const s=Math.sin(w);return s<1e-4?nor(mix(a,b,t)):add(mul(a,Math.sin((1-t)*w)/s),b,Math.sin(t*w)/s)};
// shaders
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,'#version 300 es\nprecision highp float;precision highp sampler3D;\n'+s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
const prog=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.bindAttribLocation(p,0,'p');gl.bindAttribLocation(p,1,'c');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i--;){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n)}return{p,u}};
let E,M,W;try{
E=prog(`in vec2 p;out vec2 q;void main(){q=p;gl_Position=vec4(p,0.,1.);}`,`in vec2 q;out vec4 o;
uniform vec3 C,X,Y,Z,S,P;uniform vec2 K,H,F;uniform float px,T,mx,haze,shadow,ch,ft;uniform sampler2D land,ga,gb,ca,cb,dt,sa,sb;uniform float cl,dl,dw,sl;uniform sampler3D nz;
vec2 uv(vec3 n){return vec2(atan(n.x,n.z)*.159154943+.5,.5-asin(clamp(n.y,-1.,1.))*.318309886);}
vec2 hit(vec3 d,float r){float b=dot(C,d),c=dot(C,C)-r*r,h=b*b-c;if(h<0.)return vec2(-1.);h=sqrt(h);return vec2(-b-h,-b+h);}
vec4 air(vec3 w,float k,float fade){vec3 n=normalize(w);vec2 t=uv(n);float v=mix(textureLod(ga,t,0.).r,textureLod(gb,t,0.).r,mx);if(v<.17)return vec4(0.);
 float s=mix(texture(nz,n*5.+vec3(T*.006,0.,T*.004)).r*.6+texture(nz,n*17.-vec3(0.,T*.012,0.)).r*.4,texture(nz,n*21.+vec3(0.,k*.9,T*.01)).r*.6+texture(nz,n*67.+vec3(T*.02,k*2.,0.)).r*.4,ch);
 float e=v+(s-.5)*mix(.2,.62,ch)-abs(k-.45)*.2;float a=smoothstep(.27,.6,e)*fade;
 vec3 c=mix(vec3(.62,.84,1.),vec3(1.,.74,.16),smoothstep(.4,.5,v));c=mix(c,vec3(1.,.3,.18),smoothstep(.56,.68,v));
 return vec4(c,a*mix(.13,.34,smoothstep(.36,.6,v))*mix(1.,.62,ch));}
float cloud(vec3 q,float far){vec2 t=uv(q);float cv=mix(textureLod(ca,t,0.).r,textureLod(cb,t,0.).r,mx);if(cv<.05)return 0.;vec3 w=q+(vec3(texture(nz,q*.55).r,texture(nz,q*.55+.37).r,texture(nz,q*.55+.71).r)-.5)*.05;w+=(vec3(texture(nz,w*2.1+.2).r,texture(nz,w*2.1+.57).r,texture(nz,w*2.1+.91).r)-.5)*.016;
 float z=texture(nz,w*1.3).r*.34+texture(nz,w*2.9+.3).r*.25+texture(nz,w*6.3+.6).r*.18+mix(texture(nz,w*13.7).r,.5,far*.35)*.12+mix(texture(nz,w*29.+.4).r,.5,far*.8)*.07+mix(texture(nz,w*61.).r,.5,far)*.04;return smoothstep(.40,1.02,cv*.84+(z-.5)*1.25);}
float cloudS(vec3 q){vec2 t=uv(q);float cv=mix(textureLod(ca,t,0.).r,textureLod(cb,t,0.).r,mx);if(cv<.05)return 0.;float z=texture(nz,q*1.3).r*.44+texture(nz,q*2.9+.3).r*.33+texture(nz,q*6.3+.6).r*.23;return smoothstep(.40,1.02,cv*.84+(z-.5)*1.25);}
float field(vec3 w){vec2 t=uv(normalize(w));return mix(textureLod(ga,t,0.).r,textureLod(gb,t,0.).r,mx);}
void main(){if(q.x*.5+.5<F.x){o=vec4(0.);return;}vec3 d=normalize(X*(q.x-H.x)*K.x+Y*(q.y-H.y)*K.y+Z);vec2 g=hit(d,1.);vec3 col=vec3(0.);float al=0.;
 float b=-dot(C,d);vec3 near=C+d*max(b,0.);float m=length(near);
 if(g.x>0.){vec3 n=C+d*g.x;float lod=log2(max(1.,g.x*px*652./max(.12,-dot(n,d))));vec4 l=textureLod(land,uv(n),lod);
  float w=clamp(.5+.5*(l.r-.5)/max(.02,.22-lod*.01),0.,1.);float day=smoothstep(-.14,.22,dot(n,S));float up=max(0.,dot(n,S));
  vec3 sea=mix(vec3(.028,.07,.19),mix(vec3(.10,.33,.78),vec3(.17,.47,.93),up),day),gr=mix(vec3(.075,.14,.32),mix(vec3(.66,.77,.94),vec3(.93,.96,1.),up),day);
 
  vec3 mb=pow(textureLod(dt,uv(n),lod+dw).rgb,vec3(.70))*1.30;float lm=dot(mb,vec3(.3,.55,.15));vec3 gd=mix(vec3(lm),mb,.86)*vec3(.98,1.,1.05),sd0=mix(mb,mix(vec3(.05,.24,.66),vec3(.11,.38,.86),up),.42)*(.82+.3*up);
  gr=mix(gr,mix(gd*vec3(.10,.15,.30)+vec3(.012,.022,.06),gd*(.55+.62*up),day),dl);sea=mix(sea,mix(sd0*vec3(.10,.15,.30)+vec3(.006,.018,.06),sd0,day),dl);
  col=mix(sea,gr,w);float coast=1.-abs(l.r-.5)*2.;col=mix(col,mix(vec3(.25,.42,.8),vec3(.45,.65,.97),day),coast*mix(.45,.16,dl)*step(lod,3.));
  float ff=clamp(px*g.x*420.,0.,1.),nd=max(.05,-dot(n,d));if(cl>0.){float cs=day>.01?cloudS(normalize(n+S*.012/max(.25,dot(n,S)))):0.;col*=1.-cs*.42*cl*day;}
  col+=vec3(1.,.76,.40)*pow(l.g,1.15)*(1.-day)*2.1;vec3 r=reflect(d,n);float sp=max(0.,dot(r,S));col+=vec3(1.,.93,.80)*(pow(sp,90.)*.45+pow(sp,14.)*.10)*(1.-w)*day;
  float tw=exp(-pow((dot(n,S)-.03)/.10,2.));col+=vec3(.55,.20,.05)*tw*.20*dl;
  float rim=pow(1.-max(0.,-dot(n,d)),3.);col=mix(col,mix(vec3(.10,.26,.66),vec3(.55,.79,1.),day),rim*.78);
  float sd=length(n-P);col*=1.-shadow*.45*smoothstep(1.,.2,sd/(shadow*.05+1e-5));al=1.;
  if(cl>0.){vec2 h=hit(d,1.0035);vec3 q3=normalize(C+d*h.x);float k=cloud(q3,ff);if(k>.004){float k2=k+cloudS(normalize(q3+S*.012))-cloudS(q3),dy=smoothstep(-.12,.25,dot(q3,S)),li=clamp(.86+(k-k2)*.85,.55,1.08),tq=exp(-pow((dot(q3,S)-.04)/.11,2.));vec3 cc=mix(vec3(.10,.14,.28),vec3(1.),dy)*li;cc=mix(cc,vec3(1.,.66,.42)*li,tq*.45);col=mix(col,cc,min(1.,k*1.25)*cl*1.25*smoothstep(0.,.35,-dot(q3,d)));}}
  if(sl>0.){vec2 h=hit(d,1.004);vec3 q3=normalize(C+d*h.x);vec2 t=uv(q3);float sv=mix(textureLod(sa,t,0.).r,textureLod(sb,t,0.).r,mx);if(sv>.1){float z=texture(nz,q3*3.1+.2).r*.45+texture(nz,q3*8.3).r*.33+texture(nz,q3*21.).r*.22,k=smoothstep(.17,.42,sv+(z-.5)*.34),core=smoothstep(.34,.62,sv+(z-.5)*.4);
   vec3 gq=q3*26.,id=floor(gq);float rr=length(gq-id-.5);float rn=fract(sin(dot(id,vec3(12.9898,78.233,37.719)))*43758.5453),fl=pow(max(0.,sin(T*(1.1+rn*1.7)+rn*60.)),60.)*step(.45,rn);col=mix(col,mix(vec3(.50,.30,.98),vec3(.80,.62,1.),core),k*.74*smoothstep(0.,.3,-dot(q3,d)));col+=vec3(.80,.72,1.)*fl*k*(exp(-rr*rr*16.)*1.5+exp(-rr*3.5)*.35)*smoothstep(.5,.25,max(max(abs(gq-id-.5).x,abs(gq-id-.5).y),abs(gq-id-.5).z));}}}
 else{float day=smoothstep(-.3,.3,dot(normalize(near),S));float a=exp(-(m-1.)*26.)*.75*step(0.,b)*mix(.5,1.,day);col=mix(vec3(.25,.45,.95),vec3(.72,.88,1.),day)*a;al=a;}
 float top=0.;if(haze>0.){for(int i=0;i<3;i++){vec2 h=hit(d,1.006+haze*float(i)*.5);float t=h.x>0.?h.x:h.y;if(t>0.)top=max(top,field(C+d*t));}}
 if(top>.2){const int N=13;float jt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 c=vec3(0.);float a=0.;
  for(int i=N-1;i>=0;i--){float k=(float(i)+jt)/float(N);vec2 h=hit(d,1.006+haze*k);if(h.x>0.){vec3 w=C+d*h.x;vec4 s=air(w,k,smoothstep(.02,.3,-dot(normalize(w),d)));c+=(1.-a)*s.rgb*s.a;a+=(1.-a)*s.a;}else if(h.y>0.&&g.x<=0.&&dot(C,C)<(1.006+haze*k)*(1.006+haze*k)){vec4 s=air(C+d*h.y,k,.5);c+=(1.-a)*s.rgb*s.a;a+=(1.-a)*s.a;}if(a>.97)break;}
  col=col*(1.-a)+c;al=al*(1.-a)+a;}
 o=vec4(col,al)*smoothstep(F.x,F.y,q.x*.5+.5)*smoothstep(1.,1.-ft,q.y);}`);
W=prog(`in vec2 p;out vec2 q;void main(){q=p;gl_Position=vec4(p,0.,1.);}`,`in vec2 q;out vec4 o;
uniform vec3 C,X,Y,Z,S;uniform vec2 K,H;uniform float T,mx;uniform vec4 tip;uniform vec3 tc;uniform sampler2D land,ca,cb,dt;uniform float dl;uniform sampler3D nz;
vec2 uv(vec3 n){return vec2(atan(n.x,n.z)*.159154943+.5,.5-asin(clamp(n.y,-1.,1.))*.318309886);}
float hit(vec3 d,float r){float b=dot(C,d),c=dot(C,C)-r*r,h=b*b-c;return h<0.?-1.:-b-sqrt(h);}
float fb(vec3 n,float t){float f=1./(1.+t*26.);return texture(nz,n*7.3).r*.3+texture(nz,n*21.7+.3).r*.27+texture(nz,n*67.+.7).r*mix(.12,.22,f)+mix(.5,texture(nz,n*201.).r,f)*.14+mix(.5,texture(nz,n*611.).r,f*f)*.09;}
void main(){vec3 d=normalize(X*(q.x-H.x)*K.x+Y*(q.y-H.y)*K.y+Z),up=normalize(C);float se=dot(up,S),day=smoothstep(-.13,.16,se),sd=dot(d,S),el=dot(d,up),dip=sqrt(max(0.,2.*(length(C)-1.)));
 float dusk=exp(-(se+.03)*(se+.03)/.011),tow=pow(max(0.,sd*.5+.5),3.);
 vec3 zen=mix(vec3(.012,.022,.075),vec3(.055,.2,.55),day),hor=mix(vec3(.055,.09,.21),vec3(.66,.82,.97),day);
 hor=mix(hor,mix(vec3(.52,.36,.5),vec3(1.,.52,.2),tow),dusk*(.4+.6*tow));zen=mix(zen,vec3(.12,.16,.38),dusk*.5);
 float h=max(0.,el+dip);vec3 sky=mix(hor,zen,1.-exp(-h*5.5));vec3 sc=mix(vec3(1.,.62,.3),vec3(1.,.97,.9),smoothstep(-.02,.3,se));
 sky+=sc*(pow(max(0.,sd),900.)*.8+pow(max(0.,sd),40.)*.22)*smoothstep(-.1,0.,se+dip);sky+=sc*smoothstep(.99984,.99993,sd)*1.2;
 if(day<.6){vec3 g=d*210.,f=floor(g);float n=fract(sin(dot(f,vec3(12.9898,78.233,37.719)))*43758.5453);if(n>.985)sky+=vec3(.9,.95,1.)*smoothstep(.42,.05,length(fract(g)-.5))*(n-.985)*60.*(1.-day)*smoothstep(0.,.12,h);}
 vec3 col=sky;float g=hit(d,1.);
 if(g>0.){vec3 n=C+d*g;vec4 l=textureLod(land,uv(n),0.);float z=fb(n*3.,g),w=smoothstep(.42,.58,l.r+(z-.5)*.12);
  vec3 sea=mix(vec3(.012,.03,.09),vec3(.05,.2,.43),day),gr=mix(vec3(.025,.035,.075),mix(vec3(.24,.33,.24),vec3(.52,.5,.38),z*1.2),day);vec3 mb=pow(textureLod(dt,uv(n),0.).rgb,vec3(.74))*1.15;gr=mix(gr,mix(mb*vec3(.05,.07,.15),mb*(.78+z*.44),day),dl);sea=mix(sea,mix(mb*vec3(.05,.07,.15),mix(mb,vec3(.05,.2,.43),.35),day),dl);
  col=mix(sea,gr,w);vec3 r=reflect(d,n);col+=sc*pow(max(0.,dot(r,S)),24.)*(1.-w)*(.25+z*.3)*smoothstep(-.05,.05,se);if(l.g>.02&&day<.95){vec3 gg=n*6200.,fl=floor(gg);float rn=fract(sin(dot(fl,vec3(12.9898,78.233,37.719)))*43758.5453),pt=smoothstep(.55,.08,length(fract(gg)-.5))*smoothstep(.62,1.,rn)*7.;float near=smoothstep(.022,.006,g);col+=vec3(1.,.7,.36)*l.g*(1.-day)*(.22+pow(z*1.5,4.)*1.3+mix(1.1,pt*(.4+l.g*1.6),near));}col=mix(col,hor,1.-exp(-g*17.));}
 float jt=fract(52.9829189*fract(dot(gl_FragCoord.xy+T*61.8,vec2(.06711056,.00583715))));jt=.5+(jt-.5)*.8;vec3 c=vec3(0.);float a=0.;const int N=18;
 for(int i=N-1;i>=0;i--){float k=(float(i)+jt)/float(N),t=hit(d,1.0003+.0007*k);if(t<=0.||t>.13)continue;vec3 n=normalize(C+d*t);vec2 u=uv(n);float cv=mix(textureLod(ca,u,0.).r,textureLod(cb,u,0.).r,mx);if(cv<.04)continue;
  float f=fb(n*3.+k*.0011,t),th=mix(.7,.34,cv)+k*k*.12,e=smoothstep(th,th+.075,f);if(e<=0.)continue;float f2=fb(normalize(n+S*.0016)*3.+k*.0011,t),li=clamp(.72+(f-f2)*3.2+k*.22,.35,1.15);
  vec3 cc=mix(vec3(.1,.13,.24),vec3(.97,.98,1.),day)*li;cc=mix(cc,mix(vec3(.5,.4,.55),vec3(1.05,.66,.42),tow)*li,dusk*.75);cc=mix(cc,hor,1.-exp(-t*15.));float s=e*.62*smoothstep(.13,.09,t);c+=(1.-a)*cc*s;a+=(1.-a)*s;if(a>.97)break;}
 col=col*(1.-a)+c;if(tip.w>0.){vec2 e=(q-tip.xy)*vec2(K.x/K.y,1.);float r=length(e);col+=tc*tip.w*(.0009/(r*r+.0002)*.05+exp(-r*26.)*.5);}o=vec4(min(col,1.),1.);}`);
M=prog(`in vec3 p;in vec4 c;out vec4 k;out vec3 w;uniform mat4 VP;uniform vec3 O,A,B,G;uniform float s,bend;
void main(){float z=abs(p.z);vec3 q=p;q.y+=bend*z*z*step(.06,z);w=O+(A*q.x+B*q.y+G*q.z)*s;k=c;gl_Position=VP*vec4(w,1.);}`,`in vec4 k;in vec3 w;out vec4 o;uniform vec3 C,S;uniform float lit,free,W;uniform vec3 tint;uniform vec2 F;uniform vec4 gap;
void main(){vec3 d=w-C;float L=length(d);d/=L;if(free<.5){float b=dot(C,d),h=b*b-dot(C,C)+.9992;if(h>0.&&-b-sqrt(h)>0.&&-b-sqrt(h)<L)discard;}
 vec3 c=k.rgb;if(lit>.5){vec3 n=normalize(cross(dFdx(w),dFdy(w)));float f=dot(n,S)*.5+.5;c*=mix(.5,1.08,f);}c*=tint;
 o=vec4(c*k.a,k.a)*smoothstep(F.x,F.y,gl_FragCoord.x/W);if(gap.w>0.)o*=smoothstep(gap.w*.94,gap.w*1.12,length(w-gap.xyz));if(o.a<.004)discard;}`)}catch(e){console.error(e);return null}
// textures
const tex=(u,t=gl.TEXTURE_2D)=>{const x=gl.createTexture();gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(t,x);return x};
gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
{const n=32,b=new Uint8Array(n**3);let s=7;for(let i=0;i<b.length;i++){s=s*1103515245+12345&0x7fffffff;b[i]=s>>16&255}tex(3,gl.TEXTURE_3D);gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,n,n,n,0,gl.RED,gl.UNSIGNED_BYTE,b);for(const k of['WRAP_S','WRAP_T','WRAP_R'])gl.texParameteri(gl.TEXTURE_3D,gl['TEXTURE_'+k],gl.REPEAT);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)}
let dayT=0,dayW=0;const DTX=tex(6);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array([90,110,140]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
const dayIn=()=>dayT?Math.min(1,(performance.now()-dayT)/900):0,bindDay=u=>{gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,DTX);gl.uniform1i(u.dt,6);gl.uniform1f(u.dl,dayIn());if(u.dw)gl.uniform1f(u.dw,dayW)};
if(land){const w=Math.min(4096,gl.getParameter(gl.MAX_TEXTURE_SIZE)),h=w/2,o=document.createElement('canvas');o.width=w;o.height=h;const g=o.getContext('2d');g.fillStyle='#000066';g.fillRect(0,0,w,h);g.globalCompositeOperation='lighter';g.fillStyle='#f00';for(const s of[-360,0,360])for(const L of land){g.beginPath();for(let i=0;i<L.length;i+=2)g.lineTo((L[i]+s+180)/360*w,(90-L[i+1])/180*h);g.fill()}
 const up=()=>{gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,LTX);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,o);gl.generateMipmap(gl.TEXTURE_2D)};
 for(const a of airports||[]){const x=(a[5]+180)/360*w,y=(90-a[4])/180*h,r=(a[6]?9:4)*w/4096,q=1/Math.max(.2,Math.cos(a[4]*D));g.save();g.translate(x,y);g.scale(q,1);const f=g.createRadialGradient(0,0,0,0,0,r);f.addColorStop(0,a[6]?'rgba(0,255,0,.9)':'rgba(0,255,0,.45)');f.addColorStop(.3,'rgba(0,255,0,.28)');f.addColorStop(1,'rgba(0,255,0,0)');g.fillStyle=f;g.fillRect(-r,-r,2*r,2*r);g.restore()}
 const LTX=tex(0);up();gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 // relief and city lights (NASA pictures) come later, when the page is already in use
 if(pics)setTimeout(()=>{const im=n=>new Promise((y,x)=>{const i=new Image();i.onload=()=>i.decode?i.decode().then(()=>y(i),x):y(i);i.onerror=x;i.src=pics+n});Promise.all([im('lights.webp')]).then(([lt])=>{const q=document.createElement('canvas');q.width=w;q.height=h;const k=q.getContext('2d'),add=(i,c)=>{k.globalCompositeOperation='source-over';k.drawImage(i,0,0,w,h);k.globalCompositeOperation='multiply';k.fillStyle=c;k.fillRect(0,0,w,h);g.globalCompositeOperation='lighter';g.drawImage(q,0,0)};
  g.globalCompositeOperation='multiply';g.fillStyle='#f00';g.fillRect(0,0,w,h);add(lt,'#0f0');up();o.width=o.height=1;wake()}).catch(()=>{})},700);
 if(pics||pics==='')setTimeout(async()=>{const mxs=gl.getParameter(gl.MAX_TEXTURE_SIZE),sv=navigator.connection?.saveData,big=sv?null:innerWidth<900||(navigator.deviceMemory||8)<4?'m':mxs>=8192?'l':'m';for(const k of['s',big])if(k)try{const r=await fetch(pics+'earth-'+k+'.webp');if(!r.ok)return;const bm=await createImageBitmap(await r.blob());if(gl.isContextLost())return;gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,DTX);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,gl.RGB,gl.UNSIGNED_BYTE,bm);gl.generateMipmap(gl.TEXTURE_2D);const x=gl.getExtension('EXT_texture_filter_anisotropic');if(x)gl.texParameterf(gl.TEXTURE_2D,x.TEXTURE_MAX_ANISOTROPY_EXT,4);dayW=Math.log2(bm.width/4096);bm.close();if(!dayT)dayT=calm?-1e9:performance.now();wake();if(k==='s')await new Promise(r=>setTimeout(r,900))}catch(e){return}},60)}
// forecast grids: value(lat,lon) at whole degrees, smoothed to a finer texture
const GT=new Map();function gridTex(key,value){if(GT.has(key))return GT.get(key);const w=360,h=181,a=new Float32Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++)a[j*w+i]=value(90-j,i-180);
 const W=1080,H=542,t=new Float32Array(W*h),o=new Uint8Array(W*H),B=f=>[(1-f)**3/6,(3*f**3-6*f*f+4)/6,(-3*f**3+3*f*f+3*f+1)/6,f**3/6];
 for(let i=0;i<W;i++){const x=(i+.5)/W*360,k=Math.floor(x),b=B(x-k);for(let j=0;j<h;j++)t[j*W+i]=b[0]*a[j*w+(k+359)%360]+b[1]*a[j*w+k%360]+b[2]*a[j*w+(k+1)%360]+b[3]*a[j*w+(k+2)%360]}
 for(let j=0;j<H;j++){const y=(j+.5)/H*180,k=Math.floor(y),b=B(y-k),r=q=>Math.max(0,Math.min(180,k+q))*W;for(let i=0;i<W;i++)o[j*W+i]=255*Math.max(0,Math.min(1,b[0]*t[r(-1)+i]+b[1]*t[r(0)+i]+b[2]*t[r(1)+i]+b[3]*t[r(2)+i]))}
 const x=tex(1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,W,H,0,gl.RED,gl.UNSIGNED_BYTE,o);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 if(GT.size>30){const f=GT.keys().next().value;if(![ga,gb,ca,cb,za,zb].includes(GT.get(f))){gl.deleteTexture(GT.get(f));GT.delete(f)}}GT.set(key,x);return x}
let ga=null,gb=null,mx=0,ca=null,cb=null,cloudy=0,za=null,zb=null;
// meshes: 7 floats a vertex (place, colour)
const mesh=()=>{const v=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);gl.vertexAttribPointer(1,4,gl.FLOAT,false,28,12);return{v,b,n:0,set(a){gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);this.n=a.length/7}}};
const quad=mesh();quad.set([-1,-1,0,0,0,0,0,3,-1,0,0,0,0,0,-1,3,0,0,0,0,0]);
const tube=mesh(),thin=mesh(),wall=mesh(),pinM=mesh(),plane=mesh();
{const a=[],W=[.97,.98,1,1],BL=[.16,.4,.86,1],GR=[.72,.79,.9,1],t=(p,q,r,c)=>a.push(...p,...c,...q,...c,...r,...c),f4=(p,q,r,s,c)=>{t(p,q,r,c);t(p,r,s,c)};
 // body: rings from nose to tail
 const R=[[.5,.002,0],[.485,.022,-.004],[.45,.041,-.002],[.39,.052,0],[.2,.054,0],[-.18,.054,0],[-.34,.042,.01],[-.45,.022,.024],[-.5,.006,.03]],n=14;for(let i=0;i<R.length-1;i++)for(let k=0;k<n;k++){const P=(r,q)=>{const g=q/n*6.2832;return[r[0],r[2]+r[1]*Math.cos(g),r[1]*Math.sin(g)]};f4(P(R[i],k),P(R[i+1],k),P(R[i+1],k+1),P(R[i],k+1),i===0&&k<14?W:(i===1&&(k<2||k>11)?[.1,.17,.32,1]:W))}
 const slab=(P,th,c)=>{const u=P.map(p=>[p[0],p[1]+th,p[2]]),l=P.map(p=>[p[0],p[1]-th,p[2]]);f4(...u,c);f4(...l,c);for(let i=0;i<4;i++){const j=(i+1)%4;f4(u[i],u[j],l[j],l[i],c)}};
 const ME=[.9,.93,.97,1],FA=[.62,.7,.83,1],FB=[.68,.76,.88,1],DK=[.42,.5,.66,1];
 for(const s of[1,-1]){const L=q=>.13-.27*q,K=q=>-.075-.115*q-(q<.35?(.35-q)*.12:0),yy=q=>-.018+.028*q,zz=q=>s*(.04+.46*q),at=(q,c)=>[L(q)+(K(q)-L(q))*c,yy(q),zz(q)];for(let i=0;i<14;i++){const p=i/14,q=(i+1)/14,th=.0062*(1-p*.72);for(const[c,d,k,t]of[[0,.1,ME,.75],[.1,.66,GR,1],[.66,.675,DK,.9],[.675,1,i>9?FB:i%5===4?FA:FB,.55]])slab([at(p,c),at(q,c),at(q,d),at(p,d)],th*t,k)}
  for(const q of[.18,.38,.56]){const c=at(q,.72),e=at(q,1.07);slab([[c[0],c[1]-.007,c[2]-.0045],[c[0],c[1]-.007,c[2]+.0045],[e[0],e[1]-.004,e[2]+.0015],[e[0],e[1]-.004,e[2]-.0015]],.003,FA)}
  // the raised wing tip, engine and tailplane
  f4([-.14,.01,s*.5],[-.19,.01,s*.5],[-.225,.055,s*.515],[-.2,.055,s*.515],BL);
  const ex=.095,ey=-.052,ez=s*.17;for(let k=0;k<10;k++){const g=k/10*6.2832,h=(k+1)/10*6.2832,r=.026,P=(x,q,z)=>[x,ey+z*Math.cos(q),ez+z*Math.sin(q)];f4(P(ex,g,r),P(ex-.1,g,r*.7),P(ex-.1,h,r*.7),P(ex,h,r),W);t([ex-.004,ey,ez],P(ex,g,r),P(ex,h,r),[.1,.16,.3,1])}
  slab([[-.395,.03,s*.012],[-.475,.04,s*.17],[-.515,.04,s*.17],[-.49,.03,s*.012]],.003,GR)}
 for(const s of[.004,-.004])f4([-.33,.045,s],[-.455,.19,s],[-.51,.19,s],[-.485,.035,s],BL);
 plane.set(a)}
// the detailed plane from jet.js takes the place of the simple one when it is there
let JP=null;function jetPlane(){if(JP!==null)return JP;JP=false;const K=window.JetKit;if(!K||only)return JP;try{const pr=prog(K.vs,'uniform vec2 F;uniform float WW,free;uniform vec3 tint,O2;'+K.fs.replace('o=vec4(e,1.);','if(free<.5){vec3 dd=w-O2;float LL=length(dd);dd/=LL;float bb=dot(O2,dd),hh=bb*bb-dot(O2,O2)+.9992;if(hh>0.&&-bb-sqrt(hh)>0.&&-bb-sqrt(hh)<LL)discard;}o=vec4(e*tint,1.)*smoothstep(F.x,F.y,gl_FragCoord.x/WW);')),A=K.mesh(.62),v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,A,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,28,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,28,16);JP={p:pr.p,u:pr.u,v,n:A.length/7}}catch(e){console.error(e)}return JP}
function drawJet(vp,O,f,up,sd,s,bend,C,L,tint,free,F){const J=jetPlane();if(!J)return false;const u=J.u;gl.useProgram(J.p);gl.uniformMatrix4fv(u.VP,false,vp);gl.uniformMatrix4fv(u.R,false,[...mul(f,s),0,...mul(up,s),0,...mul(sd,s),0,...O,1]);gl.uniform3fv(u.C,C);gl.uniform3fv(u.O2,C);gl.uniform3fv(u.L,L);gl.uniform1f(u.bend,bend);gl.uniform3fv(u.tint,tint);gl.uniform1f(u.free,free);gl.uniform2fv(u.F,F);gl.uniform1f(u.WW,cv.width);gl.bindVertexArray(J.v);gl.drawArrays(gl.TRIANGLES,0,J.n);return true}
// view: a point on the ground, distance, tilt from straight down, turn from north
let view={t:V(50,-30),d:1.6,tilt:.5,turn:0,lift:0},goal=null,drag={x:0,y:0},free=false;
const RGB=[[.95,.97,1],[.56,.82,1],[1,.76,.18],[1,.34,.22]];let route=null,fly=0,seat=0,look={x:0,y:0},force=null,chase=0,chaseGoal=0,pins=[],sun=[.4,.3,.85],hazeOn=1,cam=null,dirty=true,vis=true;
const rise=m=>{const t=Math.max(0,Math.min(1,m/25,(route.min-m)/25));return t*t*(3-2*t)};
const at=m=>{const P=route.p;let i=0,j=P.length-1;while(j-i>1){const k=i+j>>1;P[k].m<=m?i=k:j=k}const a=P[i],b=P[j],f=Math.max(0,Math.min(1,(m-a.m)/((b.m-a.m)||1)));return{v:slerp(a.v,b.v,f),c:f<.5?a.c:b.c}};
const AMP=[0,.25,.75,1.4];
function setRoute(F){if(!F){route=null;return}route={min:F.min,p:F.pts.map(p=>({m:p.m,c:p.c,v:V(p.lat,p.lon)}))};const A=route.p[0].v,B=route.p[route.p.length-1].v,an=Math.acos(Math.max(-1,Math.min(1,dot(A,B))));route.an=an;route.h=Math.max(.012,Math.min(.075,an*.07));
 for(const Q of[1,0]){const N=Q?700:1800,a=[],w=[],r=Math.max(.0011,Math.min(.0055,an*.0052))*(Q?1:.16),pos=[];let am=0;for(let i=0;i<=N;i++){const m=i/N*F.min,q=at(m),c=Math.max(0,q.c);am+=(AMP[c]-am)*.15;const x=i/N*Math.max(1,an)*(Q?170:900),wob=am*r*1.5*(Math.sin(x)+.6*Math.sin(x*1.7+1.3));pos.push({u:q.v,p:mul(q.v,1.002+route.h*rise(m)+wob),c:q.c})}
 let last=null,lw=null;const n=7;for(let i=0;i<=N;i++){const f=nor(add(pos[Math.min(N,i+1)].p,pos[Math.max(0,i-1)].p,-1)),s=nor(cross(f,pos[i].u)),u=cross(s,f),k=RGB[Math.max(0,pos[i].c)],al=1,ring=[];for(let j=0;j<n;j++){const g=j/n*6.2832,b=pos[i].c<0?.65:1;ring.push([...add(add(pos[i].p,s,Math.cos(g)*r*b),u,Math.sin(g)*r*b),...k,al])}
  if(last&&!(pos[i].c<0&&i%6>3))for(let j=0;j<n;j++){const h=(j+1)%n;a.push(...last[j],...ring[j],...ring[h],...last[j],...ring[h],...last[h])}last=ring;
  const c=pos[i].c,q=c>=2?.5:c===1?.2:.1,top=[...pos[i].p,...k.map(x=>x),q],bot=[...mul(pos[i].u,1.001),...k,q*.12];if(lw)w.push(...lw[0],...lw[1],...bot,...lw[0],...bot,...top);lw=[top,bot]}
 if(Q){tube.set(a);wall.set(w);route.line=pos.map(x=>x.p)}else{thin.set(a);route.fine=pos.map(x=>x.p)}}}
// the place on the drawn line, waves included
const onLine=m=>{const L=chase>.45?route.fine:route.line,x=Math.max(0,Math.min(1,m/route.min))*(L.length-1),i=Math.min(L.length-2,Math.floor(x));return mix(L[i],L[i+1],x-i)};
function setPins(P){pins=P;const a=[];for(const p of P){const u=V(p.lat,p.lon),n=north(u),e=cross(n,u),k=p.k||RGB[p.c],r=p.r||.004,t=mul(u,1+p.h),T=1.001;for(const d of[n,e]){const o=mul(d,r*.22);for(const s of[1])a.push(...add(mul(u,T),o,-1),...k,.35,...add(mul(u,T),o),...k,.35,...add(t,o),...k,.9,...add(mul(u,T),o,-1),...k,.35,...add(t,o),...k,.9,...add(t,o,-1),...k,.9)}
  const X=[add(t,n,r),add(t,e,r),add(t,n,-r),add(t,e,-r)],up=add(t,u,r),dn=add(t,u,-r);for(let i=0;i<4;i++){const j=(i+1)%4;for(const z of[up,dn])a.push(...X[i],...k,1,...X[j],...k,1,...z,...k,1)}}pinM.set(a);dirty=true}
// where the camera is
function camera(){const s=force?[0,force[2]||0]:shift(),t=view.t;let n=north(t);const e=cross(n,t);/* west-pointing */const tn=view.turn+drag.x*0;n=nor(add(mul(n,Math.cos(tn)),e,-Math.sin(tn)));const L=mul(t,1-view.lift),c=add(add(L,t,view.d*Math.cos(view.tilt)),n,-view.d*Math.sin(view.tilt));let C=c,Z=nor(add(L,c,-1)),U=nor(add(mul(n,Math.cos(view.tilt)),t,Math.sin(view.tilt)));
 if(chase>0&&route){const q=at(fly),a=at(Math.min(route.min,fly+.5)).v,z=at(Math.max(0,fly-.5)).v,f=nor(add(a,z,-1)),h=1.002+route.h*rise(fly),P=mul(q.v,h),k=route.h*2.6+.02,c2=add(add(P,f,-k*1.5),q.v,k*.8),l=add(add(P,f,k*.9),q.v,-k*.18),e2=chase*chase*(3-2*chase);const side=cross(f,q.v);C=mix(c,add(c2,side,k*.25),e2);const zz=nor(add(l,add(c2,side,k*.25),-1));Z=nor(mix(Z,zz,e2));U=nor(mix(U,q.v,e2))}
 const X=nor(cross(Z,U));U=cross(X,Z);const w=cv.width,h=cv.height,f=Math.tan((32+chase*16)*D/2),asp=w/h,ky=asp<1?f/asp:f,kx=ky*asp,H=[s[0]*(1-chase*.0),s[1]];
 const ne=.004,fa=12,A=(fa+ne)/(ne-fa),Bz=2*fa*ne/(ne-fa),r=(v,k)=>v.map(x=>x/k),x=r(X,kx),y=r(U,ky);
 // clip = [x.w + Hx*z, y.w + Hy*z, depth, z] with z along the view
 const o=v=>-dot(v,C),z=Z,m=[x[0]+H[0]*z[0],y[0]+H[1]*z[0],-A*z[0],z[0],x[1]+H[0]*z[1],y[1]+H[1]*z[1],-A*z[1],z[1],x[2]+H[0]*z[2],y[2]+H[1]*z[2],-A*z[2],z[2],o(x)+H[0]*o(z),o(y)+H[1]*o(z),-A*o(z)+Bz,o(z)];
 cam={C,X,Y:U,Z,K:[kx,ky],H,m,px:2*ky/h}}
function project(v){const m=cam.m,w=m[3]*v[0]+m[7]*v[1]+m[11]*v[2]+m[15];if(w<=0)return null;const d=add(v,cam.C,-1),L=len(d),u=mul(d,1/L),b=dot(cam.C,u),h=b*b-dot(cam.C,cam.C)+.998;if(h>0&&-b-Math.sqrt(h)>0&&-b-Math.sqrt(h)<L)return null;return[(m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12]+0)/w*.5*cv.clientWidth+cv.clientWidth/2,cv.clientHeight/2-(m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13])/w*.5*cv.clientHeight]}
function projectIn(v,w,h){const m=cam.m,k=m[3]*v[0]+m[7]*v[1]+m[11]*v[2]+m[15];return[((m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12])/k*.5+.5)*w,(.5-(m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13])/k*.5)*h]}
let scale=Math.min(devicePixelRatio||1,1.75),slow=0,last=0,raf=0,t0=performance.now();
function size(){const w=force?force[0]:Math.max(2,Math.round(cv.clientWidth*scale)),h=force?force[1]:Math.max(2,Math.round(cv.clientHeight*scale));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}}
// what a passenger sees: the wing, real clouds and the real sun at that minute
function drawSeat(now){size();const T=calm?3:(now-t0)/1000,q=at(fly),a=at(Math.min(route.min,fly+.6)).v,z=at(Math.max(0,fly-.6)).v,u0=q.v;let f=nor(add(a,z,-1));f=nor(add(f,u0,-dot(f,u0)));const k=calm?0:[.12,.4,1,2][Math.max(0,q.c)],j=(x,y)=>Math.sin(T*x)*.6+Math.sin(T*y+1.7)*.4;
 // the plane rolls and pitches a little against the horizon
 const s0=cross(f,u0),f0=f,ro=k*j(4.3,7.1)*.02,pi=k*j(5.2,8.3)*.012+(q.c<0?(fly<route.min/2?.07:-.03)*(1-Math.abs(rise(fly)*2-1)):0);let up=nor(add(add(u0,s0,ro),f,-pi));f=nor(add(f,u0,pi));const rt=nor(cross(f,up));up=cross(rt,f);
 const w=cv.width,h=cv.height,H=force?[0,0]:shift(),asp=w/h,R=force?h:win?win():Math.min(w,h),ky=Math.tan(25*D)*h/R,kx=ky*asp,se0=dot(u0,sun),sy=Math.atan2(dot(sun,f0),dot(sun,s0)*seat),turn=Math.max(-.5,Math.min(.75,.34+(dot(sun,s0)*seat>0?(sy-.34)*Math.exp(-((se0+.03)**2)/.016)*.8:0)+look.x)),md=nor([Math.sin(turn),-.19+look.y,Math.cos(turn)*seat]),mk=v=>add(add(mul(f,v[0]),up,v[1]),rt,v[2]);
 const zm=md,xm=nor(cross(zm,[0,1,0])),ym=cross(xm,zm),hc=.00035+.0021*rise(fly),C=mul(u0,1+hc);
 gl.viewport(0,0,w,h);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.useProgram(W.p);let u=W.u;bindDay(u);gl.uniform3fv(u.C,C);gl.uniform3fv(u.X,mk(xm));gl.uniform3fv(u.Y,mk(ym));gl.uniform3fv(u.Z,mk(zm));gl.uniform3fv(u.S,sun);gl.uniform2f(u.K,kx,ky);gl.uniform2fv(u.H,H);gl.uniform1f(u.mx,mx);gl.uniform1i(u.land,0);gl.uniform1i(u.ca,4);gl.uniform1i(u.cb,5);gl.uniform1i(u.nz,3);if(ca){gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,ca);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,cb||ca)}

 // light at the wing tip: red on the left, green on the right, and a white flash
 {const cc=[-.185,.066,seat*.064],nj=!!jetPlane(),b2=nj?(.32+k*j(8.7,12.1)*.09)*.184:(.17+k*j(8.7,12.1)*.05)*.2652,p=nj?[-.185-cc[0],.069+b2-cc[1],seat*.475-cc[2]]:[-.2-cc[0],.055+b2-cc[1],seat*.515-cc[2]],z=dot(p,zm),nx=dot(p,xm)/kx/z+H[0],ny=dot(p,ym)/ky/z+H[1],nt=Math.max(0,1-Math.max(0,dot(u0,sun)+.1)*6),fl=!calm&&T%1.3<.07?1:0;gl.uniform4f(u.tip,nx,ny,0,z>0?nt*(fl?2.2:.55):0);if(fl)gl.uniform3f(u.tc,1,1,1);else gl.uniform3f(u.tc,seat<0?1:.15,seat<0?.15:1,.2)}
 gl.uniform1f(u.T,calm?0:Math.floor(T*30)%64);gl.bindVertexArray(quad.v);gl.drawArrays(gl.TRIANGLES,0,3);
 // the wing, in the plane's own measures
 const c=[-.185,.066,seat*.064],ne=.006,fa=3,A=(fa+ne)/(ne-fa),B=2*fa*ne/(ne-fa),x=mul(xm,1/kx),y=mul(ym,1/ky),o=v=>-dot(v,c),Zz=zm;gl.enable(gl.DEPTH_TEST);gl.useProgram(M.p);u=M.u;
 gl.uniformMatrix4fv(u.VP,false,[x[0]+H[0]*Zz[0],y[0]+H[1]*Zz[0],-A*Zz[0],Zz[0],x[1]+H[0]*Zz[1],y[1]+H[1]*Zz[1],-A*Zz[1],Zz[1],x[2]+H[0]*Zz[2],y[2]+H[1]*Zz[2],-A*Zz[2],Zz[2],o(x)+H[0]*o(Zz),o(y)+H[1]*o(Zz),-A*o(Zz)+B,o(Zz)]);
 const se=dot(u0,sun),dy=Math.max(0,Math.min(1,(se+.13)/.29)),du=Math.exp(-((se+.03)**2)/.011),sm=[dot(sun,f),dot(sun,up),dot(sun,rt)];gl.uniform3fv(u.C,c);gl.uniform3fv(u.S,nor(add(sm,[0,1,0],.5)));gl.uniform1f(u.free,1);gl.uniform1f(u.lit,1);gl.uniform2f(u.F,-2,-1);gl.uniform1f(u.W,w);gl.uniform3f(u.tint,.15+dy*.82+du*.3,.19+dy*.8+du*.1,.33+dy*.7-du*.02);
 const Bd=.32+k*j(8.7,12.1)*.09,vpS=[x[0]+H[0]*Zz[0],y[0]+H[1]*Zz[0],-A*Zz[0],Zz[0],x[1]+H[0]*Zz[1],y[1]+H[1]*Zz[1],-A*Zz[1],Zz[1],x[2]+H[0]*Zz[2],y[2]+H[1]*Zz[2],-A*Zz[2],Zz[2],o(x)+H[0]*o(Zz),o(y)+H[1]*o(Zz),-A*o(Zz)+B,o(Zz)];
 if(!drawJet(vpS,[0,0,0],[1,0,0],[0,1,0],[0,0,1],1,Bd,c,nor(add(sm,[0,1,0],.35)),[.15+dy*1.25+du*.3,.17+dy*1.0+du*.08,.27+dy*.60-du*.04],1,[-2,-1])){gl.useProgram(M.p);gl.uniform3f(u.O,0,0,0);gl.uniform3f(u.A,1,0,0);gl.uniform3f(u.B,0,1,0);gl.uniform3f(u.G,0,0,1);gl.uniform1f(u.s,1);gl.uniform1f(u.bend,.17+k*j(8.7,12.1)*.05);gl.bindVertexArray(plane.v);gl.drawArrays(gl.TRIANGLES,0,plane.n)}onframe&&onframe(()=>null,k*j(9.1,13.3))}
function draw(now){if(seat&&route)return drawSeat(now);size();camera();const T=calm?3:(now-t0)/1000,c=cam;gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
 let q=null,P=[0,0,0],ps=0;if(route){q=at(fly);ps=Math.max(.028,Math.min(.12,route.an*.125))*(1-chase)+chase*(route.h*1.15+.012);P=onLine(fly)}
 gl.useProgram(E.p);let u=E.u;bindDay(u);for(const k of'CXYZ')gl.uniform3fv(u[k],c[k]);gl.uniform3fv(u.S,sun);gl.uniform3fv(u.P,q?q.v:[9,9,9]);gl.uniform1f(u.shadow,q?ps*9:0);gl.uniform2fv(u.K,c.K);gl.uniform2fv(u.H,c.H);gl.uniform1f(u.px,c.px);gl.uniform1f(u.T,T);const fd=force?[-2,-1]:fade();gl.uniform2fv(u.F,fd);gl.uniform1f(u.ft,fd[2]||1e-4);gl.uniform1f(u.ch,chase);gl.uniform1f(u.cl,ca?cloudy*(1+chase*.25):0);gl.uniform1i(u.ca,4);gl.uniform1i(u.cb,5);if(ca){gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,ca);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,cb||ca)}gl.uniform1i(u.sa,7);gl.uniform1i(u.sb,8);gl.uniform1f(u.sl,za?1:0);if(za){gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,za);gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,zb||za)}gl.uniform1f(u.mx,mx);gl.uniform1f(u.haze,ga&&hazeOn?(route?route.h*1.25+.004:.04):0);
 for(const[n,i]of[['land',0],['ga',1],['gb',2],['nz',3]])gl.uniform1i(u[n],i);if(ga){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,ga);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,gb||ga)}
 gl.bindVertexArray(quad.v);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.enable(gl.DEPTH_TEST);gl.useProgram(M.p);u=M.u;gl.uniformMatrix4fv(u.VP,false,c.m);gl.uniform3fv(u.C,c.C);gl.uniform3fv(u.S,nor(add(mul(c.Y,1),c.Z,-.5)));gl.uniform1f(u.free,0);gl.uniform2fv(u.F,fd);gl.uniform1f(u.W,cv.width);gl.uniform3f(u.tint,1,1,1);const base=()=>{gl.uniform3f(u.O,0,0,0);gl.uniform3f(u.A,1,0,0);gl.uniform3f(u.B,0,1,0);gl.uniform3f(u.G,0,0,1);gl.uniform1f(u.s,1);gl.uniform1f(u.bend,0)};base();
 if(route){gl.uniform1f(u.lit,0);if(chase<.3){gl.depthMask(false);gl.bindVertexArray(wall.v);gl.drawArrays(gl.TRIANGLES,0,wall.n);gl.depthMask(true)}gl.uniform1f(u.lit,1);const tb=chase>.45?thin:tube;gl.uniform4f(u.gap,...P,ps*.56);gl.bindVertexArray(tb.v);gl.drawArrays(gl.TRIANGLES,0,tb.n);gl.uniform4f(u.gap,0,0,0,0);
  const a=at(Math.min(route.min,fly+.6)),b=at(Math.max(0,fly-.6)),dm=Math.max(1,route.min/170),way=m=>mul(at(Math.max(0,Math.min(route.min,m))).v,1.002+route.h*rise(Math.max(0,Math.min(route.min,m)))),pa=way(fly+dm),pb=way(fly-dm);let f=nor(add(pa,pb,-1));const sd=nor(cross(f,q.v));let up=cross(sd,f);const k=calm?0:[0,.35,1,2][Math.max(0,q.c)]*(chase>.5?1:.7),j=(x,y)=>k*(Math.sin(T*x)+Math.sin(T*y+1.7));const ro=j(6.1,9.7)*(chase>.45?.06:.05),pi=j(8.3,12.1)*.010,bo=j(10.9,15.3)*.014*ps;up=nor(add(up,sd,ro));f=nor(add(f,up,pi));const sd2=nor(cross(f,up));up=cross(sd2,f);
  if(!drawJet(c.m,add(P,q.v,bo),f,up,sd2,ps*1.12,.30+j(8.7,12.1)*.16,c.C,nor(add(add(mul(c.Y,1),c.Z,-.55),c.X,.45)),[.93,.94,.97],0,fd)){gl.useProgram(M.p);u=M.u;gl.uniform3fv(u.O,add(P,q.v,bo));gl.uniform3fv(u.A,f);gl.uniform3fv(u.B,up);gl.uniform3fv(u.G,sd2);gl.uniform1f(u.s,ps);gl.uniform1f(u.bend,.14+j(8.7,12.1)*.07);gl.bindVertexArray(plane.v);gl.drawArrays(gl.TRIANGLES,0,plane.n)}}
 if(pins.length){gl.useProgram(M.p);u=M.u;base();gl.uniform1f(u.lit,0);gl.bindVertexArray(pinM.v);gl.drawArrays(gl.TRIANGLES,0,pinM.n)}onframe&&onframe(project)}
// frames: only while the globe can be seen; without motion only after a change
function tick(now){raf=0;if(only||!vis||document.hidden)return;const dt=now-last;let busy=false;
 if(goal){const k=calm?1:1-Math.exp(-Math.min(60,dt)/230);view.t=slerp(view.t,goal.t,k);for(const q of['d','tilt','turn','lift'])view[q]+=(goal[q]-view[q])*k;busy=true;if(dot(view.t,goal.t)>.9999999&&Math.abs(view.d-goal.d)<.0005&&Math.abs(view.turn-goal.turn)<.001)goal=null}
 if(chase!==chaseGoal){const s=calm?1:Math.min(60,dt)/1300;chase=chaseGoal>chase?Math.min(chaseGoal,chase+s):Math.max(chaseGoal,chase-s);busy=true}
 if(dayT>0&&performance.now()-dayT<1e3)busy=true;if(calm?dirty||busy:dt>22||busy||dirty){dirty=false;const a=performance.now();draw(now);last=now;if(dt<400&&dt>32){if(++slow>10&&scale>.5){scale*=.8;slow=0}}else slow=Math.max(0,slow-1)}
 if(!calm||busy||dirty)raf=requestAnimationFrame(tick)}
const wake=()=>{dirty=true;if(!raf)raf=requestAnimationFrame(tick)};
new IntersectionObserver(e=>{vis=e[0].isIntersecting;if(vis)wake()},{rootMargin:'60px'}).observe(cv);document.addEventListener('visibilitychange',wake);new ResizeObserver(wake).observe(cv);
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();cv.dispatchEvent(new Event('globe-lost'))});
// turning by hand
{let p=null,moved=0;const mv=e=>{if(!p)return;const x=e.clientX-p[0],y=e.clientY-p[1];moved+=Math.abs(x)+Math.abs(y);p=[e.clientX,e.clientY];if(seat){look.x=Math.max(-.7,Math.min(.6,look.x+x*.0022*seat*-1));look.y=Math.max(-.3,Math.min(.4,look.y+y*.0022));wake();return}if(chaseGoal)return;goal=null;const k=view.d*cam.K[1]*2/cv.clientHeight*1.05,n0=north(view.t),e0=cross(n0,view.t),n=add(mul(n0,Math.cos(view.turn)),e0,-Math.sin(view.turn)),r=cross(n,view.t);let t=nor(add(add(view.t,r,-x*k),n,y*k));if(Math.abs(t[1])<.985)view.t=t;wake()};
 cv.addEventListener('pointerdown',e=>{p=[e.clientX,e.clientY];moved=0;cv.setPointerCapture?.(e.pointerId)});cv.addEventListener('pointermove',mv);const up=e=>{if(p&&moved<7&&e.type==='pointerup'){const r=cv.getBoundingClientRect();api.onpick?.(e.clientX-r.left,e.clientY-r.top)}p=null};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 cv.tabIndex=0;cv.addEventListener('keydown',e=>{const k={ArrowLeft:[1,0],ArrowRight:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(k){e.preventDefault();p=[0,0];moved=0;mv({clientX:k[0]*50,clientY:k[1]*50});p=null}else if(e.key==='+'||e.key==='=')api.zoom(.75);else if(e.key==='-')api.zoom(1.33)})}
const api={wake,project,V,
 grids(ka,va,kb,vb,f){ga=gridTex(ka,va);gb=vb?gridTex(kb,vb):ga;mx=f||0;wake()},
 // thunderstorm areas: 0 to 1, drawn violet from about .2
 storms(ka,va,kb,vb){if(!ka){za=null;wake();return}za=gridTex(ka,va);zb=vb?gridTex(kb,vb):za;wake()},
 clouds(ka,va,kb,vb,amount){if(!ka){ca=null;wake();return}ca=gridTex(ka,va);cb=vb?gridTex(kb,vb):ca;cloudy=amount;wake()},
 seat(s){if(s!==seat)look={x:0,y:0};seat=s;wake()},get seated(){return seat},
 snapSeat(w,h){if(!seat)return null;force=[w,h,0];drawSeat(performance.now());const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(cv,0,0);force=null;wake();return c},
 // a still picture of the whole route
 snap(w,h,dy){const o=[seat,chase,scale];seat=0;chase=0;force=[w,h,dy];const v={...view},g=goal;api.room=1;const cw=w/h;api.frame(true,cw);draw(performance.now());const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(cv,0,0);const kc=cam;const res={c,at:P=>{const k=cam;cam=kc;const q=projectIn(P,w,h);cam=k;return q}};[seat,chase,scale]=o;force=null;view=v;goal=g;wake();return res},
 sun(t){const d=new Date(t),n=(t-Date.UTC(d.getUTCFullYear(),0,0))/864e5,g=2*Math.PI*(n-81)/365,dec=23.44*Math.sin(g),eq=9.87*Math.sin(2*g)-7.53*Math.cos(g)-1.5*Math.sin(g),h=(t%864e5)/36e5;sun=V(dec,-15*(h-12)-eq/4);wake();return sun},
 route(F){setRoute(F);wake()},pins:P=>{setPins(P);wake()},
 fly(m){fly=m;wake()},chase(on){chaseGoal=on?1:0;wake()},get chasing(){return chaseGoal>0},
 look(lat,lon,d,tilt=.45,turn=0,lift=0,jump){goal={t:V(lat,lon),d,tilt,turn,lift};if(jump){view={...goal};goal=null}wake()},
 // the whole route, turned so that it runs across the view
 frame(jump,shape){if(!route)return;const A=route.p[0].v,B=route.p[route.p.length-1].v,m=at(route.min/2).v,f=nor(add(B,A,-1)),n=north(m),e=cross(m,n);/* e points west */let a=Math.atan2(dot(f,n),-dot(f,e));if(a>Math.PI/2)a-=Math.PI;if(a<-Math.PI/2)a+=Math.PI;const a0=a;a=Math.max(-.9,Math.min(.9,a));const wide=shape||cv.clientWidth/cv.clientHeight,room=api.room||.8,c=2*Math.sin(route.an/2),q=Math.abs(a0-a),fit=Math.max(Math.cos(q)/Math.min(1.25,wide<1?1:wide*room),Math.sin(q)/(wide<1?.8*Math.min(1,1/wide):.43)),d=Math.max(.3,c/2/Math.tan(16*D)*fit*1.3+c*.15);goal={t:m,d:Math.min(4.6,d),tilt:Math.max(.12,.72-route.an*.32),turn:-a,lift:(1-Math.cos(route.an/2))*.7};if(jump){view={...goal};goal=null}wake()},
 zoom(k){const g=goal||{...view};goal={...g,d:Math.max(min,Math.min(max,g.d*k))};wake()},get view(){return view},
 pick(x,y,r=22){let b=null,m=r;for(const p of pins){const q=project(mul(V(p.lat,p.lon),1+p.h));if(q){const d=Math.hypot(q[0]-x,q[1]-y);if(d<m){m=d;b=p}}}return b},
 place(x,y){const u=(x/cv.clientWidth*2-1-cam.H[0])*cam.K[0],v=(1-y/cv.clientHeight*2-cam.H[1])*cam.K[1],d=nor(add(add(mul(cam.X,u),cam.Y,v),cam.Z)),b=dot(cam.C,d),h=b*b-dot(cam.C,cam.C)+1;if(h<0)return null;const n=add(cam.C,d,-b-Math.sqrt(h));return[Math.asin(n[1])/D,Math.atan2(n[0],n[2])/D]},
 // the plane alone, seen from the front, with bending wings
 model(bend,turn,pitch=.12){size();const w=cv.width,h=cv.height;gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);const f=.122,ky=w/h>1.9?f:f*1.9/(w/h),kx=ky*w/h,ne=.1,fa=9,A=(fa+ne)/(ne-fa),B=2*fa*ne/(ne-fa),C=[2.55*Math.cos(pitch),2.55*Math.sin(pitch),0],Z=nor(mul(C,-1)),X=nor(cross(Z,[0,1,0])),Y=cross(X,Z),o=v=>-dot(v,C),x=mul(X,1/kx),y=mul(Y,1/ky);gl.useProgram(M.p);const u=M.u;gl.uniformMatrix4fv(u.VP,false,[x[0],y[0],-A*Z[0],Z[0],x[1],y[1],-A*Z[1],Z[1],x[2],y[2],-A*Z[2],Z[2],o(x),o(y),-A*o(Z)+B,o(Z)]);
  gl.uniform3fv(u.C,C);gl.uniform3fv(u.S,nor([.5,1,.35]));gl.uniform1f(u.free,1);gl.uniform2f(u.F,-2,-1);gl.uniform1f(u.W,w);gl.uniform3f(u.tint,1,1,1);gl.uniform1f(u.lit,1);gl.uniform3f(u.O,0,-.05-bend*.05,0);gl.uniform3f(u.A,Math.cos(turn),0,Math.sin(turn));gl.uniform3f(u.B,0,1,0);gl.uniform3f(u.G,-Math.sin(turn),0,Math.cos(turn));gl.uniform1f(u.s,1);gl.uniform1f(u.bend,bend);gl.disable(gl.BLEND);gl.bindVertexArray(plane.v);gl.drawArrays(gl.TRIANGLES,0,plane.n)}};
return api};
