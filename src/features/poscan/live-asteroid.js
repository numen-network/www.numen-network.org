import { FinalityMeter } from "./finality-meter.js";
// Real indexed PoScan geometry, using the Geometry Intelligence GraphQL schema.
export async function decodeLiveMesh(obj, topo) {
  async function unzip(hex) {
    if(typeof hex!=='string'||hex.length>10000002||!/^0x(?:[0-9a-f]{2})+$/i.test(hex)) throw Error('Invalid geometry');
    const bytes=Uint8Array.from(hex.slice(2).match(/../g),x=>parseInt(x,16));
    const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
    const chunks=[];let size=0;
    try {while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>30000000)throw Error('Geometry too large');chunks.push(value);}} finally {await reader.cancel();}
    return new DataView(await new Blob(chunks).arrayBuffer());
  }
  if(!obj||!topo||obj.protocol!==topo.id)throw Error('Topology mismatch');
  const [v,f]=await Promise.all([unzip(obj.vertices),unzip(topo.faces)]);
  const n=v.byteLength/24,m=f.byteLength/6;
  if(!Number.isInteger(n)||!Number.isInteger(m)||n<3||n>65536||m<1||m>100000|| (obj.vertexCount!=null&&Number(obj.vertexCount)!==n))throw Error('Invalid mesh counts');
  const vertices=[],faces=[],lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<n;i++){const p=[0,1,2].map(j=>v.getFloat64(i*24+j*8,true));p.forEach((x,j)=>{if(!Number.isFinite(x))throw Error('Invalid vertex');lo[j]=Math.min(lo[j],x);hi[j]=Math.max(hi[j],x);});vertices.push(p);}
  const center=lo.map((x,j)=>x/2+hi[j]/2);let radius=0;
  for(const p of vertices){for(let j=0;j<3;j++)p[j]-=center[j];radius=Math.max(radius,Math.hypot(...p));}
  if(!Number.isFinite(radius)||radius<=0)throw Error('Invalid radius');
  for(const p of vertices)for(let j=0;j<3;j++)p[j]/=radius;
  for(let i=0;i<m;i++){const t=[0,1,2].map(j=>f.getUint16(i*6+j*2,true));if(t.some(x=>x>=n))throw Error('Invalid face');faces.push(t);}
  return {vertices,faces};
}
export function parseOBJ(text){
 if(typeof text!=='string'||text.length>10000000)throw Error('Invalid OBJ');
 const vertices=[],faces=[];for(const line of text.split(/\r?\n/)){const a=line.trim().split(/\s+/);if(a[0]==='v'){const p=a.slice(1,4).map(Number);if(p.length!==3||!p.every(Number.isFinite))throw Error('Invalid vertex');vertices.push(p);}if(a[0]==='f'){const t=a.slice(1).map(x=>Number(x.split('/')[0])-1);if(t.length!==3)throw Error('Expected triangles');faces.push(t);}}
 if(!vertices.length||!faces.length||faces.some(t=>t.some(i=>!Number.isInteger(i)||i<0||i>=vertices.length)))throw Error('Invalid mesh');
 const center=[0,1,2].map(j=>vertices.reduce((s,p)=>s+p[j],0)/vertices.length);for(const p of vertices)for(let j=0;j<3;j++)p[j]-=center[j];const r=vertices.reduce((m,p)=>Math.max(m,Math.hypot(...p)),0);if(!r)throw Error('Empty mesh');return {vertices:vertices.map(p=>p.map(x=>x/r)),faces};
}
export function mountV2(){
 const canvas=document.querySelector('#v2-mesh');if(!canvas)return ()=>{};
 const $=id=>document.getElementById(id),detail=$('v2-mesh-detail'),pause=$('v2-pause'),chain=$('v25-chain'),brackets=$('v26-brackets');
 let dead=false,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,raf,timer,observer,renderer,scene,camera,T,material,controller,history=[],finalized=null,latest=null,active=null,flight=null,shift=null;
 const meter=new FinalityMeter();
 const orbit=$('v29-orbit'),connection=$('v29-connection');let rx=0,ry=0,zoom=1,drag=null,lastTouch=0, pinch=0;const pointers=new Map();
 const status=(state,text)=>{connection.dataset.state=state;connection.textContent=text;};
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 orbit.onpointerdown=e=>{orbit.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);drag=[e.clientX,e.clientY];pinch=0;lastTouch=performance.now();};
 orbit.onpointermove=e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,[e.clientX,e.clientY]);if(pointers.size===2){const [a,b]=[...pointers.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch>0)zoom=clamp(zoom*d/pinch,.65,1.25);pinch=d;}else if(drag){ry+=(e.clientX-drag[0])*.012;rx=clamp(rx+(e.clientY-drag[1])*.012,-1.5,1.5);}drag=[e.clientX,e.clientY];lastTouch=performance.now();};
 orbit.onpointerup=orbit.onpointercancel=orbit.onlostpointercapture=e=>{pointers.delete(e.pointerId);drag=pointers.size?[...pointers.values()][0]:null;pinch=0;lastTouch=performance.now();};
 orbit.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.65,1.25);lastTouch=performance.now();},{passive:false});
 orbit.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-'].includes(e.key))return;e.preventDefault();if(e.key==='ArrowLeft')ry-=.15;if(e.key==='ArrowRight')ry+=.15;if(e.key==='ArrowUp')rx=clamp(rx-.15,-1.5,1.5);if(e.key==='ArrowDown')rx=clamp(rx+.15,-1.5,1.5);if(['+','='].includes(e.key))zoom=clamp(zoom+.1,.65,1.25);if(e.key==='-')zoom=clamp(zoom-.1,.65,1.25);lastTouch=performance.now();};
 const cache=new Map(),models=new Map(),fmt=n=>n==null?'—':n.toLocaleString('en-US'),ns='http://www.w3.org/2000/svg';
 const sync=()=>{pause.innerHTML=paused?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5v14l11-7z" fill="currentColor"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5v14M15 5v14" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>';pause.title=paused?'Play animation':'Pause animation';pause.setAttribute('aria-label',paused?'Play animation':'Pause animation');pause.setAttribute('aria-pressed',String(paused));canvas.closest('.v26-art').classList.toggle('is-paused',paused);};pause.onclick=()=>{paused=!paused;sync();};sync();
 async function rpc(method,params=[]){const res=await fetch('https://rpc.numen-network.org',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:controller.signal,cache:'no-store'});if(!res.ok)throw Error('RPC unavailable');const j=await res.json();if(j.error||j.result==null)throw Error(method);return j.result;}
 async function head(hash){const h=await rpc('chain_getHeader',hash?[hash]:[]);return {height:BigInt(h.number),parent:h.parentHash,hash:hash||await rpc('chain_getBlockHash',[Number(BigInt(h.number))])};}
 async function mesh(b){if(cache.has(b.hash))return cache.get(b.hash);const obj=await rpc('poscan_getObject',[b.hash]);const data=parseOBJ(typeof obj==='string'?obj:obj.obj);cache.set(b.hash,data);return data;}
 function make(data){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data.vertices.flat(),3));g.setIndex(data.faces.flat());g.computeVertexNormals();const m=new T.Mesh(g,material);m.add(new T.LineSegments(new T.WireframeGeometry(g),new T.LineBasicMaterial({color:0x17293d,transparent:true,opacity:.48,depthWrite:false})));scene.add(m);return m;}
 function remove(m){if(!m)return;scene.remove(m);m.geometry.dispose();m.children[0].geometry.dispose();m.children[0].material.dispose();}
 function node(tag,attrs,parent){const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);parent.append(e);return e;}
 function isFinal(b){return finalized!==null&&b.height<=finalized;}
 function drawChain(offset=0){chain.replaceChildren();brackets.replaceChildren();const compact=matchMedia("(max-width:600px)").matches, visible=compact?history.slice(-5):history, step=compact?135:90;for(const [hash,m] of models)m.visible=visible.some(b=>b.hash===hash);visible.forEach((b,i)=>{const x=50+i*step+offset,c=isFinal(b)?'#23966b':'#8055cc',g=node('g',{transform:`translate(${x} 315)`},chain);if(i< visible.length-1)node('path',{d:`M27 0 h${step-54}`,stroke:isFinal(b)&&isFinal(visible[i+1])?'#23966b':'#999ba3',fill:'none'},g);node('path',{d:'M-27 -15 L0 -29 L27 -15 V16 L0 30 L-27 16 Z M-27 -15 L0 -1 L27 -15 M0 -1 V30',stroke:c,fill:c,'fill-opacity':'.06','stroke-width':'1.3'},g);const t=node('text',{y:45,class:'v213-block-number'},g);t.textContent='#'+fmt(b.height);const m=models.get(b.hash);if(m)m.position.set(x,400-315,0);});for(const [yes,name,c] of [[true,'FINALIZED','#23966b'],[false,'UNFINALIZED','#8055cc']]){const ids=visible.map((b,i)=>isFinal(b)===yes?i:-1).filter(i=>i>=0);if(!ids.length)continue;const a=50+ids[0]*step,b=50+ids.at(-1)*step;node('path',{d:`M${a} 372 v5 H${b} v-5`,stroke:c,fill:'none'},brackets);const t=node('text',{x:(a+b)/2,y:393,class:"v213-bracket-label",style:`fill:${c};font-size:10px`},brackets);t.textContent=name;}}
 function placeHistory(next){for(const [hash,m] of models)if(!next.some(b=>b.hash===hash)){remove(m);models.delete(hash);}history=next;for(const b of history){if(!models.has(b.hash)&&cache.has(b.hash)){const m=make(cache.get(b.hash));m.scale.setScalar(17);m.rotation.set(.2,.5,0);models.set(b.hash,m);}}drawChain();for(const key of cache.keys())if(!history.some(b=>b.hash===key))cache.delete(key);}
 function show(b){remove(active);active=make(cache.get(b.hash));active.position.set(320,214,0);active.scale.setScalar(75*zoom);active.rotation.set(rx,ry,0);}
 async function poll(){
 if(dead)return;if(document.hidden){timer=setTimeout(poll,2500);return;}
 controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),18000);
 try{
 const finalTask=rpc('chain_getFinalizedHead').then(head).catch(()=>null);
 const best=await head();if(dead)return;
 await mesh(best);if(dead)return;
 const changed=history.at(-1)?.hash!==best.hash;
 const sequential=history.at(-1)?.hash===best.parent;
 if(!active){show(best);renderer.render(scene,camera);}
 latest=best.height;$('v25-latest').textContent=fmt(latest);status('live','PoScan Live');detail.textContent='';
 const heights=Array.from({length:Number(best.height<6n?best.height+1n:7n)},(_,i)=>best.height-BigInt(i));
 const next=(await Promise.all(heights.map(async(h,i)=>{if(!i)return best;const hash=await rpc('chain_getBlockHash',[Number(h)]);return history.find(b=>b.hash===hash)||head(hash);}))).reverse();
 if(next.some((b,i)=>i>0&&b.parent!==next[i-1].hash))throw Error('Chain changed');
 const f=await finalTask;if(dead)return;finalized=f?.height??null;$('v25-final').textContent=fmt(finalized);
 const average=f?meter.observe(next,f.height,performance.now()):null;$('v210-finality').textContent=average===null?'Measuring…':average.toFixed(1)+'s';
 if(changed&&active&&sequential&&!paused){show(best);flight={start:performance.now(),next,best};}else{placeHistory(next);if(changed)show(best);}
 await Promise.allSettled(next.filter(b=>!cache.has(b.hash)).map(mesh));if(dead)return;
 if(!flight)placeHistory(next);
 }catch{if(!dead){meter.reset();$('v210-finality').textContent='Measuring…';status('offline','PoScan Offline');detail.textContent='Live data unavailable · retrying';}}finally{clearTimeout(timeout);if(!dead)timer=setTimeout(poll,2500);}}
 async function init(){try{T=await import('https://esm.sh/three@0.170.0');if(dead)return;scene=new T.Scene();camera=new T.OrthographicCamera(0,640,400,0,.1,1000);camera.position.z=500;scene.add(new T.HemisphereLight(0xdce5ed,0x777b83,1.05));const light=new T.DirectionalLight(0xfff1dd,2.45);light.position.set(-200,300,500);scene.add(light);const fill=new T.DirectionalLight(0xe5edff,.65);fill.position.set(250,-100,350);scene.add(fill);material=new T.MeshStandardMaterial({color:0xb5afa4,roughness:.95,flatShading:true});renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,matchMedia("(pointer: coarse)").matches?1.25:1.8));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;const resize=()=>{renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);drawChain();};observer=new ResizeObserver(resize);observer.observe(canvas);resize();let lastFrame=0;const tick=now=>{if(dead)return;raf=requestAnimationFrame(tick);if(document.hidden||!canvas.getClientRects().length||canvas.getBoundingClientRect().bottom<0||canvas.getBoundingClientRect().top>innerHeight)return;const dt=Math.min(50,now-lastFrame);if(dt< (matchMedia("(pointer: coarse)").matches?30:15))return;lastFrame=now;if(active&&!flight){if(!paused&&!drag&&now-lastTouch>1500)ry+=.00048*dt;active.rotation.set(rx,ry,0);active.scale.setScalar(75*zoom);}if(flight){const t=paused?1:Math.min(1,(now-flight.start)/1100),e=t*t*(3-2*t);active.position.set(320+270*e,214-129*e+40*Math.sin(Math.PI*e),0);active.scale.setScalar(75*zoom*(1-e)+17*e);if(t===1){placeHistory(flight.next);show(flight.best);flight=null;shift={start:now};}}if(shift){const t=paused?1:Math.min(1,(now-shift.start)/400);drawChain(12*(1-t));if(t===1)shift=null;}renderer.render(scene,camera);};raf=requestAnimationFrame(tick);poll();}catch{if(!dead){status('offline','PoScan unavailable');detail.textContent='3D viewer unavailable';}}}
 init();return ()=>{dead=true;clearTimeout(timer);controller?.abort();cancelAnimationFrame(raf);observer?.disconnect();remove(active);for(const m of models.values())remove(m);material?.dispose();renderer?.dispose();};
}
