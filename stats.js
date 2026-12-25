// Adds the current visit counts to the public list out/stats.json. Counts are downloads of three tiny release files.
const fs=require('fs'),R=process.env.GITHUB_REPOSITORY,H={authorization:'Bearer '+process.env.GITHUB_TOKEN,'user-agent':'turbulence-engine'};
(async()=>{let old=[];try{const g=require('child_process').execSync;g('git fetch -q --depth=1 origin data',{stdio:'ignore'});old=JSON.parse(g('git show FETCH_HEAD:stats.json',{stdio:['ignore','pipe','ignore']}))}catch(e){console.log('no earlier counts')}
  const r=await fetch(`https://api.github.com/repos/${R}/releases/tags/counter`,{headers:H});if(!r.ok)throw Error('release '+r.status);const c=Object.fromEntries((await r.json()).assets.map(a=>[a.name.replace('.txt',''),a.download_count]));
  old.push({at:new Date().toISOString().slice(0,16)+'Z',...c});fs.writeFileSync('out/stats.json',JSON.stringify(old.slice(-1500)).replace(/\},/g,'},\n'));console.log(old[old.length-1])})().catch(e=>{console.error(e);process.exit(1)});
