/* ====================== DUEL — MOTEUR 3D (Three.js r160, WebGL) ======================
   Le jeu garde sa logique (grille, collisions, tirs). Ce fichier construit le MONDE 3D réel :
   géométrie (murs, sols, escaliers, plafonds), lumières, ombres, ciel, brouillard, personnages
   articulés, armes 3D en vue subjective, coffres, particules, traînées, impacts, douilles.
   Repère : x jeu -> x three ; y jeu -> z three ; hauteur -> y three. */
const G3={ok:false,on:false,fpsN:0,fpsT:0,fps:0,active(){return false;},show(){},render(){},renderStage(){},onShot(){},stageSet(){},stageAnim(){},stageDrag(){}};
(function(){
const gl=document.getElementById('gl');
if(typeof THREE==='undefined'||!gl){ G3.err='Three.js absent'; return; }
let R,scene,cam,sun,hemi,pl,skyM,world=null,vmScene,vmCam,vmLight,vmG=null,vmKey='',vmHands=null,flashL;
const WH=1.3, rigs=new Map(), fxs=[], decals=[], texCache=new Map(), clock={t:performance.now()};
const LAMPS=[]; let lampL=[], flashSpot=null, flashCone=null, flashOn=false, lampT=0;
let SKYU=null, lootObjs=new Map(), siteObjs=[], siteRef=null, spikeObj=null, cur=null, curTh=null, curChests=null, chestObjs=[], stormM=null, qlev=-1, pixR=1, flashT=0, adsK=0, vmBob=0, shotKick=0;
try{
  R=new THREE.WebGLRenderer({canvas:gl,antialias:true,alpha:false,powerPreference:'high-performance'});
  R.autoClear=true; R.shadowMap.enabled=true; R.shadowMap.type=THREE.PCFSoftShadowMap; R.outputColorSpace=THREE.SRGBColorSpace;
  R.toneMapping=THREE.ACESFilmicToneMapping; R.toneMappingExposure=1.05;
  if(!R.getContext()) throw new Error('no ctx');
}catch(err){ G3.err=String(err); return; }
scene=new THREE.Scene(); cam=new THREE.PerspectiveCamera(70,16/9,.03,260); cam.rotation.order='YXZ'; scene.add(cam);
hemi=new THREE.HemisphereLight(0xcfe0ff,0x33353c,1.2); scene.add(hemi);
sun=new THREE.DirectionalLight(0xfff0d8,2.4); sun.castShadow=true; sun.shadow.camera.left=-22; sun.shadow.camera.right=22; sun.shadow.camera.top=22; sun.shadow.camera.bottom=-22; sun.shadow.camera.near=1; sun.shadow.camera.far=120; sun.shadow.bias=-.0006; sun.shadow.normalBias=.03; scene.add(sun); scene.add(sun.target);
pl=new THREE.PointLight(0xffe2b0,0,9,1.6); scene.add(pl);
for(let i=0;i<6;i++){ const L=new THREE.PointLight(0xffd9a0,0,6.5,1.5); L.visible=false; scene.add(L); lampL.push(L); }
flashSpot=new THREE.SpotLight(0xfff2d8,0,20,.30,.55,1.3); flashSpot.visible=false; scene.add(flashSpot); scene.add(flashSpot.target);
flashCone=new THREE.Mesh(new THREE.ConeGeometry(1,1,28,1,true),new THREE.ShaderMaterial({uniforms:{k:{value:.1}},transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false,
  vertexShader:'varying vec3 vN; varying vec3 vV; varying float vA; void main(){ vA=clamp(.5-position.y,0.,1.); vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
  fragmentShader:'varying vec3 vN; varying vec3 vV; varying float vA; uniform float k; void main(){ float f=abs(dot(normalize(vN),normalize(vV))); float a=pow(1.-f,1.5)*(1.-vA)*(1.-vA)*k+.012*(1.-vA); gl_FragColor=vec4(vec3(1.,.93,.75)*a,a); }'})); flashCone.visible=false; flashCone.frustumCulled=false; scene.add(flashCone);
flashL=new THREE.PointLight(0xffb060,0,7,1.8); scene.add(flashL);
vmScene=new THREE.Scene(); vmCam=new THREE.PerspectiveCamera(58,16/9,.01,10); vmScene.add(vmCam);
vmScene.add(new THREE.HemisphereLight(0xdfe8ff,0x40434a,2.1)); vmLight=new THREE.DirectionalLight(0xffffff,2.2); vmLight.position.set(.4,1,.6); vmScene.add(vmLight);
const vmFlashL=new THREE.PointLight(0xffa850,0,2.5,1.5); vmScene.add(vmFlashL);
G3.ok=true; G3.R=R; G3.scene=scene; try{ if(typeof MDL!=='undefined') MDL.load(); }catch(e){}

/* ---------- utilitaires ---------- */
const AN=()=>{ try{ return Math.min(R.capabilities.getMaxAnisotropy(),[2,4,8,16][S.set.quality|0]||4); }catch(e){ return 4; } };
function u32tex(a,w,h,rep){ if(a&&a.hi){ const t=new THREE.CanvasTexture(a.hi); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=rep?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping; t.anisotropy=AN(); return t; } const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d'); const id=g.createImageData(w,h); new Uint32Array(id.data.buffer).set(a); g.putImageData(id,0,0);
  let src=c; if((S.set.quality|0)>=2&&w<=128&&h<=128){ /* sur-échantillonnage x4 lissé + grain fin : textures de base 64 px nettement moins floues de près */
    const k=4, c2=document.createElement('canvas'); c2.width=w*k; c2.height=h*k; const g2=c2.getContext('2d'); g2.imageSmoothingEnabled=true; g2.imageSmoothingQuality='high';
    /* bords : on étire sur 3 passes progressives pour limiter le halo */ g2.drawImage(c,0,0,w*2,h*2); g2.drawImage(c2,0,0,w*2,h*2,0,0,w*k,h*k);
    const id2=g2.getImageData(0,0,w*k,h*k), d=id2.data; let sd=(w*131+h*17)|0; for(let i=0;i<d.length;i+=4){ sd=(sd*1664525+1013904223)|0; const n=((sd>>>24)-128)*.09; d[i]=Math.max(0,Math.min(255,d[i]+n)); d[i+1]=Math.max(0,Math.min(255,d[i+1]+n)); d[i+2]=Math.max(0,Math.min(255,d[i+2]+n)); }
    g2.putImageData(id2,0,0); src=c2; }
  const t=new THREE.CanvasTexture(src); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=rep?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping; t.anisotropy=AN(); return t; }
function tex(a,w,h){ let t=texCache.get(a); if(!t){ t=u32tex(a,w||64,h||64,true); texCache.set(a,t); } return t; }
function glowTex(){ if(glowTex.t) return glowTex.t; const c=document.createElement('canvas'); c.width=c.height=64; const g=c.getContext('2d'); const r=g.createRadialGradient(32,32,0,32,32,32); r.addColorStop(0,'rgba(255,255,255,1)'); r.addColorStop(.35,'rgba(255,255,255,.45)'); r.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=r; g.fillRect(0,0,64,64); return glowTex.t=new THREE.CanvasTexture(c); }
function decalTex(){ if(decalTex.t) return decalTex.t; const c=document.createElement('canvas'); c.width=c.height=64; const g=c.getContext('2d'); const r=g.createRadialGradient(32,32,2,32,32,30); r.addColorStop(0,'rgba(10,10,12,.95)'); r.addColorStop(.5,'rgba(25,25,28,.7)'); r.addColorStop(1,'rgba(25,25,28,0)'); g.fillStyle=r; g.fillRect(0,0,64,64); for(let i=0;i<8;i++){ g.fillStyle='rgba(0,0,0,.6)'; g.fillRect(32+Math.cos(i)*14,32+Math.sin(i)*14,2,2);} return decalTex.t=new THREE.CanvasTexture(c); }
const C=(c)=>new THREE.Color(c);
const lam=(c,o)=>new THREE.MeshLambertMaterial(Object.assign({color:c},o||{}));
const BG=new THREE.BoxGeometry(1,1,1);
function bx(parent,w,h,d,mat,x,y,z,cast){ const m=new THREE.Mesh(BG,mat); m.scale.set(w,h,d); m.position.set(x||0,y||0,z||0); m.castShadow=cast!==false; parent.add(m); return m; }
function cyl(parent,r,len,mat,x,y,z){ const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,10),mat); m.rotation.x=Math.PI/2; m.position.set(x||0,y||0,z||0); parent.add(m); return m; }
function rgb(a){ return 'rgb('+a.join(',')+')'; }

/* ---------- qualité ---------- */
function applyFog(){ if(!scene.fog) return; const gx=G3.gx||GX(), br=!!(cur&&cur.br), k=GXDIST[gx.dist|0], n0=br?14:9, f0=br?112:56; const f=f0*k*(gx.fog===2?.8:1)*(G3.tod===2?.72:1); scene.fog.near=gx.fog===0?f*.97:n0*(gx.fog===2?.45:1)*Math.min(1,k+.2); scene.fog.far=gx.fog===0?f*1.0:f; }
function applyQ(){ const q=S.set.quality|0, gx=GX(), key=q+'|'+(S.set.res||1)+'|'+JSON.stringify(gx); if(key===qlev) return; qlev=key; G3.gx=gx; try{ const an=[1,4,R.capabilities.getMaxAnisotropy()][gx.tex|0]; texCache.forEach(t=>{ if(t.anisotropy!==an){ t.anisotropy=an; t.needsUpdate=true; } }); }catch(e){}
  cam.far=Math.max(70,260*GXDIST[gx.dist|0]); cam.updateProjectionMatrix(); applyFog();
  const dpr=window.devicePixelRatio||1;
  // Priorité à une cadence stable en navigateur : éviter les buffers et ombres démesurés.
  G3.dprCap=Math.min(3,dpr); pixR=pixScale();
  R.shadowMap.enabled=!!gx.sh; sun.castShadow=!!gx.sh;
  const ms=[512,768,1024,2048][Math.min(3,q)];
  sun.shadow.mapSize.set(ms,ms);
  if(sun.shadow.map){ sun.shadow.map.dispose(); sun.shadow.map=null; }
  if(world) world.traverse(o=>{ if(o.material) o.material.needsUpdate=true; }); G3.sz=null; }
/* Résolution de rendu : calculée en PIXELS PHYSIQUES (devicePixelRatio) avec un budget par niveau, pour que le monde 3D soit net sur téléphone.
   (Avant : fraction de la taille CSS -> sur un écran 2340 px le monde était rendu en ~700 px puis agrandi x3.) */
function pixScale(){ const dpr=Math.min(3,window.devicePixelRatio||1), q=Math.min(3,S.set.quality|0), MP=[1.5,2.2,3.2,5.0][q]*1e6, css=Math.max(1,innerWidth*innerHeight);
  return Math.max(.5,Math.min(dpr,Math.sqrt(MP/css))*Math.min(1.25,Math.max(.5,S.set.res||1))); }
function fit(){ pixR=pixScale(); const dy=G3.dyn||1, W=Math.max(2,Math.floor(innerWidth*pixR*dy)), H=Math.max(2,Math.floor(innerHeight*pixR*dy)); G3.res=W+'x'+H; if(G3.sz!==W+'x'+H){ G3.sz=W+'x'+H; R.setPixelRatio(1); R.setSize(W,H,false); cam.aspect=W/H; vmCam.aspect=W/H; vmCam.updateProjectionMatrix(); } }

/* ---------- FAÇADES : étages, vitrines, enseignes, fausses pubs (visuel seulement, la grille ne change pas) ---------- */
const FAC={cache:new Map(),UP:1.75};
function hsh(a,b,c){ let h=(a*374761393+b*668265263+(c||0)*2147483647)|0; h=(h^(h>>>13))*1274126177|0; return ((h^(h>>>16))>>>0)/4294967296; }
function cvt(key,w,h,fn){ let t=FAC.cache.get(key); if(t) return t; const c=document.createElement('canvas'); c.width=w; c.height=h; fn(c.getContext('2d'),w,h); t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=AN(); t.generateMipmaps=true; t.minFilter=THREE.LinearMipmapLinearFilter; FAC.cache.set(key,t); return t; }
const SHOPN=[['BOULANGERIE','PHARMACIE','CAFÉ DU COIN','TABAC','FLEURISTE','LIBRAIRIE','HÔTEL MODERNE','BRASSERIE','FROMAGERIE','OPTIQUE','BANQUE ÉCLAIR','CINÉMA'],
 ['RAMEN','KONBINI 24H','PACHINKO','KARAOKÉ','SUSHI BAR','NEO TECH','NEO BANK','GAME CENTER','IZAKAYA','DRUG STORE','BOOKS','CLINIQUE'],
 ['ÉPICES','TAPIS','THÉ MENTHE','BIJOUX','POTERIE','DATTES','SOIERIES','CAFÉ MAURE'],
 ['MARINE SHOP','CAFÉ DU PORT','ÉQUIPEMENT','LOGISTIQUE','FISH & CHIPS','BAR LE PHARE','OUTILLAGE','ATELIER']];
