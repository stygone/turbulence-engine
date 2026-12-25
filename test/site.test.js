const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),T=require('../site/text.js'),{R,L,city,path}=require('../routes.js'),RT=require('../site/route.js');
const A=JSON.parse(fs.readFileSync(__dirname+'/../site/airports.json')),air=c=>A.find(a=>a[0]===c);
test('every language has every text',()=>{const k=Object.keys(T.en).sort();for(const l of L){assert.deepEqual(Object.keys(T[l]).sort(),k);for(const x of['levels','feel','head','bars','howText','col'])assert.equal(T[l][x].length,T.en[x].length);assert.deepEqual(Object.keys(T[l].e).sort(),Object.keys(T.en.e).sort())}});
test('every popular route exists, is long enough and has names',()=>{for(const[a,b]of R){assert.ok(air(a)&&air(b),a+b);assert.ok(RT.dist([air(a)[4],air(a)[5]],[air(b)[4],air(b)[5]])>450,a+b);for(const l of L)assert.ok(city(a,l)&&city(b,l))}});
test('no two pages share an address',()=>{const p=R.flatMap(r=>L.map(l=>path(r,l)));assert.equal(new Set(p).size,p.length)});
