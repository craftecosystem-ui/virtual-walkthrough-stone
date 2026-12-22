import {readFileSync,existsSync,renameSync,createWriteStream} from 'node:fs';import{Readable}from'node:stream';import{pipeline}from'node:stream/promises'
const [,,env,det,dir,...K]=process.argv,tok=readFileSync(env,'utf8').match(/^SKETCHFAB_API_TOKEN=["']?([^"'\r\n]+)/m)[1],D=JSON.parse(readFileSync(det));let i=0,ok=0
await Promise.all([0,1,2,3].map(async()=>{while(i<K.length){const k=K[i++],m=D[k],f=`${dir}/${k}.glb`;if(existsSync(f)){ok++;continue}
if(!m||!m.dl||!['cc0','by'].includes(m.license)||!/^http:\/\/creativecommons.org\/(licenses\/by\/4.0|publicdomain\/zero\/1.0)/.test(m.licenseUrl||'')){console.log(k,'REFUSED licence',m?.license,m?.licenseUrl);continue}
for(let t=0;t<4;t++){try{const r=await fetch(`https://api.sketchfab.com/v3/models/${m.uid}/download`,{headers:{Authorization:'Token '+tok},signal:AbortSignal.timeout(20000)});if(r.status===429){await new Promise(r=>setTimeout(r,15000));continue}if(!r.ok){console.log(k,'HTTP',r.status);break}const u=(await r.json()).glb?.url;if(!u){console.log(k,'no glb');break}
const d=await fetch(u,{signal:AbortSignal.timeout(300000)});await pipeline(Readable.fromWeb(d.body),createWriteStream(f+'.part'));renameSync(f+'.part',f);ok++;console.log(k,'ok');break}catch(e){console.log(k,'retry',e.name)}}}}))
console.log('DONE',ok,'of',K.length)