const SHOPC=[['#b3262f','#1f5d3b','#2a4a8a','#8a5a1f','#6b2a6b','#1b6f78','#222831','#a8452a'],['#ff2a8a','#19d3ff','#ffd21f','#7a5cff','#ff6a1f','#25e08a','#ff3a3a','#b0ff2a'],['#b8482a','#2a6a8a','#a8801f','#7a2a3a','#2f7a4a','#8a4a1f','#6a3a8a','#3a5a2a'],['#d8601f','#2a5a8a','#3a3f48','#a8281f','#1f6a5a','#c8a01f','#4a4f58','#2a4a6a']];
const ADS=[['FIZZ COLA','Goûte l\'éclair !','#e8212a','#fff'],['NOVA MOBILE','Le futur dans ta poche','#2a5cff','#fff'],['SKYJET','Décolle demain','#0f9ad8','#fff'],['TURBO ENERGY','Plus vite. Plus fort.','#ffcf1f','#1a1a1a'],['PIXEL PLAY','Joue sans limites','#7a3cff','#fff'],['BURGER BARON','Le roi du goût','#f08a1f','#fff'],['URBAN WEAR','Soldes -50%','#111','#ffe14a'],['MEGA CINÉ','Ce soir 20h30','#b01a5a','#fff'],['BLUE BANK','Votre avenir, simplifié','#14418f','#fff'],['SPEEDY KICKS','Cours autrement','#18b86a','#fff']];
function shopTex(th,i,night){ return cvt('shop'+th+'_'+i+(night?'n':'d'),128,166,(g,w,h)=>{
  const names=SHOPN[th]||SHOPN[0], cols=SHOPC[th]||SHOPC[0], nm=names[i%names.length], col=cols[(i*3+1)%cols.length], wallc=['#d9cdb4','#bfc4c9','#cdb48a','#a9a29a'][th]||'#c8c0b0';
  g.fillStyle=night?'#12131c':wallc; g.fillRect(0,0,w,h);
  g.fillStyle=night?'#1b1d2c':'rgba(0,0,0,.12)'; g.fillRect(0,0,w,3);
  g.fillStyle=col; g.fillRect(6,5,w-12,30); g.strokeStyle='rgba(255,255,255,.55)'; g.lineWidth=2; g.strokeRect(6,5,w-12,30);
  if(night||th===1){ g.shadowColor=col; g.shadowBlur=10; }
  g.fillStyle='#fff'; g.textAlign='center'; g.textBaseline='middle'; let fs=20; g.font='900 '+fs+'px system-ui,Arial'; while(g.measureText(nm).width>w-24&&fs>8){ fs--; g.font='900 '+fs+'px system-ui,Arial'; } g.fillText(nm,w/2,21); g.shadowBlur=0;
  const stripe=(y0,y1)=>{ for(let k=0;k<8;k++){ g.fillStyle=k%2?'#fff':col; g.fillRect(6+k*(w-12)/8,y0,(w-12)/8,y1-y0); } };
  if(th===0||th===2) stripe(36,46);
  const gy=th===0||th===2?50:42, gh2=h-gy-26; g.fillStyle='#0b0e14'; g.fillRect(8,gy-2,w-16,gh2+4);
  const gr=g.createLinearGradient(0,gy,0,gy+gh2); gr.addColorStop(0,night?'#ffe9b0':'#8fb4c8'); gr.addColorStop(1,night?'#ffb860':'#3e5668'); g.fillStyle=gr; g.fillRect(11,gy+1,w-22,gh2-2);
  for(let s=0;s<3;s++){ const sy=gy+10+s*(gh2-16)/3; g.fillStyle='rgba(40,26,12,.8)'; g.fillRect(14,sy+13,w-28,3);
    for(let k=0;k<6;k++){ g.fillStyle=cols[(i+s*2+k*3)%cols.length]; const bw=8+((k*5+s*3+i)%6); g.fillRect(16+k*18,sy+13-bw*.9,bw,bw*.9); } }
  g.fillStyle='rgba(255,255,255,.14)'; g.beginPath(); g.moveTo(14,gy+2); g.lineTo(46,gy+2); g.lineTo(22,gy+gh2-2); g.lineTo(14,gy+gh2-2); g.fill();
  g.fillStyle='#14161c'; g.fillRect(w/2-16,h-60,32,34); g.fillStyle=night?'#ffd890':'#55708a'; g.fillRect(w/2-13,h-57,26,28); g.fillStyle='#e8e8e8'; g.fillRect(w/2+9,h-45,3,6);
  g.fillStyle='#ffdf3a'; g.font='800 8px system-ui'; g.fillText(th===1?'営業中 OPEN':'OUVERT',w/2,h-64);
  g.fillStyle=night?'#0a0b10':'#4a4540'; g.fillRect(0,h-24,w,24); g.fillStyle='rgba(255,255,255,.08)'; for(let k=0;k<5;k++) g.fillRect(k*26,h-24,2,24);
}); }
function upperTex(th,v,night){ return cvt('up'+th+'_'+v+(night?'n':'d'),128,224,(g,w,h)=>{
  const PL=[[['#e6dcc4','#cdbf9f'],['#e3b8a0','#c99478'],['#c9d6cf','#a5b8ae']],[['#8d94a3','#6d7585'],['#d6a0b0','#b87d90'],['#9fc7b8','#7aa89a']],[['#d8b98a','#c09a66'],['#e0c9a0','#c4a878'],['#c98f6a','#a8704e']],[['#a65a3a','#8a4a30'],['#7f8a96','#626d79'],['#b8a070','#9a8458']]], pal=(PL[th]||PL[0])[v%3];
  g.fillStyle=night?'#10121a':pal[0]; g.fillRect(0,0,w,h); if(!night){ g.fillStyle=pal[1]; for(let y=0;y<h;y+=14) g.fillRect(0,y,w,1); }
  for(let f=0;f<2;f++){ const y0=14+f*104, ww=44, wh=60, x0=(w-ww)/2, lit=night?hsh(v,f,th)<.65:hsh(v,f,7)<.15, hue=['#ffd890','#9ad8ff','#ffe9c0','#ff9ad0'][(v+f)%4];
    g.fillStyle=pal[1]; g.fillRect(x0-5,y0-5,ww+10,wh+10);
    const grd=g.createLinearGradient(0,y0,0,y0+wh); if(lit){ grd.addColorStop(0,hue); grd.addColorStop(1,'#ffb060'); } else { grd.addColorStop(0,'#3b556a'); grd.addColorStop(1,'#10202e'); }
    g.fillStyle=grd; g.fillRect(x0,y0,ww,wh); g.fillStyle='#1a1a1a'; g.fillRect(x0+ww/2-1,y0,2,wh); g.fillRect(x0,y0+wh*.42,ww,2);
    if(!lit&&!night){ g.fillStyle='rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(x0+4,y0+2); g.lineTo(x0+20,y0+2); g.lineTo(x0+6,y0+wh-4); g.lineTo(x0+4,y0+wh-4); g.fill(); }
    g.fillStyle=pal[1]; g.fillRect(x0-8,y0+wh+4,ww+16,5);
    const k=(v+f*2)%5;
    if(k===0&&th===0){ g.fillStyle='#1b1d22'; g.fillRect(x0-14,y0+wh-6,ww+28,3); for(let q=0;q<10;q++) g.fillRect(x0-12+q*6.2,y0+wh-24,2,20); g.fillRect(x0-14,y0+wh-24,ww+28,2); }
    else if(k===1){ g.fillStyle=['#2f6b4a','#6b2f2f','#2f4a6b'][v%3]; g.fillRect(x0-14,y0,11,wh); g.fillRect(x0+ww+3,y0,11,wh); }
    else if(k===2&&th!==2){ g.fillStyle='#c8ccd0'; g.fillRect(x0+ww+6,y0+wh+8,26,20); g.fillStyle='#444'; g.fillRect(x0+ww+9,y0+wh+11,20,14); }
    else if(k===3&&th===2){ g.fillStyle='#7a2a2a'; g.fillRect(x0-12,y0-10,ww+24,10); for(let q=0;q<6;q++){ g.fillStyle=q%2?'#fff':'#7a2a2a'; g.fillRect(x0-12+q*(ww+24)/6,y0-10,(ww+24)/6,10); } }
    else if(k===4&&th===1){ g.fillStyle=['#ff2a8a','#19d3ff','#ffd21f'][v%3]; g.shadowColor=g.fillStyle; g.shadowBlur=10; g.fillRect(x0-18,y0+4,5,wh-8); g.shadowBlur=0; }
  }
  g.fillStyle=pal[1]; g.fillRect(0,h-10,w,10); g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(0,h-10,w,2);
}); }
function adTex(th,i,night){ return cvt('ad'+i+(night?'n':'d'),128,224,(g,w,h)=>{
  const a=ADS[i%ADS.length]; g.fillStyle='#222'; g.fillRect(0,0,w,h); g.fillStyle=a[2]; g.fillRect(6,10,w-12,h-60);
  const gr=g.createLinearGradient(0,10,0,h-50); gr.addColorStop(0,'rgba(255,255,255,.28)'); gr.addColorStop(1,'rgba(0,0,0,.28)'); g.fillStyle=gr; g.fillRect(6,10,w-12,h-60);
  g.fillStyle=a[3]; g.globalAlpha=.9; g.beginPath(); g.arc(w/2,70,34,0,6.3); g.fill(); g.globalAlpha=1; g.fillStyle=a[2]; g.beginPath(); g.arc(w/2,70,24,0,6.3); g.fill(); g.fillStyle=a[3]; g.font='900 30px system-ui'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(a[0][0],w/2,72);
  let fs=17; g.font='900 '+fs+'px system-ui'; while(g.measureText(a[0]).width>w-20&&fs>8){ fs--; g.font='900 '+fs+'px system-ui'; } g.fillText(a[0],w/2,128);
  g.font='700 10px system-ui'; g.globalAlpha=.9; g.fillText(a[1],w/2,152); g.globalAlpha=1;
  g.fillStyle='rgba(255,255,255,.9)'; g.fillRect(24,166,w-48,2); g.fillStyle='#ddd'; g.font='700 8px system-ui'; g.fillText('PUBLICITÉ — SIMULATION',w/2,h-36);
  g.fillStyle='#555'; g.fillRect(0,h-26,w,6); g.fillStyle='#333'; g.fillRect(w/2-3,h-20,6,20);
}); }
function awnTex(th,i){ return cvt('awn'+th+'_'+i,64,16,(g,w,h)=>{ const cols=SHOPC[th]||SHOPC[0], c=cols[(i*3+1)%cols.length]; for(let k=0;k<8;k++){ g.fillStyle=k%2?'#f4efe4':c; g.fillRect(k*8,0,8,h); } g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(0,h-3,w,3); }); }
function signTex(th,i,night){ return cvt('sg'+th+'_'+i+(night?'n':'d'),128,40,(g,w,h)=>{ const names=SHOPN[th]||SHOPN[0], cols=SHOPC[th]||SHOPC[0], nm=names[i%names.length], col=cols[(i*3+1)%cols.length];
  g.fillStyle=col; g.fillRect(0,0,w,h); g.strokeStyle='rgba(255,255,255,.6)'; g.lineWidth=2; g.strokeRect(3,3,w-6,h-6); if(night||th===1){ g.shadowColor='#fff'; g.shadowBlur=8; }
  g.fillStyle='#fff'; g.textAlign='center'; g.textBaseline='middle'; let fs=22; g.font='900 '+fs+'px system-ui,Arial'; while(g.measureText(nm).width>w-16&&fs>8){ fs--; g.font='900 '+fs+'px system-ui,Arial'; } g.fillText(nm,w/2,h/2+1); }); }
function frontTex(){ return cvt('front',128,154,(g,w,h)=>{ g.clearRect(0,0,w,h); g.fillStyle='#1b1d22'; g.fillRect(0,0,w,5); g.fillRect(0,h*.62-2,w,4); g.fillRect(w*.3-2,0,4,h*.62); g.fillRect(w*.7-2,0,4,h*.62);
  g.fillRect(w*.46-2,h*.62,4,h*.4); g.fillRect(w*.54-2,h*.62,4,h*.4); g.fillRect(w*.3,h*.88,w*.4,4); }); }
function glassTex(){ return cvt('glass',64,64,(g,w,h)=>{ g.fillStyle='rgba(150,190,215,.16)'; g.fillRect(0,0,w,h); g.fillStyle='rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(6,0); g.lineTo(26,0); g.lineTo(6,h); g.lineTo(-14,h); g.fill(); g.beginPath(); g.moveTo(34,0); g.lineTo(44,0); g.lineTo(24,h); g.lineTo(14,h); g.fill(); }); }
function interiorTex(th,i,night){ return cvt('int'+th+'_'+i+(night?'n':'d'),128,128,(g,w,h)=>{ const cols=SHOPC[th]||SHOPC[0], wc=['#7a6a52','#4a4560','#8a6a44','#5a5650'][th]||'#6a6050';
  g.fillStyle=wc; g.fillRect(0,0,w,h); const gr=g.createLinearGradient(0,0,0,h); gr.addColorStop(0,'rgba(255,230,170,.35)'); gr.addColorStop(1,'rgba(0,0,0,.35)'); g.fillStyle=gr; g.fillRect(0,0,w,h);
  for(let s=0;s<3;s++){ const y=22+s*34; g.fillStyle='#3a2a1a'; g.fillRect(6,y+10,w-12,3); for(let k=0;k<8;k++){ g.fillStyle=cols[(i+s*3+k*5)%cols.length]; const bw=7+((k+s+i)%4)*2; g.fillRect(9+k*15,y+10-bw,bw,bw); } }
  g.fillStyle='rgba(255,236,190,.9)'; g.beginPath(); g.arc(w*.3,6,5,0,6.3); g.arc(w*.7,6,5,0,6.3); g.fill(); g.fillStyle='#2a1c10'; g.fillRect(0,h-16,w,16); }); }
function closedTex(th){ return cvt('closed'+th,64,32,(g,w,h)=>{ g.fillStyle='#b01f24'; g.fillRect(0,0,w,h); g.strokeStyle='#fff'; g.lineWidth=2; g.strokeRect(2,2,w-4,h-4); g.fillStyle='#fff'; g.font='900 16px system-ui'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(th===1?'閉店 CLOSED':'FERMÉ',w/2,h/2+1); }); }
function roofTex(){ return cvt('roof',16,16,(g,w,h)=>{ g.fillStyle='#4a4d55'; g.fillRect(0,0,w,h); g.fillStyle='#5a5e66'; for(let i=0;i<16;i+=4) g.fillRect(0,i,w,1); }); }
function trimTex(){ return cvt('trim',8,8,(g,w,h)=>{ g.fillStyle='#bdb7a8'; g.fillRect(0,0,w,h); g.fillStyle='#8f8a7c'; g.fillRect(0,h-2,w,2); }); }


/* ---------- POST-TRAITEMENT : bloom, vignette, grading, grain (qualité >= Moyen, desktop) ---------- */
const POST={on:false,rt:null,b1:null,b2:null,quad:null,cam:null,mats:null,fail:false};
function postInit(W,H){
  const o={type:THREE.HalfFloatType,samples:4,depthBuffer:true}; o.depthTexture=new THREE.DepthTexture(W,H); o.depthTexture.type=THREE.UnsignedIntType;
  if(POST.rt) { POST.rt.dispose(); POST.b1.dispose(); POST.b2.dispose(); POST.ao.dispose(); }
  POST.ao=new THREE.WebGLRenderTarget(Math.max(2,W>>1),Math.max(2,H>>1),{type:THREE.HalfFloatType});
  POST.rt=new THREE.WebGLRenderTarget(W,H,o); const bw=Math.max(2,W>>2), bh=Math.max(2,H>>2);
  POST.b1=new THREE.WebGLRenderTarget(bw,bh,{type:THREE.HalfFloatType}); POST.b2=new THREE.WebGLRenderTarget(bw,bh,{type:THREE.HalfFloatType});
  if(!POST.quad){
    POST.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1); POST.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),null); POST.scene=new THREE.Scene(); POST.scene.add(POST.quad);
    const vs='varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
    POST.mats={
      ao:new THREE.ShaderMaterial({vertexShader:vs,uniforms:{projM:{value:new THREE.Matrix4()},t:{value:null},dp:{value:null},np:{value:.05},fp:{value:150},pr:{value:new THREE.Matrix4()},ip:{value:new THREE.Matrix4()},px:{value:new THREE.Vector2()}},toneMapped:false,depthTest:false,
        fragmentShader:'varying vec2 vUv; uniform sampler2D dp; uniform float np; uniform float fp; uniform mat4 ip; uniform vec2 px;\nvec3 vp(vec2 uv){ float d=texture2D(dp,uv).x; vec4 c=ip*vec4(uv*2.-1.,d*2.-1.,1.); return c.xyz/c.w; }\nfloat ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }\nvoid main(){ vec3 P=vp(vUv); float z=-P.z; if(texture2D(dp,vUv).x>=.9999){ gl_FragColor=vec4(1.); return; } vec3 dx=vp(vUv+vec2(px.x,0.))-P, dy=vp(vUv+vec2(0.,px.y))-P; vec3 N=normalize(cross(dx,dy)); if(N.z<0.) N=-N; float rad=.55; float ang=ign(gl_FragCoord.xy)*6.2831; float oc=0.; for(int i=0;i<14;i++){ float f=(float(i)+.5)/14.; float a=ang+float(i)*2.399; vec2 o=vec2(cos(a),sin(a))*sqrt(f); float h=sqrt(1.-f); vec3 S=P+vec3(o,h)*rad; vec3 Sd=vec3(0.); vec4 pr=vec4(S,1.); /* proj */ vec4 cl=projM*pr; vec2 suv=cl.xy/cl.w*.5+.5; vec3 Q=vp(suv); float diff=Q.z-S.z; oc+= (diff>.03&&diff<rad*1.5)?1.:0.; } float aoV=1.-oc/14.*1.15; gl_FragColor=vec4(vec3(clamp(aoV,0.,1.)),1.); }'.replace('uniform mat4 ip;','uniform mat4 ip; uniform mat4 projM;')}),
      bright:new THREE.ShaderMaterial({vertexShader:vs,fragmentShader:'varying vec2 vUv; uniform sampler2D t; void main(){ vec3 c=texture2D(t,vUv).rgb; float l=dot(c,vec3(.2126,.7152,.0722)); gl_FragColor=vec4(c*smoothstep(1.0,2.2,l),1.); }',uniforms:{t:{value:null}},toneMapped:false,depthTest:false}),
      blur:new THREE.ShaderMaterial({vertexShader:vs,fragmentShader:'varying vec2 vUv; uniform sampler2D t; uniform vec2 d; void main(){ vec3 s=texture2D(t,vUv).rgb*.227; s+=(texture2D(t,vUv+d*1.38).rgb+texture2D(t,vUv-d*1.38).rgb)*.316; s+=(texture2D(t,vUv+d*3.23).rgb+texture2D(t,vUv-d*3.23).rgb)*.070; gl_FragColor=vec4(s,1.); }',uniforms:{t:{value:null},d:{value:new THREE.Vector2()}},toneMapped:false,depthTest:false}),
      comp:new THREE.ShaderMaterial({vertexShader:vs,uniforms:{t:{value:null},b:{value:null},a:{value:null},apx:{value:new THREE.Vector2()},tm:{value:0},hurt:{value:0},aoK:{value:1},blK:{value:1}},depthTest:false,
        fragmentShader:'varying vec2 vUv; uniform sampler2D t; uniform sampler2D b; uniform sampler2D a; uniform vec2 apx; uniform float tm; uniform float hurt; uniform float aoK; uniform float blK;\nfloat hs(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+tm)*43758.5453); }\nvoid main(){ vec2 c=vUv-.5; float r2=dot(c,c); vec2 o=c*r2*.012; vec3 col; col.r=texture2D(t,vUv-o).r; col.g=texture2D(t,vUv).g; col.b=texture2D(t,vUv+o).b; float ao=(texture2D(a,vUv).r*2.+texture2D(a,vUv+vec2(apx.x,0.)).r+texture2D(a,vUv-vec2(apx.x,0.)).r+texture2D(a,vUv+vec2(0.,apx.y)).r+texture2D(a,vUv-vec2(0.,apx.y)).r)/6.; col*=mix(1.,mix(.35,1.,ao),aoK); col+=texture2D(b,vUv).rgb*.55*blK; float l=dot(col,vec3(.2126,.7152,.0722)); col=mix(vec3(l),col,1.08); col*=1.-smoothstep(.18,.62,r2)*.55; col=mix(col,col*vec3(1.,.35,.35),hurt*smoothstep(.05,.5,r2)); gl_FragColor=vec4(col,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n { vec3 c=clamp(gl_FragColor.rgb,0.,1.); c=mix(c,c*c*(3.-2.*c),.26); c+=(1.-c)*.035*(1.-smoothstep(0.,.35,dot(c,vec3(.33)))); float lm=dot(c,vec3(.299,.587,.114)); c=mix(vec3(lm),c,1.16); c=mix(c*vec3(.92,.98,1.08),c*vec3(1.07,1.02,.92),smoothstep(.12,.72,lm)); gl_FragColor.rgb=c; }\n gl_FragColor.rgb+=(hs(vUv*1000.)-.5)*.018; }'})
    };
  }
}
function postPass(mat,src,dst){ POST.quad.material=mat; if(mat.uniforms.t) mat.uniforms.t.value=src; R.setRenderTarget(dst); R.render(POST.scene,POST.cam); }
function postOn(){ if(POST.fail) return false; const gx=GX(), t=(typeof IS_TOUCH!=='undefined'&&IS_TOUCH), o=S.set.gx||{}; return !!(gx.ao||gx.bl)&&(!t||o.ao===1||o.bl===1); }

/* ---------- vitres cassables ---------- */
const glassObjs=new Map();
function addGlass(x,y){
  const solid=(a,b)=>{ const c=cellAt(a,b); return c>0&&c!==10; };
  const alongX=solid(x,y-1)||solid(x,y+1)?false:true; // vitre dans un mur orienté en X si voisins E/O sont murs
  const ew=solid(x-1,y)&&solid(x+1,y), h0=HAS_H?HGT[y*MW+x]:0;
  const gm=new THREE.Mesh(new THREE.BoxGeometry(ew?.05:1,WH,ew?1:.05),new THREE.MeshPhongMaterial({color:0x9fd4ff,transparent:true,opacity:.28,specular:0xffffff,shininess:120,depthWrite:false}));
  gm.position.set(x+.5,h0+WH/2,y+.5); gm.renderOrder=4; scene.add(gm);
  glassObjs.set(y*MW+x,{m:gm});
}
G3.onGlass=function(x,y,dx,dy){ const o=glassObjs.get(y*MW+x); if(!o) return; scene.remove(o.m); glassObjs.delete(y*MW+x);
  const h0=HAS_H?HGT[y*MW+x]:0; sparks(new THREE.Vector3(x+.5,h0+.8,y+.5),34,new THREE.Vector3(dx,.2,dy),0xcfeaff); };

/* ---------- monde ---------- */
/* Variations de teinte à grande échelle (casse la répétition des tuiles) + assombrissement au pied des murs (faux AO) */
function vh(x,y){ const s=Math.sin(x*127.1+y*311.7)*43758.5453; return s-Math.floor(s); }
function vnoise(x,y){ const ix=Math.floor(x), iy=Math.floor(y), fx=x-ix, fy=y-iy, u=fx*fx*(3-2*fx), v=fy*fy*(3-2*fy); return (vh(ix,iy)*(1-u)+vh(ix+1,iy)*u)*(1-v)+(vh(ix,iy+1)*(1-u)+vh(ix+1,iy+1)*u)*v; }
function shadeColors(p,n){ const out=new Float32Array(p.length); for(let i=0;i<p.length;i+=3){ const x=p[i], y=p[i+1], z=p[i+2], ny=n[i+1];
    if(ny>.5){ const a=vnoise(x*.16,z*.16)-.5, b=vnoise(x*.55+9,z*.55+3)-.5, c=vnoise(x*2.2,z*2.2)-.5, k=1+a*.34+b*.16+c*.07; out[i]=k*(1+a*.07); out[i+1]=k; out[i+2]=k*(1-a*.09); }
    else if(ny<-.5){ out[i]=out[i+1]=out[i+2]=.92; }
    else { const base=Math.floor(y+.001), fy=y-Math.floor(y/WH)*WH, ao=.70+.30*Math.min(1,fy/.85), top=y>1.1?1:1, k=(.93+.14*vnoise(x*.7+z*.9,y*.8))*ao*top; out[i]=k; out[i+1]=k; out[i+2]=k*.99; } }
  return out; }

/* ---- Habillage 3D : détails architecturaux procéduraux (instanciés, sans effet sur les collisions) ----
   Éléments fixés aux murs (clim, tuyaux, lampes, volets), toits (citernes, antennes, bouches), sol (plaques d'égout, grilles).
   Tout est en hauteur ou au ras du sol : aucune entrave au déplacement ni aux tirs. */
function decorPass(wall){
  const gx=G3.gx||GX(); if((gx.fx|0)<1) return; const br=!!(cur&&cur.br); if(cur&&cur.range) { /* stand de tir : on garde la lisibilité */ }
  const kinds={ac:[],pipe:[],lamp:[],vent:[],tank:[],ant:[],man:[],grate:[],rail:[],cable:[]};
  const R1=(x,y,k)=>hsh(x*7+k,y*13+k*3,k*5+1), W=MW, H=MH; const lim=br?.07:.11;
  for(let y=1;y<H-1;y++) for(let x=1;x<W-1;x++){
    const c=cellAt(x,y), gh0=HAS_H?gh(x+.5,y+.5):0;
    if(c>0&&c!==10&&!(c>=11&&c<=14)&&!(br&&(c===9||c===5))){ // cellule mur : toit + faces visibles
      if(cur.sea&&cur.sea[y*MW+x]) continue;
      const ht=(br&&HAS_H?HGT[y*MW+x]:0)+WH*((cur.tall&&cur.tall[y*MW+x])?2:1);
      const r=R1(x,y,1);
      if(r<.10){ const dirs=[[0,1],[0,-1],[1,0],[-1,0]]; for(const [dx,dy] of dirs){ if(wall(x+dx,y+dy)) continue; const k=R1(x,y,2+dx*3+dy);
          if(k<.30) kinds.ac.push([x+.5+dx*.5,ht*.62+gh0*0,y+.5+dy*.5,dx,dy,R1(x,y,9)]);
          else if(k<.55) kinds.lamp.push([x+.5+dx*.5,ht*.78,y+.5+dy*.5,dx,dy,k]);
          else if(k<.8) kinds.pipe.push([x+.5+dx*.46+(dy?(R1(x,y,5)-.5)*.5:0),ht*.5,y+.5+dy*.46+(dx?(R1(x,y,6)-.5)*.5:0),dx,dy,ht]);
          else kinds.vent.push([x+.5+dx*.5,ht*.35,y+.5+dy*.5,dx,dy,k]); break; } }
      if(R1(x,y,11)<.055&&!(cur.tall&&cur.tall[y*MW+x])){ const o=R1(x,y,12); if(o<.4) kinds.tank.push([x+.5,ht,y+.5,0,0,R1(x,y,13)]); else if(o<.75) kinds.ant.push([x+.5,ht,y+.5,0,0,R1(x,y,14)]); else kinds.vent.push([x+.5,ht+.02,y+.5,0,-9,R1(x,y,15)]); }
    } else if(c===0&&!(br&&c>=11)){ // sol libre
      const r=R1(x,y,21), okFl=!br||(floorT[y*MW+x]===0&&cur.biome&&cur.biome[y*cur.bw+x]===0); if(!okFl){} else if(r<lim*.22) kinds.man.push([x+.5,gh0+.012,y+.5,0,0,R1(x,y,22)]);
      else if(r<lim*.4&&wall(x+1,y)) kinds.grate.push([x+.93,gh0+.012,y+.5,1,0,0]);
    }
  }
  const total=Object.values(kinds).reduce((a,v)=>a+v.length,0); if(!total) return;
  const M4=new THREE.Matrix4(), Q=new THREE.Quaternion(), P=new THREE.Vector3(), S=new THREE.Vector3(1,1,1), E=new THREE.Euler(), up=new THREE.Vector3(0,1,0), col=new THREE.Color();
  const mk=(geo,mat,arr,fn)=>{ if(!arr.length) return; const im=new THREE.InstancedMesh(geo,mat,arr.length); arr.forEach((a,i)=>{ fn(a,i,im); }); im.instanceMatrix.needsUpdate=true; if(im.instanceColor) im.instanceColor.needsUpdate=true; im.castShadow=false; im.receiveShadow=true; im.frustumCulled=false; world.add(im); };
  const std=(c,r,m)=>new THREE.MeshStandardMaterial({color:c,roughness:r==null?.8:r,metalness:m||0});
  const place=(im,i,x,y,z,ry,sx,sy,sz,c)=>{ Q.setFromAxisAngle(up,ry); P.set(x,y,z); S.set(sx,sy,sz); M4.compose(P,Q,S); im.setMatrixAt(i,M4); if(c!=null){ col.setHex(c); im.setColorAt(i,col); } };
  const face=(dx,dy)=>Math.atan2(dx,dy); // +z local → direction (dx,dy) en (x,z)
  const AC=[0xb9bdc2,0xa9aeb4,0xcfcfc9,0x9aa0a6], PIPE=[0x6d747c,0x8a5a3a,0x4d5560,0x7a7f86], LAMP=[0xffe2a8], TNK=[0xa7aeb8,0xb08a5e,0x8d96a2];
  // clim : caisson + grille + ventilateur
  { const g=new THREE.BoxGeometry(.62,.42,.32), grill=new THREE.BoxGeometry(.5,.3,.02), mat=std(0xffffff,.55,.2), gm=std(0x20242a,.9,.1);
    mk(g,mat,kinds.ac,(a,i,im)=>{ place(im,i,a[0]+a[3]*.16,a[1],a[2]+a[4]*.16,face(a[3],a[4]),1,1,1,AC[(a[5]*4)|0]); });
    mk(grill,gm,kinds.ac,(a,i,im)=>{ place(im,i,a[0]+a[3]*.33,a[1],a[2]+a[4]*.33,face(a[3],a[4]),1,1,1); }); }
  // tuyaux verticaux + coudes
  { const g=new THREE.CylinderGeometry(.045,.045,1,8), mat=std(0xffffff,.45,.6);
    mk(g,mat,kinds.pipe,(a,i,im)=>{ place(im,i,a[0],a[5]*.5,a[2],0,1,a[5],1,PIPE[((a[0]*3+a[2])|0)%4]); }); }
  // lampes murales (boîtier + verre émissif la nuit)
  { const g=new THREE.BoxGeometry(.16,.12,.14), mat=std(0x3a3f46,.7,.4), gl=new THREE.SphereGeometry(.07,8,6), gmat=new THREE.MeshBasicMaterial({color:G3.night?0xffd68a:0xd9d6c4,fog:true});
    mk(g,mat,kinds.lamp,(a,i,im)=>{ place(im,i,a[0]+a[3]*.07,a[1],a[2]+a[4]*.07,face(a[3],a[4]),1,1,1); });
    mk(gl,gmat,kinds.lamp,(a,i,im)=>{ place(im,i,a[0]+a[3]*.17,a[1]-.02,a[2]+a[4]*.17,0,1,1,1); }); }
  // bouches de ventilation (murs et toits)
  { const g=new THREE.BoxGeometry(.5,.32,.1), mat=std(0x2b3037,.8,.3), gt=new THREE.BoxGeometry(.4,.4,.4);
    mk(g,mat,kinds.vent.filter(a=>a[4]!==-9),(a,i,im)=>{ place(im,i,a[0]+a[3]*.04,a[1],a[2]+a[4]*.04,face(a[3],a[4]),1,1,1); });
    mk(gt,std(0x9ba1a8,.6,.3),kinds.vent.filter(a=>a[4]===-9),(a,i,im)=>{ place(im,i,a[0],a[1]+.2,a[2],a[5]*3,1,1,1); }); }
  // citernes de toit (cylindre + pieds)
  { const g=new THREE.CylinderGeometry(.32,.32,.7,12), leg=new THREE.CylinderGeometry(.03,.03,.45,5), mat=std(0xffffff,.6,.35);
    mk(g,mat,kinds.tank,(a,i,im)=>{ place(im,i,a[0],a[1]+.45+.35,a[2],0,1,1,1,TNK[(a[5]*3)|0]); });
    mk(leg,std(0x3a3f46,.8,.4),kinds.tank,(a,i,im)=>{ place(im,i,a[0],a[1]+.22,a[2],0,1,1,1); }); }
  // antennes
  { const g=new THREE.CylinderGeometry(.012,.02,1.4,5); mk(g,std(0x50565e,.5,.7),kinds.ant,(a,i,im)=>{ place(im,i,a[0],a[1]+.7,a[2],0,1,.7+a[5]*.8,1); }); }
  // plaques d'égout & grilles au sol
  { const g=new THREE.CylinderGeometry(.3,.3,.02,16), mat=std(0x2a2d33,.55,.6); mk(g,mat,kinds.man,(a,i,im)=>{ place(im,i,a[0],a[1],a[2],0,1,1,1); }); }
  { const g=new THREE.BoxGeometry(.12,.015,.5), mat=std(0x1d2025,.7,.5); mk(g,mat,kinds.grate,(a,i,im)=>{ place(im,i,a[0],a[1],a[2],0,1,1,1); }); }
  G3.decor=total;
}

/* ---- Accessoires détaillés (instanciés, PBR) : voitures (Battle Royale), conteneurs, caisses, rochers ----
   Les collisions restent celles des cellules d'origine : seuls les volumes visibles changent. */
function propPass(wall,CARS,ROCKS,CTNS){
  G3.props=0; const gx=G3.gx||GX(); const br=!!(cur&&cur.br);
  if((gx.fx|0)<1){ /* qualité Faible : volumes simples (les collisions des véhicules/conteneurs existent toujours) */
    if(br){ const L=[...CARS.map(a=>[a,0x7a3a30]),...(CTNS||[]).map(a=>[a,0x4a6a8a])]; if(L.length){ const im=new THREE.InstancedMesh(new THREE.BoxGeometry(.9,1.1,.9),new THREE.MeshLambertMaterial({color:0xffffff}),L.length), M=new THREE.Matrix4(), c=new THREE.Color(); L.forEach(([a,col],i)=>{ M.makeTranslation(a[0]+.5,a[2]+.55,a[1]+.5); im.setMatrixAt(i,M); c.setHex(col); c.offsetHSL(a[3]*.1-.05,0,0); im.setColorAt(i,c); }); im.frustumCulled=false; world.add(im); } }
    return; }
  const BU=THREE.BufferGeometryUtils, M4=new THREE.Matrix4(), Q=new THREE.Quaternion(), P=new THREE.Vector3(), S=new THREE.Vector3(1,1,1), E=new THREE.Euler(), col=new THREE.Color(), up=new THREE.Vector3(0,1,0);
  const R1=(x,y,k)=>hsh(x*7+k,y*13+k*3,k*5+1);
  const bx=(w,h,d,x,y,z)=>{ const g=new THREE.BoxGeometry(w,h,d); g.translate(x,y,z); return g; };
  const cy=(r0,r1,h,x,y,z,rz)=>{ const g=new THREE.CylinderGeometry(r0,r1,h,12); if(rz) g.rotateZ(rz); g.translate(x,y,z); return g; };
  const merge=a=>{ const m=BU.mergeGeometries(a.map(g=>{ g=g.index?g.toNonIndexed():g; g.deleteAttribute('uv'); return g; })); a.forEach(g=>g.dispose()); return m; };
  const std=(c,r,m)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
  const add=(geo,mat,list,fn,shadow)=>{ if(!list.length) return; const im=new THREE.InstancedMesh(geo,mat,list.length); list.forEach((a,i)=>fn(a,i,im)); im.instanceMatrix.needsUpdate=true; if(im.instanceColor) im.instanceColor.needsUpdate=true; im.castShadow=!!shadow; im.receiveShadow=true; im.frustumCulled=false; world.add(im); };
  const put=(im,i,x,y,z,ry,sx,sy,sz,c)=>{ E.set(0,ry,0); Q.setFromEuler(E); M4.compose(P.set(x,y,z),Q,S.set(sx,sy,sz)); im.setMatrixAt(i,M4); if(c!=null){ col.setHex(c); im.setColorAt(i,col); } };
  const face=(dx,dy)=>Math.atan2(dx,dy);
  /* --- grues de port (portique sur piliers béton) + créneaux du fort --- */
  if(br&&cur.cranes&&cur.cranes.length){
    const st=merge([bx(2.9,.3,.5,0,.0,-1),bx(2.9,.3,.5,0,.0,1),bx(.5,.3,2.5,-1,.0,0),bx(.5,.3,2.5,1,.0,0),bx(.7,2.6,.7,0,1.45,0),bx(.34,.34,8.6,0,2.9,3.4),bx(.34,.34,3.2,0,2.9,-2.0),bx(.34,.3,6.6,.0,3.3,2.5)]);
    const dk=merge([bx(1.1,.9,.9,0,3.4,-3.4),bx(.9,.7,1.2,0,2.6,.2),bx(.06,2.2,.06,-.2,1.7,6.2),bx(.06,2.2,.06,.2,1.7,6.2),bx(.9,.14,.45,0,.55,6.2)]);
    const ctn=merge([bx(1.2,.45,.5,0,.4,6.2)]);
    const cm=std(0xe0701f,.55,.35), dm=std(0x2d3138,.6,.5), tm=std(0x3a6a9a,.5,.3);
    const lst=cur.cranes.map(c=>[c[0],c[1]]);
    add(st,cm,lst,(a,i,im)=>{ put(im,i,a[0],gh(a[0],a[1])+WH+.4,a[1],0,1,1,1); },true);
    add(dk,dm,lst,(a,i,im)=>{ put(im,i,a[0],gh(a[0],a[1])+WH+.4,a[1],0,1,1,1); },true);
    add(ctn,tm,lst,(a,i,im)=>{ put(im,i,a[0],gh(a[0],a[1])+WH+.4,a[1],0,1,1,1); },true);
  }
  if(br&&cur.fort){ const [fx,fy,fw,fh]=cur.fort, L=[], FL=[]; for(let y=fy;y<fy+fh;y++) for(let x=fx;x<fx+fw;x++){ if(!(x===fx||x===fx+fw-1||y===fy||y===fy+fh-1)) continue; if(cellAt(x,y)!==2||(cur.sea&&cur.sea[y*MW+x])) continue; const hy=gh(x+.5,y+.5)+WH; const hor=(y===fy||y===fy+fh-1); for(const o of [.2,.75]) L.push(hor?[x+o,hy,y+.5,1]:[x+.5,hy,y+o,0]); }
    add(merge([bx(.4,.34,.34,0,.17,0)]),std(0xb5ae9f,.85,.02),L.filter(a=>a[3]),(a,i,im)=>{ put(im,i,a[0],a[1],a[2],0,1,1,1); },true);
    add(merge([bx(.34,.34,.4,0,.17,0)]),std(0xb5ae9f,.85,.02),L.filter(a=>!a[3]),(a,i,im)=>{ put(im,i,a[0],a[1],a[2],0,1,1,1); },true);
    const kx=fx+7.5, ky=fy+5.5; add(merge([bx(.08,2.4,.08,0,1.2,0),bx(.9,.5,.04,.45,2.1,0)]),std(0xb02a2a,.7,.1),[[kx,gh(kx,ky)+WH+1.2,ky]],(a,i,im)=>{ put(im,i,a[0],a[1],a[2],0,1,1,1); },false); }
  /* --- voitures (fourgonnettes) : carrosserie, habitacle, vitres, roues, phares --- */
  if(CARS.length){
    const PAL=[0xb23a30,0x2d5fa3,0xd9d6cc,0x30343a,0x6b7f4a,0xd0a23a,0x8a8f96,0x1f6f66];
    const body=merge([bx(.86,.34,.44,0,.36,0),bx(.9,.06,.46,0,.2,0),bx(.2,.2,.4,.33,.5,0)]), cab=merge([bx(.5,.32,.4,-.06,.68,0),bx(.46,.07,.38,-.06,.88,0)]);
    const glass=merge([bx(.46,.2,.405,-.06,.69,0),bx(.02,.2,.38,.2,.69,0)]);
    const lights=merge([bx(.02,.07,.1,.44,.38,.14),bx(.02,.07,.1,.44,.38,-.14)]), tails=merge([bx(.02,.07,.1,-.44,.4,.15),bx(.02,.07,.1,-.44,.4,-.15)]);
    const bump=merge([bx(.06,.1,.46,.46,.24,0),bx(.06,.1,.46,-.46,.24,0)]);
    const sc=1.18;
    const bodyM=std(0xffffff,.38,.55), cabM=std(0xffffff,.38,.55), glassM=new THREE.MeshStandardMaterial({color:0x10161e,roughness:.08,metalness:.9}), tyreM=std(0x15171a,.95,0), lightM=new THREE.MeshBasicMaterial({color:G3.night?0xfff2c0:0xe8e4d2}), tailM=new THREE.MeshBasicMaterial({color:0xb01818}), bumpM=std(0x2a2d33,.7,.3);
    const car=a=>({x:a[0],y:a[1],h:a[2],ry:((a[4]*4)|0)*Math.PI/2+(a[5]-.5)*.12,c:PAL[(a[3]*PAL.length)|0]});
    const L=CARS.map(a=>car(a)); const f=(g,m,col)=>add(g,m,L,(a,i,im)=>{ put(im,i,a.x+.5,a.h,a.y+.5,a.ry,sc,sc,sc,col?a.c:null); },true);
    f(body,bodyM,1); f(cab,cabM,1); f(glass,glassM,0); f(bump,bumpM,0); f(lights,lightM,0); f(tails,tailM,0);
    // roues : axe Z (cylindre tourné autour de X)
    const w2=merge([0,1,2,3].map(k=>{ const g=new THREE.CylinderGeometry(.15,.15,.1,14); g.rotateX(Math.PI/2); g.translate(k<2?-.29:.3,.15,(k%2?-.255:.255)); return g; }));
    f(w2,tyreM,0);
  }
  /* --- mobilier urbain : lampadaires, bancs, poubelles, bornes incendie (collés aux murs, sans collision) --- */
  if(!cur.range && ((cur.theme>=0&&cur.theme<=3)||br)){
    const lamp=[],bench=[],bin=[],hyd=[]; const dirs=[[0,1],[0,-1],[1,0],[-1,0]];
    for(let y=2;y<MH-2;y++) for(let x=2;x<MW-2;x++){
      if(cellAt(x,y)!==0) continue; const bq=(br&&cur.biome)?cur.biome[y*cur.bw+x]:0; const ftq=floorT[y*MW+x]; if(br&&bq!==0){ if(!(ftq===0||ftq===4||ftq===19||ftq===13)||(bq===2||bq===4)) continue; }
      let d=null; for(const q of dirs){ if(wall(x+q[0],y+q[1])){ d=q; break; } } if(!d) continue;
      const r=R1(x,y,61), gy=HAS_H?gh(x+.5,y+.5):0, px=x+.5+d[0]*.38, pz=y+.5+d[1]*.38;
      if(br&&bq!==0){ if(r<.03&&ftq!==13) lamp.push([px,gy,pz,d[0],d[1]]); else if(r>.9&&r<.94&&(bq===3||ftq===13)) bin.push([px,gy,pz]); else if(r>.94&&r<.955&&ftq!==13&&bq===3) hyd.push([px,gy,pz]); continue; }
      if(r<.035) lamp.push([px,gy,pz,d[0],d[1]]); else if(r<.055) bench.push([px-d[0]*.04,gy,pz-d[1]*.04,d[0],d[1]]); else if(r<.075) bin.push([px,gy,pz]); else if(r<.085) hyd.push([px,gy,pz]);
    }
    const dark=std(0x2d3138,.55,.7);
    const post=merge([cy(.035,.05,1.9,0,.95,0),cy(.09,.09,.08,0,.04,0),bx(.34,.04,.06,.14,1.88,0),bx(.16,.05,.12,.3,1.84,0)]);
    add(post,dark,lamp,(a,i,im)=>{ put(im,i,a[0],a[1],a[2],Math.atan2(a[4],-a[3]),1,1,1); },true);
    const gl=new THREE.SphereGeometry(.06,8,6); gl.scale(1.6,.6,1.1); gl.translate(.3,1.8,0);
    add(gl,new THREE.MeshBasicMaterial({color:G3.night?0xffd68a:0xe6e2cf,fog:true}),lamp,(a,i,im)=>{ put(im,i,a[0],a[1],a[2],Math.atan2(a[4],-a[3]),1,1,1); },false);
    const bn=merge([bx(.7,.05,.22,0,.42,0),bx(.7,.2,.04,0,.6,-.1),bx(.05,.4,.2,-.3,.2,0),bx(.05,.4,.2,.3,.2,0)]);
    add(bn,std(0x6a4a2a,.8,.05),bench,(a,i,im)=>{ put(im,i,a[0],a[1],a[2],face(-a[3],-a[4])+Math.PI/2*0+(a[3]?Math.PI/2:0)*0,1,1,1); },true);
    const bnn=merge([cy(.14,.12,.42,0,.21,0),cy(.15,.15,.04,0,.44,0)]);
    add(bnn,std(0x3f6b4a,.6,.4),bin,(a,i,im)=>{ put(im,i,a[0],a[1],a[2],0,1,1,1); },true);
    const hy=merge([cy(.06,.07,.34,0,.17,0),cy(.075,.075,.05,0,.36,0),cy(.03,.03,.14,.08,.24,0,Math.PI/2),cy(.03,.03,.14,-.08,.24,0,Math.PI/2)]);
    add(hy,std(0xb32a22,.5,.3),hyd,(a,i,im)=>{ put(im,i,a[0],a[1],a[2],0,1,1,1); },true);
    G3.props=(G3.props||0)+lamp.length+bench.length+bin.length+hyd.length;
  }
  /* --- stand de tir : marquages au sol (ligne de tir, repères de distance, couloirs) + sacs de sable --- */
  if(cur.range){
    const cv=(w,h,fn)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d'); fn(g,w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=AN(); return t; };
    const deco=(tex,w,h,x,z,ry)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:tex,transparent:true,roughness:.7,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,depthWrite:false})); m.rotation.x=-Math.PI/2; m.rotation.z=ry||0; m.position.set(x,.014,z); m.receiveShadow=true; world.add(m); return m; };
    const haz=cv(256,32,(g,w,h)=>{ g.fillStyle='#e8b81e'; g.fillRect(0,0,w,h); g.fillStyle='#16181c'; for(let k=-2;k<18;k++){ g.beginPath(); g.moveTo(k*20,h); g.lineTo(k*20+10,h); g.lineTo(k*20+10+h,0); g.lineTo(k*20+h,0); g.fill(); } g.strokeStyle='#16181c'; g.lineWidth=3; g.strokeRect(0,0,w,h); });
    haz.wrapS=THREE.RepeatWrapping; deco(haz,.5,9.2,10.4,22.5);
    for(const d of [5,10,20,30,50]){ const x=5.5+d; const t=cv(256,512,(g,w,h)=>{ g.fillStyle='rgba(240,244,248,.92)'; g.fillRect(0,0,w,26); g.fillRect(0,h-26,w,26); g.save(); g.translate(w/2,h/2); g.rotate(-Math.PI/2); g.fillStyle='rgba(240,244,248,.95)'; g.font='900 150px system-ui,Arial'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(d+' m',0,0); g.restore(); });
      deco(t,1.0,2.0,x-.7,22.5,0).rotation.z=0; deco(cv(64,64,(g,w,h)=>{ g.fillStyle='rgba(255,138,31,.95)'; g.fillRect(0,0,w,h); }),.18,10.5,x,22.5,0); }
    const dash=cv(512,16,(g,w,h)=>{ g.fillStyle='rgba(230,235,240,.75)'; for(let k=0;k<16;k++) g.fillRect(k*32,0,18,h); });
    for(const z of [17.5,27.5]) deco(dash,48,.14,5.5+24,z,0);
    deco(cv(512,64,(g,w,h)=>{ g.fillStyle='rgba(255,138,31,.9)'; g.fillRect(0,0,w,6); g.fillRect(0,h-6,w,6); g.fillStyle='rgba(255,255,255,.9)'; g.font='900 44px system-ui,Arial'; g.textAlign='center'; g.fillText('ZONE CIBLES MOBILES',w/2,45); }),14,1.8,30,8.8,0);
    deco(cv(512,64,(g,w,h)=>{ g.fillStyle='rgba(53,216,255,.9)'; g.fillRect(0,0,w,6); g.fillRect(0,h-6,w,6); g.fillStyle='rgba(255,255,255,.9)'; g.font='900 44px system-ui,Arial'; g.textAlign='center'; g.fillText('ZONE BOTS',w/2,45); }),12,1.8,32,31,0);
    /* sacs de sable décoratifs au ras du sol de part et d'autre du couloir de tir (hors collisions) */
    const sg=new THREE.CapsuleGeometry(.11,.34,3,8); sg.rotateZ(Math.PI/2); const sb=[]; for(const z of [17.2,27.8]) for(let k=0;k<30;k++){ const x=11+k*1.5; sb.push([x,z,k]); }
    add(sg,std(0xffffff,.98,0),sb,(a,i,im)=>{ put(im,i,a[0],.1+((a[2]%2)?.0:.0),a[1],((a[2]*37)%10)*.03,1,1,1.0,[0xb5a37a,0xa89868,0xbfae84][a[2]%3]); },true);
  }
  /* --- conteneurs & caisses (cellules 'm' et 'k' hors Battle Royale) --- */
  if(!br){
    const faces=[[0,1],[0,-1],[1,0],[-1,0]], CT=[0x8c2f27,0x2b5e8c,0x3d6b3a,0xb8741e,0x6c7078,0x9a9486], cl=[], kl=[];
    for(let y=1;y<MH-1;y++) for(let x=1;x<MW-1;x++){ const c=cellAt(x,y); if(c!==5&&c!==9) continue; for(const [dx,dy] of faces){ if(wall(x+dx,y+dy)) continue; (c===5?cl:kl).push([x+.5+dx*.5,y+.5+dy*.5,dx,dy,R1(x,y,31+dx*2+dy)]); } }
    const rib=[]; for(let k=0;k<9;k++) rib.push(bx(.045,1.22,.03,-.43+k*.1075,.65,.0));
    const ctn=merge([...rib,bx(1,.06,.045,0,.03,0),bx(1,.06,.045,0,1.27,0),bx(.07,1.3,.05,-.47,.65,0),bx(.07,1.3,.05,.47,.65,0)]);
    add(ctn,std(0xffffff,.42,.55),cl,(a,i,im)=>{ put(im,i,a[0]+a[2]*.02,0,a[1]+a[3]*.02,face(a[2],a[3]),1,1,1,CT[(a[4]*CT.length)|0]); },false);
    const bars=merge([cy(.012,.012,1.05,-.09,.65,0),cy(.012,.012,1.05,.09,.65,0),bx(.2,.05,.03,0,.62,.015)]);
    add(bars,std(0x8a8d92,.35,.8),cl.filter(a=>a[4]>.55),(a,i,im)=>{ put(im,i,a[0]+a[2]*.045,.0,a[1]+a[3]*.045,face(a[2],a[3]),1,1,1); },false);
    const crate=merge([bx(1,.09,.04,0,.045,0),bx(1,.09,.04,0,1.255,0),bx(.09,1.3,.04,-.455,.65,0),bx(.09,1.3,.04,.455,.65,0),bx(.09,1.3,.04,0,.65,0)]);
    const brace=(()=>{ const g=new THREE.BoxGeometry(.075,1.45,.04); g.rotateZ(Math.atan2(1,1.3)*1.0); g.translate(0,.65,0); return g; })();
    const KT=[0xb08a52,0x9a7440,0xa8854c,0x7d6340];
    add(crate,std(0xffffff,.85,.02),kl,(a,i,im)=>{ put(im,i,a[0]+a[2]*.018,0,a[1]+a[3]*.018,face(a[2],a[3]),1,1,1,KT[(a[4]*KT.length)|0]); },false);
    add(brace,std(0x6a5330,.9,0),kl,(a,i,im)=>{ put(im,i,a[0]+a[2]*.02,0,a[1]+a[3]*.02,face(a[2],a[3]),1,1,1); },false);
    G3.props=(G3.props||0)+cl.length+kl.length;
  }
  /* --- conteneurs en Battle Royale (zones industrielle / militaire) : volume plein nervuré --- */
  if(br&&CTNS&&CTNS.length){
    const CT=[0x8c2f27,0x2b5e8c,0x3d6b3a,0xb8741e,0x6c7078,0x9a9486,0x4a5a3a];
    const rib=[]; for(let k=0;k<9;k++) rib.push(bx(.045,1.22,.03,-.43+k*.1075,.65,.0));
    const panel=merge([...rib,bx(1,.06,.045,0,.03,0),bx(1,.06,.045,0,1.27,0),bx(.07,1.3,.05,-.47,.65,0),bx(.07,1.3,.05,.47,.65,0)]);
    const faces4=[]; for(let k=0;k<4;k++){ const g=panel.clone(); g.translate(0,0,.5); g.rotateY(k*Math.PI/2); faces4.push(g); }
    const shell=merge([...faces4,bx(.96,1.26,.96,0,.65,0)]);
    add(shell,std(0xffffff,.45,.5),CTNS,(a,i,im)=>{ put(im,i,a[0]+.5,a[2],a[1]+.5,((a[4]*4)|0)*Math.PI/2,1,1,1,CT[(a[3]*CT.length)|0]); },true);
  }
  /* --- rochers : sphères déformées (bruit multi-octaves), matériau PBR roche --- */
  if(ROCKS.length){
    const mkRock=seed=>{ const g=new THREE.SphereGeometry(.5,18,13), p=g.attributes.position, v=new THREE.Vector3(); for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i).normalize(); const n=vnoise(v.x*2.1+seed,v.y*2.1+v.z*1.3)*.55+vnoise(v.x*5.3+seed*2,v.z*5.3+v.y*2)*.28+vnoise(v.x*11+seed,v.y*11+v.z*9)*.12; const k=.62+n*.72; p.setXYZ(i,v.x*.5*k,v.y*.5*k*(v.y<0?.55:1),v.z*.5*k); } g.computeVertexNormals(); return g; };
    const geos=[mkRock(1.3),mkRock(4.7),mkRock(8.1)]; const RC=[0xd2ccbf,0xbfb9ab,0xdcd6c8,0xaaa598];
    const mat=std(0xffffff,.92,.02); try{ if(PBR&&PBR.ready&&PBR.img.rocks&&PBR.img.rocks.d){ const src=PBR.img.rocks.d; let dsrc=src; try{ const cv=document.createElement('canvas'); cv.width=src.width||256; cv.height=src.height||256; const cx=cv.getContext('2d'); cx.filter='brightness(1.7) saturate(.35) contrast(1.05)'; cx.drawImage(src,0,0,cv.width,cv.height); dsrc=cv; }catch(e){} const t=new THREE.Texture(dsrc); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.needsUpdate=true; mat.map=t; if(PBR.img.rocks.n){ const n=new THREE.Texture(PBR.img.rocks.n); n.wrapS=n.wrapT=THREE.RepeatWrapping; n.needsUpdate=true; mat.normalMap=n; mat.normalScale.set(1.2,1.2); } } }catch(e){}
    for(let g=0;g<3;g++){ const L=ROCKS.filter((a,i)=>i%3===g); add(geos[g],mat,L,(a,i,im)=>{ const sc=.85+a[3]*.7+(a[6]||0)*.22; put(im,i,a[0],a[1]+.2*sc,a[2],a[4]*6.28,1.15*sc,(.95+(a[6]||0)*.1)*sc,1.05*sc,RC[(a[5]*RC.length)|0]); },true);
      const L2=L.filter(a=>a[5]<.55); add(geos[(g+1)%3],mat,L2,(a,i,im)=>{ put(im,i,a[0]+.22,a[1]+.12,a[2]-.2,a[3]*6.28,.5,.4,.5,RC[(a[4]*RC.length)|0]); },true); }
  }
}

