const test=require('node:test'),assert=require('node:assert'),T=require('../engine.js');
function world(shear,def){const ni=720,nj=361,N=ni*nj,F={ni,nj};T.LEVELS.forEach((l,q)=>{for(const v of['UGRD','VGRD','TMP','HGT'])F[v+l]=new Float32Array(N);for(let j=0;j<nj;j++)for(let i=0;i<ni;i++){const k=j*ni+i;F['HGT'+l][k]=13000-q*1200;F['TMP'+l][k]=215+q*6;F['UGRD'+l][k]=30-q*shear+def*Math.sin(i/6);F['VGRD'+l][k]=def*Math.cos(j/6)}});return F}
test('stronger shear and deformation give a higher score',()=>{const a=T.score(T.sample(world(1,2),45,20,340),340),b=T.score(T.sample(world(12,25),45,20,340),340);assert.ok(a<b);assert.ok(a>=0&&b<=1)});
test('works at the poles and across the date line',()=>{const F=world(5,5);for(const[la,lo]of[[90,0],[-90,0],[0,180],[0,-180],[10,359.9]])assert.ok(Number.isFinite(T.score(T.sample(F,la,lo,340),340)))});
test('+180 and -180 are the same place',()=>{const F=world(5,5);assert.equal(T.score(T.sample(F,20,180,340),340),T.score(T.sample(F,20,-180,340),340))});
test('flight level to pressure',()=>{assert.ok(Math.abs(T.flToMb(340)-250)<1);assert.ok(Math.abs(T.flToMb(390)-196.8)<1)});
test('index file gives byte ranges',()=>{const r=T.parseIdx('1:0:d=x:UGRD:250 mb:anl:\n2:500:d=x:VGRD:250 mb:anl:\n');assert.deepEqual([r[0].from,r[0].to,r[1].from,r[1].to],[0,499,500,''])});
