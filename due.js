// Tells the scheduled workflow whether there is anything to do: is a newer weather model run complete than the one published?
// GitHub starts scheduled runs late or drops them, so the workflow asks often and works only when it pays off.
const fs=require('fs');
const due=(published,newest)=>!(Date.parse(published)>=newest);
module.exports={due};
if(require.main===module)(async()=>{let yes=true,why='no published forecast found';
  try{const{latest}=require('./build.js'),r=await fetch(`https://raw.githubusercontent.com/${process.env.GITHUB_REPOSITORY}/data/index.json`,{signal:AbortSignal.timeout(2e4)});
    if(r.ok){const p=(await r.json()).cycle,n=await latest(Date.now());yes=due(p,n);why=`published ${p}, newest ${new Date(n).toISOString()}`}}catch(e){why='check failed, so build: '+e.message}
  console.log(why,yes?'-> build':'-> nothing to do');if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,`yes=${yes}\n`)})();