/* Éclairage par image (IBL) : le ciel procédural de la carte est converti en carte d'environnement (PMREM)
   -> reflets et lumière ambiante réalistes sur tous les matériaux PBR (tôle, verre, armes). Qualité ≥ Moyen. */
function envSetup(){
  if(scene.environment){ try{ scene.environment.dispose(); }catch(e){} scene.environment=null; try{ vmScene.environment=null; }catch(e){} } G3.envOn=0;
  const gx=G3.gx||GX(); if((S.set.quality|0)<1||!skyM) return;
  const pm=new THREE.PMREMGenerator(R), es=new THREE.Scene(); const sk=skyM.clone(); sk.renderOrder=0; es.add(sk);
  const hz=scene.background&&scene.background.isColor?scene.background.clone():new THREE.Color(0x889aa8);
  const gm=new THREE.Mesh(new THREE.SphereGeometry(228,24,10,0,Math.PI*2,Math.PI/2,Math.PI/2),new THREE.MeshBasicMaterial({color:hz.clone().multiplyScalar(.42),side:THREE.BackSide,fog:false})); es.add(gm);
  const rt=pm.fromScene(es,0,.1,1000); scene.environment=rt.texture; pm.dispose();
  const k=G3.night?.45:(curTh&&curTh.light?.55:.7);
  const apply=root=>root.traverse(o=>{ const ms=o.material?(Array.isArray(o.material)?o.material:[o.material]):[]; for(const m of ms){ if(m.isMeshStandardMaterial){ m.envMapIntensity=m.userData.k||k; m.needsUpdate=true; } } });
  apply(world); G3.envOn=1; try{ vmScene.environment=scene.environment; }catch(e){} }
