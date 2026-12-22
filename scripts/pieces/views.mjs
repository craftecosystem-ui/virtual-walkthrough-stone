/**
 * Orientation check: front, right side, three-quarter and top of pieces, drawn without their baked light.
 *   node scripts/pieces/views.mjs <dir of GLBs> <out.jpg> id,id,...     (front = +z, the way a slot faces)
 */
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import pp from 'puppeteer-core'
import sharp from 'sharp'
const [dir, out, list] = process.argv.slice(2), root = path.resolve(import.meta.dirname, '../..'), ids = list.split(',').filter(Boolean), Q = 190
const html = `<body style="margin:0;background:#333;color:#fff;font:12px sans-serif"><div id=g style="display:grid;grid-template-columns:repeat(8,${Q}px)"></div><script type=importmap>{"imports":{"three":"/nm/three/build/three.module.js","three/addons/":"/nm/three/examples/jsm/"}}</script><script type=module>
import * as T from 'three';import{GLTFLoader}from'three/addons/loaders/GLTFLoader.js';import{MeshoptDecoder}from'three/addons/libs/meshopt_decoder.module.js'
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(${Q},${Q});const L=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
for(const f of ${JSON.stringify(ids)})try{const o=(await L.loadAsync('/m/'+f+'.glb')).scene;o.traverse(m=>{if(!m.isMesh)return;if(!m.geometry.attributes.normal)m.geometry.computeVertexNormals();m.material.vertexColors=false;m.material.metalness=0;m.material.roughness=.8;m.material.side=T.DoubleSide;m.material.needsUpdate=true})
const s=new T.Scene();s.background=new T.Color('#556');s.add(o,new T.HemisphereLight('#fff','#667',1.6));const l=new T.DirectionalLight('#fff',2.6);l.position.set(-2,2.5,2.2);s.add(l);const b=new T.Box3().setFromObject(o),c=b.getCenter(new T.Vector3()),z=b.getSize(new T.Vector3()),R=Math.max(z.x,z.y,z.z)*.56
for(const [n,d] of [['front',[0,0,1]],['right',[1,0,0]],['3/4',[.7,.4,.8]],['top',[0,1,.001]]]){const k=new T.OrthographicCamera(-R*1.1,R*1.1,R*1.1,-R*1.1,.001,1e6),D=R*20;k.position.copy(c).add(new T.Vector3(...d).normalize().multiplyScalar(D));k.near=D*.5;k.far=D*2;k.lookAt(c);k.updateProjectionMatrix();r.render(s,k);const i=new Image();i.src=r.domElement.toDataURL('image/jpeg',.9);await i.decode();const w=document.createElement('div');w.style.position='relative';w.append(i,Object.assign(document.createElement('span'),{textContent:f+' '+n+(n=='front'?' '+[z.x,z.y,z.z].map(v=>+v.toPrecision(3)).join('x'):''),style:'position:absolute;left:2px;top:0'}));g.append(w)}}catch(e){g.append(Object.assign(document.createElement('div'),{textContent:f+' '+e.message,style:'grid-column:span 4'}))}
window.done=1</script>`
const srv = http.createServer((q, s) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') return s.end(html); const p = u.startsWith('/m/') ? path.join(dir, path.basename(u)) : u.startsWith('/nm/') ? path.join(root, 'node_modules', path.normalize(u.slice(4))) : ''; if (!p || !fs.existsSync(p)) { s.statusCode = 404; return s.end() } s.setHeader('content-type', p.endsWith('js') ? 'text/javascript' : 'application/octet-stream'); fs.createReadStream(p).pipe(s) }).listen(0)
const b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
try { const p = await b.newPage(); await p.setViewport({ width: Q * 8, height: 800 }); await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction('window.done', { timeout: 100000 }); await sharp(await p.screenshot({ fullPage: true })).jpeg({ quality: 88 }).toFile(out) } finally { await b.close(); srv.close() }
