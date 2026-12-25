// Adds the current visit counts to the public list out/stats.json. Counts are downloads of three tiny release files.
const fs=require('fs'),R=process.env.GITHUB_REPOSITORY,H={authorization:'Bearer '+process.env.GITHUB_TOKEN,'user-agent':'turbulence-engine'};
(async()=>{let old=[];try{const r=await fetch(`https://raw.githubusercontent.com/${R}/data/stats.json`);if(r.ok)old=await r.json()}catch(e){}
  const r=await fetch(`https://api.github.com/repos/${R}/releases/tags/counter`,{headers:H});if(!r.ok)throw Error('release '+r.status);const c=Object.fromEntries((await r.json()).assets.map(a=>[a.name.replace('.txt',''),a.download_count]));
  old.push({at:new Date().toISOString().slice(0,16)+'Z',...c});fs.writeFileSync('out/stats.json',JSON.stringify(old.slice(-1500)).replace(/\},/g,'},\n'));console.log(old[old.length-1])})().catch(e=>{console.error(e);process.exit(1)});