function build(){
  if(world){ scene.remove(world); world.traverse(o=>{ if(o.geometry&&o.geometry!==BG) o.geometry.dispose(); }); }
  for(const r of rigs.values()) disposeRig(r); rigs.clear(); for(const r of lods.values()) scene.remove(r.g); lods.clear(); for(const f of fxs) scene.remove(f.m); fxs.length=0; for(const d of decals) scene.remove(d); decals.length=0;
  world=new THREE.Group(); LAMPS.length=0; scene.add(world); cur=CUR; curTh=TH; siteRef=null; if(spikeObj){ scene.remove(spikeObj); spikeObj=null; }
  const bk=new Map();
  function bucket(key,t,tint){ let b=bk.get(key); if(!b){ b={t,tint,p:[],u:[],n:[]}; bk.set(key,b); } return b; }
  const LC={}; const LITE=h=>LC[h]||(LC[h]=(()=>{ const c=new THREE.Color(h); c.lerp(new THREE.Color(0xffffff),.55); return '#'+c.getHexString(); })());
  function quad(b,v,n,vs){ if(n[1]===0) v=[v[1],v[0],v[3],v[2]]; const i0=b.p.length/3; for(let k=0;k<4;k++){ b.p.push(v[k][0],v[k][1],v[k][2]); b.n.push(n[0],n[1],n[2]); } vs=vs||1; b.u.push(0,0,1,0,1,vs,0,vs); b.idx=b.idx||[]; b.idx.push(i0,i0+1,i0+2,i0,i0+2,i0+3); }
  const wall=(x,y)=>{ const c=cellAt(x,y); return c>0&&c!==10&&!(c>=11&&c<=14)&&!(cur.br&&(c===9||c===5)); };
  for(const o of glassObjs.values()) scene.remove(o.m); glassObjs.clear(); const BIO=[], CARS=[], ROCKS=[], CTNS=[];
  for(let y=0;y<MH;y++) for(let x=0;x<MW;x++){
    if(cur.sea&&cur.sea[y*MW+x]) continue; /* mer : aucune géométrie, collision seule */
    let t=cellAt(x,y);
    if(t===10){ addGlass(x,y); t=0; }
    if((t>=11&&t<=14)||((t===6||t===9||t===5)&&cur.br)){ BIO.push([t,x,y,HAS_H?gh(x+.5,y+.5):0]); t=0; }
    if(t>0){ const wt=wallTex(t,x,y), hc0=(cur.br&&cur.hcol&&t!==1&&cur.hcol[y*MW+x])?LITE(cur.hcol[y*MW+x]):null, b=hc0?bucket(wt.uuid+hc0,wt,hc0):bucket(wt,wt,0xffffff), hb0=(cur.br&&HAS_H)?HGT[y*MW+x]-1:0, ht=hb0+(cur.br&&HAS_H?1:0)+WH*((cur.tall&&cur.tall[y*MW+x])?2:1);
      if(!wall(x,y+1)) quad(b,[[x+1,hb0,y+1],[x,hb0,y+1],[x,ht,y+1],[x+1,ht,y+1]],[0,0,1]);
      if(!wall(x,y-1)) quad(b,[[x,hb0,y],[x+1,hb0,y],[x+1,ht,y],[x,ht,y]],[0,0,-1]);
      if(!wall(x+1,y)) quad(b,[[x+1,hb0,y],[x+1,hb0,y+1],[x+1,ht,y+1],[x+1,ht,y]],[1,0,0]);
      if(!wall(x-1,y)) quad(b,[[x,hb0,y+1],[x,hb0,y],[x,ht,y],[x,ht,y+1]],[-1,0,0]);
      if(x>0&&y>0&&x<MW-1&&y<MH-1&&false) quad(b,[[x,WH,y],[x+1,WH,y],[x+1,WH,y+1],[x,WH,y+1]],[0,1,0]);
      continue; }
    const ft=floorT[y*MW+x], hkq=(cur.br&&ft===6&&cur.hk)?cur.hk[y*MW+x]:null, ftx=(hkq&&(hkq==='warehouse'||hkq==='hangar'||hkq==='bunker'||hkq==='barracks'||hkq==='tower')&&TH.f[19])?TH.f[19]:(TH.f[ft]||TH.f[0]), fb=bucket(ftx,ftx,0xffffff), h=HAS_H?HGT[y*MW+x]:0;
    if(HAS_H){ const k4=(y*MW+x)*4, c00=CC[k4], c10=CC[k4+1], c01=CC[k4+2], c11=CC[k4+3];
      const nz=(a,b,c,d)=>{ const gx=(b-a+d-c)/2, gz=(c-a+d-b)/2, l=Math.hypot(gx,1,gz); return [-gx/l,1/l,-gz/l]; }, nn=nz(c00,c10,c01,c11);
      { const i0=fb.p.length/3; fb.p.push(x,c01,y+1, x+1,c11,y+1, x+1,c10,y, x,c00,y); for(let q=0;q<4;q++) fb.n.push(nn[0],nn[1],nn[2]); fb.u.push(0,0,1,0,1,1,0,1); fb.idx=fb.idx||[]; fb.idx.push(i0,i0+1,i0+2,i0,i0+2,i0+3); }
      const nb=[[0,1,[x+1,y+1],[x,y+1],[0,0,1],c11,c01,2,3],[0,-1,[x,y],[x+1,y],[0,0,-1],c00,c10,0,1],[1,0,[x+1,y],[x+1,y+1],[1,0,0],c10,c11,1,3],[-1,0,[x,y+1],[x,y],[-1,0,0],c01,c00,2,0]];
      for(const [dx,dy,p0,p1,n2,hA,hB,ka,kb] of nb){ const nx=x+dx, ny=y+dy; if(wall(nx,ny)||nx<0||ny<0||nx>=MW||ny>=MH) continue; const k5=(ny*MW+nx)*4; let nA,nB; if(dy>0){ nA=CC[k5+1]; nB=CC[k5]; } else if(dy<0){ nA=CC[k5+2]; nB=CC[k5+3]; } else if(dx>0){ nA=CC[k5]; nB=CC[k5+2]; } else { nA=CC[k5+3]; nB=CC[k5+1]; }
        if(hA>nA+.002||hB>nB+.002){ const hd=Math.max(hA-nA,hB-nB); if(cur.br&&hd>.4&&TH.f[14]){ const rt=TH.f[14], rb=bucket(rt,rt,0xb8b4aa); quad(rb,[[p0[0],nA,p0[1]],[p1[0],nB,p1[1]],[p1[0],hB,p1[1]],[p0[0],hA,p0[1]]],n2,Math.max(1,hd*.9)); } else quad(fb,[[p0[0],nA,p0[1]],[p1[0],nB,p1[1]],[p1[0],hB,p1[1]],[p0[0],hA,p0[1]]],n2); } } }
    else { const hh=0; quad(fb,[[x,hh,y+1],[x+1,hh,y+1],[x+1,hh,y],[x,hh,y]],[0,1,0]); }
    { const ob=(nx,ny)=>nx<0||ny<0||nx>=MW||ny>=MH, wt=wallTex(1,x,y), wb=bucket(wt,wt,0xffffff);
      if(ob(x,y+1)) quad(wb,[[x+1,0,y+1],[x,0,y+1],[x,WH,y+1],[x+1,WH,y+1]],[0,0,1]); if(ob(x,y-1)) quad(wb,[[x,0,y],[x+1,0,y],[x+1,WH,y],[x,WH,y]],[0,0,-1]);
      if(ob(x+1,y)) quad(wb,[[x+1,0,y],[x+1,0,y+1],[x+1,WH,y+1],[x+1,WH,y]],[1,0,0]); if(ob(x-1,y)) quad(wb,[[x,0,y+1],[x,0,y],[x,WH,y],[x,WH,y+1]],[-1,0,0]); }
    if(ft===6){ const cyy=(cur.br&&cur.cbase&&cur.cbase[y*MW+x])?cur.cbase[y*MW+x]+WH*((cur.tall&&cur.tall[y*MW+x])?2:1):WH; const ct=TH.ceil||TH.f[6]||ftx, cb=bucket('ceil'+(TH.ceil?1:0),ct,TH.ceil?0xcfcfcf:0xc8ceda); quad(cb,[[x,cyy,y],[x+1,cyy,y],[x+1,cyy,y+1],[x,cyy,y+1]],[0,-1,0]); }
  }

  /* façades : étages, vitrines, enseignes, pubs */
  { const thi=CUR&&CUR.theme, ok=thi>=0&&thi<=3, nightF=((HR+HG+HB)/3<110)||!!(CUR&&CUR.night), dec=new Map(), UP=FAC.UP, TOP=WH+UP, TPc=(x,y)=>{ const u=(cur.br&&cur.ups&&cur.ups[y*MW+x])||UP, t=WH+u; return (cur.tall&&cur.tall[y*MW+x])?t+WH:t; };
    const fv=(x,y,dx,dy,y0,y1,o)=>{ if(dy===1) return [[x+1,y0,y+1+o],[x,y0,y+1+o],[x,y1,y+1+o],[x+1,y1,y+1+o]]; if(dy===-1) return [[x,y0,y-o],[x+1,y0,y-o],[x+1,y1,y-o],[x,y1,y-o]];
      if(dx===1) return [[x+1+o,y0,y],[x+1+o,y0,y+1],[x+1+o,y1,y+1],[x+1+o,y1,y]]; return [[x-o,y0,y+1],[x-o,y0,y],[x-o,y1,y],[x-o,y1,y+1]]; };
    let YO=0; const dq=(key,t,mode,v,n,cast)=>{ let b=dec.get(key); if(!b){ b={t,mode,cast,p:[],u:[],n:[],idx:[]}; dec.set(key,b); } quad(b,YO?v.map(q=>[q[0],q[1]+YO,q[2]]):v,n); };
    const flat=(hex)=>cvt('c'+hex,4,4,(g2,w2,h2)=>{ g2.fillStyle=hex; g2.fillRect(0,0,w2,h2); }), bxq=(key,hex,x0,y0,z0,x1,y1,z1)=>{ const t=flat(hex);
      dq(key,t,'lam',[[x1,y0,z1],[x0,y0,z1],[x0,y1,z1],[x1,y1,z1]],[0,0,1],false); dq(key,t,'lam',[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]],[0,0,-1],false);
      dq(key,t,'lam',[[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0]],[1,0,0],false); dq(key,t,'lam',[[x0,y0,z1],[x0,y0,z0],[x0,y1,z0],[x0,y1,z1]],[-1,0,0],false); dq(key,t,'lam',[[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],[0,1,0],false); };
    const makeShop=(x,y,dx,dy,si)=>{ const F=dy===1?{ox:x,oz:y+1,ux:1,uz:0,nx:0,nz:1}:dy===-1?{ox:x+1,oz:y,ux:-1,uz:0,nx:0,nz:-1}:dx===1?{ox:x+1,oz:y+1,ux:0,uz:-1,nx:1,nz:0}:{ox:x,oz:y,ux:0,uz:1,nx:-1,nz:0};
      const W=(u,d)=>[F.ox+F.ux*u+F.nx*d,F.oz+F.uz*u+F.nz*d], P=(p,v)=>[p[0],v,p[1]], N=[F.nx,0,F.nz];
      const lq=(key,t,mode,u0,u1,v0,v1,d)=>{ const a=W(u0,d), b=W(u1,d); dq(key,t,mode,[P(b,v0),P(a,v0),P(a,v1),P(b,v1)],N,false); };
      const box=(key,hex,u0,u1,v0,v1,d0,d1)=>{ const a=W(u0,d0), b=W(u1,d1); bxq(key,hex,Math.min(a[0],b[0]),v0,Math.min(a[1],b[1]),Math.max(a[0],b[0]),v1,Math.max(a[1],b[1])); };
      const cols=SHOPC[thi]||SHOPC[0], pc=['#d94a3a','#e8c13a','#3a8ad9','#4ab36a','#e8e0d0','#9a4ad9','#e87a2a'], U0=.086, U1=.914;
      lq('int'+si,interiorTex(thi,si,nightF),'bas',U0,U1,0,.99,.012);
      box('jb','#241c16',U0-.01,U0,0,.99,.012,.12); box('jb','#241c16',U1,U1+.01,0,.99,.012,.12); box('jb','#241c16',U0,U1,.98,.99,.012,.12); box('fl','#3b3028',U0,U1,0,.01,.012,.12);
      for(let s=0;s<2;s++){ const v=.4+s*.27; box('shf','#4a3626',.12,.88,v,v+.012,.02,.075); for(let k=0;k<6;k++){ const hx=pc[(si+s*2+k*3)%pc.length], h2=.04+((k+si+s)%3)*.02, u=.14+k*.12; box('pr'+hx,hx,u,u+.07,v+.012,v+.012+h2,.03,.07); } }
      box('ctr','#6b4a2e',.2,.8,.01,.15,.045,.11); box('ctt','#8a6642',.19,.81,.15,.165,.04,.115); lq('lmp',flat('#ffe9b0'),'bas',.44,.56,.95,.975,.06);
      lq('frm',frontTex(),'alpha',U0,U1,.0,.99,.1); lq('gls',glassTex(),'glass',U0,U1,.2,.99,.108);
      box('pil','#b8ad97',0,.09,0,1.02,0,.12); box('pil','#b8ad97',.91,1,0,1.02,0,.12); box('rsr','#3a3a40',U0,U1,0,.2,0,.1); box('sgb','#202228',0,1,1.02,1.29,0,.14); lq('sgn'+si,signTex(thi,si,nightF),nightF?'bas':'lam',.03,.97,1.04,1.27,.141);
      box('dpost','#202228',.4,.425,0,.8,.1,.155); box('dpost','#202228',.575,.6,0,.8,.1,.155); box('dpost','#202228',.4,.6,.78,.8,.1,.155); box('hnd','#c9ccd0',.535,.545,.38,.52,.155,.18);
      lq('clos',closedTex(thi),'lam',.455,.545,.5,.58,.157); };
    if(ok) for(let y=0;y<MH;y++) for(let x=0;x<MW;x++){ const t=cellAt(x,y); if(t<1||t>3||(cur.sea&&cur.sea[y*MW+x])) continue; YO=(cur.br&&HAS_H)?HGT[y*MW+x]:0; const TL=!!(cur.tall&&cur.tall[y*MW+x]), TP=TPc(x,y); let exp=false;
      for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){ const nx=x+dx, ny=y+dy; if(nx<0||ny<0||nx>=MW||ny>=MH||cellAt(nx,ny)!==0||floorT[ny*MW+nx]===6) continue; exp=true;
        if(cur.biome&&cur.biome[y*cur.bw+x]!==0){ const bb=cur.biome[y*cur.bw+x], hcl=(cur.br&&cur.hcol&&cur.hcol[y*MW+x])||['#c9c4b8','#d2bb8a','#d4dbe4','#8f6e4a','#8e8b85'][bb]; dq('pl'+hcl,flat(hcl),'lam',fv(x,y,dx,dy,WH,TP,.004),[dx,0,dy],true); dq('trim',trimTex(),'lam',fv(x,y,dx,dy,TP-.1,TP+.03,.06),[dx,0,dy],false); continue; }
        const di=(dx+1)*3+(dy+1), r=hsh(x,y,di), n=[dx,0,dy];
        if(r<.2){ const ai=Math.floor(r*50)%ADS.length; dq('ad'+ai,adTex(thi,ai,nightF),nightF?'bas':'lam',fv(x,y,dx,dy,WH,TP,.004),n,false); }
        else { const v=Math.floor(r*977)%6; dq('up'+v,upperTex(thi,v,nightF),nightF?'emi':'lam',fv(x,y,dx,dy,WH,TP,.004),n,true); }
        dq('trim',trimTex(),'lam',fv(x,y,dx,dy,TP-.1,TP+.03,.06),n,false); dq('trim',trimTex(),'lam',fv(x,y,dx,dy,WH-.03,WH+.03,.035),n,false);
        const rs=hsh(x,y,di+31); if(rs<.62&&!TL){ const si=Math.floor(rs*100)%12; makeShop(x,y,dx,dy,si);
          if(thi===0||thi===2){ const a=fv(x,y,dx,dy,.74,.74,0), b=fv(x,y,dx,dy,.6,.6,.17); dq('awn'+si,awnTex(thi,si),'lam2',[a[0],a[1],b[1],b[0]],[dx*.5,.85,dy*.5],false); } } }
      if(exp){ dq('roof',roofTex(),'lam',[[x-.02,TP+.03,y+1.02],[x+1.02,TP+.03,y+1.02],[x+1.02,TP+.03,y-.02],[x-.02,TP+.03,y-.02]],[0,1,0],false); } }

    /* toits à deux pentes sur les maisons (hors grandes tours de ville) */
    const GBm=new Uint8Array(MW*MH);
    const ROOFC={tile:['#8a3f2f','#9c5040','#7a3a2c'],tile2:['#6e4a38','#7d5742','#5e3f2f'],slate:['#4b5560','#58636f','#3e4750'],metal:['#9ea6ad','#b0b7bd','#8b949b'],flat:['#7d8186','#8d9196','#6d7176']};
    const roofT=(k)=>cvt('roofk'+k,32,32,(g2,w2,h2)=>{ const c=ROOFC[k]||ROOFC.tile; g2.fillStyle=c[2]; g2.fillRect(0,0,w2,h2);
      if(k==='metal'){ for(let q=0;q<16;q++){ g2.fillStyle=q%2?c[0]:c[1]; g2.fillRect(q*2,0,2,h2); } g2.fillStyle='rgba(0,0,0,.18)'; for(let q=0;q<16;q+=2) g2.fillRect(q*2,0,1,h2); }
      else if(k==='flat'){ g2.fillStyle=c[0]; g2.fillRect(0,0,w2,h2); for(let q=0;q<60;q++){ g2.fillStyle=Math.random()<.5?c[1]:c[2]; g2.fillRect(Math.random()*w2|0,Math.random()*h2|0,2,2); } g2.fillStyle='rgba(0,0,0,.18)'; g2.fillRect(0,15,w2,1); g2.fillRect(15,0,1,h2); }
      else for(let r=0;r<8;r++){ for(let q=0;q<8;q++){ g2.fillStyle=c[(r+q)%2?0:1]; g2.fillRect(q*4+(r%2)*2,r*4,3,3); } g2.fillStyle='rgba(0,0,0,.30)'; g2.fillRect(0,r*4+3,w2,1); } });
    const fixq=(v,n)=>{ const e1=[v[1][0]-v[0][0],v[1][1]-v[0][1],v[1][2]-v[0][2]], e2=[v[3][0]-v[0][0],v[3][1]-v[0][1],v[3][2]-v[0][2]], c=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]]; return (c[0]*n[0]+c[1]*n[1]+c[2]*n[2])<0?[v[0],v[3],v[2],v[1]]:v; };
    if(ok&&cur.houses) for(const H of cur.houses){ const flatR=(H.roof==='flat')||(H.roof===undefined&&H.b===0&&!H.tall); YO=HGT[H.y*MW+H.x]||0;
      for(let j=H.y;j<H.y+H.h;j++)for(let i=H.x;i<H.x+H.w;i++) GBm[j*MW+i]=1;
      const upH=(cur.br&&H.up!=null)?H.up:UP, topH=WH+upH+(H.tall?WH:0);
      if(flatR){ if(!cur.br) { YO=0; continue; } const rtf=roofT('flat'), pc=flat('#6d7176'), pcap=flat('#a8aaa8');
        for(let j=H.y;j<H.y+H.h;j++) for(let i=H.x;i<H.x+H.w;i++){ dq('roofF',rtf,'lam',[[i-.01,topH+.03,j+1.01],[i+1.01,topH+.03,j+1.01],[i+1.01,topH+.03,j-.01],[i-.01,topH+.03,j-.01]],[0,1,0],false); }
        const e=(x0,z0,x1,z1)=>bxq('para',H.col?'#b5b0a4':'#a8aaa8',Math.min(x0,x1)-.05,topH+.03,Math.min(z0,z1)-.05,Math.max(x0,x1)+.05,topH+.33,Math.max(z0,z1)+.05);
        e(H.x,H.y,H.x+H.w,H.y); e(H.x,H.y+H.h,H.x+H.w,H.y+H.h); e(H.x,H.y,H.x,H.y+H.h); e(H.x+H.w,H.y,H.x+H.w,H.y+H.h);
        /* édicule d'escalier et équipements de toit */
        const hx=H.x+H.w*.3, hz=H.y+H.h*.35; bxq('hut','#a9a49a',hx-.6,topH+.03,hz-.6,hx+.6,topH+.8,hz+.6); bxq('hutr','#6d7176',hx-.68,topH+.8,hz-.68,hx+.68,topH+.88,hz+.68); bxq('ac2','#c9ced3',H.x+H.w*.7,topH+.03,H.y+H.h*.6,H.x+H.w*.7+.7,topH+.4,H.y+H.h*.6+.5);
        YO=0; continue; }
      const alongX=H.w>=H.h, L=alongX?H.w:H.h, Wd=alongX?H.h:H.w, o0=alongX?H.x:H.y, c0=alongX?H.y:H.x, ey=topH+.03, ov=.28, rh=Math.max(.45,Wd*(H.roof==='metal'?.12:.2)), s2=rh/(Wd/2+ov), nl=Math.hypot(1,s2);
      const P=(a,y2,b2)=>alongX?[a,y2,b2]:[b2,y2,a], N=(na,ny,nb)=>alongX?[na,ny,nb]:[nb,ny,na];
      const cm=c0+Wd/2, ca=c0-ov, cb2=c0+Wd+ov, rt=roofT(H.roof||'tile'), gc=flat(H.col||'#c9c4b8');
      for(let a=o0-ov;a<o0+L+ov-.001;a+=1){ const a1=Math.min(a+1,o0+L+ov); const n1=N(0,1/nl,-s2/nl), n2=N(0,1/nl,s2/nl);
        dq('roofH'+(H.roof||'tile'),rt,'lam2',fixq([P(a,ey,ca),P(a1,ey,ca),P(a1,ey+rh,cm),P(a,ey+rh,cm)],n1),n1,true);
        dq('roofH'+(H.roof||'tile'),rt,'lam2',fixq([P(a1,ey,cb2),P(a,ey,cb2),P(a,ey+rh,cm),P(a1,ey+rh,cm)],n2),n2,true); }
      for(const aa of [o0,o0+L]){ const sg=aa===o0?-1:1; dq('roofG'+(H.col||''),gc,'lam2',[P(aa,ey,c0),P(aa,ey,c0+Wd),P(aa,ey+rh*(Wd/2)/(Wd/2+ov),cm),P(aa,ey+rh*(Wd/2)/(Wd/2+ov),cm)],N(sg,0,0),true); }
      dq('ridge',flat('#4a3a30'),'lam',[P(o0-ov,ey+rh,cm-.05),P(o0+L+ov,ey+rh,cm-.05),P(o0+L+ov,ey+rh+.05,cm),P(o0-ov,ey+rh+.05,cm)],N(0,1,0),false);
      /* cheminée (maisons et fermes) */
      if(cur.br&&(H.kind==='house'||H.kind==='cottage'||H.kind==='farm'||H.kind==='cabin'||H.kind==='house2'||H.kind==='villa')){ const cu=o0+L*.28, cv=cm+(Wd*.12); const pp=P(cu,0,cv); bxq('chim','#8a7a6e',pp[0]-.16,ey+rh*.55,pp[2]-.16,pp[0]+.16,ey+rh+.5,pp[2]+.16); bxq('chimc','#4a4540',pp[0]-.2,ey+rh+.5,pp[2]-.2,pp[0]+.2,ey+rh+.58,pp[2]+.2); }
      YO=0; }
    /* portes : encadrement, linteau plein jusqu'à la corniche, battant ouvert, marche (bâtiments du Battle Royale) */
    if(ok&&cur.br&&cur.houses) for(let y=1;y<MH-1;y++) for(let x=1;x<MW-1;x++){ if(cellAt(x,y)!==0||floorT[y*MW+x]!==6) continue; YO=HGT[y*MW+x]||0;
      for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){ const ox=x+dx, oy=y+dy, c1=cellAt(x+dy,y+dx), c2=cellAt(x-dy,y-dx); if(cellAt(ox,oy)!==0||floorT[oy*MW+ox]===6||!(c1>=1&&c1<=3)||!(c2>=1&&c2<=3)) continue;
        const TPd=TPc(x+dy,y+dx), hcl=(cur.hcol&&cur.hcol[(y+dx)*MW+x+dy])||'#c9c4b8', biD=cur.biome[y*cur.bw+x], wood=['#6b4a2a','#4a3a2c','#7a5a34'][(x*7+y*3)%3];
        const o=.01, fp=(u0,u1,v0,v1,d)=>{ const a=dx?[x+(dx>0?1:0)+d*dx, y+u0]:[x+u0, y+(dy>0?1:0)+d*dy], b=dx?[a[0],y+u1]:[x+u1,a[1]]; return [[b[0],v0,b[1]],[a[0],v0,a[1]],[a[0],v1,a[1]],[b[0],v1,b[1]]]; };
        /* linteau : de 1.0 à la corniche */
        const lq=fixq(fp(0,1,1.02,TPd,.004),[dx,0,dy]); dq('pl'+hcl,flat(hcl),'lam',lq,[dx,0,dy],false);
        /* montants + traverse + battant ouvert */
        const bx=(u0,u1,v0,v1,d0,d1,hex)=>{ const A=dx?[x+(dx>0?1:0)+d0*dx,y+u0]:[x+u0,y+(dy>0?1:0)+d0*dy], B=dx?[x+(dx>0?1:0)+d1*dx,y+u1]:[x+u1,y+(dy>0?1:0)+d1*dy]; bxq('dr'+hex,hex,Math.min(A[0],B[0]),v0,Math.min(A[1],B[1]),Math.max(A[0],B[0]),v1,Math.max(A[1],B[1])); };
        bx(-.04,.08,0,1.04,.0,.07,'#e8e2d4'); bx(.92,1.04,0,1.04,.0,.07,'#e8e2d4'); bx(-.04,1.04,.96,1.06,.0,.07,'#e8e2d4');
        const hing=((x+y)&1)?0.06:0.94; bx(hing-.03,hing+.03,.02,.98,.02,.5,wood);
        bx(-.06,1.06,0,.06,.07,.38,'#a6a29a'); bx(.1,.9,.05,.1,.38,.52,'#8a8680'); }
      YO=0; }
    /* décor : toits, palmiers, lampadaires, bacs (visuel seulement) */
    if(ok){ const mats={tank:lam(0xb9c2c8),tankd:lam(0x6b7480),green:lam(0x2e7d3a),green2:lam(0x3f9a4a),trunk:lam(0x7a5a3a),pole:lam(0x2b2f36),lamp:new THREE.MeshBasicMaterial({color:0xffe8b0,fog:false})};
      const sp=[].concat(spawns[0]||[],spawns[1]||[]), near=(x,y)=>sp.some(p=>Math.hypot(p[0]-x,p[1]-y)<4.5)||CHESTS.some(c=>Math.hypot(c.x-x,c.y-y)<1.6);
      for(let y=0;y<MH;y++) for(let x=0;x<MW;x++){ const t=cellAt(x,y); YO=(cur.br&&HAS_H)?HGT[y*MW+x]:0; const TL=!!(cur.tall&&cur.tall[y*MW+x]), TP=TPc(x,y);
        if(t>=1&&t<=3){ if(cur.sea&&cur.sea[y*MW+x]) continue; let exp=false; for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){ const nx=x+dx, ny=y+dy; if(nx>=0&&ny>=0&&nx<MW&&ny<MH&&cellAt(nx,ny)===0&&floorT[ny*MW+nx]!==6) exp=true; } if(!exp) continue;
          if(GBm[y*MW+x]) continue; const r=hsh(x,y,77); if(r<.2){ bxq('acu','#c9ced3',x+.2,TP+.03,y+.2,x+.55,TP+.2,y+.5); bxq('acd','#4a4f57',x+.22,TP+.2,y+.22,x+.53,TP+.23,y+.48); }
          else if(r<.34){ const m=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.34,12),mats.tank); m.position.set(x+.5,TP+.2+YO,y+.5); m.castShadow=true; world.add(m); const c2=new THREE.Mesh(new THREE.ConeGeometry(.22,.1,12),mats.tankd); c2.position.set(x+.5,TP+.42+YO,y+.5); world.add(c2); for(const q of [[-.14,-.14],[.14,-.14],[-.14,.14],[.14,.14]]) bxq('leg','#4a4f57',x+.5+q[0]-.01,TP+.03,y+.5+q[1]-.01,x+.5+q[0]+.01,TP+.04,y+.5+q[1]+.01); }
          else if(r<.44){ bxq('ant','#2b2f36',x+.5,TP+.03,y+.5,x+.52,TP+.65,y+.52); bxq('ant2','#2b2f36',x+.38,TP+.5,y+.5,x+.64,TP+.52,y+.52); }
          else if(r<.52){ bxq('hut',(['#d9cdb4','#c9a07a','#b3c4be'])[Math.floor(r*977)%3],x+.15,TP+.03,y+.15,x+.6,TP+.3,y+.6); bxq('hutr','#7a4a3a',x+.1,TP+.3,y+.1,x+.65,TP+.34,y+.65); }
          continue; }
        if(t!==0||floorT[y*MW+x]===6||near(x,y)) continue; let wd=null, nw=0; for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){ const c=cellAt(x+dx,y+dy); if(c>=1&&c<=3){ nw++; wd=[dx,dy]; } } if(nw!==1) continue;
        const opp=cellAt(x-wd[0],y-wd[1]); if(opp!==0) continue; const r=hsh(x,y,5), px=x+.5+wd[0]*.36, pz=y+.5+wd[1]*.36;
        if(r<.07&&(thi===0||thi===2)){ const tr=new THREE.Mesh(new THREE.CylinderGeometry(.018,.03,.5,6),mats.trunk); tr.position.set(px,.25+YO,pz); tr.rotation.z=(r*40%1-.5)*.25; world.add(tr);
          for(let k=0;k<6;k++){ const lf=new THREE.Mesh(new THREE.BoxGeometry(.34,.012,.07),k%2?mats.green:mats.green2); const a=k*1.047; lf.position.set(px+Math.cos(a)*.14,.52+YO,pz+Math.sin(a)*.14); lf.rotation.y=-a; lf.rotation.z=-.5; lf.castShadow=true; world.add(lf); } }
        else if(r<.12){ const b=new THREE.Mesh(new THREE.SphereGeometry(.17,8,6),mats.green2); b.position.set(px,.14+YO,pz); b.scale.y=.8; world.add(b); }
        else if(r<(CUR&&CUR.tod?.26:.17)&&r>=(CUR&&CUR.tod?.12:.12)&&thi!==2){ const p=new THREE.Mesh(new THREE.CylinderGeometry(.012,.014,.78,6),mats.pole); p.position.set(px,.39+YO,pz); world.add(p); const l=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),mats.lamp); l.position.set(px,.8+YO,pz); world.add(l); LAMPS.push({x:px,y:.78+YO,z:pz}); if(CUR&&CUR.tod===2&&LAMPS.length<140){ const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xffd9a0,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})); sp.scale.set(.5,.5,1); sp.position.set(px,.8+YO,pz); world.add(sp); } } } }
    YO=0; for(const [k,b] of dec){ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2)); g.setIndex(b.idx);
      const o={map:b.t}; let mat; if(b.mode==='bas') mat=new THREE.MeshBasicMaterial({map:b.t,color:0xcfcfcf}); else if(b.mode==='glass'){ mat=new THREE.MeshBasicMaterial({map:b.t,transparent:true,depthWrite:false}); } else if(b.mode==='alpha'){ mat=new THREE.MeshLambertMaterial({map:b.t,alphaTest:.5}); } else { if(b.mode==='emi'){ o.emissive=0xffffff; o.emissiveMap=b.t; o.emissiveIntensity=.8; } if(b.mode==='lam2'||k==='roof') o.side=THREE.DoubleSide; mat=new THREE.MeshLambertMaterial(o); }
      const m=new THREE.Mesh(g,mat); m.castShadow=!!b.cast||k==='roof'; m.receiveShadow=true; if(b.mode==='glass') m.renderOrder=3; world.add(m); } }
  for(const b of bk.values()){ if(!b.p.length) continue; const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2)); g.setIndex(b.idx);
    g.setAttribute('color',new THREE.Float32BufferAttribute(shadeColors(b.p,b.n),3));
    const tx0=tex(b.t); let mat; if(b.t&&b.t.pbr&&(S.set.quality|0)>=1){ const pb=b.t.pbr, mk=(im,cs)=>{ if(!im) return null; const x=new THREE.CanvasTexture(im); x.wrapS=x.wrapT=THREE.RepeatWrapping; x.anisotropy=AN(); if(cs) x.colorSpace=THREE.SRGBColorSpace; return x; }; mat=new THREE.MeshStandardMaterial({map:tx0,normalMap:mk(pb.n),roughnessMap:mk(pb.r),roughness:1,metalness:pb.m||0,color:b.tint,vertexColors:true}); mat.normalScale.set(1.1,1.1); }
    else mat=new THREE.MeshLambertMaterial({map:tx0,bumpMap:b.t==='ceil0'?null:tx0,bumpScale:.9,color:b.tint,vertexColors:true});
    const m=new THREE.Mesh(g,mat); m.castShadow=true; m.receiveShadow=true; world.add(m); }
  if(BIO.length){ const M=new THREE.Matrix4(), Q=new THREE.Quaternion(), S3=new THREE.Vector3(), P=new THREE.Vector3(), E=new THREE.Euler();
    const hs=(x,y,k)=>{ const v=Math.sin(x*12.9898+y*78.233+k*37.7)*43758.5453; return v-Math.floor(v); };
    const parts=new Map(); const add=(key,geo,col,x,y,z,sx,sy,sz,ry,ic)=>{ let p=parts.get(key); if(!p){ p={geo,col,m:[],c:[]}; parts.set(key,p); } E.set(0,ry||0,0); Q.setFromEuler(E); M.compose(P.set(x,y,z),Q,S3.set(sx,sy,sz)); p.m.push(M.clone()); p.c.push(ic==null?col:ic); };
    /* feuillage organique : icosphère lissée + déformation (ombrage doux, texture de feuilles) ; sapins à étages dentelés */
    const mkFol=(seed)=>{ const g=new THREE.IcosahedronGeometry(.5,1), pos=g.attributes.position, nor=new Float32Array(pos.count*3), uv=new Float32Array(pos.count*2); for(let i=0;i<pos.count;i++){ const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i), l=Math.hypot(x,y,z)||1; nor[i*3]=x/l; nor[i*3+1]=y/l; nor[i*3+2]=z/l; const d=1+.17*Math.sin(x*9+seed)*Math.cos(z*8+seed*1.7)+.1*Math.sin(y*11+seed*.6); pos.setXYZ(i,x*d,y*d*.86,z*d); uv[i*2]=Math.atan2(z,x)/6.2832*3; uv[i*2+1]=y*3; } g.setAttribute('normal',new THREE.BufferAttribute(nor,3)); const col=new Float32Array(pos.count*3); for(let i=0;i<pos.count;i++){ const yy=pos.getY(i)+.5, k=.68+.5*Math.min(1,yy); col[i*3]=k; col[i*3+1]=k; col[i*3+2]=k*.95; } g.setAttribute('color',new THREE.BufferAttribute(col,3)); g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); g.userData.fol=1; return g; };
    const useM=!!(typeof MDL!=='undefined'&&MDL.ok&&((G3.gx||GX()).fx|0)>=2&&!G3.lowFx), MLIST={};
    const FOL=[mkFol(1.3),mkFol(4.1),mkFol(7.7)];
    const mkPine=(seed)=>{ const N=14, pts=[], idx=[], nrm=[]; const rr=i=>(i%2?.7:1)*(1+.07*Math.sin(i*2.3+seed)); const v=[], n=[]; for(let i=0;i<N;i++){ const a0=i/N*6.2832, a1=(i+1)/N*6.2832, r0=.5*rr(i), r1=.5*rr(i+1); const am=(a0+a1)/2, nx=Math.cos(am), nz=Math.sin(am), nl=Math.hypot(1,.55); v.push(0,.5,0, Math.cos(a0)*r0,-.5,Math.sin(a0)*r0, Math.cos(a1)*r1,-.5,Math.sin(a1)*r1); for(let k=0;k<3;k++) n.push(nx/nl,.55/nl,nz/nl); }
      const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(v,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3)); const uvs=[]; for(let i=0;i<N;i++) uvs.push(.5,1,i/N*2,0,(i+1)/N*2,0); g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2)); g.userData.fol=1; return g; };
    const PINE=[mkPine(0),mkPine(2.6)];
    const gcol=(base,r)=>{ const c=new THREE.Color(base); c.offsetHSL((r-.5)*.05,(r-.5)*.12,(r-.5)*.12+.05); return c; };
    const box1=new THREE.BoxGeometry(1,1,1), cyl=new THREE.CylinderGeometry(.5,.55,1,8), cone=new THREE.ConeGeometry(.5,1,8), ico=new THREE.IcosahedronGeometry(.5,0), sph=new THREE.SphereGeometry(.5,8,6);
    for(const [t,x,y,h] of BIO){ const r1=hs(x,y,1), r2=hs(x,y,2), r3=hs(x,y,3), cx=x+.5, cz=y+.5;
      if(useM&&(t===6||t===12)){ const bi=cur.biome?cur.biome[y*cur.bw+x]:0; let nm, tgt;
        if(t===12){ nm=(bi===2||r2<.35?['pine_tree_1_snow','pine_tree_2_snow']:['pine_tree_1','pine_tree_2','pine_tree_3'])[(r3*7|0)%(bi===2||r2<.35?2:3)]; tgt=2.9+r1*1.1; if(bi===2&&r1>.8) nm='pine_tree_2_snow'; }
        else if(floorT[y*MW+x]===10){ nm='palm_tree_1'; tgt=3.0+r1*1.0; }
        else if(bi===4&&r2<.45){ nm=['dead_tree_1','dead_tree_2'][r3<.5?0:1]; tgt=2.2+r1*.8; }
        else { nm=['common_tree_1','common_tree_2','common_tree_3'][(r3*9|0)%3]; tgt=2.5+r1*1.0; }
        const d=MDL.db[nm]; if(d){ const sc=tgt/d.h; (MLIST[nm]||(MLIST[nm]=[])).push({x:cx,y:h-d.y0*sc,z:cz,r:r2*6.28,s:sc});
          if(t===6&&r1<.55){ const bn=['bush_1','bush_2','bush_3'][(r2*9|0)%3], bd=MDL.db[bn]; if(bd){ const bs=(.55+r3*.35)/bd.h; (MLIST[bn]||(MLIST[bn]=[])).push({x:cx+(r3-.5)*.9,y:h-bd.y0*bs,z:cz+(r1-.5)*.9,r:r3*6.28,s:bs}); } } continue; } }
      if(t===5){ ((cur.biome&&cur.biome[y*cur.bw+x]!==0&&!(cur.veh&&cur.veh[y*MW+x]))?CTNS:CARS).push([x,y,h,r1,r2,r3]); }
      else if(t===11){ const H1=1.15+r1*.7; add('cb',cyl,0x4a8f43,cx,h+H1/2,cz,.3,H1,.3); add('cbt',sph,0x4a8f43,cx,h+H1,cz,.3,.3,.3);
        if(r2<.75){ const a=h+H1*(.35+r3*.25); add('ca',cyl,0x4a8f43,cx+.2,a,cz,.22,.1,.12,0); add('cav',cyl,0x4a8f43,cx+.3,a+.2,cz,.12,.42,.12); }
        if(r3<.6){ const a=h+H1*(.5+r2*.2); add('ca',cyl,0x4a8f43,cx-.2,a,cz,.22,.1,.12,0); add('cav',cyl,0x4a8f43,cx-.3,a+.18,cz,.12,.36,.12); } }
      else if(t===12){ const sc=.9+r1*.5, pc=[0x1f4d33,0x23573a,0x2a6444,0x2e6c48]; add('pt',cyl,0x5a3b22,cx,h+.2,cz,.14*sc,.4,.14*sc);
        for(let k=0;k<5;k++){ const w=(1.02-k*.17)*sc, hh=(.78-k*.04)*sc; add('pn'+(k%2),PINE[k%2],0xffffff,cx,h+(.45+k*.36)*sc+hh*.3,cz,w,hh,w,r2*6+k*.9,gcol(pc[k%4],hs(x,y,k+20))); }
        add('ps',cone,0xf2f6fb,cx,h+1.78*sc,cz,.32*sc,.34*sc,.32*sc,0); add('ps2',cone,0xf2f6fb,cx,h+1.3*sc,cz,.58*sc,.16*sc,.58*sc,0); }
      else if(t===9){ const st=0xc9c5bb, dk=0x8d8a84; add('sp',cyl,dk,cx,h+.12,cz,.62,.24,.62); add('sp2',cyl,st,cx,h+.3,cz,.46,.12,.46); add('sl',cyl,st,cx-.07,h+.55,cz,.1,.42,.1); add('sl',cyl,st,cx+.07,h+.55,cz,.1,.42,.1); add('stt',cyl,st,cx,h+.98,cz,.26,.46,.18); add('sh',sph,st,cx,h+1.3,cz,.2,.2,.2); add('sa',cyl,st,cx+.19,h+1.1,cz,.08,.34,.08,0); add('sa2',cyl,st,cx-.17,h+1.55-.28,cz,.08,.36,.08,0); add('sg',sph,0xe6c26a,cx-.17,h+1.74,cz,.12,.12,.12); }
      else if(t===6){ const sc=.85+r1*.6, pal=[0x2f6a2c,0x3a7a30,0x28602a,0x4a8a34,0x56953a]; add('tt',cyl,0x5b3d24,cx,h+.5*sc,cz,.15*sc,1.0*sc,.15*sc); add('tt2',cyl,0x4f3520,cx,h+.05,cz,.24*sc,.18,.24*sc);
        for(let k=0;k<6;k++){ const a=r3*6+k*1.05, rad=k?.3*sc:0, yy=h+(1.15+(k%3)*.3+(k?0:.12))*sc, sz=(k?.62:.9)*sc*(.9+hs(x,y,k+7)*.35); add('fol'+(k%3),FOL[k%3],0xffffff,cx+Math.cos(a)*rad,yy,cz+Math.sin(a)*rad,sz,sz,sz,hs(x,y,k+3)*6,gcol(pal[(k+((r2*5)|0))%5],hs(x,y,k+11))); } }
      else if(t===9){ const sc=.8+r1*.15; add('crt',box1,0x9a7440,cx,h+.3*sc,cz,.8*sc,.6*sc,.8*sc,r2*.6); add('crb',box1,0x6e5030,cx,h+.3*sc,cz,.84*sc,.12*sc,.84*sc,r2*.6); if(r3<.5) add('crt',box1,0x8a6636,cx+.1,h+.8*sc,cz-.05,.5*sc,.4*sc,.5*sc,r1); }
      else if(t===14){ const ry=r1*6.28; add('sp1',box1,0x8d9099,cx,h+.14,cz,.9,.28,.9,ry); add('sp2',box1,0xb4b7bf,cx,h+.42,cz,.7,.28,.7,ry); add('sb',cyl,0xe4e6ea,cx,h+.98,cz,.34,.82,.3,ry); add('sh',ico,0xe4e6ea,cx,h+1.52,cz,.3,.3,.3,ry); add('sa',cyl,0xe4e6ea,cx+.2*Math.cos(ry),h+1.42,cz-.2*Math.sin(ry),.11,.62,.11,ry); add('ss',sph,0xe4e6ea,cx-.15*Math.cos(ry),h+1.06,cz+.15*Math.sin(ry),.2,.2,.2,ry); add('sg',ico,0xd4a73a,cx+.2*Math.cos(ry),h+1.78,cz-.2*Math.sin(ry),.16,.2,.16,ry); }
      else if((G3.gx||GX()).fx>=1){ let nb=0; for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]) if(cellAt(x+a,y+b)===13) nb++; ROCKS.push([cx,h,cz,r1,r2,r3,Math.min(4,nb)]); }
      else { const sc=.75+r1*.55; add('rk',ico,0x8b877f,cx,h+.28*sc,cz,.95*sc,.7*sc,.9*sc,r2*6); if(r3<.5) add('rk',ico,0x78746c,cx+.2,h+.18,cz-.18,.5,.38,.5,r1*6); } }
    if(useM) for(const nm in MLIST) world.add(MDL.instances(nm,MLIST[nm],{shadow:true}));
    const leafT=(()=>{ const c=document.createElement('canvas'); c.width=c.height=64; const g=c.getContext('2d'); g.fillStyle='#d4e2c4'; g.fillRect(0,0,64,64); let s=5; const rn=()=>{ s=(s*16807)%2147483647; return s/2147483647; }; for(let i=0;i<260;i++){ const v=150+rn()*105|0; g.fillStyle='rgba('+(v-25)+','+v+','+(v-45)+','+(.5+rn()*.5)+')'; g.beginPath(); g.ellipse(rn()*64,rn()*64,1.2+rn()*2.4,.8+rn()*1.6,rn()*3,0,7); g.fill(); } const tx=new THREE.CanvasTexture(c); tx.wrapS=tx.wrapT=THREE.RepeatWrapping; tx.colorSpace=THREE.SRGBColorSpace; return tx; })();
    for(const [k,p] of parts){ const fol=p.geo.userData&&p.geo.userData.fol; const im=new THREE.InstancedMesh(p.geo,fol?new THREE.MeshLambertMaterial({color:0xffffff,map:leafT,vertexColors:!!p.geo.attributes.color}):new THREE.MeshLambertMaterial({color:p.col,flatShading:true}),p.m.length); p.m.forEach((m,i)=>im.setMatrixAt(i,m)); if(fol){ const cc=new THREE.Color(); p.c.forEach((c,i)=>{ cc.set(c); im.setColorAt(i,cc); }); } im.castShadow=true; im.receiveShadow=true; im.frustumCulled=false; world.add(im); } }
  if(cur.br){ const gc=document.createElement('canvas'); gc.width=64; gc.height=64; const gg=gc.getContext('2d'); for(let k=0;k<16;k++){ const x=4+k*3.6, hh=26+((k*37)%30); gg.strokeStyle='hsl('+(88+(k*13)%34)+',60%,'+(34+(k*7)%24)+'%)'; gg.lineWidth=2.2; gg.beginPath(); gg.moveTo(x,64); gg.quadraticCurveTo(x+((k%3)-1)*6,64-hh*.6,x+((k%5)-2)*4,64-hh); gg.stroke(); }
    const gt=new THREE.CanvasTexture(gc); gt.colorSpace=THREE.SRGBColorSpace; const pg=new THREE.PlaneGeometry(.5,.38); pg.translate(0,.19,0);
    const spots=[]; for(let y=0;y<MH;y++) for(let x=0;x<MW;x++){ const ft=floorT[y*MW+x], c0=cellAt(x,y); if(c0&&!(c0>=11&&c0<=14)&&c0!==6) continue; const hv=Math.sin(x*91.7+y*47.3)*43758.5453, r0=hv-Math.floor(hv); const n=(ft===13||ft===5)?(r0<.9?2:1):ft===11?(r0<.07?1:0):ft===14?(r0<.1?1:0):0; for(let k=0;k<n;k++){ const hv2=Math.sin(x*12.3+y*78.9+k*5.1)*43758.5453, r2=hv2-Math.floor(hv2), hv3=Math.sin(x*7.7+y*3.3+k*9.1)*43758.5453, r3=hv3-Math.floor(hv3); spots.push([x+.15+r2*.7,y+.15+r3*.7,ft,r2]); } }
    if(spots.length){ const im=new THREE.InstancedMesh(pg,new THREE.MeshLambertMaterial({map:gt,alphaTest:.45,side:THREE.DoubleSide}),spots.length*2), M=new THREE.Matrix4(), Q=new THREE.Quaternion(), E=new THREE.Euler(), P=new THREE.Vector3(), S3=new THREE.Vector3(), col=new THREE.Color(); let i=0;
      for(const [x,y,ft,r] of spots){ const hy=HAS_H?gh(x,y):0, sc=.8+r*.9; for(let k=0;k<2;k++){ E.set(0,r*6+k*1.57,0); Q.setFromEuler(E); M.compose(P.set(x,hy,y),Q,S3.set(sc,sc*((ft===13||ft===5)?1:.7),sc)); im.setMatrixAt(i,M); col.set((ft===13||ft===5)?0xffffff:0xd8c070); if(ft===11) col.set(0xd9c27a); im.setColorAt(i,col); i++; } }
      im.instanceMatrix.needsUpdate=true; if(im.instanceColor) im.instanceColor.needsUpdate=true; im.frustumCulled=false; im.receiveShadow=true; world.add(im); } }
  /* extérieur : grand sol sombre pour éviter le vide */
  if(cur.br){ const wm=new THREE.Mesh(new THREE.PlaneGeometry(1200,1200),new THREE.MeshStandardMaterial({color:0x2a86b8,roughness:.1,metalness:.3,envMapIntensity:1.3})); wm.rotation.x=-Math.PI/2; wm.position.set(MW/2,-.12,MH/2); world.add(wm); G3.sea=wm;
    try{ if(cur.sea){ const S=8, cw=MW*S, ch=MH*S, D=new Float32Array(MW*MH).fill(99), q=[]; for(let i=0;i<MW*MH;i++) if(!cur.sea[i]){ D[i]=0; q.push(i); } for(let h=0;h<q.length;h++){ const i=q[h], x=i%MW, y=(i/MW)|0; for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nx=x+dx, ny=y+dy; if(nx<0||ny<0||nx>=MW||ny>=MH) continue; const j=ny*MW+nx; if(D[j]>D[i]+1){ D[j]=D[i]+1; q.push(j); } } }
      const cv=document.createElement('canvas'); cv.width=cw; cv.height=ch; const cx=cv.getContext('2d'), im=cx.createImageData(cw,ch), dt=im.data;
      const dd=(x,y)=>D[Math.max(0,Math.min(MH-1,y))*MW+Math.max(0,Math.min(MW-1,x))];
      for(let py=0;py<ch;py++) for(let px=0;px<cw;px++){ const fx=px/S-.5, fy=py/S-.5, x0=Math.floor(fx), y0=Math.floor(fy), tx=fx-x0, ty=fy-y0; let d=(dd(x0,y0)*(1-tx)+dd(x0+1,y0)*tx)*(1-ty)+(dd(x0,y0+1)*(1-tx)+dd(x0+1,y0+1)*tx)*ty; d=Math.max(0,d-.5);
        const w=Math.max(0,1-d/7), sh=Math.pow(w,1.25); const nv=Math.sin(px*.37+Math.sin(py*.21)*2)*Math.sin(py*.29+Math.sin(px*.17)*2); const foam=d<.55+.25*nv?Math.min(1,(.8-d)*1.8+.15):0;
        const k=(py*cw+px)*4; const r=60+sh*70, g=165+sh*55, b=200+sh*20; const a=Math.min(.92,sh*.88+foam*.7); dt[k]=r+foam*(255-r); dt[k+1]=g+foam*(255-g); dt[k+2]=b+foam*(255-b); dt[k+3]=a*255; }
      cx.putImageData(im,0,0); const tx=new THREE.CanvasTexture(cv); tx.colorSpace=THREE.SRGBColorSpace; tx.anisotropy=4; const sm=new THREE.Mesh(new THREE.PlaneGeometry(MW,MH),new THREE.MeshStandardMaterial({map:tx,transparent:true,roughness:.25,metalness:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})); sm.rotation.x=-Math.PI/2; sm.position.set(MW/2,-.105,MH/2); sm.renderOrder=1; world.add(sm);
      const rc=document.createElement('canvas'); rc.width=rc.height=256; const r2=rc.getContext('2d'); r2.clearRect(0,0,256,256); for(let k=0;k<230;k++){ const x=Math.random()*256, y=Math.random()*256, l=6+Math.random()*16; r2.strokeStyle='rgba(255,255,255,'+(.10+Math.random()*.22)+')'; r2.lineWidth=1+Math.random()*1.4; r2.beginPath(); r2.ellipse(x,y,l,l*.28,Math.random()*6.28,0,5.6); r2.stroke(); }
      const rt=new THREE.CanvasTexture(rc); rt.wrapS=rt.wrapT=THREE.RepeatWrapping; rt.repeat.set(70,70); rt.colorSpace=THREE.SRGBColorSpace; const rm=new THREE.Mesh(new THREE.PlaneGeometry(1200,1200),new THREE.MeshBasicMaterial({map:rt,transparent:true,opacity:.16,depthWrite:false,blending:THREE.AdditiveBlending,fog:true})); rm.rotation.x=-Math.PI/2; rm.position.set(MW/2,-.11,MH/2); rm.renderOrder=0; world.add(rm); G3.ripples=rt; } }catch(e){ console.warn('water',e); } }
  else { const out=new THREE.Mesh(new THREE.PlaneGeometry(600,600),new THREE.MeshBasicMaterial({color:C('rgb('+HR+','+HG+','+HB+')')})); out.rotation.x=-Math.PI/2; out.position.set(MW/2,-.02,MH/2); out.material.color.multiplyScalar(.5); world.add(out); }
  /* ciel */
  if(skyM) scene.remove(skyM);
  const st=new THREE.Texture(); const skyCv=document.createElement('canvas'); skyCv.width=TH.skyW||512; skyCv.height=TH.skyH||128; { const g=skyCv.getContext('2d'); const id=g.createImageData(skyCv.width,skyCv.height); new Uint32Array(id.data.buffer).set(TH.sky); g.putImageData(id,0,0); }
  const sky=new THREE.CanvasTexture(skyCv); sky.colorSpace=THREE.SRGBColorSpace; sky.wrapS=THREE.RepeatWrapping;
  SKYU=null; const todN=CUR&&CUR.tod|0, nightSky=todN===2||(((HR+HG+HB)/3)<110)||!!(CUR&&CUR.night);
  if(todN===2){ const c=skyCv, g2=c.getContext('2d'); c.width=1024; c.height=256; const gr=g2.createLinearGradient(0,0,0,256); gr.addColorStop(0,'#03050d'); gr.addColorStop(.55,'#0a1326'); gr.addColorStop(1,'#213456'); g2.fillStyle=gr; g2.fillRect(0,0,1024,256);
    let sd=7; const rn=()=>{ sd=(sd*16807)%2147483647; return sd/2147483647; }; for(let i=0;i<520;i++){ const y=Math.pow(rn(),1.6)*230, a=.35+rn()*.65; g2.fillStyle='rgba(255,255,255,'+a+')'; const s=rn()<.06?2:1; g2.fillRect(rn()*1024,y,s,s); }
    const mx=300, my=70, mg=g2.createRadialGradient(mx,my,6,mx,my,90); mg.addColorStop(0,'rgba(210,225,255,.55)'); mg.addColorStop(1,'rgba(210,225,255,0)'); g2.fillStyle=mg; g2.fillRect(mx-100,my-100,200,200);
    g2.fillStyle='#eef3ff'; g2.beginPath(); g2.arc(mx,my,17,0,7); g2.fill(); g2.fillStyle='rgba(150,165,200,.45)'; for(const [dx,dy,r] of [[-5,-4,4],[5,3,5],[-2,8,3]]){ g2.beginPath(); g2.arc(mx+dx,my+dy,r,0,7); g2.fill(); } sky.needsUpdate=true; }
  if(!nightSky){ const hzc=C('rgb('+Math.min(255,HR*.92+10|0)+','+Math.min(255,HG*.95+18|0)+','+Math.min(255,HB*1.02+30|0)+')'), zen=hzc.clone().multiplyScalar(.45).lerp(C('rgb(36,92,200)'),.62), sd=(todN===1?new THREE.Vector3(46,12,20):new THREE.Vector3(22,52,14)).normalize();
    if(todN===1){ zen.set(0x3c3a78); hzc.set(0xff9a5a); }
    SKYU={hz:{value:hzc},zen:{value:zen},sd:{value:sd},sc:{value:C(todN===1?0xff9a50:0xfff0d0)},t:{value:0}};
    skyM=new THREE.Mesh(new THREE.SphereGeometry(230,32,16,0,Math.PI*2,0,Math.PI/2),new THREE.ShaderMaterial({uniforms:SKYU,side:THREE.BackSide,depthWrite:false,fog:false,
      vertexShader:'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader:`varying vec3 vP; uniform vec3 hz; uniform vec3 zen; uniform vec3 sd; uniform vec3 sc; uniform float t;
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float nz(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*nz(p); p=p*2.03+7.1; a*=.5; } return s; }
void main(){ vec3 d=normalize(vP); float y=clamp(d.y,0.,1.); vec3 col=mix(hz,zen,pow(y,.5)); float s=max(dot(d,sd),0.);
 col+=sc*(pow(s,900.)*14.+pow(s,60.)*.5+pow(s,6.)*.16);
 vec2 uv=d.xz/(d.y+.16)*.8+vec2(t*.012,t*.004); float c=fbm(uv*1.4), c2=fbm(uv*3.1+4.); c=smoothstep(.46,.82,c*.8+c2*.3)*smoothstep(.0,.22,d.y);
 vec3 lit=mix(vec3(.72,.77,.88),vec3(1.12,1.05,.95),pow(s,2.)); vec3 shade=lit*(.62+.38*smoothstep(.45,.9,fbm(uv*1.4+vec2(.3,.2)))); col=mix(col,shade,c*.9);
 col=mix(col,hz*1.02,pow(1.-y,5.)); gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`})); }
  else skyM=new THREE.Mesh(new THREE.SphereGeometry(230,32,14,0,Math.PI*2,0,Math.PI/2),new THREE.MeshBasicMaterial({map:sky,side:THREE.BackSide,fog:false,depthWrite:false}));
  skyM.renderOrder=-10; scene.add(skyM);
  const hz=C('rgb('+HR+','+HG+','+HB+')'); scene.fog=new THREE.Fog(hz,cur&&cur.br?14:9,cur&&cur.br?112:56); scene.background=hz; applyFog();
  const lum=(HR+HG+HB)/3, night=lum<110||!!(CUR&&CUR.night);
  hemi.color.set(night?0x6c7cc0:0xcfe0ff); hemi.groundColor.set(night?0x1a1a28:0x6c6e7a); hemi.intensity=night?1.1:2.0;
  sun.color.set(night?0x9ab4ff:0xfff0d8); sun.intensity=night?1.2:2.4; pl.intensity=night?9:0; G3.night=night;
  G3.sunOff=[22,52,14]; G3.tod=todN;
  if(CUR&&CUR.range){ hemi.color.set(0xe8eeff); hemi.groundColor.set(0x8a8f9c); hemi.intensity=3.2; sun.intensity=1.2; R.toneMappingExposure=1.15; }
  if(todN===2){ hemi.color.set(0x3c4c86); hemi.groundColor.set(0x0a0c16); hemi.intensity=.6; sun.color.set(0x8aa4ff); sun.intensity=.85; pl.intensity=0; G3.sunOff=[-20,48,10]; R.toneMappingExposure=1.15; }
  else if(todN===1){ hemi.color.set(0xffc08a); hemi.groundColor.set(0x3a2f46); hemi.intensity=1.5; sun.color.set(0xff8a42); sun.intensity=2.1; pl.intensity=0; G3.sunOff=[46,14,20]; R.toneMappingExposure=1.0; }
  if(curTh&&curTh.light) R.toneMappingExposure=.95+.12*curTh.light;
  try{ decorPass(wall); }catch(e){ console.error('decor',e); }
  try{ propPass(wall,CARS,ROCKS,CTNS); }catch(e){ console.error('props',e); }
  try{ envSetup(); }catch(e){ console.error('env',e); }
  buildChests(); buildStorm();
}
function buildChests(){ for(const o of chestObjs) scene.remove(o.g); chestObjs=[]; curChests=CHESTS;
  for(const c of CHESTS){ const col=c.type==='heal'?0x58e08a:c.type==='power'?0x7ab4ff:0xffd24a, g=new THREE.Group(); g.position.set(c.x,HAS_H?gh(c.x,c.y):0,c.y);
    const body=lam(c.type==='heal'?0x2f9a5a:c.type==='power'?0x3a6fd0:0xb8860b), trim=lam(0x14161c);
    bx(g,.34,.16,.22,body,0,.08,0); const lid=new THREE.Group(); lid.position.set(0,.16,-.11); g.add(lid); bx(lid,.35,.07,.23,lam(col),0,.035,.11); bx(g,.05,.1,.235,trim,0,.12,0); bx(g,.36,.02,.24,trim,0,.01,0);
    const beam=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,2.2,12,1,true),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.22,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false})); beam.position.y=1.15; g.add(beam);
    const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.7})); halo.scale.set(.9,.9,1); halo.position.y=.2; g.add(halo);
    g.rotation.y=(c.x*7.3+c.y*3.1)%6.28; scene.add(g); chestObjs.push({g,lid,beam,halo,c}); } }
function buildStorm(){ if(stormM) scene.remove(stormM); stormM=new THREE.Mesh(new THREE.CylinderGeometry(1,1,14,64,1,true),new THREE.MeshBasicMaterial({color:0xff3a3a,transparent:true,opacity:.28,side:THREE.DoubleSide,depthWrite:false,fog:false,blending:THREE.AdditiveBlending})); stormM.visible=false; scene.add(stormM); }

/* ---------- personnages (rig articulé) ---------- */
function gunMesh(type,c1,c2,acc,sc){
  const g=new THREE.Group(), ph=(c,s,sp)=>G3.envOn?new THREE.MeshStandardMaterial({color:c,roughness:Math.max(.2,1-(s||40)/95),metalness:(s||40)>=50?.8:.45,envMapIntensity:.9}):new THREE.MeshPhongMaterial({color:c,shininess:s||40,specular:sp||0x444444,flatShading:false});
  const A=ph(c1||0x23262e,55,0x667080), B=ph(c2||0x15171c,22,0x222222), S=ph(0x6a7080,80,0x999999), K=ph(0x050506,10,0x111111), E=new THREE.MeshBasicMaterial({color:acc||0x5be3ff,fog:false});
  const R=(m,x,y,z,rx,ry,rz)=>{ m.rotation.set(rx||0,ry||0,rz||0); return m; };
  const vents=(x,y,z,n,gap,len)=>{ for(let i=0;i<n;i++){ bx(g,.052,.012,len||.03,K,x,y,z-i*gap,false); } };
  const mag=(x,y,z,n,w,d,len,curve,mat)=>{ let yy=y, zz=z, a=0; for(let i=0;i<n;i++){ const m=bx(g,w,len,d,mat||B,x,yy-len/2,zz); a=curve*(i+1)*-1; m.rotation.x=a; yy-=len*Math.cos(a)*.96; zz+=len*Math.sin(-a)*.96; } };
  let mz=-.5;
  if(type==='rifle'||type==='dmr'){
    const L=type==='dmr'?.16:0;
    bx(g,.052,.07,.28,A,0,0,-.02); bx(g,.056,.016,.26,S,0,.043,-.02); /* culasse + capot */
    bx(g,.05,.058,.32+L,B,0,-.002,-.3-L/2); vents(.0,0,-.2,4,.06,.035); /* garde-main nervuré */
    bx(g,.054,.05,.02,A,0,-.002,-.47-L); cyl(g,.0095,.2,S,0,.006,-.56-L); cyl(g,.0165,.07,K,0,.006,-.68-L); bx(g,.019,.019,.012,A,0,.006,-.66-L);
    bx(g,.012,.034,.014,A,0,.04,-.5-L); /* guidon */
    bx(g,.026,.012,.5+L,S,0,.058,-.16-L/2); /* rail */
    bx(g,.014,.03,.018,A,0,.07,.1); /* hausse */
    mag(0,-.035,-.06,4,.036,.052,.045,.12,B); /* chargeur courbe */
    R(bx(g,.03,.075,.045,B,0,-.07,.07),-.35); bx(g,.03,.012,.07,A,0,-.04,-.01);
    bx(g,.04,.075,.17,B,0,-.005,.25); R(bx(g,.036,.07,.06,A,0,-.005,.35),.0); bx(g,.042,.012,.17,A,0,.04,.25); /* crosse */
    bx(g,.054,.012,.2,E,0,.018,-.28,false); bx(g,.054,.008,.05,E,0,.0,.0,false);
    if(type==='dmr'){ cyl(g,.026,.2,A,0,.098,-.06); cyl(g,.034,.05,B,0,.098,-.17); cyl(g,.03,.04,B,0,.098,.05); const lens=cyl(g,.026,.002,E,0,.098,-.195); bx(g,.03,.03,.04,A,0,.075,-.06); }
    else { bx(g,.004,.036,.075,A,.021,.087,-.05); bx(g,.004,.036,.075,A,-.021,.087,-.05); bx(g,.046,.004,.075,A,0,.107,-.05); bx(g,.046,.012,.075,A,0,.064,-.05); bx(g,.004,.03,.004,E,0,.087,-.088,false); const gl=new THREE.Mesh(new THREE.PlaneGeometry(.038,.03),new THREE.MeshBasicMaterial({color:0x66aaff,transparent:true,opacity:.1,depthWrite:false,fog:false})); gl.position.set(0,.087,-.088); g.add(gl); g.userData.sightY=.087; }
    mz=-.74-L; }
  else if(type==='smg'){
    bx(g,.052,.07,.24,A,0,0,-.03); bx(g,.054,.014,.22,S,0,.04,-.03); bx(g,.048,.056,.1,B,0,-.002,-.19); vents(0,0,-.17,3,.035,.02);
    cyl(g,.0095,.06,S,0,.004,-.27); cyl(g,.022,.26,K,0,.004,-.42); for(let i=0;i<3;i++) cyl(g,.0235,.008,E,0,.004,-.34-i*.07);
    bx(g,.024,.012,.18,S,0,.054,-.06); bx(g,.004,.03,.014,A,.008,.076,-.02); bx(g,.004,.03,.014,A,-.008,.076,-.02); bx(g,.01,.034,.012,A,0,.074,-.3); g.userData.sightY=.076;
    bx(g,.032,.15,.044,B,0,-.1,-.045); bx(g,.034,.01,.05,S,0,-.178,-.045); /* chargeur droit */
    R(bx(g,.03,.07,.04,B,0,-.062,.065),-.3); bx(g,.03,.014,.07,A,0,-.035,.0);
    bx(g,.03,.012,.14,S,0,.01,.18); bx(g,.03,.08,.014,A,0,-.02,.26); bx(g,.012,.07,.1,A,0,0,.15); /* crosse repliable */
    bx(g,.054,.01,.14,E,0,.02,-.1,false);
    mz=-.57; }
  else if(type==='shotgun'){
    bx(g,.056,.075,.3,A,0,0,.0); bx(g,.058,.014,.28,S,0,.044,0);
    cyl(g,.016,.5,S,0,.015,-.4); cyl(g,.014,.46,B,0,-.025,-.38); bx(g,.008,.02,.008,E,0,.058,-.62,false); bx(g,.004,.014,.01,A,.006,.056,.08); bx(g,.004,.014,.01,A,-.006,.056,.08); g.userData.sightY=.058;
    bx(g,.064,.052,.16,B,0,-.025,-.3); for(let i=0;i<4;i++) bx(g,.066,.054,.008,K,0,-.025,-.24-i*.03,false); /* pompe */
    cyl(g,.018,.02,K,0,-.025,-.66); cyl(g,.02,.04,A,0,.015,-.65);
    R(bx(g,.03,.07,.045,B,0,-.065,.1),-.3); bx(g,.044,.085,.2,B,0,-.01,.28); bx(g,.046,.012,.2,A,0,.033,.28);
    bx(g,.058,.012,.2,E,0,.02,-.02,false);
    mz=-.68; }
  else if(type==='sniper'){
    bx(g,.05,.075,.46,A,0,0,-.06); bx(g,.052,.014,.44,S,0,.043,-.06); bx(g,.046,.05,.2,B,0,-.0,-.4);
    cyl(g,.012,.55,S,0,.008,-.76); cyl(g,.022,.1,K,0,.008,-1.08); for(let i=0;i<3;i++) bx(g,.05,.008,.012,A,0,.008,-1.05-i*.025,false);
    cyl(g,.032,.34,A,0,.098,-.1); cyl(g,.044,.05,B,0,.098,-.29); cyl(g,.04,.045,B,0,.098,.08); cyl(g,.03,.002,E,0,.098,-.317); bx(g,.03,.04,.04,A,0,.07,-.2); bx(g,.03,.04,.04,A,0,.07,.0);
    R(cyl(g,.007,.07,S,.05,.03,.04),0,0,Math.PI/2); R(bx(g,.02,.02,.02,K,.09,.03,.04),0); /* verrou */
    bx(g,.03,.1,.05,B,0,-.07,-.04); R(bx(g,.03,.07,.045,B,0,-.07,.14),-.3);
    bx(g,.042,.1,.28,B,0,-.015,.34); bx(g,.044,.03,.1,A,0,.04,.38); bx(g,.044,.07,.03,K,0,-.015,.49);
    bx(g,.05,.01,.3,E,0,.02,-.1,false);
    mz=-1.14; }
  else if(type==='pistol'){
    bx(g,.036,.044,.2,A,0,.03,-.03); bx(g,.038,.01,.2,S,0,.054,-.03); for(let i=0;i<4;i++) bx(g,.04,.03,.006,K,0,.03,.03+i*.012,false);
    bx(g,.034,.03,.2,B,0,-.0,-.03); R(bx(g,.034,.1,.055,B,0,-.062,.04),-.18); bx(g,.03,.008,.04,K,0,-.016,-.04);
    cyl(g,.016,.13,K,0,.036,-.19); cyl(g,.0175,.008,E,0,.036,-.15); cyl(g,.0175,.008,E,0,.036,-.2);
    bx(g,.004,.014,.012,A,.007,.066,.06); bx(g,.004,.014,.012,A,-.007,.066,.06); bx(g,.008,.016,.012,E,0,.066,-.13,false); g.userData.sightY=.066;
    bx(g,.038,.01,.1,E,0,.0,-.0,false);
    mz=-.27; }
  g.userData.muzzle=mz; g.scale.setScalar(sc||1); g.traverse(o=>{ if(o.isMesh) o.castShadow=false; }); return g; }
const HEAD=[['band','#5be3ff'],['beard','#ff9a2a'],['hood','#b373ff'],['mohawk','#ff4a4a'],['helmet','#e8e8ee'],['goggles','#4be08a'],['mask','#ff4a8a'],['cap','#ffcf4a'],['visor','#ff7a2a'],['bun','#7ad0ff']];
const OUTF={as_shadow:[44,48,62],as_frost:[185,222,255],as_divin:[255,208,58],as_sand:[214,180,110],as_cobalt:[60,110,255],as_crimson:[225,30,55],as_inferno:[255,96,24],as_toxic:[120,255,50],as_royal:[150,80,255],as_chrome:[214,220,232],as_aurora:[70,255,200]};
const OUTF_SHINE={as_chrome:[160,0xffffff],as_aurora:[80,0x88ffee],as_royal:[70,0xddaaff],as_divin:[90,0xffeeaa],as_inferno:[40,0xff8844]};
function makeRig(ai,col,wtype,sc,outf){ const a=AGENTS[ai%AGENTS.length]||AGENTS[0], team=C(rgb((outf&&OUTF[outf])||col||a.color)), gray=C(0x3a3e44);
  const OF=!!(outf&&OUTF[outf]), cloth=OF?team.clone().multiplyScalar(.78).lerp(gray,.12):team.clone().multiplyScalar(.45).lerp(gray,.4), cloth2=OF?team.clone().multiplyScalar(.5).lerp(C(0x23262b),.3):team.clone().multiplyScalar(.3).lerp(C(0x23262b),.55), tan=C(0x4a4637).lerp(team,.12);
  const P=(c,sh,sp)=>new THREE.MeshPhongMaterial({color:c,shininess:sh||18,specular:sp||0x222222});
  const skin=P(a.skin||'#d9a07a',28,0x553322), hair=P(a.hair||'#222',40,0x333333), suit=P(cloth,(OUTF_SHINE[outf]||[10])[0],(OUTF_SHINE[outf]||[0,0x151515])[1]), pants=P(cloth2,8,0x101010), plate=P(0x1c1f25,35,0x444444), pouch=P(tan,8,0x111111), black=P(0x121418,20,0x222222), glove=P(0x1a1a1c,22,0x333333), boot=P(0x15110d,25,0x2a2a2a), glow=new THREE.MeshBasicMaterial({color:team,fog:false}), metal=P(0x5a606a,70,0x888888), eye=new THREE.MeshBasicMaterial({color:0x0d0d10});
  const g=new THREE.Group(), body=new THREE.Group(); g.add(body);
  const capV=(par,r,len,mat,x,y,z,sx,sz)=>{ const m=new THREE.Mesh(new THREE.CapsuleGeometry(r,len,4,10),mat); m.position.set(x||0,y||0,z||0); m.scale.set(sx||1,1,sz||1); m.castShadow=true; par.add(m); return m; };
  const sph=(par,r,mat,x,y,z,sx,sy,sz)=>{ const m=new THREE.Mesh(new THREE.SphereGeometry(r,14,10),mat); m.position.set(x||0,y||0,z||0); m.scale.set(sx||1,sy||1,sz||1); m.castShadow=true; par.add(m); return m; };
  const cy2=(par,r,h,mat,x,y,z,sx,sz)=>{ const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,14),mat); m.position.set(x||0,y||0,z||0); m.scale.set(sx||1,1,sz||1); par.add(m); return m; };
  const dome=(par,r,mat,y,ph,x,z)=>{ const m=new THREE.Mesh(new THREE.SphereGeometry(r,16,10,0,Math.PI*2,0,ph),mat); m.position.set(x||0,y||0,z||0); m.castShadow=true; par.add(m); return m; };
  const legL=new THREE.Group(), legR=new THREE.Group(); legL.position.set(-.05,.28,0); legR.position.set(.05,.28,0); body.add(legL,legR);
  for(const [i,l] of [legL,legR].entries()){ const s=i?1:-1; capV(l,.04,.1,pants,0,-.075,0,1,1.05); sph(l,.036,pants,0,-.13,0); capV(l,.031,.09,pants,0,-.19,-.002); sph(l,.034,plate,0,-.135,-.022,1,.9,.7); cy2(l,.034,.025,black,0,-.235,0);
    const bt=capV(l,.03,.05,boot,0,-.262,-.017,1,1.2); bt.rotation.x=Math.PI/2; cy2(l,.032,.012,black,0,-.285,-.02,1,1.7); capV(l,.016,.04,pouch,s*.045,-.1,0,1,1.4); }
  const torso=new THREE.Group(); torso.position.set(0,.28,0); body.add(torso);
  capV(torso,.058,.045,suit,0,.045,0,1.35,.85); capV(torso,.07,.08,suit,0,.145,0,1.4,.88);
  const vest=capV(torso,.078,.085,plate,0,.145,0,1.4,.98); capV(torso,.062,.03,plate,0,.045,-.004,1.4,.9);
  cy2(torso,.069,.022,black,0,.015,0,1.42,.92); cy2(torso,.012,.014,metal,0,.015,-.066,1.3,.4);
  for(let k=-1;k<=1;k++){ const pc=new THREE.Mesh(new THREE.BoxGeometry(.034,.052,.024),pouch); pc.position.set(k*.05,.085,-.074); torso.add(pc); const lid=new THREE.Mesh(new THREE.BoxGeometry(.036,.01,.026),black); lid.position.set(k*.05,.113,-.074); torso.add(lid); }
  { const gl=new THREE.Mesh(new THREE.BoxGeometry(.1,.01,.02),glow); gl.position.set(0,.2,-.075); torso.add(gl); const rd=new THREE.Mesh(new THREE.BoxGeometry(.04,.05,.03),metal); rd.position.set(.075,.175,-.07); torso.add(rd); }
  { const bp=new THREE.Mesh(new THREE.BoxGeometry(.14,.16,.07),pouch); bp.position.set(0,.14,.1); bp.castShadow=true; torso.add(bp); const bt2=new THREE.Mesh(new THREE.BoxGeometry(.12,.04,.075),plate); bt2.position.set(0,.21,.1); torso.add(bt2); cy2(torso,.004,.2,metal,.05,.3,.11); }
  cy2(torso,.022,.04,skin,0,.215,0);
  const head=new THREE.Group(); head.position.set(0,.235,0); torso.add(head);
  sph(head,.054,skin,0,.062,0,.92,1.12,1); sph(head,.03,skin,0,.028,-.012,1.2,.8,1); sph(head,.011,skin,0,.052,-.054,.9,1,1.1);
  sph(head,.007,eye,.021,.07,-.047); sph(head,.007,eye,-.021,.07,-.047); sph(head,.012,skin,.052,.06,0,.5,1,1); sph(head,.012,skin,-.052,.06,0,.5,1,1);
  const brow=new THREE.Mesh(new THREE.BoxGeometry(.036,.005,.006),hair); brow.position.set(.021,.082,-.05); head.add(brow); const brow2=brow.clone(); brow2.position.x=-.021; head.add(brow2);
  const hp=HEAD[ai%HEAD.length], acc=P(hp[1],30,0x555555), em=new THREE.MeshBasicMaterial({color:hp[1],fog:false}), hmat=P(C(0x3b3f35).lerp(team,.15),30,0x333333);
  const helm=()=>{ dome(head,.067,hmat,.074,Math.PI*.58); const rim=new THREE.Mesh(new THREE.TorusGeometry(.064,.006,6,20),hmat); rim.rotation.x=Math.PI/2; rim.position.set(0,.082,0); head.add(rim); const nv=new THREE.Mesh(new THREE.BoxGeometry(.03,.02,.025),black); nv.position.set(0,.125,-.06); head.add(nv); const rl=new THREE.Mesh(new THREE.BoxGeometry(.005,.01,.1),plate); rl.position.set(0,.139,0); head.add(rl); };
  const comm=()=>{ sph(head,.015,plate,.056,.055,0,.6,1.4,1.2); sph(head,.015,plate,-.056,.055,0,.6,1.4,1.2); const mic=new THREE.Mesh(new THREE.CylinderGeometry(.002,.002,.05,5),metal); mic.rotation.z=Math.PI/2; mic.position.set(.04,.03,-.04); head.add(mic); sph(head,.007,black,.02,.03,-.045); };
  dome(head,.058,hair,.072,Math.PI*.52,0,.004);
  switch(hp[0]){ case 'band': helm(); { const bd=new THREE.Mesh(new THREE.TorusGeometry(.063,.004,6,20),em); bd.rotation.x=Math.PI/2; bd.position.set(0,.09,0); head.add(bd); } comm(); break;
    case 'beard': { const bd=new THREE.Mesh(new THREE.SphereGeometry(.05,12,8,0,Math.PI*2,Math.PI*.5,Math.PI*.4),hair); bd.position.set(0,.056,-.004); bd.scale.set(.95,1,1.05); head.add(bd); } helm(); comm(); break;
    case 'hood': dome(head,.075,plate,.07,Math.PI*.64,0,.012); sph(head,.04,plate,0,.03,.05,1.5,1.4,.9); break;
    case 'mohawk': { const mh=new THREE.Mesh(new THREE.BoxGeometry(.016,.045,.1),acc); mh.position.set(0,.125,0); head.add(mh); } comm(); break;
    case 'helmet': helm(); { const vz=new THREE.Mesh(new THREE.BoxGeometry(.1,.008,.01),em); vz.position.set(0,.088,-.062); head.add(vz); } comm(); break;
    case 'goggles': helm(); { const gg=new THREE.Mesh(new THREE.CylinderGeometry(.058,.058,.026,16,1,true,Math.PI*.2,Math.PI*1.6),black); gg.position.set(0,.07,0); gg.rotation.y=Math.PI; head.add(gg); const lz=new THREE.Mesh(new THREE.BoxGeometry(.085,.016,.006),em); lz.position.set(0,.07,-.056); head.add(lz); } comm(); break;
    case 'mask': helm(); { const mk=new THREE.Mesh(new THREE.SphereGeometry(.056,12,8,0,Math.PI*2,Math.PI*.55,Math.PI*.3),black); mk.position.set(0,.06,0); mk.scale.set(.96,1.1,1.02); head.add(mk); } comm(); break;
    case 'cap': dome(head,.062,acc,.082,Math.PI*.5,0,0); { const br=new THREE.Mesh(new THREE.BoxGeometry(.08,.008,.05),acc); br.position.set(0,.082,-.07); br.rotation.x=.1; head.add(br); } comm(); break;
    case 'visor': helm(); { const vz=new THREE.Mesh(new THREE.BoxGeometry(.09,.026,.008),em); vz.position.set(0,.072,-.058); head.add(vz); } break;
    case 'bun': sph(head,.03,hair,0,.138,.045); comm(); break; }
  const armR=new THREE.Group(), armL=new THREE.Group(); armR.position.set(.118,.2,0); armL.position.set(-.118,.2,0); torso.add(armR,armL);
  for(const [i,r] of [armR,armL].entries()){ sph(r,.033,suit,0,.005,0); capV(r,.026,.075,suit,0,-.062,0); sph(r,.027,plate,0,-.112,.004,1,.8,1); capV(r,.021,.07,suit,0,-.16,0); const gl2=new THREE.Mesh(new THREE.TorusGeometry(.027,.004,6,14),glow); gl2.rotation.x=Math.PI/2; gl2.position.set(0,-.03,0); r.add(gl2); cy2(r,.023,.016,black,0,-.21,0); sph(r,.026,glove,0,-.238,0,1,1.1,1.1); const kn=new THREE.Mesh(new THREE.BoxGeometry(.03,.01,.02),metal); kn.position.set(0,-.24,-.02); r.add(kn); }
  const gun=gunMesh(wtype||'rifle',0x23262e,0x15171c,0x5be3ff,.62); gun.position.set(.02,-.19,-.04); armR.add(gun);
  const shield=new THREE.Mesh(new THREE.SphereGeometry(.4,16,12),new THREE.MeshBasicMaterial({color:0x5be3ff,transparent:true,opacity:.18,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})); shield.position.y=.3; shield.visible=false; g.add(shield);
  g.scale.setScalar(sc||1);
  return {g,body,legL,legR,torso,head,armR,armL,gun,shield,wtype:wtype||'rifle',death:0,mf:null};
}
G3.makeRig=makeRig; G3.gunMesh=gunMesh; G3.stats=()=>({geo:R.info.memory.geometries,calls:R.info.render.calls,tris:R.info.render.triangles,rigs:rigs.size,lods:lods.size});
function rigFor(e){ let r=rigs.get(e.id); const ai=Math.max(0,AGENTS.indexOf(e.agent)), w=curW(e), wt=w.type==='fist'?'pistol':w.type;
  const of=(e.skin&&OUTF[e.skin])?e.skin:null;
  if(!r||r.ai!==ai||r.ci!==e.ci||r.of!==of){ if(r) scene.remove(r.g); r=makeRig(ai,e.agent.color,wt,1,of); r.of=of; r.ai=ai; r.ci=e.ci; rigs.set(e.id,r); scene.add(r.g);
    const ring=new THREE.Mesh(new THREE.RingGeometry(.2,.26,28),new THREE.MeshBasicMaterial({color:C(e.hex),transparent:true,opacity:.75,side:THREE.DoubleSide,fog:false,depthWrite:false})); ring.rotation.x=-Math.PI/2; ring.position.y=.01; r.g.add(ring); r.ring=ring; }
  if(r.wtype!==wt){ r.armR.remove(r.gun); r.gun=gunMesh(wt,0x23262e,0x15171c,0x5be3ff,.62); r.gun.position.set(.02,-.19,-.04); r.armR.add(r.gun); r.wtype=wt; }
  return r; }
function animRig(r,e,dt,isView){
  const g=r.g, sp=Math.min(1.2,Math.hypot(e.vx||0,e.vy||0)/WALK), ph=(e.walkPh||0)*2, t=performance.now()/1000;
  g.position.set(e.x,(e.z||0),e.y); g.rotation.y=-e.a-Math.PI/2; if(e.bscale) g.scale.setScalar(e.bscale);
  r.death+=((e.alive?0:1)-r.death)*Math.min(1,dt*7);
  const cr=e.crouch||0, aim=Math.atan(e.pitch||0), fire=Math.max(0,e.kick||0);
  r.legL.rotation.x=Math.sin(ph)*.85*sp; r.legR.rotation.x=-Math.sin(ph)*.85*sp;
  r.body.position.y=-cr*.07+Math.abs(Math.sin(ph))*.012*sp+Math.sin(t*2+e.id)*.003; r.legL.rotation.x-=cr*.5; r.legR.rotation.x+=cr*.5;
  r.torso.rotation.x=cr*.2-aim*.25; r.head.rotation.x=-aim*.6; r.torso.rotation.z=Math.sin(ph)*.03*sp;
  const mel=(curW(e).type==='fist');
  r.armR.rotation.x=mel?(-.4+fire*-1.2):(-1.35-aim*.8+fire*.18); r.armL.rotation.x=mel?(-.4-fire*.6):(-1.2-aim*.8); r.armL.rotation.z=mel?0:.35; r.armR.rotation.z=mel?0:-.06;
  r.gun.visible=!mel; r.g.rotation.x=-r.death*Math.PI/2*.98; r.g.position.y+= r.death*.06; r.shield.visible=e.alive&&e.shieldT>0; if(r.shield.visible) r.shield.rotation.y=t;
  if(r.ring) r.ring.visible=e.alive; r.g.visible=!(isView&&e.alive);
  if(e.alive&&(e.flash||0)>0&&!isView){ addFlashAt(e.x+Math.cos(e.a)*.35,.38+(e.z||0),e.y+Math.sin(e.a)*.35,.5); }
}


/* ---------- LOD des personnages : rig détaillé uniquement près de la caméra, silhouette légère au loin, rien hors champ ---------- */
const lods=new Map(), LODM=new Map(), FR=new THREE.Frustum(), FRM=new THREE.Matrix4(), FRS=new THREE.Sphere(new THREE.Vector3(),.9);
const LG={body:new THREE.CapsuleGeometry(.07,.2,2,6),head:new THREE.SphereGeometry(.055,8,6),leg:new THREE.BoxGeometry(.06,.3,.07),arm:new THREE.BoxGeometry(.05,.05,.3),ring:new THREE.RingGeometry(.2,.26,20)};
function lodMats(e){ const key=(e.agent&&e.agent.id||'x')+'|'+(e.hex||''); let m=LODM.get(key); if(!m){ const a=e.agent||AGENTS[0], team=C(rgb(a.color||[120,120,120])), gray=C(0x3a3e44);
    m={suit:new THREE.MeshLambertMaterial({color:team.clone().multiplyScalar(.5).lerp(gray,.4)}),pants:new THREE.MeshLambertMaterial({color:team.clone().multiplyScalar(.3).lerp(C(0x23262b),.55)}),skin:new THREE.MeshLambertMaterial({color:a.skin||'#d9a07a'}),gun:new THREE.MeshLambertMaterial({color:0x1b1d22}),ring:new THREE.MeshBasicMaterial({color:C(e.hex||'#ffffff'),transparent:true,opacity:.75,side:THREE.DoubleSide,fog:false,depthWrite:false})}; LODM.set(key,m); } return m; }
function lodFor(e){ let r=lods.get(e.id); if(r) return r; const m=lodMats(e), g=new THREE.Group();
  const body=new THREE.Mesh(LG.body,m.suit); body.position.y=.47; g.add(body); const head=new THREE.Mesh(LG.head,m.skin); head.position.y=.7; g.add(head);
  const legL=new THREE.Group(), legR=new THREE.Group(); legL.position.set(-.05,.3,0); legR.position.set(.05,.3,0);
  const l1=new THREE.Mesh(LG.leg,m.pants); l1.position.y=-.15; legL.add(l1); const l2=new THREE.Mesh(LG.leg,m.pants); l2.position.y=-.15; legR.add(l2); g.add(legL,legR);
  const arm=new THREE.Mesh(LG.arm,m.gun); arm.position.set(.09,.5,-.12); g.add(arm);
  const ring=new THREE.Mesh(LG.ring,m.ring); ring.rotation.x=-Math.PI/2; ring.position.y=.01; g.add(ring);
  r={g,legL,legR,ring,death:0}; lods.set(e.id,r); scene.add(g); return r; }
function animLod(r,e,dt){ const g=r.g, sp=Math.min(1.2,Math.hypot(e.vx||0,e.vy||0)/WALK), ph=(e.walkPh||0)*2;
  g.position.set(e.x,(e.z||0),e.y); if(e.bscale) g.scale.setScalar(e.bscale); g.rotation.y=-e.a-Math.PI/2; r.death+=((e.alive?0:1)-r.death)*Math.min(1,dt*7);
  r.legL.rotation.x=Math.sin(ph)*.85*sp; r.legR.rotation.x=-Math.sin(ph)*.85*sp; g.rotation.x=-r.death*Math.PI/2*.98; g.position.y+=r.death*.06; r.ring.visible=e.alive; }
function disposeRig(r){ scene.remove(r.g); r.g.traverse(o=>{ if(o.geometry&&o.geometry!==BG&&!o.geometry.__shared) o.geometry.dispose(); if(o.material){ (Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose&&m.dispose()); } }); }
let rigBuilt=0;
function entLoop(v,dt,seen){
  cam.updateMatrixWorld(); FRM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse); FR.setFromProjectionMatrix(FRM);
  const few=ents.length<=12, FULLD=few?1e9:13, FULLN=few?99:8, cand=[];
  for(const e of ents){ seen.add(e.id); if(e.hid&&e!==v){ const r1=rigs.get(e.id); if(r1) r1.g.visible=false; const l1=lods.get(e.id); if(l1) l1.g.visible=false; continue; } if(e===v&&e.alive){ const r0=rigs.get(e.id); if(r0) r0.g.visible=false; const l0=lods.get(e.id); if(l0) l0.g.visible=false; continue; }
    const dx=e.x-cam.position.x, dy=e.y-cam.position.z, d=Math.hypot(dx,dy); FRS.center.set(e.x,(e.z||0)+.4,e.y);
    const vis=d<(few?400:75)&&FR.intersectsSphere(FRS); const R0=rigs.get(e.id), L0=lods.get(e.id);
    if(!vis&&d>2){ if(R0) R0.g.visible=false; if(L0) L0.g.visible=false; continue; }
    cand.push({e,d}); }
  cand.sort((a,b)=>a.d-b.d); let full=0, built=0;
  for(const c of cand){ const e=c.e; const wantFull=c.d<FULLD&&full<FULLN; const R0=rigs.get(e.id), L0=lods.get(e.id);
    if(wantFull&&(R0||built<1)){ if(!R0) built++; const r=rigFor(e); r.g.visible=true; full++; animRig(r,e,dt,false); if(L0) L0.g.visible=false; if(e.alive===false&&r.death>.99) r.g.visible=true; }
    else { if(R0) R0.g.visible=false; const l=lodFor(e); l.g.visible=true; animLod(l,e,dt); } }
  /* borne mémoire : on libère les rigs détaillés les plus éloignés */
  if(rigs.size>(few?99:22)){ const arr=[...rigs.entries()].map(([id,r])=>({id,r,d:Math.hypot(r.g.position.x-cam.position.x,r.g.position.z-cam.position.z)})).sort((a,b)=>b.d-a.d); for(let i=0;i<arr.length-18;i++){ disposeRig(arr[i].r); rigs.delete(arr[i].id); } }
}

/* ---------- particules d'ambiance (neige, sable, pollen, poussière) ---------- */
const AMB={pts:null,n:520,pos:null,vel:null,key:''};
function ambUpdate(v,dt){ if(!scene) return; const b=(cur&&cur.br&&cur.biome)?cur.biome[Math.max(0,Math.min(MH-1,Math.floor(v.y)))*cur.bw+Math.max(0,Math.min(MW-1,Math.floor(v.x)))]:-1;
  const kind=b===2?'snow':b===1?'sand':b===3?'pollen':'dust'; 
  if(!AMB.pts){ AMB.pos=new Float32Array(AMB.n*3); AMB.vel=new Float32Array(AMB.n*3); for(let i=0;i<AMB.n;i++){ AMB.pos[i*3]=(Math.random()-.5)*34; AMB.pos[i*3+1]=Math.random()*10; AMB.pos[i*3+2]=(Math.random()-.5)*34; }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(AMB.pos,3)); const m=new THREE.PointsMaterial({size:.07,transparent:true,opacity:.75,depthWrite:false,sizeAttenuation:true,fog:false,color:0xffffff}); AMB.pts=new THREE.Points(g,m); AMB.pts.frustumCulled=false; AMB.pts.renderOrder=5; scene.add(AMB.pts); }
  if(AMB.key!==kind){ AMB.key=kind; const m=AMB.pts.material; const c={snow:[0xffffff,.09,.9],sand:[0xe6c88a,.06,.55],pollen:[0xf6f0a0,.06,.7],dust:[0xfff4e0,.045,.38]}[kind]; m.color.set(c[0]); m.size=c[1]; m.opacity=c[2];
    for(let i=0;i<AMB.n;i++){ const k=i*3; AMB.vel[k]=kind==='sand'?(1.8+Math.random()*2.2):(Math.random()-.5)*.25; AMB.vel[k+1]=kind==='snow'?-(.7+Math.random()*.9):kind==='pollen'?(Math.random()-.4)*.2:(Math.random()-.5)*.06; AMB.vel[k+2]=kind==='sand'?(Math.random()-.5)*.6:(Math.random()-.5)*.25; } }
  const P=AMB.pos, V=AMB.vel, t=performance.now()/1000, cx=v.x, cy=(v.z||0)+1, cz=v.y;
  for(let i=0;i<AMB.n;i++){ const k=i*3; let x=P[k],y=P[k+1],z=P[k+2]; x+=V[k]*dt+Math.sin(t*.7+i)*.004; y+=V[k+1]*dt; z+=V[k+2]*dt; if(x>17)x-=34; else if(x<-17)x+=34; if(z>17)z-=34; else if(z<-17)z+=34; if(y<-1.5)y+=11; else if(y>9.5)y-=11; P[k]=x;P[k+1]=y;P[k+2]=z; }
  AMB.pts.position.set(cx,cy,cz); AMB.pts.geometry.attributes.position.needsUpdate=true; AMB.pts.visible=true; }
/* ---------- FX ---------- */
const spM=new THREE.MeshBasicMaterial({color:0xffb347,fog:false}), spG=new THREE.BoxGeometry(.007,.007,.03);
function fx(m,life,vel,grav,fade,grow){ scene.add(m); fxs.push({m,life,max:life,vel,grav:grav||0,fade,grow:grow||0}); if(fxs.length>420){ const o=fxs.shift(); scene.remove(o.m); } return m; }
function sparks(p,n,dir,col){ for(let i=0;i<n;i++){ const m=new THREE.Mesh(spG,col?new THREE.MeshBasicMaterial({color:col,fog:false}):spM); m.position.copy(p); const v=new THREE.Vector3((Math.random()-.5)*3.2,Math.random()*2.2,(Math.random()-.5)*3.2).addScaledVector(dir,-2.5*Math.random()); m.lookAt(p.clone().add(v)); fx(m,.25+Math.random()*.3,v,7,false); } }
function smoke(p,n,col,size,life){ for(let i=0;i<n;i++){ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:col||0x9aa0aa,transparent:true,opacity:.35,depthWrite:false,fog:true})); s.position.copy(p); const sz=size||.18; s.scale.set(sz,sz,1); fx(s,(life||.9)*(.7+Math.random()*.6),new THREE.Vector3((Math.random()-.5)*.5,.35+Math.random()*.35,(Math.random()-.5)*.5),-.3,true,sz*2.6); } }
function addFlashAt(x,y,z,k){ flashL.position.set(x,y,z); flashL.intensity=Math.max(flashL.intensity,6*(k||1)); }
function decal(p,from){ const d=new THREE.Mesh(new THREE.PlaneGeometry(.1,.1),new THREE.MeshBasicMaterial({map:decalTex(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,fog:true})); d.position.copy(p); d.lookAt(from); d.rotation.z=Math.random()*6; scene.add(d); decals.push(d); if(decals.length>70) scene.remove(decals.shift()); }
function tracer(a,b,col){ const len=a.distanceTo(b); if(len<.3) return; const m=new THREE.Mesh(BG,new THREE.MeshBasicMaterial({color:col||0xffe3a8,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})); m.scale.set(.012,.012,len); m.position.copy(a).lerp(b,.5); m.lookAt(b); fx(m,.07,null,0,true); }
const casingG=new THREE.BoxGeometry(.012,.012,.03), casingM=new THREE.MeshLambertMaterial({color:0xd8b44a});
G3.onShot=function(e,w,dx,dy,sl,dist,hit,eye){ if(!G3.on||!cur) return; const v=viewer(), isV=(e===v), ey=(eye||.5+e.z), base=new THREE.Vector3(e.x,ey,e.y), dir=new THREE.Vector3(dx,sl,dy).normalize();
  if(w.melee) return; const end=base.clone().addScaledVector(dir,dist);
  const right=new THREE.Vector3(-dy,0,dx).normalize(), org=base.clone().addScaledVector(dir,.45).addScaledVector(right,isV?.1:0).add(new THREE.Vector3(0,isV?-.07:-.1,0));
  tracer(org,end,e.team===0?0xffc0a0:0xa8d8ff); if(!hit&&dist<30){ const dv=Math.hypot(end.x-v.x,end.z-v.y); if(dv<18) snd('impact',.5*(1-dv/18),{surf:curTheme===6?'metal':'conc',pan:Math.sin(Math.atan2(end.z-v.y,end.x-v.x)-v.a)}); }
  if(isV){ flashT=.06; shotKick=1; const c=new THREE.Mesh(casingG,casingM); c.position.copy(base).addScaledVector(right,.12).addScaledVector(dir,.25).add(new THREE.Vector3(0,-.08,0)); fx(c,1.1,right.clone().multiplyScalar(1.6+Math.random()).add(new THREE.Vector3(0,1.6,0)).addScaledVector(dir,-.3),9,false); c.rotation.set(Math.random()*6,Math.random()*6,0); }
  else addFlashAt(org.x,org.y,org.z,.7);
  if(hit){ sparks(end,6,dir,0xff4a3a); smoke(end,2,0xc04040,.12,.5); }
  else if(dist<80){ sparks(end,7,dir); smoke(end,2,0xa0a6b0,.2,1); decal(end.clone().addScaledVector(dir,-.015),base); } };
G3.onChest=function(c){ for(const o of chestObjs) if(o.c===c){ sparks(new THREE.Vector3(c.x,.3,c.y),22,new THREE.Vector3(0,-1,0),o.beam.material.color.getHex()); } };

/* ---------- armes en vue subjective ---------- */
function buildVM(e){ const w=curW(e), sk=(e===me)?skinOf():null, key=w.id+'|'+(e.rar[e.cur]||0)+'|'+(sk?sk.id:'')+'|'+(AGENTS.indexOf(e.agent));
  if(key===vmKey&&vmG) return; vmKey=key; if(vmG) vmScene.remove(vmG); vmG=new THREE.Group(); vmScene.add(vmG);
  const col=e.agent.skin||'#d9a07a', sleeve=C(rgb(e.agent.color)).multiplyScalar(.4), rc=RAR[e.rar[e.cur]||0].c, glv=(e===me&&typeof gloveOf==='function')?gloveOf():null, skin=lam(glv||0x1b1b1e), sl=lam(sleeve), knuc=new THREE.MeshPhongMaterial({color:0x2a2c32,shininess:50,specular:0x555555}), strap=new THREE.MeshBasicMaterial({color:C(rgb(e.agent.color)),fog:false});
  if(w.type==='fist'){ vmHands={L:new THREE.Group(),R:new THREE.Group(),fist:true}; const gloveM=new THREE.MeshPhongMaterial({color:glv||0x1b1b1e,shininess:40,specular:0x444444}), capm=(par,r,len,mat,x,y,z,rx,ry,rz)=>{ const m=new THREE.Mesh(new THREE.CapsuleGeometry(r,len,4,10),mat); m.position.set(x,y,z); m.rotation.set(rx||0,ry||0,rz||0); par.add(m); return m; };
    for(const [i,h] of [vmHands.L,vmHands.R].entries()){ const sd=i?1:-1; const sph=new THREE.Mesh(new THREE.SphereGeometry(.046,16,12),gloveM); sph.scale.set(1.05,.9,1.25); h.add(sph);
      for(let f=0;f<4;f++) capm(h,.0125,.03,gloveM,(f-1.5)*.023,.006,-.062,Math.PI/2,0,0).position.y=.0-(f===0||f===3?.004:0);
      for(let f=0;f<4;f++){ const k=capm(h,.0118,.02,gloveM,(f-1.5)*.023,-.03,-.058,.15,0,0); }
      capm(h,.013,.034,gloveM,sd*-.046,-.018,-.03,.7,0,sd*1.1);
      const knu=new THREE.Mesh(new THREE.BoxGeometry(.09,.012,.03),knuc); knu.position.set(0,.026,-.04); h.add(knu);
      capm(h,.044,.19,sl,0,-.012,.19,Math.PI/2,0,0); const cuff=new THREE.Mesh(new THREE.CylinderGeometry(.048,.048,.03,16),knuc); cuff.rotation.x=Math.PI/2; cuff.position.set(0,-.01,.1); h.add(cuff); const bd=new THREE.Mesh(new THREE.CylinderGeometry(.049,.049,.012,16),strap); bd.rotation.x=Math.PI/2; bd.position.set(0,-.01,.135); h.add(bd);
      h.traverse(o=>{ if(o.isMesh) o.castShadow=false; }); vmG.add(h); } vmHands.R.position.set(.16,-.16,-.34); vmHands.L.position.set(-.16,-.16,-.34); vmG.userData.muzzle=-.5; return; }
  const c1=sk&&sk.c1?C(sk.c1):0x1d2028, c2=sk&&sk.c2?C(sk.c2):0x3a3f4c, acc=e.rar[e.cur]>0?C(rc):0x5be3ff, gm=gunMesh(w.type==='sniper'?'sniper':w.type,c1,c2,acc,1);
  gm.scale.setScalar(.6); vmG.add(gm); vmG.userData.muzzle=gm.userData.muzzle*.6; vmG.userData.gm=gm;
  vmHands={fist:false}; const hr=new THREE.Group(), hl=new THREE.Group(); bx(hr,.055,.075,.07,skin,0,0,0); bx(hr,.06,.07,.22,sl,0,-.02,.17); bx(hl,.055,.07,.075,skin,0,0,0); bx(hl,.06,.065,.22,sl,-.015,-.03,.17).rotation.y=.12;
  for(const h of [hr,hl]){ bx(h,.05,.016,.06,knuc,0,.038,-.012,false); bx(h,.056,.012,.03,strap,0,-.012,.095,false); bx(h,.02,.03,.05,skin,h===hr?-.03:.03,-.01,-.03); }
  hr.position.set(0,-.09,.07); hl.position.set(-.012,-.055,-.24); if(w.type==='pistol'){ hl.position.set(-.03,-.08,.02); hr.position.set(.01,-.09,.04); } gm.add(hr,hl); vmHands.R=hr; vmHands.L=hl; }
function drawVM(v,dt,t){ if(!v.alive){ return false; } buildVM(v); const w=curW(v), mv=Math.min(1,Math.hypot(v.vx||0,v.vy||0)/WALK), tgt=v.ads?1:0; adsK+=(tgt-adsK)*Math.min(1,dt*12);
  if(w.scope&&adsK>.6) return false;
  vmBob+=dt*mv*(v.sprint?12:8); shotKick=Math.max(0,shotKick-dt*9); const kick=Math.max(shotKick,v.kick||0)*(w.type==='sniper'?2:1), rl=v.reloadT>0?Math.sin(Math.min(1,1-v.reloadT/Math.max(.1,w.reload))*Math.PI):0, eq=v.equipT>0?Math.min(1,v.equipT/.35):0;
  const VS=.84, hip=[.112,-.118,-.34], ads=[0,-(vmG.userData.gm&&vmG.userData.gm.userData.sightY?vmG.userData.gm.userData.sightY:.087)*.6*VS,-.3], x=hip[0]+(ads[0]-hip[0])*adsK, y=hip[1]+(ads[1]-hip[1])*adsK, z=hip[2]+(ads[2]-hip[2])*adsK;
  const hl=v.healT>0?Math.sin(Math.min(1,1-v.healT/Math.max(.1,v.healDur||1))*Math.PI):0, hOn=v.healT>0;
  const sw=Math.sin(vmBob)*.012*(1-adsK*.8), sy=Math.abs(Math.cos(vmBob))*.008*(1-adsK*.8), idle=Math.sin(t*1.6)*.003;
  vmG.position.set(x+sw+hl*.05,y+sy+idle-eq*.25-rl*.1-(hOn?.12+hl*.06:0),z+kick*.05+(v.sprint?.0:0)); vmG.scale.setScalar(VS); vmG.rotation.set(kick*.09+rl*.9+eq*-.7-(v.sprint?.35:0)+(hOn?.55:0),(v.sprint?.45:0)+sw*1.5+(hOn?-.35:0),rl*-.35+sw*2);
  { let md=vmG.userData.med; if(!md){ md=vmG.userData.med=new THREE.Group(); const rollM=lam(0xe9e2d0), redM=new THREE.MeshBasicMaterial({color:0xd83a3a,fog:false}), whM=lam(0xf0f2f0);
      const roll=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.05,18),rollM); roll.rotation.z=Math.PI/2; const stripe=new THREE.Mesh(new THREE.CylinderGeometry(.0455,.0455,.014,18),redM); stripe.rotation.z=Math.PI/2; const tail=new THREE.Mesh(new THREE.BoxGeometry(.09,.004,.04),rollM); tail.position.set(.05,-.04,0);
      const bandG=new THREE.Group(); bandG.add(roll,stripe,tail);
      const box=new THREE.Mesh(new THREE.BoxGeometry(.16,.09,.11),whM), c1=new THREE.Mesh(new THREE.BoxGeometry(.03,.07,.115),redM), c2=new THREE.Mesh(new THREE.BoxGeometry(.07,.03,.115),redM), kitG=new THREE.Group(); kitG.add(box,c1,c2);
      md.add(bandG,kitG); md.userData={b:bandG,k:kitG}; md.visible=false; vmG.add(md); }
    md.visible=hOn; if(hOn){ const kit=v.healK==='kit'; md.userData.b.visible=!kit; md.userData.k.visible=kit; const kk=1-v.healT/Math.max(.1,v.healDur||1);
      md.scale.setScalar(.5); md.position.set(-.07+Math.sin(kk*9)*.004,.0+hl*.02,-.3); md.rotation.set(.25+kk*2.2*(kit?0:1),Math.sin(kk*7)*.12,.12); } }
  if(vmHands&&vmHands.fist){ const k=Math.max(0,v.kick||0); vmHands.R.position.z=-.34-k*.25; vmHands.L.position.z=-.34-(1-k)*.0+Math.sin(t*3)*.01; vmHands.R.position.y=-.16+Math.sin(t*2)*.004; }
  { const mz0=vmG.userData.muzzle||-.5; if(!vmG.userData.lamp){ const lg=new THREE.Group(); const b=new THREE.Mesh(BG,lam(0x1c1e24)); b.scale.set(.034,.034,.085); lg.add(b); const ln=new THREE.Mesh(new THREE.CylinderGeometry(.017,.017,.008,12),new THREE.MeshBasicMaterial({color:0x8a8f98,fog:false})); ln.rotation.x=Math.PI/2; ln.position.z=-.044; lg.add(ln); vmG.add(lg); vmG.userData.lamp=lg; vmG.userData.lens=ln; }
    const lg=vmG.userData.lamp; lg.visible=G3.tod===2&&!w.melee; lg.position.set(0,-.05,mz0+.2); vmG.userData.lens.material.color.set(G3.flashOn?0xffffe0:0x6a6f78); }
  const mz=vmG.userData.muzzle||-.5; vmFlashL.position.set(vmG.position.x,vmG.position.y,vmG.position.z+mz); vmFlashL.intensity=flashT>0?4:0;
  if(flashT>0&&!w.melee){ if(!vmG.userData.fl){ const f=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xffc070,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})); f.scale.set(.2,.2,1); vmG.add(f); vmG.userData.fl=f; } const f=vmG.userData.fl; f.visible=true; f.position.set(0,.01,mz-.04); f.scale.setScalar(.14+Math.random()*.1); } else if(vmG.userData.fl) vmG.userData.fl.visible=false;
  return true; }

/* ---------- rendu ---------- */
G3.active=function(){ return G3.ok&&S.set.engine!=='classic'; };
G3.show=function(on){ G3.on=on; gl.style.display=on?'block':'none'; };
const _pv=new THREE.Vector3();
G3.proj=function(x,y,z){ _pv.set(x,z,y).project(cam); const ok=_pv.z>-1&&_pv.z<1&&Math.abs(_pv.x)<1.6&&Math.abs(_pv.y)<1.6; return {ok,x:(_pv.x+1)/2*LW,y:(1-_pv.y)/2*LH}; };

const _fw=new THREE.Vector3(), _fp=new THREE.Vector3(), _fq=new THREE.Quaternion(), _dn=new THREE.Vector3(0,-1,0), _rt=new THREE.Vector3(), _up=new THREE.Vector3();
function nightLights(v,dt){
  const night=G3.tod===2, gx=G3.gx||GX(), nl=[0,2,4,6][gx.lt==null?2:gx.lt|0];
  lampT-=dt; if(lampT<=0){ lampT=.3; lampL.forEach(L=>{ L.visible=false; L.intensity=0; }); if(night&&nl>0&&LAMPS.length){ const c=LAMPS.map(l=>({l,d:(l.x-v.x)**2+(l.z-v.y)**2})).filter(o=>o.d<400).sort((a,b)=>a.d-b.d).slice(0,nl); c.forEach((o,i)=>{ const L=lampL[i]; L.position.set(o.l.x,o.l.y,o.l.z); L.visible=true; L.intensity=5.5; }); } }
  const on=night&&G3.flashOn&&v.alive&&curW(v)&&!curW(v).melee;
  flashSpot.visible=!!on; flashCone.visible=!!on; if(!on) return;
  cam.updateMatrixWorld(); cam.getWorldDirection(_fw); _rt.setFromMatrixColumn(cam.matrixWorld,0); _up.setFromMatrixColumn(cam.matrixWorld,1);
  _fp.copy(cam.position).addScaledVector(_rt,.11).addScaledVector(_up,-.08).addScaledVector(_fw,.22);
  const k=(S.set.flash==null?1:S.set.flash); flashSpot.intensity=19*k; flashSpot.distance=20; flashSpot.position.copy(_fp); flashSpot.target.position.copy(cam.position).addScaledVector(_fw,12); flashSpot.target.updateMatrixWorld();
  const L=9; flashCone.position.copy(_fp).addScaledVector(_fw,L/2); _fq.setFromUnitVectors(_dn,_fw); flashCone.quaternion.copy(_fq); flashCone.scale.set(L*Math.tan(.30),L,L*Math.tan(.30)); flashCone.material.uniforms.k.value=.22*k;
}

/* ---------- grenades : projectiles, explosions, fumée volumétrique ---------- */
const nadeM=new Map(), smokeO=new Map(), nfx=[]; let puffT=null;
function puffTex(){ if(puffT) return puffT; const c=document.createElement('canvas'); c.width=c.height=128; const x=c.getContext('2d'); let s=11; const rn=()=>{ s=(s*16807)%2147483647; return s/2147483647; };
  const gr=x.createRadialGradient(64,64,4,64,64,62); gr.addColorStop(0,'rgba(255,255,255,.95)'); gr.addColorStop(.5,'rgba(255,255,255,.55)'); gr.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=gr; x.fillRect(0,0,128,128);
  for(let i=0;i<26;i++){ const px=64+(rn()-.5)*60, py=64+(rn()-.5)*60, r=10+rn()*20, g2=x.createRadialGradient(px,py,0,px,py,r); const a=.14+rn()*.2; g2.addColorStop(0,rn()<.5?'rgba(255,255,255,'+a+')':'rgba(120,120,120,'+a+')'); g2.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g2; x.fillRect(0,0,128,128); }
  puffT=new THREE.CanvasTexture(c); puffT.colorSpace=THREE.SRGBColorSpace; return puffT; }
function fxK(){ return [.35,.6,1,1.4][Math.min(3,(G3.gx||GX()).fx==null?2:(G3.gx||GX()).fx|0)]; }
G3.nadeFx=function(x,y,z,kind){ const p=new THREE.Vector3(x,z,y), k=fxK();
  if(kind==='frag'){
    const fb=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xff9a3a,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})); fb.position.copy(p); fb.position.y+=.3; fb.scale.set(.4,.4,1); scene.add(fb); nfx.push({m:fb,t:0,life:.5,type:'fire'});
    const ring=new THREE.Mesh(new THREE.RingGeometry(.9,1,40),new THREE.MeshBasicMaterial({color:0xffe2b0,transparent:true,opacity:.6,side:THREE.DoubleSide,depthWrite:false,fog:false,blending:THREE.AdditiveBlending})); ring.rotation.x=-Math.PI/2; ring.position.set(x,z+.06,y); scene.add(ring); nfx.push({m:ring,t:0,life:.55,type:'ring'});
    sparks(p,Math.round(40*k),new THREE.Vector3(0,-1,0),0xffa040); smoke(p,Math.round(14*k),0x3a3f48,1.4,3.2); smoke(p,Math.round(6*k),0x8a7a66,1.2,3.2);
    for(let i=0;i<Math.round(8*k);i++){ const m=new THREE.Mesh(BG,lam(0x5a5048)); m.scale.setScalar(.04+Math.random()*.05); m.position.copy(p); const v=new THREE.Vector3((Math.random()-.5)*7,3+Math.random()*4,(Math.random()-.5)*7); fx(m,.9+Math.random()*.5,v,9,false); }
    flashL.position.set(x,z+.6,y); flashL.intensity=Math.max(flashL.intensity,45); }
  else { const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xffffff,transparent:true,opacity:.7,depthWrite:false,fog:false})); sp.position.copy(p); sp.scale.set(.3,.3,1); scene.add(sp); nfx.push({m:sp,t:0,life:.4,type:'puff'}); }
};
function nadeSync(dt,t){
  const act=new Set(NADES); for(const n of NADES){ let m=nadeM.get(n); if(!m){ m=new THREE.Mesh(new THREE.SphereGeometry(.045,10,8),new THREE.MeshLambertMaterial({color:n.k==='frag'?0x3b4a2c:0x7d8794})); m.castShadow=true; scene.add(m); nadeM.set(n,m); } m.position.set(n.x,n.z,n.y); }
  for(const [n,m] of nadeM) if(!act.has(n)){ scene.remove(m); nadeM.delete(n); }
  const ac=new Set(SMOKES), nS=Math.round(30*fxK()), col=G3.tod===2?0x2c313c:G3.tod===1?0xc8a48c:0xaeb4be;
  for(const s of SMOKES){ let o=smokeO.get(s); if(!o){ o={sp:[]}; for(let i=0;i<nS;i++){ const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:puffTex(),color:col,transparent:true,depthWrite:false,fog:true,opacity:0})); const a=Math.random()*6.28, rr=Math.sqrt(Math.random()), el=Math.random(); o.sp.push({sp,a,rr,el,ph:Math.random()*6.28,rot:(Math.random()-.5)*.4,sz:1.6+Math.random()*1.5}); scene.add(sp); } smokeO.set(s,o); }
    const m=smokeAt(s), core=(1-.0); for(const q of o.sp){ const r=m.r*q.rr, ang=q.a+t*.05*q.rot*4, h=.25+q.el*Math.min(2.4,m.r*.65); q.sp.position.set(s.x+Math.cos(ang)*r*.8,s.z+h+Math.sin(t*.4+q.ph)*.05,s.y+Math.sin(ang)*r*.8); const sc=q.sz*(.5+.5*Math.min(1,s.t/2.2))*(m.r/SMOKE_R+.15)*1.9; q.sp.scale.set(sc,sc,1); q.sp.material.rotation=q.ph+t*q.rot*.3; q.sp.material.color.setHex(col); q.sp.material.opacity=Math.min(.97,(1.05-.4*q.rr)*(s.t<.5?s.t*2:1))*m.fade*(.85+.15*Math.sin(t*.7+q.ph)); } }
  for(const [s,o] of smokeO) if(!ac.has(s)){ for(const q of o.sp){ scene.remove(q.sp); q.sp.material.dispose(); } smokeO.delete(s); }
  for(let i=nfx.length-1;i>=0;i--){ const f=nfx[i]; f.t+=dt; const k=f.t/f.life; if(k>=1){ scene.remove(f.m); f.m.material.dispose(); if(f.m.geometry&&f.type==='ring') f.m.geometry.dispose(); nfx.splice(i,1); continue; }
    if(f.type==='fire'){ const s=.6+6.2*Math.sqrt(k); f.m.scale.set(s,s,1); f.m.material.opacity=1-k; f.m.position.y+=dt*.8; }
    else if(f.type==='ring'){ const s=.3+(FRAG_R*.95)*Math.pow(k,.6); f.m.scale.set(s,s,1); f.m.material.opacity=.6*(1-k); }
    else { const s=.3+2.2*k; f.m.scale.set(s,s,1); f.m.material.opacity=.7*(1-k); } }
}
G3.stats=function(){ let L=0; scene.traverse(o=>{ if(o.isLight&&o.visible&&o.intensity>0) L++; }); const i=R.info; return {calls:i.render.calls,tris:i.render.triangles,geoms:i.memory.geometries,tex:i.memory.textures,lights:L,fx:fxs.length,nfx:nfx.length,smokeSprites:[...smokeO.values()].reduce((a,o)=>a+o.sp.length,0)}; };
G3.render=function(v){
  const now=performance.now(), dt=Math.min(.05,(now-clock.t)/1000); clock.t=now; const t=now/1000;
  G3.fpsN++; G3.fpsT+=dt; if(G3.fpsT>=.5){ G3.fps=Math.round(G3.fpsN/G3.fpsT); G3.fpsN=0; G3.fpsT=0; G3.age=(G3.age||0)+.5; if(G3.age>3){ const d=G3.dyn||1; if(G3.fps<30&&!G3.lowFx&&(S.set.auto!==false)){ G3.slow=(G3.slow||0)+1; if(G3.slow>=4){ G3.lowFx=1; G3.slow=0; try{ toast('Performances : effets réduits automatiquement','#ffb74a'); }catch(e){} } } else if(G3.fps<30&&d>.72&&(G3.lowFx||S.set.auto===false)) G3.dyn=Math.max(.72,d*.92); else if(G3.fps>=57&&d<1){ G3.good=(G3.good||0)+1; if(G3.good>=4){ G3.dyn=Math.min(1,d*1.08); G3.good=0; } } else G3.good=0; } }
  applyQ(); fit(); if(cur!==CUR||curTh!==TH||!world) build(); else if(curChests!==CHESTS) buildChests();
  /* caméra */
  const zoom=(typeof zoomCur==='number'&&zoomCur>0)?zoomCur:1, hf=(S.set.fov||90)*Math.PI/180, asp=Math.min(cam.aspect||16/9,16/9), vf=Math.min(2*Math.atan(Math.tan(hf/2)/zoom/asp),zoom>1?3:1.75); cam.fov=vf*180/Math.PI; cam.updateProjectionMatrix();
  const mv=Math.min(1,Math.hypot(v.vx||0,v.vy||0)/WALK), bob=Math.sin((v.walkPh||0)*2)*.012*(v===me?(typeof bobAmt==='number'?bobAmt:1):mv), ez=.5+(v.z||0)-(v.crouch||0)*.08+bob;
  const sh=(S.set.shake&&typeof shake==='number')?shake*.03:0;
  cam.position.set(v.x,ez+(Math.random()-.5)*sh,v.y); cam.rotation.set(Math.atan(v.pitch||0)+(Math.random()-.5)*sh+(disorT>0?Math.sin(t*5.3)*.02*Math.min(1,disorT):0),-v.a-Math.PI/2,disorT>0?Math.sin(t*3.1)*.06*Math.min(1,disorT):0);
  if(G3.aerial){ const A=G3.aerial; cam.position.set(A.x,A.h,A.y); cam.rotation.set(A.p,A.yaw,0); if(cam.far<400){ cam.far=400; cam.updateProjectionMatrix(); } if(scene.fog){ scene.fog.near=1e4; scene.fog.far=2e4; } } /* outil de contrôle visuel */
  vmCam.fov=cam.fov>0?58:58;
  /* lumière suiveuse */
  try{ ambUpdate(v,dt); }catch(e){} { const so=G3.sunOff||[22,52,14]; sun.position.set(v.x+so[0],so[1],v.y+so[2]); } sun.target.position.set(v.x,0,v.y); sun.target.updateMatrixWorld(); skyM.position.set(v.x,-8,v.y); if(SKYU) SKYU.t.value=performance.now()/1000;
  pl.position.set(v.x,ez+.5,v.y); try{ nightLights(v,dt); nadeSync(dt,t); }catch(e){}
  flashL.intensity*=Math.pow(.0008,dt);
  /* entités */
  const seen=new Set(); entLoop(v,dt,seen);
  for(const [id,r] of rigs) if(!seen.has(id)){ disposeRig(r); rigs.delete(id); }
  for(const [id,r] of lods) if(!seen.has(id)){ scene.remove(r.g); lods.delete(id); }
  /* coffres */
  if(G3.ripples){ G3.ripples.offset.x=(t*.004)%1; G3.ripples.offset.y=(t*.0027)%1; }
  for(const o of chestObjs){ const c=o.c, p=c.open?1:Math.min(1,c.prog||0); o.lid.rotation.x=-p*1.7; o.beam.visible=!c.open; o.halo.visible=!c.open; if(!c.open){ o.halo.material.opacity=.45+.25*Math.sin(t*4+c.x); o.beam.material.opacity=.16+.08*Math.sin(t*3+c.y); } o.g.position.y=HAS_H?gh(c.x,c.y):0; if(c.open&&!o.done){ o.done=1; G3.onChest(c); } if(!c.open) o.done=0; }
  /* butin au sol */
  { const RC=[0xd0d0d0,0x5adf5a,0x4aa8ff,0xc070ff,0xffc83a]; for(const [l,o] of lootObjs) if(!LOOT.includes(l)){ scene.remove(o); lootObjs.delete(l); }
    for(const l of LOOT){ let o=lootObjs.get(l); if(!o){ const w=WEAPONS[l.wi], col=RC[l.r]||0xffffff; o=new THREE.Group(); const gm=gunMesh(w.type,0x1d2028,0x3a3f4c,col,1.0); gm.position.y=.0; o.add(gm); o.userData.gm=gm;
        const ring=new THREE.Mesh(new THREE.RingGeometry(.28,.34,32),new THREE.MeshBasicMaterial({color:col,side:THREE.DoubleSide,transparent:true,opacity:.8,fog:false})); ring.rotation.x=-Math.PI/2; ring.position.y=.02; o.add(ring);
        const beam=new THREE.Mesh(new THREE.CylinderGeometry(.06,.1,1.6,10,1,true),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.22,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false})); beam.position.y=.8; o.add(beam);
        const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.6})); halo.scale.set(.8,.8,1); halo.position.y=.2; o.add(halo); scene.add(o); lootObjs.set(l,o); }
      l.t+=dt; const gm=o.userData.gm; o.position.set(l.x,(HAS_H?gh(l.x,l.y):0),l.y); gm.position.y=.28+Math.sin(t*2+l.ph)*.04; gm.rotation.y=t*1.2+l.ph; gm.rotation.z=.15; } }
  /* sites et spike */
  if(typeof MODE!=='undefined'&&MODE.spike&&typeof SITES!=='undefined'&&siteRef!==SITES){ siteRef=SITES; for(const o of siteObjs) scene.remove(o); siteObjs=[];
    for(const s of SITES){ const gp=new THREE.Group(); gp.position.set(s.x,(HAS_H?gh(s.x,s.y):0)+.02,s.y); const col=s.n==='A'?0xff8a3a:0x5be3ff;
      const ring=new THREE.Mesh(new THREE.RingGeometry(s.r-.08,s.r,48),new THREE.MeshBasicMaterial({color:col,side:THREE.DoubleSide,transparent:true,opacity:.8,fog:false})); ring.rotation.x=-Math.PI/2; gp.add(ring);
      const disc=new THREE.Mesh(new THREE.CircleGeometry(s.r,48),new THREE.MeshBasicMaterial({color:col,side:THREE.DoubleSide,transparent:true,opacity:.12,fog:false,depthWrite:false})); disc.rotation.x=-Math.PI/2; gp.add(disc);
      const cv2=document.createElement('canvas'); cv2.width=cv2.height=128; const c2=cv2.getContext('2d'); c2.font='900 110px system-ui'; c2.textAlign='center'; c2.textBaseline='middle'; c2.fillStyle='#fff'; c2.fillText(s.n,64,70);
      const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv2),color:col,transparent:true,depthWrite:false,fog:false})); sp.scale.set(1,1,1); sp.position.y=1.1; gp.add(sp); scene.add(gp); siteObjs.push(gp); } }
  if(typeof SPK!=='undefined'&&typeof MODE!=='undefined'&&MODE.spike&&SPK.planted){ if(!spikeObj){ spikeObj=new THREE.Group(); bx(spikeObj,.22,.12,.22,lam(0x15171c),0,.06,0); const led=new THREE.Mesh(new THREE.SphereGeometry(.035,10,8),new THREE.MeshBasicMaterial({color:0xff2a2a,fog:false})); led.position.y=.14; spikeObj.add(led); spikeObj.userData.led=led; const pl2=new THREE.PointLight(0xff3030,0,5,1.8); pl2.position.y=.3; spikeObj.add(pl2); spikeObj.userData.pl=pl2; scene.add(spikeObj); }
    spikeObj.visible=true; spikeObj.position.set(SPK.x,HAS_H?gh(SPK.x,SPK.y):0,SPK.y); const bl=(Math.floor(t*(SPK.t>10?2:SPK.t>5?4:8))%2)?1:0; spikeObj.userData.led.scale.setScalar(.8+bl*.8); spikeObj.userData.pl.intensity=bl*3; }
  else if(spikeObj) spikeObj.visible=false;
  /* tempête */
  if(stormM){ const on=!!(MODE.br&&storm); stormM.visible=on; if(on){ stormM.scale.set(storm.r,1,storm.r); stormM.position.set(storm.cx,6,storm.cy); stormM.material.opacity=(G3.tod===2?.45:1)*(.22+.08*Math.sin(t*2)); } }
  /* particules */
  for(let i=fxs.length-1;i>=0;i--){ const f=fxs[i]; f.life-=dt; if(f.life<=0){ scene.remove(f.m); fxs.splice(i,1); continue; } if(f.vel){ f.vel.y-=f.grav*dt; f.m.position.addScaledVector(f.vel,dt); if(f.m.position.y<.005&&f.grav>0){ f.m.position.y=.005; f.vel.multiplyScalar(.3); f.vel.y=0; } }
    const k=f.life/f.max; if(f.fade&&f.m.material){ f.m.material.opacity=Math.min(1,k*1.2)*(f.m.isSprite?.35:.9); } if(f.grow&&f.m.isSprite){ const s=f.m.scale.x+f.grow*dt; f.m.scale.set(s,s,1); } }
  if(flashT>0) flashT-=dt;
  let usePost=false; if(postOn()){ try{ const sz=new THREE.Vector2(); R.getSize(sz); if(!POST.rt||POST.rt.width!==sz.x||POST.rt.height!==sz.y) postInit(sz.x,sz.y); usePost=true; }catch(e){ POST.fail=true; } }
  if(usePost){ try{
    R.setRenderTarget(POST.rt); R.autoClear=true; R.render(scene,cam);
    if(v.alive&&drawVM(v,dt,t)){ R.autoClear=false; R.clearDepth(); R.render(vmScene,vmCam); R.autoClear=true; }
    const gxp=G3.gx||GX();
    if(gxp.ao){ const am=POST.mats.ao; am.uniforms.dp.value=POST.rt.depthTexture; am.uniforms.projM.value.copy(cam.projectionMatrix); am.uniforms.ip.value.copy(cam.projectionMatrixInverse); am.uniforms.px.value.set(1/POST.rt.width,1/POST.rt.height); postPass(am,null,POST.ao); }
    POST.mats.comp.uniforms.a.value=POST.ao.texture; POST.mats.comp.uniforms.apx.value.set(1/POST.ao.width,1/POST.ao.height);
    if(gxp.bl){ postPass(POST.mats.bright,POST.rt.texture,POST.b1);
    POST.mats.blur.uniforms.d.value.set(1/POST.b1.width*1.5,0); postPass(POST.mats.blur,POST.b1.texture,POST.b2);
    POST.mats.blur.uniforms.d.value.set(0,1/POST.b1.height*1.5); postPass(POST.mats.blur,POST.b2.texture,POST.b1); }
    { const gx=G3.gx||GX(); POST.mats.comp.uniforms.aoK.value=gx.ao?1:0; POST.mats.comp.uniforms.blK.value=gx.bl?1:0; } POST.mats.comp.uniforms.b.value=POST.b1.texture; POST.mats.comp.uniforms.tm.value=(t%10); POST.mats.comp.uniforms.hurt.value=(typeof hurtT!=='undefined'?Math.min(1,hurtT*1.4):0);
    R.autoClear=true; postPass(POST.mats.comp,POST.rt.texture,null);
  }catch(e){ POST.fail=true; R.setRenderTarget(null); } return; }
  R.setRenderTarget(null); R.autoClear=true; R.render(scene,cam);
  if(v.alive&&drawVM(v,dt,t)){ R.autoClear=false; R.clearDepth(); R.render(vmScene,vmCam); R.autoClear=true; }
};

/* ---------- SCÈNE DU LOBBY (agent / arme en 3D) ---------- */
const stScene=new THREE.Scene(), stCam=new THREE.PerspectiveCamera(30,16/9,.1,80), stHold=new THREE.Group(), stFx=[];
stScene.background=new THREE.Color(0x04070e); stScene.fog=new THREE.Fog(0x04070e,7,24);
stScene.add(new THREE.HemisphereLight(0x5b78b8,0x080a12,1.1));
const keyL=new THREE.SpotLight(0xa8f0ff,60,22,.6,.6,1.4); keyL.position.set(-3.6,3.6,3.6); stScene.add(keyL,keyL.target);
const rimL=new THREE.SpotLight(0xff8a3a,60,22,.7,.6,1.4); rimL.position.set(3.6,3.2,-3); stScene.add(rimL,rimL.target);
const frontL=new THREE.PointLight(0xffffff,4,10,1.6); frontL.position.set(0,2.2,4); stScene.add(frontL);
{ const fl=new THREE.Mesh(new THREE.CircleGeometry(3.4,64),new THREE.MeshStandardMaterial({color:0x0b0f1a,metalness:.7,roughness:.35})); fl.rotation.x=-Math.PI/2; stScene.add(fl);
  const ring=new THREE.Mesh(new THREE.RingGeometry(1.35,1.42,64),new THREE.MeshBasicMaterial({color:0x5be3ff,side:THREE.DoubleSide})); ring.rotation.x=-Math.PI/2; ring.position.y=.01; stScene.add(ring); stScene.userData.ring=ring;
  const ring2=new THREE.Mesh(new THREE.RingGeometry(2.4,2.43,64),new THREE.MeshBasicMaterial({color:0xff8a3a,side:THREE.DoubleSide,transparent:true,opacity:.6})); ring2.rotation.x=-Math.PI/2; ring2.position.y=.01; stScene.add(ring2);
  for(let i=0;i<9;i++){ const h=2+Math.random()*3.2, p=new THREE.Mesh(new THREE.BoxGeometry(.7,h,.12),new THREE.MeshStandardMaterial({color:0x0c1220,metalness:.8,roughness:.4,emissive:i%3===0?0x0a3a46:0x050a14})); const a=-1.3+i*.33; p.position.set(Math.sin(a)*5.2,h/2,-Math.cos(a)*5.2-1.2); p.rotation.y=-a; stScene.add(p);
    const e=new THREE.Mesh(new THREE.BoxGeometry(.04,h*.9,.14),new THREE.MeshBasicMaterial({color:i%2?0x5be3ff:0xff8a3a})); e.position.copy(p.position); e.position.x+=.34*Math.cos(a); e.position.z+=.34*Math.sin(a); e.rotation.y=-a; stScene.add(e); }
  const pg=new THREE.BufferGeometry(), pp=[]; for(let i=0;i<160;i++) pp.push((Math.random()-.5)*9,Math.random()*4.5,(Math.random()-.5)*7-1); pg.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));
  const pts=new THREE.Points(pg,new THREE.PointsMaterial({color:0x8fe8ff,size:.035,transparent:true,opacity:.7,fog:false})); stScene.add(pts); stScene.userData.pts=pts; }
stScene.add(stHold);
const ST={mode:'agent',item:null,rig:null,yaw:.5,drag:0,anim:'idle',t:0,key:'',fake:null,spin:true,shotT:0};
G3.stageSet=function(o){ const key=JSON.stringify(o); if(key===ST.key) return; ST.key=key; if(ST.item){ stHold.remove(ST.item); ST.item=null; ST.rig=null; }
  if(o.mode==='agent'){ const r=makeRig(o.ai,null,o.w||'rifle',2.35,o.outf); ST.rig=r; ST.item=r.g; ST.fake={id:7,x:0,y:0,z:0,a:Math.PI/2,vx:0,vy:0,walkPh:0,alive:true,crouch:0,kick:0,pitch:0,shieldT:0,flash:0,weapons:[0,0],cur:0}; stHold.add(r.g); ST.item=r.g; stHold.userData.cam=[0,1.5,6.6,0,.98,0]; }
  else { const sk=o.skin&&o.skin.c1?o.skin:null, g=gunMesh(o.w,sk?C(sk.c1):0x1d2028,sk?C(sk.c2):0x3a3f4c,sk?C(sk.ac||'#5be3ff'):0x5be3ff,2.6); const hold=new THREE.Group(); g.position.z=.2; hold.add(g); stHold.add(hold); ST.item=hold; ST.rig=null; ST.yaw=Math.PI/2+.35; stHold.userData.cam=[0,.55,6.2,0,.45,0]; }
  ST.anim=o.anim||'idle'; };

/* ---- coéquipiers du groupe dans le lobby (rigs 3D + anneaux d'emplacement) ---- */
const SLOTPOS=[[-1.8,.2],[1.8,.2],[-1.15,-1.9],[1.15,-1.9]], stMates=[null,null,null,null], stRings=[], stV=new THREE.Vector3();
G3.slotPx=[{v:0,x:0,y:0,s:1},{v:0,x:0,y:0,s:1},{v:0,x:0,y:0,s:1},{v:0,x:0,y:0,s:1}];
for(let i=0;i<4;i++){ const rg=new THREE.Mesh(new THREE.RingGeometry(.5,.58,48),new THREE.MeshBasicMaterial({color:0x5be3ff,transparent:true,opacity:.7,side:THREE.DoubleSide,depthWrite:false})); rg.rotation.x=-Math.PI/2; rg.position.y=.015; rg.visible=false; stScene.add(rg); stRings.push(rg); }
const stRingFree=[0,0,0,0], stSp=()=>Math.max(.42,Math.min(1,(innerWidth/innerHeight)/1.75));
G3.stageMates=function(mates,freeN,on){ for(let i=0;i<4;i++){ const m=mates[i]; const cur=stMates[i];
    if(!m){ if(cur){ stScene.remove(cur.r.g); stMates[i]=null; } stRingFree[i]=(on&&i<freeN)?1:0; continue; }
    stRingFree[i]=0; if(cur&&cur.ai===m.ai) continue; if(cur) stScene.remove(cur.r.g);
    const r=makeRig(m.ai,null,'rifle',2.35,null); const f={id:20+i,x:0,y:0,z:0,a:Math.PI/2,vx:0,vy:0,walkPh:0,alive:true,crouch:0,kick:0,pitch:0,shieldT:0,flash:0,weapons:[0,0],cur:0}; stScene.add(r.g); stMates[i]={r,f,ai:m.ai}; } };
G3.stageMatesTick=function(dt,t){ const sp=stSp();
  for(let i=0;i<4;i++){ const m=stMates[i], p=SLOTPOS[i], x=p[0]*sp, z=p[1];
    if(m){ const r=m.r, f=m.f; f.vx=f.vy=0; animRig(r,f,dt,false); r.g.position.set(x,0,z); r.g.rotation.y=-Math.PI+(x<0?-.38:.38)*(1-.0)+Math.sin(t*.4+i)*.05; if(r.ring) r.ring.visible=false; r.g.rotation.x=0;
      r.armR.rotation.x=-1.0+Math.sin(t*1.5+i)*.03; r.armL.rotation.x=-.9+Math.sin(t*1.3+i)*.025; r.torso.rotation.x=Math.sin(t*1.6+i)*.018; r.head.rotation.y=Math.sin(t*.45+i*2)*.16; if(r.shield) r.shield.visible=false; }
    const rg=stRings[i]; rg.visible=!!stRingFree[i]; if(rg.visible){ rg.position.x=x; rg.position.z=z; rg.material.opacity=.45+.35*Math.sin(t*2.4+i); rg.scale.setScalar(1+.06*Math.sin(t*2.4+i)); }
    stV.set(x,(m?.0:1.0),z).project(stCam); const S=G3.slotPx[i]; S.v=(stV.z<1)?1:0; S.x=(stV.x*.5+.5)*innerWidth; S.y=(-stV.y*.5+.5)*innerHeight; S.s=Math.max(.5,Math.min(1.25,innerHeight/760)); } };
G3.stageAnim=function(a){ ST.anim=a; ST.t=0; };
G3.stageDrag=function(dx){ ST.yaw+=dx*.012; ST.drag=1.2; };
G3.renderStage=function(){
  const now=performance.now(), dt=Math.min(.05,(now-clock.t)/1000); clock.t=now; const t=now/1000; applyQ(); fit(); ST.t+=dt;
  const c=stHold.userData.cam||[0,1.5,6.6,0,.98,0]; stCam.position.set(c[0],c[1],c[2]); stCam.lookAt(c[3],c[4],c[5]); stCam.aspect=cam.aspect; stCam.fov=innerWidth/innerHeight<1.4?44:30; if(innerHeight>innerWidth*1.1){ const H=1000/stCam.aspect; stCam.setViewOffset(1000,H,0,H*.2,1000,H); } else if(G3.stShift&&innerWidth/innerHeight>1.3){ const H=1000/stCam.aspect; stCam.setViewOffset(1000,H,-1000*G3.stShift,0,1000,H); } else stCam.clearViewOffset(); stCam.updateProjectionMatrix();
  if(ST.drag>0) ST.drag-=dt; else ST.yaw+=dt*.18*(ST.rig&&ST.anim!=='idle'?0:1);
  stHold.rotation.y=ST.yaw; stHold.position.x=innerWidth/innerHeight>1.4?-.15:0;
  const r=ST.rig, f=ST.fake;
  if(r){ f.kick=0; f.flash=0; f.vx=f.vy=0; r.g.position.set(0,0,0); stHold.position.y=0;
    if(ST.anim==='run'){ f.vx=WALK*1.4; }
    if(ST.anim==='shoot'){ ST.shotT-=dt; f.pitch=0; if(ST.shotT<=0){ ST.shotT=.14; f.kick=1; f.flash=.05; ST.lastK=now; } f.kick=Math.max(0,1-(now-(ST.lastK||0))/120); }
    f.walkPh+=Math.hypot(f.vx,f.vy)*dt*1.5; animRig(r,f,dt,false); r.g.position.set(0,0,0); r.g.rotation.y=Math.PI*(ST.anim==='run'?0:0)-Math.PI; r.g.rotation.y=-f.a-Math.PI/2;
    if(r.ring) r.ring.visible=false; r.g.rotation.x=0;
    if(ST.anim==='win'){ r.armR.rotation.x=-2.7+Math.sin(t*6)*.25; r.armL.rotation.x=-2.5-Math.sin(t*6)*.25; r.armL.rotation.z=.4; r.armR.rotation.z=-.4; stHold.position.y=Math.abs(Math.sin(t*3.4))*.22; r.head.rotation.x=-.2; }
    if(ST.anim==='lose'){ r.torso.rotation.x=.55; r.head.rotation.x=.7; r.armR.rotation.x=-.15; r.armL.rotation.x=-.15; r.armL.rotation.z=.05; r.armR.rotation.z=-.05; r.body.position.y=-.06; r.legL.rotation.x=-.3; r.legR.rotation.x=-.3; }
    if(ST.anim==='idle'){ r.armR.rotation.x=-1.0+Math.sin(t*1.5)*.03; r.armL.rotation.x=-.9+Math.sin(t*1.3+1)*.025; r.torso.rotation.x=Math.sin(t*1.6)*.018; r.head.rotation.y=Math.sin(t*.45)*.16; r.head.rotation.x=Math.sin(t*.7)*.04; }
    if(ST.anim==='shoot'&&f.flash>0) flashL.intensity=0;
    r.shield.visible=false; }
  else if(ST.item){ ST.item.rotation.x=Math.sin(t*.8)*.06; ST.item.position.y=Math.sin(t*1.4)*.03; }
  stScene.userData.ring.material.opacity=1; stScene.userData.pts.rotation.y=t*.02; const pa=stScene.userData.pts.geometry.attributes.position; for(let i=0;i<pa.count;i++){ let y=pa.getY(i)+dt*.12; if(y>4.5) y=0; pa.setY(i,y); } pa.needsUpdate=true;
  stCam.updateMatrixWorld(); G3.stageMatesTick(dt,t);
  { const bc=stHold.userData.cam||[0,1.5,6.6,0,.98,0]; stCam.position.set(bc[0]+Math.sin(t*.22)*.38,bc[1]+Math.sin(t*.17)*.05,bc[2]+Math.sin(t*.13)*.15); stCam.lookAt(bc[3],bc[4],bc[5]); rimL.position.x=3.6+Math.sin(t*.5)*.9; keyL.intensity=60+Math.sin(t*.8)*6; }
  R.setRenderTarget(null); R.autoClear=true; R.render(stScene,stCam);
};
G3.boom=function(x,y){ const p=new THREE.Vector3(x,.3,y); sparks(p,60,new THREE.Vector3(0,-1,0),0xff9a3a); smoke(p,14,0x555a66,.8,2.4); addFlashAt(x,.6,y,3); shotKick=1; };
G3.dispose=function(){ if(world){ scene.remove(world); world=null; } cur=null; };
})();
