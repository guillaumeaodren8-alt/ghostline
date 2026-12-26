'use strict';
/* Textures/thèmes, sprites des personnages, rendu 3D raycasting, armes en vue FPS, HUD */

/* ====================== TEXTURES PAR THEME ====================== */
function rnd(a,b){ return a+Math.random()*(b-a); }
/* Textures : version 64 px (moteur Canvas 2D) + version HD 2x (moteur WebGL) générée avec le même tirage pseudo-aléatoire,
   puis détaillée (grain fin, variations de teinte, saleté) pour casser l'aspect « plastique ». */
let MKT_N=0;
function mkSeed(s){ s>>>=0; return function(){ s=(s+0x6D2B79F5)>>>0; let t=s; t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return((t^(t>>>14))>>>0)/4294967296; }; }
function mkTex(fn,w,h){ w=w||64; h=h||64; const rs=Math.random, seed=(++MKT_N*2654435761)>>>0;
  const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d'); Math.random=mkSeed(seed);
  try{ fn(g,w,h); }finally{ Math.random=rs; }
  const arr=new Uint32Array(g.getImageData(0,0,w,h).data.buffer);
  if(w===64&&h===64&&typeof document!=='undefined'){ try{ const S2=2, hc=document.createElement('canvas'); hc.width=w*S2; hc.height=h*S2; const hg=hc.getContext('2d'); hg.scale(S2,S2); Math.random=mkSeed(seed); try{ fn(hg,w,h); }finally{ Math.random=rs; }
      hg.setTransform(1,0,0,1,0,0); const id=hg.getImageData(0,0,hc.width,hc.height), d=id.data, N=hc.width, nz=mkSeed(seed^0x9e3779b9);
      for(let y=0;y<N;y++){ const dirt=1-.10*Math.pow(y/N,3); for(let x=0;x<N;x++){ const k=(y*N+x)*4; if(d[k+3]<8) continue; const v=(nz()-.5)*.075+(Math.sin(x*.21+Math.sin(y*.17)*2)*Math.sin(y*.13+x*.05)*.035); const f=(1+v)*dirt; d[k]=Math.max(0,Math.min(255,d[k]*f)); d[k+1]=Math.max(0,Math.min(255,d[k+1]*f)); d[k+2]=Math.max(0,Math.min(255,d[k+2]*(f*.992))); } }
      hg.putImageData(id,0,0); arr.hi=hc; }catch(e){ Math.random=rs; } }
  return arr; }
function grain(g,w,h,n,a){ for(let i=0;i<n;i++){ const v=Math.random()*255|0; g.fillStyle='rgba('+v+','+v+','+v+','+(a||.07)+')'; g.fillRect(Math.random()*w|0,Math.random()*h|0,1+(Math.random()*2|0),1); } }
function box(g,c,x,y,w,h){ g.fillStyle=c; g.fillRect(x,y,w,h); }
function lg(g,y0,y1,c0,c1){ const gr=g.createLinearGradient(0,y0,0,y1); gr.addColorStop(0,c0); gr.addColorStop(1,c1); return gr; }
function windowTile(g,x,y,w,h,frame,shutter,g1,g2){
  box(g,frame,x-3,y-3,w+6,h+6);
  const gr=g.createLinearGradient(x,y,x+w,y+h); gr.addColorStop(0,g1||'#5f86a8'); gr.addColorStop(.5,g2||'#1d2f45'); gr.addColorStop(1,'#101a28');
  g.fillStyle=gr; g.fillRect(x,y,w,h);
  g.fillStyle='rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(x,y); g.lineTo(x+w*.55,y); g.lineTo(x,y+h*.6); g.closePath(); g.fill();
  box(g,frame,x+w/2-1,y,2,h); box(g,frame,x,y+h/2-1,w,2); box(g,'rgba(0,0,0,.35)',x-3,y+h+3,w+6,2);
  if(shutter){ box(g,shutter,x-12,y-3,9,h+6); box(g,shutter,x+w+3,y-3,9,h+6); g.fillStyle='rgba(0,0,0,.25)'; for(let i=0;i<h;i+=4){ g.fillRect(x-12,y+i,9,1); g.fillRect(x+w+3,y+i,9,1);} }
}
function asphalt(base,line,over){ return (g,w,h)=>{ box(g,base,0,0,w,h); grain(g,w,h,900,.12);
  g.strokeStyle='rgba(0,0,0,.35)'; for(let i=0;i<3;i++){ g.beginPath(); let x=rnd(0,64),y=rnd(0,64); g.moveTo(x,y); for(let j=0;j<4;j++){ x+=rnd(-8,8); y+=rnd(-8,8); g.lineTo(x,y);} g.stroke(); }
  if(over) over(g,w,h,line); }; }
function pad(c1){ return (g,w,h)=>{ box(g,'#5a5d63',0,0,w,h); grain(g,w,h,500,.1); g.strokeStyle=c1; g.lineWidth=4; g.beginPath(); g.arc(32,32,24,0,7); g.stroke(); g.fillStyle=c1; g.beginPath(); g.moveTo(32,18); g.lineTo(44,38); g.lineTo(32,32); g.lineTo(20,38); g.closePath(); g.fill(); }; }
function skyTex(stops,cloud,sun,stars){
  return mkTex((g,w,h)=>{ const gr=g.createLinearGradient(0,0,0,h); stops.forEach((s,i)=>gr.addColorStop(i/(stops.length-1),s)); g.fillStyle=gr; g.fillRect(0,0,w,h);
    if(stars) for(let i=0;i<160;i++){ g.fillStyle='rgba(255,255,255,'+rnd(.3,1)+')'; g.fillRect(rnd(0,w),rnd(0,h*.65),1,1); }
    if(cloud) for(let i=0;i<20;i++){ const cx=rnd(0,w), cy=h*rnd(.15,.8), r=rnd(14,34);
      for(let k=0;k<7;k++){ const rg=g.createRadialGradient(cx+rnd(-r,r),cy+rnd(-r*.3,r*.3),1,cx,cy,r); rg.addColorStop(0,cloud); rg.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=rg; g.fillRect(cx-r*2,cy-r,r*4,r*2); } }
    if(sun){ const sg=g.createRadialGradient(380,h*.7,2,380,h*.7,26); sg.addColorStop(0,sun); sg.addColorStop(1,'rgba(255,230,150,0)'); g.fillStyle=sg; g.fillRect(330,h*.3,100,h*.7); } },512,128);
}
const THC={};
function buildThemeOld(i){
  if(THC[i]) return THC[i];
  const T={wall:[],f:[],haze:[196,212,226],light:1,music:{base:220,sc:[0,3,5,7,10],ms:300}};
  const W=(t,arr)=>{ T.wall[t]=arr; };
  if(i===0){
    const brickBase=(g,w,h)=>{ box(g,'#bdb5a8',0,0,w,h); for(let r=0;r<8;r++){ const off=r%2?8:0; for(let c=-1;c<5;c++){ const v=rnd(-14,16); box(g,'rgb('+(158+v|0)+','+(78+v*.5|0)+','+(62+v*.4|0)+')',c*16+off+1,r*8+1,14,6); box(g,'rgba(255,255,255,.08)',c*16+off+1,r*8+1,14,1);} } grain(g,w,h,320,.08); };
    const br=mkTex(brickBase), brw=mkTex((g,w,h)=>{ brickBase(g,w,h); windowTile(g,19,14,26,30,'#e8e4dc'); });
    W(1,[br,br,brw]);
    const cb=(g,w,h)=>{ g.fillStyle=lg(g,0,h,'#a4a49f','#8b8b88'); g.fillRect(0,0,w,h); box(g,'rgba(0,0,0,.18)',0,31,w,1); box(g,'rgba(0,0,0,.18)',31,0,1,31); for(let k=0;k<5;k++) box(g,'rgba(60,50,40,'+rnd(.04,.1)+')',rnd(0,60),rnd(0,20),rnd(2,5),rnd(15,40)); grain(g,w,h,500,.09); };
    const cc=mkTex(cb); W(2,[cc,mkTex((g,w,h)=>{ cb(g,w,h); windowTile(g,18,14,28,30,'#d7d7d2'); }),cc]);
    const pb=(g,w,h)=>{ box(g,'#d8cdb2',0,0,w,h); box(g,'rgba(80,60,30,.12)',0,h-9,w,9); box(g,'#b9ac90',0,h-9,w,1); grain(g,w,h,420,.07); };
    const pp=mkTex(pb); W(3,[pp,mkTex((g,w,h)=>{ pb(g,w,h); windowTile(g,20,13,24,30,'#f4f1ea','#4d6d4b'); }),pp]);
    W(4,[mkTex((g,w,h)=>{ box(g,'#4a3a2c',0,0,w,h); for(let k=0;k<8;k++){ const v=rnd(-12,12)|0; box(g,'rgb('+(128+v)+','+(92+v)+','+(58+v)+')',k*8+1,0,6,h); } box(g,'rgba(0,0,0,.4)',0,10,w,3); box(g,'rgba(0,0,0,.4)',0,50,w,3); grain(g,w,h,200,.08); })]);
    const cols=[['#b02b2b','#7a1c1c'],['#2d57a8','#1c3a73'],['#d8d8d4','#9a9a96'],['#d6b128','#957d14']];
    W(5,cols.map(cl=>mkTex((g,w,h)=>{ box(g,'#53585f',0,0,w,h); g.fillStyle=lg(g,26,56,cl[0],cl[1]); g.fillRect(0,26,w,30); g.fillStyle=lg(g,8,26,'#7da3c2','#1f3248'); g.fillRect(0,10,w,17); box(g,cl[0],0,6,w,5); box(g,'#14171c',31,10,3,17); box(g,'rgba(255,255,255,.3)',0,28,w,2); box(g,'#111',0,56,w,8); [12,52].forEach(x=>{ g.fillStyle='#0b0b0d'; g.beginPath(); g.arc(x,58,9,0,7); g.fill(); g.fillStyle='#9aa0a8'; g.beginPath(); g.arc(x,58,4.5,0,7); g.fill(); }); })));
    W(6,[mkTex((g,w,h)=>{ box(g,'#2b4c27',0,0,w,h); for(let k=0;k<260;k++){ const v=rnd(0,1); g.fillStyle='rgba('+(30+v*60|0)+','+(80+v*100|0)+','+(30+v*40|0)+',.8)'; g.beginPath(); g.arc(rnd(0,w),rnd(0,h),rnd(2,5),0,7); g.fill(); } })]);
    W(7,[mkTex((g,w,h)=>{ box(g,'#a8a69e',0,0,w,h); for(let r=0;r<4;r++)for(let c=0;c<3;c++) box(g,'rgb('+(150+rnd(0,25)|0)+','+(148+rnd(0,25)|0)+','+(140+rnd(0,20)|0)+')',c*22+(r%2?-10:0)+1,r*16+1,20,14); g.fillStyle=lg(g,0,12,'#6fb7d8','#3c7fa5'); g.fillRect(0,0,w,10); grain(g,w,h,250,.08); })]);
    W(8,[mkTex((g,w,h)=>{ box(g,'#2f3138',0,0,w,h); for(let k=0;k<8;k++) box(g,k%2?'#f0ece0':'#c2392e',k*8,0,8,12); g.fillStyle=lg(g,16,56,'#82a6b8','#16212d'); g.fillRect(4,17,w-8,38); box(g,'rgba(255,230,160,.35)',8,24,14,8); box(g,'rgba(255,230,160,.35)',42,22,12,12); box(g,'#d9d3c3',31,17,2,38); box(g,'#4a4d55',0,55,w,9); })]);
    W(9,[mkTex((g,w,h)=>{ box(g,'#6b4a28',0,0,w,h); for(let k=0;k<4;k++){ const v=rnd(-10,10)|0; box(g,'rgb('+(150+v)+','+(108+v)+','+(62+v)+')',3,3+k*15,58,13); } g.strokeStyle='#3d2a14'; g.lineWidth=5; g.strokeRect(2,2,60,60); g.lineWidth=3; g.beginPath(); g.moveTo(4,4); g.lineTo(60,60); g.moveTo(60,4); g.lineTo(4,60); g.stroke(); grain(g,w,h,200,.1); })]);
    T.f[0]=mkTex(asphalt('#3b3e45'));
    T.f[1]=mkTex(asphalt('#3b3e45','#e9c63d',(g,w,h,c)=>{ box(g,c,0,29,30,2); box(g,c,0,33,30,2); box(g,c,34,29,30,2); box(g,c,34,33,30,2); }));
    T.f[2]=mkTex(asphalt('#3b3e45','#e9c63d',(g,w,h,c)=>{ box(g,c,29,0,2,30); box(g,c,33,0,2,30); box(g,c,29,34,2,30); box(g,c,33,34,2,30); }));
    T.f[3]=mkTex(asphalt('#3b3e45','#eee',(g,w,h)=>{ g.fillStyle='rgba(240,240,236,.92)'; for(let k=0;k<6;k++) g.fillRect(k*11,0,6,h); }));
    T.f[4]=mkTex((g,w,h)=>{ box(g,'#b4b1a8',0,0,w,h); for(let a=0;a<2;a++)for(let b=0;b<2;b++){ const v=rnd(-8,8)|0; box(g,'rgb('+(176+v)+','+(173+v)+','+(165+v)+')',a*32+1,b*32+1,30,30); } box(g,'rgba(0,0,0,.25)',0,31,w,2); box(g,'rgba(0,0,0,.25)',31,0,2,h); grain(g,w,h,300,.08); });
    T.f[5]=mkTex((g,w,h)=>{ box(g,'#3f6b34',0,0,w,h); for(let k=0;k<500;k++){ const v=rnd(0,1); box(g,'rgb('+(40+v*50|0)+','+(95+v*90|0)+','+(35+v*30|0)+')',rnd(0,w),rnd(0,h),1,rnd(2,4)); } });
    T.f[6]=mkTex((g,w,h)=>{ box(g,'#8c6a44',0,0,w,h); for(let k=0;k<8;k++){ const v=rnd(-10,10)|0; box(g,'rgb('+(150+v)+','+(112+v)+','+(72+v)+')',0,k*8+1,w,6); } grain(g,w,h,200,.07); });
    T.f[7]=mkTex(pad('rgba(240,70,70,.9)')); T.f[8]=mkTex(pad('rgba(70,130,245,.9)'));
    /* biomes Battle Royale */
    T.f[11]=mkTex((g,w,h)=>{ box(g,'#d9c28c',0,0,w,h); for(let k=0;k<420;k++){ const v=rnd(-14,14)|0; box(g,'rgb('+(214+v)+','+(188+v)+','+(132+v)+')',rnd(0,w),rnd(0,h),rnd(1,3),1); } for(let k=0;k<4;k++){ g.strokeStyle='rgba(150,115,60,.18)'; g.lineWidth=2; g.beginPath(); g.moveTo(0,rnd(0,h)); g.bezierCurveTo(w*.3,rnd(0,h),w*.7,rnd(0,h),w,rnd(0,h)); g.stroke(); } grain(g,w,h,200,.05); });
    T.f[12]=mkTex((g,w,h)=>{ box(g,'#e9eff6',0,0,w,h); for(let k=0;k<260;k++){ const v=rnd(-10,0)|0; box(g,'rgb('+(228+v)+','+(236+v)+','+(246+v)+')',rnd(0,w),rnd(0,h),rnd(1,4),rnd(1,3)); } for(let k=0;k<20;k++) box(g,'rgba(150,175,205,.35)',rnd(0,w),rnd(0,h),rnd(2,6),1); });
    T.f[13]=mkTex((g,w,h)=>{ box(g,'#3d7a33',0,0,w,h); for(let k=0;k<620;k++){ const v=rnd(0,1); box(g,'rgb('+(44+v*46|0)+','+(104+v*80|0)+','+(36+v*30|0)+')',rnd(0,w),rnd(0,h),1,rnd(2,5)); } for(let k=0;k<10;k++) box(g,'rgba(70,52,30,.5)',rnd(0,w),rnd(0,h),rnd(2,4),rnd(1,3)); });
    T.f[14]=mkTex((g,w,h)=>{ box(g,'#7d776b',0,0,w,h); for(let k=0;k<26;k++){ const v=rnd(-18,18)|0; g.fillStyle='rgba('+(120+v)+','+(114+v)+','+(104+v)+',.7)'; g.beginPath(); g.ellipse(rnd(0,w),rnd(0,h),rnd(4,11),rnd(3,8),rnd(0,3),0,7); g.fill(); } for(let k=0;k<30;k++) box(g,'rgba(40,36,30,.35)',rnd(0,w),rnd(0,h),rnd(1,3),rnd(1,3)); grain(g,w,h,300,.1); });
    T.f[15]=mkTex((g,w,h)=>{ box(g,'#a9d3ea',0,0,w,h); g.strokeStyle='rgba(255,255,255,.6)'; g.lineWidth=1; for(let k=0;k<7;k++){ g.beginPath(); g.moveTo(rnd(0,w),rnd(0,h)); g.lineTo(rnd(0,w),rnd(0,h)); g.lineTo(rnd(0,w),rnd(0,h)); g.stroke(); } box(g,'rgba(255,255,255,.18)',0,0,w,h/2); });
    /* Île Port-Royal : terre battue, plage, eau de rivière, champs, planches, béton */
    T.f[9]=mkTex((g,w,h)=>{ box(g,'#8d6c49',0,0,w,h); for(let k=0;k<420;k++){ const v=rnd(-18,18)|0; box(g,'rgb('+(140+v)+','+(108+v)+','+(72+v)+')',rnd(0,w),rnd(0,h),rnd(1,3),rnd(1,2)); } for(let k=0;k<26;k++){ g.fillStyle='rgba(90,72,52,.55)'; g.beginPath(); g.ellipse(rnd(0,w),rnd(0,h),rnd(1,2.6),rnd(.8,1.8),rnd(0,3),0,7); g.fill(); } box(g,'rgba(60,44,28,.28)',14,0,6,h); box(g,'rgba(60,44,28,.28)',44,0,6,h); });
    T.f[10]=mkTex((g,w,h)=>{ box(g,'#e4d3a2',0,0,w,h); for(let k=0;k<520;k++){ const v=rnd(-14,12)|0; box(g,'rgb('+(228+v)+','+(212+v)+','+(160+v)+')',rnd(0,w),rnd(0,h),rnd(1,2),1); } for(let k=0;k<5;k++){ g.strokeStyle='rgba(176,150,96,.28)'; g.lineWidth=1.5; g.beginPath(); g.moveTo(0,rnd(4,h)); g.bezierCurveTo(w*.3,rnd(0,h),w*.7,rnd(0,h),w,rnd(4,h)); g.stroke(); } for(let k=0;k<9;k++) box(g,'rgba(255,248,230,.8)',rnd(0,w),rnd(0,h),2,1); });
    T.f[16]=mkTex((g,w,h)=>{ box(g,'#2a7aa3',0,0,w,h); for(let k=0;k<22;k++){ const c=k%2?'20,92,128':'150,214,236'; g.fillStyle='rgba('+c+','+rnd(.05,.12)+')'; for(const ox of [-w,0,w]) for(const oy of [-h,0,h]){ g.beginPath(); g.ellipse(rnd(0,w)+ox*0,rnd(0,h)+oy*0,rnd(5,14),rnd(2,5),rnd(-.3,.3),0,7); g.fill(); } } });
    T.f[17]=mkTex((g,w,h)=>{ for(let k=0;k<8;k++){ box(g,k%2?'#a8a246':'#8f9a3c',0,k*8,w,8); box(g,'rgba(60,70,20,.35)',0,k*8,w,1); } for(let k=0;k<380;k++){ const v=rnd(-16,16)|0; box(g,'rgb('+(150+v)+','+(160+v)+','+(60+v*.5|0)+')',rnd(0,w),rnd(0,h),1,rnd(2,4)); } });
    T.f[18]=mkTex((g,w,h)=>{ box(g,'#6a4c30',0,0,w,h); for(let k=0;k<8;k++){ const v=rnd(-10,10)|0; box(g,'rgb('+(142+v)+','+(104+v)+','+(66+v)+')',0,k*8+1,w,6); box(g,'rgba(0,0,0,.35)',0,k*8,w,1); for(const x of [3,w-5]) box(g,'#3a2a1a',x,k*8+3,2,2); } grain(g,w,h,240,.08); });
    T.f[19]=mkTex((g,w,h)=>{ box(g,'#a1a3a4',0,0,w,h); for(let a=0;a<2;a++) for(let b=0;b<2;b++){ const v=rnd(-7,7)|0; box(g,'rgb('+(161+v)+','+(163+v)+','+(164+v)+')',a*32+1,b*32+1,30,30); } box(g,'rgba(0,0,0,.28)',0,31,w,2); box(g,'rgba(0,0,0,.28)',31,0,2,h); for(let k=0;k<5;k++) box(g,'rgba(70,60,50,'+rnd(.05,.12)+')',rnd(0,w),rnd(0,h),rnd(4,14),rnd(2,6)); grain(g,w,h,420,.09); });
    W(11,[mkTex((g,w,h)=>{ box(g,'#d9c28c',0,0,w,h); box(g,'#3f7a3a',22,0,20,h); box(g,'#5aa04f',26,0,5,h); for(let k=0;k<h;k+=6) box(g,'#e9e2a8',24+(k%12),k,1,2); box(g,'#3f7a3a',6,22,16,8); box(g,'#3f7a3a',6,12,8,18); box(g,'#3f7a3a',42,30,16,8); box(g,'#3f7a3a',50,16,8,22); })]);
    W(12,[mkTex((g,w,h)=>{ box(g,'#cfd8e2',0,0,w,h); for(let k=0;k<5;k++){ g.fillStyle=k%2?'#1f4a30':'#2a5e3c'; g.beginPath(); g.moveTo(32,k*10); g.lineTo(6+k*3,k*10+26); g.lineTo(58-k*3,k*10+26); g.fill(); } box(g,'#5a3b22',29,50,6,14); box(g,'rgba(255,255,255,.65)',10,18,10,3); box(g,'rgba(255,255,255,.65)',40,34,12,3); })]);
    W(13,[mkTex((g,w,h)=>{ box(g,'#8b8780',0,0,w,h); for(let k=0;k<14;k++){ const v=rnd(-20,20)|0; g.fillStyle='rgba('+(130+v)+','+(126+v)+','+(118+v)+',.8)'; g.beginPath(); g.ellipse(rnd(0,w),rnd(0,h),rnd(6,16),rnd(5,12),rnd(0,3),0,7); g.fill(); } box(g,'rgba(0,0,0,.25)',0,h-8,w,8); grain(g,w,h,320,.1); })]);
    T.ceil=mkTex((g,w,h)=>{ box(g,'#d6d4cf',0,0,w,h); g.strokeStyle='rgba(0,0,0,.2)'; g.strokeRect(0,0,32,32); g.strokeRect(32,32,32,32); box(g,'rgba(255,250,220,.7)',10,10,12,12); });
    T.sky=skyTex(['#2f68b8','#78aee0','#e8d9bd'],'rgba(255,255,255,.5)','rgba(255,248,210,1)');
  } else if(i===1){
    T.haze=[34,24,60]; T.light=.92; T.music={base:196,sc:[0,2,7,9,12],ms:230};
    const nc=['#2ef2ff','#ff3df0','#ffd23d','#7dff6a'];
    const panel=c=>mkTex((g,w,h)=>{ g.fillStyle=lg(g,0,h,'#242c3c','#10141d'); g.fillRect(0,0,w,h); for(let k=0;k<4;k++) box(g,'rgba(255,255,255,.05)',k*16,0,1,h); box(g,'rgba(255,255,255,.06)',0,31,w,1); g.shadowColor=c; g.shadowBlur=8; box(g,c,0,h-9,w,3); g.shadowBlur=0; grain(g,w,h,300,.06); });
    const wins=()=>mkTex((g,w,h)=>{ g.fillStyle=lg(g,0,h,'#1c2434','#0d1119'); g.fillRect(0,0,w,h); for(let r=0;r<4;r++)for(let c=0;c<4;c++){ const lit=Math.random()<.55; box(g,lit?(Math.random()<.6?'#ffd98a':'#8fe7ff'):'#0a0d14',c*16+3,r*16+3,10,11); } });
    W(1,[panel(nc[0]),wins(),wins(),panel(nc[1])]);
    W(2,[mkTex((g,w,h)=>{ box(g,'#34373f',0,0,w,h); box(g,'rgba(0,0,0,.35)',0,31,w,1); box(g,'rgba(0,0,0,.35)',31,0,1,h); g.shadowColor='#ff3df0'; g.shadowBlur=8; box(g,'#ff3df0',6,6,3,52); g.shadowBlur=0; grain(g,w,h,500,.09); })]);
    W(3,[mkTex((g,w,h)=>{ box(g,'#cfd6df',0,0,w,h); windowTile(g,10,10,44,40,'#9aa6b8',null,'#7fd0ff','#1d3a5c'); }),mkTex((g,w,h)=>{ box(g,'#c4ccd6',0,0,w,h); grain(g,w,h,300,.06); box(g,'rgba(0,0,0,.2)',0,h-8,w,8); })]);
    W(4,[mkTex((g,w,h)=>{ box(g,'#1a1d28',0,0,w,h); g.shadowColor='#ff3df0'; g.shadowBlur=10; box(g,'#ff3df0',0,26,w,4); g.shadowBlur=0; box(g,'#2a2f3e',0,34,w,30); grain(g,w,h,300,.07); })]);
    const car=c=>mkTex((g,w,h)=>{ box(g,'#14161c',0,0,w,h); g.fillStyle=lg(g,24,54,c[0],'#0a0b10'); g.fillRect(0,24,w,32); g.fillStyle=lg(g,8,24,'#3a5878','#0a1018'); g.fillRect(0,10,w,15); box(g,'#05060a',31,10,3,15); g.shadowColor=c[1]; g.shadowBlur=10; box(g,c[1],0,58,w,3); g.shadowBlur=0; [12,52].forEach(x=>{ g.fillStyle='#050507'; g.beginPath(); g.arc(x,57,8,0,7); g.fill(); g.fillStyle=c[1]; g.beginPath(); g.arc(x,57,3,0,7); g.fill(); }); });
    W(5,[car(['#5a1a6a','#ff3df0']),car(['#103a5a','#2ef2ff']),car(['#2a2a32','#ffd23d']),car(['#5a1520','#ff4a4a'])]);
    W(6,[mkTex((g,w,h)=>{ box(g,'#10261c',0,0,w,h); for(let k=0;k<240;k++){ const v=rnd(0,1); g.fillStyle='rgba('+(20+v*30|0)+','+(80+v*110|0)+','+(60+v*60|0)+',.85)'; g.beginPath(); g.arc(rnd(0,w),rnd(0,h),rnd(2,4),0,7); g.fill(); } for(let k=0;k<14;k++){ g.fillStyle='#2ef2ff'; g.fillRect(rnd(0,w),rnd(0,h),2,2); } })]);
    W(7,[mkTex((g,w,h)=>{ box(g,'#0a1a2e',0,0,w,h); g.strokeStyle='#2ef2ff'; g.lineWidth=1; for(let k=0;k<8;k++){ g.beginPath(); g.moveTo(0,k*8+4); g.lineTo(w,k*8+4); g.stroke(); } for(let k=0;k<8;k++){ g.beginPath(); g.moveTo(k*8+4,0); g.lineTo(k*8+4,h); g.stroke(); } g.fillStyle='rgba(46,242,255,.25)'; g.fillRect(0,0,w,h); })]);
    W(8,[mkTex((g,w,h)=>{ box(g,'#14141c',0,0,w,h); g.shadowColor='#ff3df0'; g.shadowBlur=10; g.strokeStyle='#ff3df0'; g.lineWidth=3; g.strokeRect(6,6,52,16); g.shadowColor='#2ef2ff'; g.strokeStyle='#2ef2ff'; g.strokeRect(10,32,20,22); g.strokeRect(36,32,20,22); g.shadowBlur=0; box(g,'rgba(255,60,240,.4)',12,11,40,6); })]);
    W(9,[mkTex((g,w,h)=>{ box(g,'#2a2f3a',0,0,w,h); g.strokeStyle='#0c0e14'; g.lineWidth=4; g.strokeRect(2,2,60,60); g.shadowColor='#ff9a2e'; g.shadowBlur=8; box(g,'#ff9a2e',8,30,48,4); g.shadowBlur=0; grain(g,w,h,250,.08); })]);
    T.f[0]=mkTex(asphalt('#14161e','#fff',(g,w,h)=>{ for(let k=0;k<7;k++){ g.fillStyle=Math.random()<.5?'rgba(255,61,240,.18)':'rgba(46,242,255,.18)'; g.beginPath(); g.ellipse(rnd(0,w),rnd(0,h),rnd(4,12),rnd(2,5),0,0,7); g.fill(); } }));
    T.f[1]=mkTex(asphalt('#14161e','#e8e8f0',(g,w,h,c)=>{ box(g,c,0,30,28,3); box(g,c,36,30,28,3); }));
    T.f[2]=mkTex(asphalt('#14161e','#e8e8f0',(g,w,h,c)=>{ box(g,c,30,0,3,28); box(g,c,30,36,3,28); }));
    T.f[3]=mkTex(asphalt('#14161e','#eee',(g,w,h)=>{ g.fillStyle='rgba(240,240,255,.85)'; for(let k=0;k<6;k++) g.fillRect(k*11,0,6,h); }));
    T.f[4]=mkTex((g,w,h)=>{ box(g,'#262a36',0,0,w,h); g.strokeStyle='rgba(46,242,255,.35)'; g.lineWidth=1; g.strokeRect(0.5,0.5,31,31); g.strokeRect(32.5,32.5,31,31); grain(g,w,h,300,.08); });
    T.f[5]=mkTex((g,w,h)=>{ box(g,'#18331f',0,0,w,h); for(let k=0;k<30;k++){ box(g,'rgba(125,255,106,.5)',rnd(0,w),rnd(0,h),1,1); } for(let k=0;k<400;k++) box(g,'rgb('+(25+rnd(0,30)|0)+','+(70+rnd(0,60)|0)+',40)',rnd(0,w),rnd(0,h),1,rnd(2,4)); });
    T.f[6]=mkTex((g,w,h)=>{ g.fillStyle=lg(g,0,h,'#2e3340','#1c2029'); g.fillRect(0,0,w,h); box(g,'rgba(255,255,255,.08)',0,0,w,2); box(g,'rgba(255,255,255,.06)',0,32,w,1); grain(g,w,h,250,.06); });
    T.f[7]=mkTex(pad('rgba(255,70,90,.95)')); T.f[8]=mkTex(pad('rgba(70,150,255,.95)'));
    T.ceil=mkTex((g,w,h)=>{ box(g,'#1c202b',0,0,w,h); g.shadowColor='#bfe8ff'; g.shadowBlur=8; box(g,'#e8f6ff',8,28,48,6); g.shadowBlur=0; });
    T.sky=skyTex(['#04051a','#1c1250','#5a2478','#c05a8a'],null,'rgba(255,240,230,1)',true);
  } else if(i===2){
    T.haze=[232,212,178]; T.light=1.02; T.music={base:174,sc:[0,1,4,5,7,8],ms:340};
    const sand=(g,w,h)=>{ for(let r=0;r<4;r++)for(let c=0;c<3;c++){ const v=rnd(-14,14); box(g,'rgb('+(206+v|0)+','+(170+v|0)+','+(116+v*.8|0)+')',c*22+(r%2?-10:0)+1,r*16+1,20,14); } box(g,'#a98a5a',0,0,w,1); grain(g,w,h,450,.09); };
    const sa=mkTex((g,w,h)=>{ box(g,'#a98a5a',0,0,w,h); sand(g,w,h); });
    const saw=mkTex((g,w,h)=>{ box(g,'#a98a5a',0,0,w,h); sand(g,w,h); box(g,'#3a2a1a',20,16,24,34); g.fillStyle='#3a2a1a'; g.beginPath(); g.arc(32,16,12,Math.PI,0); g.fill(); box(g,'#6a4a28',18,50,28,3); box(g,'rgba(255,200,120,.3)',24,24,6,18); });
    W(1,[sa,sa,saw]);
    const ad=(g,w,h)=>{ box(g,'#c47a45',0,0,w,h); for(let k=0;k<30;k++) box(g,'rgba('+(rnd(0,1)<.5?'90,40,20':'230,150,90')+',.12)',rnd(0,w),rnd(0,h),rnd(4,14),rnd(3,9)); g.strokeStyle='rgba(60,25,10,.4)'; g.beginPath(); g.moveTo(rnd(5,50),0); g.lineTo(rnd(5,50),rnd(20,40)); g.stroke(); grain(g,w,h,400,.08); };
    W(2,[mkTex(ad),mkTex((g,w,h)=>{ ad(g,w,h); windowTile(g,22,14,20,26,'#7a4a2a','#2f5f8a'); })]);
    const wh=(g,w,h)=>{ box(g,'#e9e2d0',0,0,w,h); box(g,'rgba(90,70,40,.15)',0,h-10,w,10); grain(g,w,h,350,.06); };
    W(3,[mkTex(wh),mkTex((g,w,h)=>{ wh(g,w,h); windowTile(g,20,12,24,28,'#f6f2e6','#2f78c0'); })]);
    W(4,[mkTex((g,w,h)=>{ box(g,'#7a5a30',0,0,w,h); for(let k=0;k<8;k++){ g.strokeStyle='rgba(30,20,8,.5)'; g.beginPath(); for(let y=0;y<h;y+=4){ g.moveTo(k*8+(y%8?2:5),y); g.lineTo(k*8+(y%8?5:2),y+4);} g.stroke(); } box(g,'#5a3e1c',0,8,w,4); box(g,'#5a3e1c',0,52,w,4); grain(g,w,h,200,.08); })]);
    W(5,['#c0392b','#2f78c0','#e0a82e','#3a8a4a'].map(c=>mkTex((g,w,h)=>{ box(g,'#d9c9a3',0,0,w,h); for(let k=0;k<8;k++) box(g,k%2?'#f2ead8':c,k*8,4,8,26); box(g,'#6a4a28',0,32,w,16); for(let k=0;k<5;k++) box(g,['#d94a2a','#e8a02a','#7ab03a'][k%3],4+k*12,34,9,9); [12,52].forEach(x=>{ g.fillStyle='#3a2a18'; g.beginPath(); g.arc(x,54,9,0,7); g.fill(); g.fillStyle='#8a6a3a'; g.beginPath(); g.arc(x,54,4,0,7); g.fill(); }); })));
    W(6,[mkTex((g,w,h)=>{ box(g,'#6a7a2a',0,0,w,h); for(let k=0;k<240;k++){ const v=rnd(0,1); g.fillStyle='rgba('+(80+v*70|0)+','+(100+v*80|0)+','+(30+v*20|0)+',.85)'; g.beginPath(); g.ellipse(rnd(0,w),rnd(0,h),rnd(2,6),rnd(1,3),rnd(0,3),0,7); g.fill(); } })]);
    W(7,[mkTex((g,w,h)=>{ box(g,'#c9b48a',0,0,w,h); for(let r=0;r<4;r++)for(let c=0;c<3;c++) box(g,'rgb('+(190+rnd(0,25)|0)+','+(170+rnd(0,20)|0)+','+(125+rnd(0,15)|0)+')',c*22+(r%2?-10:0)+1,r*16+1,20,14); g.fillStyle=lg(g,0,12,'#5ab8d8','#2c7aa8'); g.fillRect(0,0,w,10); })]);
    W(8,[mkTex((g,w,h)=>{ box(g,'#5a3a1c',0,0,w,h); for(let k=0;k<8;k++) box(g,k%2?'#f4ecd8':'#d9822b',k*8,0,8,14); box(g,'rgba(0,0,0,.3)',0,14,w,3); for(let k=0;k<7;k++) box(g,['#d94a2a','#e8c02a','#7ab03a','#3a8ad0'][k%4],4+k*8,24+(k%2)*4,7,10); box(g,'#8a6a3a',0,40,w,24); })]);
    W(9,[mkTex((g,w,h)=>{ box(g,'#a8895a',0,0,w,h); for(let a=0;a<3;a++)for(let b=0;b<3;b++){ g.fillStyle='rgba('+(rnd(0,1)<.5?'80,55,25':'200,170,110')+',.5)'; g.beginPath(); g.ellipse(a*22+11,b*22+11,10,9,0,0,7); g.fill(); } grain(g,w,h,250,.1); })]);
    const sd=(base,tr)=>(g,w,h)=>{ box(g,base,0,0,w,h); grain(g,w,h,800,.1); for(let k=0;k<30;k++) box(g,'rgba(120,90,50,.18)',rnd(0,w),rnd(0,h),rnd(2,6),1); tr&&tr(g,w,h); };
    T.f[0]=mkTex(sd('#c9aa78')); T.f[1]=mkTex(sd('#c9aa78',(g,w,h)=>{ box(g,'rgba(110,80,40,.35)',0,24,w,3); box(g,'rgba(110,80,40,.35)',0,38,w,3); }));
    T.f[2]=mkTex(sd('#c9aa78',(g,w,h)=>{ box(g,'rgba(110,80,40,.35)',24,0,3,h); box(g,'rgba(110,80,40,.35)',38,0,3,h); }));
    T.f[3]=mkTex((g,w,h)=>{ box(g,'#e8dcc0',0,0,w,h); for(let a=0;a<4;a++)for(let b=0;b<4;b++){ box(g,(a+b)%2?'#2f78c0':'#f2ead8',a*16,b*16,16,16); box(g,'rgba(0,0,0,.15)',a*16,b*16,16,1);} });
    T.f[4]=mkTex((g,w,h)=>{ box(g,'#b89a6a',0,0,w,h); for(let a=0;a<2;a++)for(let b=0;b<2;b++){ const v=rnd(-8,8)|0; box(g,'rgb('+(196+v)+','+(172+v)+','+(124+v)+')',a*32+1,b*32+1,30,30); } grain(g,w,h,300,.08); });
    T.f[5]=mkTex(sd('#b89a62',(g,w,h)=>{ for(let k=0;k<60;k++) box(g,'rgb(150,150,70)',rnd(0,w),rnd(0,h),1,rnd(2,4)); }));
    T.f[6]=mkTex((g,w,h)=>{ box(g,'#7a2a2a',0,0,w,h); for(let a=0;a<4;a++)for(let b=0;b<4;b++) box(g,(a+b)%2?'#c0a050':'#2a4a7a',a*16+3,b*16+3,10,10); box(g,'#d8c070',0,0,w,2); box(g,'#d8c070',0,62,w,2); grain(g,w,h,250,.08); });
    T.f[7]=mkTex(pad('rgba(240,70,70,.9)')); T.f[8]=mkTex(pad('rgba(70,130,245,.9)'));
    T.ceil=mkTex((g,w,h)=>{ box(g,'#6a4a28',0,0,w,h); for(let k=0;k<4;k++){ box(g,'#4a3018',0,k*16,w,5); } box(g,'#8a6a3a',0,0,w,1); grain(g,w,h,200,.08); });
    T.sky=skyTex(['#1f66c8','#6aa8e4','#f6e0b4'],'rgba(255,255,255,.35)','rgba(255,250,215,1)');
  } else {
    T.haze=[172,184,194]; T.light=.98; T.music={base:130,sc:[0,0,3,5,7],ms:360};
    const cont=(c)=>mkTex((g,w,h)=>{ box(g,c,0,0,w,h); for(let k=0;k<16;k++) box(g,'rgba(0,0,0,.28)',k*4,0,2,h); box(g,'rgba(255,255,255,.08)',0,0,w,2); box(g,'rgba(0,0,0,.35)',0,h-4,w,4); for(let k=0;k<6;k++) box(g,'rgba(110,50,20,.25)',rnd(0,w),rnd(0,h),rnd(2,6),rnd(8,24)); box(g,'#e8e8e8',6,8,18,5); box(g,'rgba(0,0,0,.4)',31,0,2,h); grain(g,w,h,300,.07); });
    W(5,[cont('#2f5f9a'),cont('#a8362c'),cont('#3b7a4a'),cont('#c9822b'),cont('#8a8e94')]);
    const stl=(g,w,h)=>{ g.fillStyle=lg(g,0,h,'#7a8794','#5a6672'); g.fillRect(0,0,w,h); for(let k=0;k<8;k++) box(g,'rgba(0,0,0,.2)',k*8,0,1,h); box(g,'rgba(255,255,255,.1)',0,31,w,1); grain(g,w,h,350,.08); };
    const st=mkTex(stl); W(1,[st,mkTex((g,w,h)=>{ stl(g,w,h); windowTile(g,10,12,44,14,'#4a525c',null,'#6a8aa0','#223040'); }),st]);
    const cz=(g,w,h)=>{ g.fillStyle=lg(g,0,h,'#8e8e8a','#76766f'); g.fillRect(0,0,w,h); box(g,'rgba(0,0,0,.2)',0,31,w,1); for(let k=0;k<8;k++){ g.fillStyle=k%2?'#e0b81c':'#1a1a1a'; g.beginPath(); g.moveTo(k*10,h-8); g.lineTo(k*10+8,h-8); g.lineTo(k*10+2,h); g.lineTo(k*10-6,h); g.fill(); } grain(g,w,h,450,.09); };
    W(2,[mkTex(cz)]);
    W(3,[mkTex((g,w,h)=>{ box(g,'#8a4a3a',0,0,w,h); for(let r=0;r<8;r++){ const off=r%2?8:0; for(let c=-1;c<5;c++) box(g,'rgb('+(130+rnd(-10,14)|0)+',60,48)',c*16+off+1,r*8+1,14,6); } windowTile(g,22,14,20,24,'#b8b8b0'); grain(g,w,h,300,.08); })]);
    W(4,[mkTex((g,w,h)=>{ box(g,'#a8a8a2',0,0,w,h); for(let k=0;k<8;k++){ g.fillStyle=k%2?'#e0b81c':'#1a1a1a'; g.fillRect(k*8,24,8,12); } box(g,'rgba(0,0,0,.25)',0,0,w,2); grain(g,w,h,400,.08); })]);
    W(6,['#a8362c','#2f5f9a'].map(c=>mkTex((g,w,h)=>{ box(g,'#1c1c20',0,0,w,h); for(let k=0;k<4;k++){ g.fillStyle=lg(g,0,h,c,'#10101a'); g.fillRect(k*16+1,2,14,60); box(g,'rgba(255,255,255,.2)',k*16+3,2,2,60); box(g,'rgba(0,0,0,.4)',k*16+1,16,14,2); box(g,'rgba(0,0,0,.4)',k*16+1,44,14,2); } })));
    W(7,[mkTex((g,w,h)=>{ box(g,'#d6a420',0,0,w,h); g.strokeStyle='#5a4208'; g.lineWidth=3; g.beginPath(); for(let k=0;k<4;k++){ g.moveTo(0,k*16); g.lineTo(w,k*16+16); g.moveTo(w,k*16); g.lineTo(0,k*16+16); } g.stroke(); g.strokeRect(1,1,62,62); grain(g,w,h,300,.08); })]);
    W(8,[mkTex((g,w,h)=>{ box(g,'#6a7076',0,0,w,h); for(let k=0;k<12;k++) box(g,'rgba(0,0,0,.25)',0,k*5,w,1); box(g,'#e0b81c',0,0,w,5); box(g,'#1a1a1a',20,26,24,24); box(g,'#d8d8d0',22,28,20,3); grain(g,w,h,300,.08); })]);
    W(9,[mkTex((g,w,h)=>{ box(g,'#a8864e',0,0,w,h); for(let k=0;k<4;k++){ const v=rnd(-12,12)|0; box(g,'rgb('+(172+v)+','+(140+v)+','+(84+v)+')',2,2+k*15,60,12); } box(g,'#5a3e1c',6,0,6,h); box(g,'#5a3e1c',52,0,6,h); grain(g,w,h,250,.1); })]);
    const cc=(base,tr)=>(g,w,h)=>{ box(g,base,0,0,w,h); grain(g,w,h,800,.12); g.strokeStyle='rgba(0,0,0,.35)'; for(let k=0;k<3;k++){ g.beginPath(); let x=rnd(0,64),y=rnd(0,64); g.moveTo(x,y); for(let j=0;j<4;j++){ x+=rnd(-8,8); y+=rnd(-8,8); g.lineTo(x,y);} g.stroke(); } tr&&tr(g,w,h); };
    T.f[0]=mkTex(cc('#7a7d82')); T.f[1]=mkTex(cc('#7a7d82',(g)=>{ box(g,'#e0b81c',0,30,64,3); })); T.f[2]=mkTex(cc('#7a7d82',(g)=>{ box(g,'#e0b81c',30,0,3,64); }));
    T.f[3]=mkTex(cc('#6a6d72',(g,w,h)=>{ for(let k=0;k<8;k++){ g.fillStyle=k%2?'#e0b81c':'#1a1a1a'; g.beginPath(); g.moveTo(k*10,0); g.lineTo(k*10+8,0); g.lineTo(k*10-8,h); g.lineTo(k*10-16,h); g.fill(); } }));
    T.f[4]=mkTex((g,w,h)=>{ box(g,'#5a5f66',0,0,w,h); g.strokeStyle='rgba(255,255,255,.18)'; g.lineWidth=2; for(let a=0;a<4;a++)for(let b=0;b<4;b++){ g.beginPath(); g.moveTo(a*16+3,b*16+3); g.lineTo(a*16+13,b*16+13); g.stroke(); } grain(g,w,h,300,.08); });
    T.f[5]=mkTex(cc('#6a7480',(g,w,h)=>{ for(let k=0;k<5;k++){ g.fillStyle='rgba(120,160,200,.25)'; g.beginPath(); g.ellipse(rnd(0,w),rnd(0,h),rnd(6,14),rnd(3,6),0,0,7); g.fill(); } }));
    T.f[6]=mkTex(cc('#6a7468',(g,w,h)=>{ box(g,'rgba(255,255,255,.08)',0,0,w,2); box(g,'rgba(255,255,255,.08)',0,32,w,1); }));
    T.f[7]=mkTex(pad('rgba(240,70,70,.9)')); T.f[8]=mkTex(pad('rgba(70,130,245,.9)'));
    T.ceil=mkTex((g,w,h)=>{ box(g,'#4a4e54',0,0,w,h); box(g,'#2a2d32',0,30,w,4); box(g,'#2a2d32',30,0,4,h); box(g,'rgba(255,250,200,.6)',22,22,20,6); grain(g,w,h,200,.08); });
    T.sky=skyTex(['#5a6670','#8e9aa6','#c8d0d8'],'rgba(235,240,245,.6)',null);
  }
  T.skyW=512; T.skyH=128;
  THC[i]=T; return T;
}
let TH=null, HR=196, HG=212, HB=226;
function applyTOD(){ const t=(cfg.type==='br'&&S.set.engine!=='classic')?(cfg.tod|0):0; if(!CUR) return; CUR.tod=t; if(cfg.type!=='br') return; CUR.night=t===2; if(t===1){ HR=236; HG=150; HB=98; } else if(t===2){ HR=11; HG=17; HB=34; } }
function useTheme(i){ TH=buildTheme(i); HR=TH.haze[0]; HG=TH.haze[1]; HB=TH.haze[2]; }
function wallTex(t,mx,my){ if(CUR.texOv){ const o=CUR.texOv.get(my*MW+mx); if(o!==undefined&&TH.signs) return TH.signs[o]; } const a=TH.wall[t]||TH.wall[1]; return a[(mx+my*2+(mx>>1))%a.length]; }

/* ====================== THEMES 4 (Sanctuaire) & 5 (Pagode) ====================== */
function buildThemeNew(i){
  if(THC[i]) return THC[i];
  const T={wall:[],f:[],haze:i===4?[120,150,120]:[200,150,150],light:1,music:{base:i===4?196:262,sc:[0,2,3,7,8],ms:340}};
  const W=(t,a)=>{ T.wall[t]=a; };
  const stone=(base,mossy)=>mkTex((g,w,h)=>{ box(g,base,0,0,w,h); for(let r=0;r<4;r++)for(let c=0;c<3;c++){ const v=rnd(-14,14)|0; g.fillStyle='rgba('+(128+v)+','+(124+v)+','+(112+v)+',.55)'; g.fillRect(c*22+(r%2?-10:0)+1,r*16+1,20,14); }
    if(mossy) for(let k=0;k<90;k++){ g.fillStyle='rgba('+(40+rnd(0,30)|0)+','+(100+rnd(0,70)|0)+',40,.7)'; g.beginPath(); g.arc(rnd(0,w),rnd(h*.4,h),rnd(1,4),0,7); g.fill(); } grain(g,w,h,350,.09); });
  const plank=(c1,c2,tr)=>mkTex((g,w,h)=>{ box(g,c1,0,0,w,h); for(let k=0;k<8;k++){ const v=rnd(-12,12)|0; box(g,c2,k*8+1,0,6,h); g.fillStyle='rgba('+(v>0?255:0)+','+(v>0?255:0)+','+(v>0?255:0)+',.06)'; g.fillRect(k*8,0,8,h); } tr&&tr(g,w,h); grain(g,w,h,200,.08); });
  if(i===4){
    const s1=stone('#8c8878',1), s2=stone('#7d7a6c',0);
    const win=mkTex((g,w,h)=>{ box(g,'#8c8878',0,0,w,h); box(g,'#1a1d18',22,12,20,34); g.fillStyle='#2f5a35'; g.fillRect(22,38,20,8); box(g,'#a8a490',18,9,28,3); grain(g,w,h,300,.08); });
    W(1,[s1,s1,win]); W(2,[s2,s2,win]); W(3,[stone('#a09a86',1),s1]);
    W(4,[plank('#4a3a2a','#6e5238',(g)=>{ box(g,'#222',0,12,64,3); box(g,'#222',0,48,64,3); })]);
    W(5,[mkTex((g,w,h)=>{ box(g,'#3d4a3a',0,0,w,h); for(let k=0;k<5;k++) box(g,'#2a3528',0,k*13,w,2); box(g,'#7a8a70',4,4,56,3); grain(g,w,h,300,.1); })]);
    W(6,[mkTex((g,w,h)=>{ box(g,'#1f4a22',0,0,w,h); for(let k=0;k<320;k++){ const v=rnd(0,1); g.fillStyle='rgba('+(20+v*50|0)+','+(80+v*110|0)+','+(30+v*40|0)+',.85)'; g.beginPath(); g.arc(rnd(0,w),rnd(0,h),rnd(2,5),0,7); g.fill(); } })]);
    W(7,[mkTex((g,w,h)=>{ box(g,'#6a6c60',0,0,w,h); g.fillStyle='#2f6a38'; g.fillRect(0,0,w,14); for(let k=0;k<40;k++){ g.fillStyle='rgba(60,140,70,.7)'; g.fillRect(rnd(0,w),rnd(8,28),2,rnd(2,6)); } grain(g,w,h,300,.1); })]);
    W(8,[mkTex((g,w,h)=>{ box(g,'#2b2f33',0,0,w,h); box(g,'#41e0c8',30,6,4,52); box(g,'#41e0c8',12,26,40,3); box(g,'rgba(65,224,200,.25)',24,0,16,h); grain(g,w,h,200,.08); })]);
    W(9,[plank('#6b4a28','#8a6238',(g)=>{ g.strokeStyle='#3d2a14'; g.lineWidth=4; g.strokeRect(2,2,60,60); })]);
    const fl=(base,tr)=>mkTex((g,w,h)=>{ box(g,base,0,0,w,h); grain(g,w,h,900,.13); tr&&tr(g,w,h); });
    T.f[0]=fl('#7b7766'); T.f[1]=fl('#7b7766',(g)=>box(g,'rgba(0,0,0,.18)',0,31,64,2)); T.f[2]=fl('#7b7766',(g)=>box(g,'rgba(0,0,0,.18)',31,0,2,64));
    T.f[3]=fl('#5f6a58',(g)=>{ for(let k=0;k<4;k++)for(let j=0;j<4;j++) box(g,'rgba(0,0,0,.2)',k*16,j*16,15,1); });
    T.f[4]=fl('#8a7d5a',(g)=>{ for(let k=0;k<160;k++) box(g,'rgba('+(120+rnd(0,50)|0)+',110,80,.6)',rnd(0,64),rnd(0,64),2,2); });
    T.f[5]=fl('#2d5a2e',(g)=>{ for(let k=0;k<260;k++){ g.fillStyle='rgba(70,'+(120+rnd(0,90)|0)+',60,.8)'; g.fillRect(rnd(0,64),rnd(0,64),1,rnd(2,5)); } });
    T.f[6]=fl('#5a4a38',(g)=>{ for(let k=0;k<8;k++) box(g,'rgba(0,0,0,.25)',0,k*8,64,1); });
    T.f[7]=mkTex(pad('rgba(240,70,70,.9)')); T.f[8]=mkTex(pad('rgba(70,130,245,.9)'));
    T.ceil=fl('#3a3f36'); T.sky=skyTex(['#3a6a5a','#7ab08a','#d8e6b0'],'rgba(235,245,225,.5)','rgba(255,240,170,1)');
  } else {
    const red=plank('#8a1f1f','#a82a2a',(g)=>{ box(g,'#1a1010',0,0,64,5); box(g,'#1a1010',0,59,64,5); });
    const shoji=mkTex((g,w,h)=>{ box(g,'#3a2a20',0,0,w,h); box(g,'#f1e6c4',4,4,56,56); g.fillStyle='#3a2a20'; for(let k=1;k<4;k++){ g.fillRect(4+k*14,4,2,56); g.fillRect(4,4+k*14,56,2); } grain(g,w,h,150,.06); });
    const dark=plank('#3c2a22','#523a2e');
    W(1,[dark,dark,shoji]); W(2,[red,red,shoji]); W(3,[shoji,dark]);
    W(4,[plank('#5a3f2a','#7a5636',(g)=>{ box(g,'#d8b048',0,10,64,3); box(g,'#d8b048',0,50,64,3); })]);
    W(5,[mkTex((g,w,h)=>{ box(g,'#d8d2c0',0,0,w,h); g.fillStyle='#3a4a5a'; g.fillRect(0,0,w,14); box(g,'#a08a60',0,14,w,2); grain(g,w,h,250,.08); })]);
    W(6,[mkTex((g,w,h)=>{ box(g,'#24402a',0,0,w,h); for(let k=0;k<300;k++){ g.fillStyle='rgba('+(230+rnd(0,25)|0)+','+(150+rnd(0,60)|0)+','+(170+rnd(0,40)|0)+',.8)'; g.beginPath(); g.arc(rnd(0,w),rnd(0,h),rnd(1,3),0,7); g.fill(); } for(let k=0;k<200;k++){ g.fillStyle='rgba(60,'+(110+rnd(0,70)|0)+',60,.8)'; g.beginPath(); g.arc(rnd(0,w),rnd(0,h),rnd(2,4),0,7); g.fill(); } })]);
    W(7,[stone('#9a9a94',0)]);
    W(8,[mkTex((g,w,h)=>{ box(g,'#241818',0,0,w,h); g.fillStyle='#d83a3a'; g.beginPath(); g.arc(32,32,14,0,7); g.fill(); box(g,'rgba(255,120,100,.3)',20,0,24,h); grain(g,w,h,200,.08); })]);
    W(9,[plank('#6b4a28','#8a6238',(g)=>{ g.strokeStyle='#d8b048'; g.lineWidth=3; g.strokeRect(3,3,58,58); })]);
    const fl=(base,tr)=>mkTex((g,w,h)=>{ box(g,base,0,0,w,h); grain(g,w,h,700,.1); tr&&tr(g,w,h); });
    T.f[0]=fl('#4a4a50',(g)=>{ for(let k=0;k<4;k++)for(let j=0;j<4;j++) box(g,'rgba(0,0,0,.25)',k*16,j*16,15,1); });
    T.f[1]=fl('#4a4a50',(g)=>box(g,'rgba(230,200,120,.5)',0,30,64,3)); T.f[2]=fl('#4a4a50',(g)=>box(g,'rgba(230,200,120,.5)',30,0,3,64));
    T.f[3]=fl('#6a4a30',(g)=>{ for(let k=0;k<8;k++) box(g,'rgba(0,0,0,.25)',k*8,0,1,64); });
    T.f[4]=fl('#a89a82',(g)=>{ for(let k=0;k<5;k++){ g.strokeStyle='rgba(120,110,90,.5)'; g.beginPath(); g.arc(32,32,6+k*6,0,7); g.stroke(); } });
    T.f[5]=fl('#385a34',(g)=>{ for(let k=0;k<200;k++){ g.fillStyle='rgba(80,'+(130+rnd(0,80)|0)+',70,.8)'; g.fillRect(rnd(0,64),rnd(0,64),1,rnd(2,4)); } });
    T.f[6]=fl('#6a4a30',(g)=>{ for(let k=0;k<8;k++) box(g,'rgba(0,0,0,.25)',0,k*8,64,1); });
    T.f[7]=mkTex(pad('rgba(240,70,70,.9)')); T.f[8]=mkTex(pad('rgba(70,130,245,.9)'));
    T.ceil=fl('#2a1c1c',(g)=>{ box(g,'#d8b048',0,30,64,2); box(g,'#d8b048',30,0,2,64); });
    T.sky=skyTex(['#2a2250','#b4507a','#f0a070'],'rgba(255,190,170,.45)','rgba(255,220,150,1)');
  }
  T.skyW=512; T.skyH=128; THC[i]=T; return T;
}

/* ====================== TEXTURES PBR (Poly Haven, CC0) ======================
   Transfert de détail photographique : le relief/grain réel d'une photo de matériau est appliqué aux textures du thème
   (les marquages routiers, fenêtres, couleurs restent) + normal map et roughness map réelles pour le rendu PBR. */
const PBR={ready:false,img:{},luma:{}};
(function(){ if(typeof PBR_DATA==='undefined'||typeof Image==='undefined') return; let left=0;
  for(const k in PBR_DATA){ PBR.img[k]={}; for(const ch of ['d','n','r']){ const s=PBR_DATA[k][ch]; if(!s) continue; left++; const im=new Image(); im.onload=()=>{ PBR.img[k][ch]=im; if(--left===0){ PBR.ready=true; for(const t in THC) delete THC[t]; } }; im.onerror=()=>{ if(--left===0){ PBR.ready=true; for(const t in THC) delete THC[t]; } }; im.src=s; } } })();
function pbrLuma(key){ if(PBR.luma[key]) return PBR.luma[key]; const N=256, c=document.createElement('canvas'); c.width=c.height=N; const g=c.getContext('2d'); g.drawImage(PBR.img[key].d,0,0,N,N); const d=g.getImageData(0,0,N,N).data, L=new Float32Array(N*N); let m=0; for(let i=0;i<N*N;i++){ L[i]=.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2]; m+=L[i]; } m/=N*N; for(let i=0;i<N*N;i++) L[i]/=m; return PBR.luma[key]=L; }
function pbrApply(a,key,k,metal){ if(!PBR.ready||!a||!a.hi||a.pbrDone||!PBR.img[key]||!PBR.img[key].d) return; const N=256, c=document.createElement('canvas'); c.width=c.height=N; const g=c.getContext('2d'); g.drawImage(a.hi,0,0,N,N); const id=g.getImageData(0,0,N,N), d=id.data, L=pbrLuma(key);
  for(let i=0;i<N*N;i++){ if(d[i*4+3]<8) continue; const f=Math.max(.45,Math.min(1.7,1+(L[i]-1)*k)); d[i*4]=Math.min(255,d[i*4]*f); d[i*4+1]=Math.min(255,d[i*4+1]*f); d[i*4+2]=Math.min(255,d[i*4+2]*f); }
  g.putImageData(id,0,0); a.hi=c; a.pbrDone=true; const P=PBR.img[key]; if(P.n) a.pbr={n:P.n,r:P.r||null,m:metal||0}; }
function pbrTheme(T,i){ if(!PBR.ready||T._pbr) return T; T._pbr=true;
  if(i===0){ for(const j of [0,1,2,3]) pbrApply(T.f[j],'asphalt',.9); pbrApply(T.f[4],'cobble',1); pbrApply(T.f[5],'grass',.8); pbrApply(T.f[13],'grass',.8); pbrApply(T.f[11],'sand',.9); pbrApply(T.f[14],'rocks',.9); pbrApply(T.f[10],'sand',.9); pbrApply(T.f[9],'sand',.7); pbrApply(T.f[19],'cobble',.6); pbrApply(T.f[17],'grass',.6);
    for(const w of [1]) for(const a of (T.wall[w]||[])) pbrApply(a,'brick',.8); for(const w of [2,3]) for(const a of (T.wall[w]||[])) pbrApply(a,'plaster',.75); }
  else pbrAuto(T);
  return T; }
/* Classement automatique par couleur moyenne : applique la photo PBR la plus plausible aux thèmes sans table dédiée */
function pbrMean(a){ if(!a||!a.hi) return null; const c=pbrMean.c||(pbrMean.c=document.createElement('canvas')); c.width=c.height=4; const x=c.getContext('2d'); x.clearRect(0,0,4,4); x.drawImage(a.hi,0,0,4,4); const d=x.getImageData(0,0,4,4).data; let r=0,g=0,b=0,n=0; for(let i=0;i<64;i+=4){ if(d[i+3]<40) continue; r+=d[i]; g+=d[i+1]; b+=d[i+2]; n++; } return n?[r/n,g/n,b/n]:null; }
function pbrAuto(T){
  for(const a of (T.f||[])){ const m=pbrMean(a); if(!m||a.pbrDone) continue; const [r,g,b]=m, L=(r+g+b)/3, mx=Math.max(r,g,b), mn=Math.min(r,g,b), sat=(mx-mn)/(mx||1);
    if(sat>.55&&L>120) continue; let k=null,s=.5;
    if(g>r*1.06&&g>b*1.1) k='grass'; else if(r>b*1.35&&L>140&&g>b*1.15) k='sand'; else if(L<90) k='asphalt'; else if(r>g*1.1&&r>b*1.25) k='rocks'; else if(sat<.18&&L>105) k='cobble'; else if(L>=90) k='plate';
    if(k) pbrApply(a,k,s,0); }
  for(const w in (T.wall||{})) for(const a of (T.wall[w]||[])){ const m=pbrMean(a); if(!m||a.pbrDone) continue; const [r,g,b]=m, L=(r+g+b)/3, mx=Math.max(r,g,b), mn=Math.min(r,g,b), sat=(mx-mn)/(mx||1);
    if(sat>.75&&L>170) continue; let k=null,s=.55;
    if(sat>.38) k='iron'; else if(r>g*1.4&&r>b*1.6&&L<140) k='brick'; else if(sat<.2&&L<150) k='plate'; else if(L>=125) k='plaster'; else if(r>b*1.1) k='plaster'; else k='plate';
    if(k) pbrApply(a,k,s,0); }
}
function buildTheme(i){ return pbrTheme(i===6?buildTheme6():i>=4?buildThemeNew(i):buildThemeOld(i),i); }
/* ====================== SOLDATS (SPRITES AVEC VISAGES) ====================== */
const SPW=96, SPH=192, spriteCache={};
function vg(g,x,y,w,h,c1,c2){ const gr=g.createLinearGradient(0,y,0,y+h); gr.addColorStop(0,c1); gr.addColorStop(1,c2); g.fillStyle=gr; g.fillRect(x,y,w,h); }
function ol(g,x,y,w,h){ g.strokeStyle='rgba(0,0,0,.55)'; g.lineWidth=1.2; g.strokeRect(x,y,w,h); }
function shade(hex,f){ const n=parseInt(hex.slice(1),16); return 'rgb('+((n>>16&255)*f|0)+','+((n>>8&255)*f|0)+','+((n&255)*f|0)+')'; }
function drawHead(g,ai){
  const A=AGENTS[ai], acs='rgb('+A.color+')', acd='rgb('+A.color.map(v=>v*.55|0)+')', sk=A.skin;
  g.fillStyle=shade(sk,.8); g.fillRect(28,29,8,9);
  g.fillStyle=shade(sk,.9); g.beginPath(); g.ellipse(23.4,25,1.6,2.6,0,0,7); g.ellipse(40.6,25,1.6,2.6,0,0,7); g.fill();
  const fg=g.createRadialGradient(29.5,21.5,2,32,25,12); fg.addColorStop(0,shade(sk,1.08)); fg.addColorStop(.7,sk); fg.addColorStop(1,shade(sk,.62));
  g.fillStyle=fg; g.beginPath(); g.ellipse(32,24.6,8.2,10.2,0,0,7); g.fill();
  // yeux
  g.fillStyle='#f4f1ea'; g.beginPath(); g.ellipse(28.5,24.6,2.1,1.2,0,0,7); g.ellipse(35.5,24.6,2.1,1.2,0,0,7); g.fill();
  g.fillStyle=ai===0?'#3a78a8':ai===3?'#4a7a3a':ai===5?'#6aa0d8':ai===6?'#d050ff':ai===8?'#5a7a3a':'#2a1a10'; g.beginPath(); g.arc(28.6,24.6,.95,0,7); g.arc(35.4,24.6,.95,0,7); g.fill();
  g.fillStyle='#000'; g.beginPath(); g.arc(28.6,24.6,.45,0,7); g.arc(35.4,24.6,.45,0,7); g.fill();
  g.strokeStyle=shade(sk,.45); g.lineWidth=.9; g.beginPath(); g.moveTo(26,22.6); g.lineTo(30.8,22.2); g.moveTo(33.2,22.2); g.lineTo(38,22.6); g.stroke();
  g.strokeStyle=shade(sk,.55); g.lineWidth=.8; g.beginPath(); g.moveTo(32,25.6); g.lineTo(31.2,28.4); g.lineTo(32.8,28.4); g.stroke();
  g.strokeStyle='#6a2e2a'; g.lineWidth=1.1; g.beginPath(); g.moveTo(29.6,31.4); g.quadraticCurveTo(32,32.4,34.4,31.4); g.stroke();
  const cap=()=>{ g.fillStyle=g.createLinearGradient(0,10,0,24); };
  if(ai===0){ // cheveux courts + visière
    g.fillStyle=A.hair; g.beginPath(); g.ellipse(32,19,9,8.2,0,Math.PI,0); g.fill(); g.fillRect(23,18,3,5); g.fillRect(38,18,3,5);
    g.fillStyle='rgba(120,230,255,.55)'; g.fillRect(24,17.6,16,2.6); g.fillStyle=acs; g.fillRect(24,17,16,.9); g.fillRect(24,20,16,.9);
  } else if(ai===1){ // casque + barbe
    g.fillStyle='rgba(18,12,8,.92)'; g.beginPath(); g.moveTo(24,27); g.quadraticCurveTo(32,40,40,27); g.lineTo(38.6,29); g.quadraticCurveTo(32,33,25.4,29); g.fill();
    g.fillRect(28.5,29.6,7,1.6);
    const hc=g.createLinearGradient(0,9,0,22); hc.addColorStop(0,acs); hc.addColorStop(1,acd); g.fillStyle=hc; g.beginPath(); g.ellipse(32,19.4,10.6,9.4,0,Math.PI,0); g.fill(); g.fillRect(21.4,18.6,21.2,3.4);
    g.fillStyle='rgba(255,255,255,.3)'; g.fillRect(25,11.4,9,1.6); g.strokeStyle='rgba(0,0,0,.4)'; g.beginPath(); g.moveTo(32,10); g.lineTo(32,19); g.stroke();
  } else if(ai===2){ // cheveux noirs + queue + demi-masque
    g.fillStyle=A.hair; g.beginPath(); g.ellipse(32,19,9.2,8.6,0,Math.PI,0); g.fill(); g.fillRect(22.8,18,3,5); g.fillRect(38.2,18,3,5);
    g.beginPath(); g.moveTo(40,16); g.quadraticCurveTo(48,22,45,36); g.lineTo(43,35); g.quadraticCurveTo(45,24,39,19); g.fill();
    g.fillStyle='#241438'; g.beginPath(); g.moveTo(24,27); g.lineTo(40,27); g.quadraticCurveTo(40,37,32,36.4); g.quadraticCurveTo(24,37,24,27); g.fill();
    g.strokeStyle=acs; g.lineWidth=.9; g.stroke();
  } else if(ai===3){ // crête verte + bandeau
    g.fillStyle=A.hair; g.beginPath(); g.moveTo(29.4,19); g.lineTo(30.4,8.4); g.lineTo(33.6,8.4); g.lineTo(34.6,19); g.fill();
    g.fillStyle=shade(A.skin,.85); g.fillRect(23.6,15,5,5);g.fillRect(35.4,15,5,5);
    g.fillStyle=acs; g.fillRect(23.4,19.4,17.2,2.2); g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(23.4,21.2,17.2,.6);
  } else if(ai===5){ // cheveux blancs + chignon
    g.fillStyle=A.hair; g.beginPath(); g.ellipse(32,19,9.4,8.8,0,Math.PI,0); g.fill(); g.fillRect(22.6,18,3.2,9); g.fillRect(38.2,18,3.2,9);
    g.beginPath(); g.arc(25,10.6,4.2,0,7); g.fill(); g.beginPath(); g.arc(25,10.6,2.2,0,7); g.fillStyle='#cdd6e6'; g.fill();
    g.fillStyle='rgba(120,160,220,.8)'; g.fillRect(23,16.8,1.4,5); g.fillStyle=acs; g.fillRect(36.6,12.4,3.6,1.1);
  } else if(ai===6){ // longs cheveux violets
    const hg=g.createLinearGradient(0,10,0,44); hg.addColorStop(0,'#5a2a7a'); hg.addColorStop(1,'#2a1038'); g.fillStyle=hg;
    g.beginPath(); g.ellipse(32,19,9.6,9,0,Math.PI,0); g.fill(); g.beginPath(); g.moveTo(22.2,18); g.lineTo(24.6,19); g.quadraticCurveTo(22.6,32,25.6,44); g.lineTo(21,44); g.quadraticCurveTo(19,30,22.2,18); g.fill();
    g.beginPath(); g.moveTo(41.8,18); g.lineTo(39.6,19); g.quadraticCurveTo(41.6,32,38.6,44); g.lineTo(43,44); g.quadraticCurveTo(45,30,41.8,18); g.fill();
    g.strokeStyle='#e060d0'; g.lineWidth=1.1; g.beginPath(); g.moveTo(26,12); g.quadraticCurveTo(24,24,25.6,40); g.stroke();
    g.fillStyle='#e8c040'; g.beginPath(); g.arc(23.2,29,1.4,0,7); g.arc(40.8,29,1.4,0,7); g.fill();
  } else if(ai===7){ // casquette + casque audio
    g.fillStyle=acs; g.beginPath(); g.ellipse(32,18.6,10,8.2,0,Math.PI,0); g.fill(); g.fillRect(21.8,18,20.4,2.6); g.fillStyle='#fff3d0'; g.fillRect(28,12,8,2.2);
    g.fillStyle='#e8a030'; g.fillRect(18.5,17.6,5,3); g.fillStyle='#16181d'; g.strokeStyle='#16181d'; g.lineWidth=2; g.beginPath(); g.arc(32,24,11,Math.PI*1.02,Math.PI*1.98); g.stroke();
    g.beginPath(); g.ellipse(22.2,25.4,3.2,4.4,0,0,7); g.ellipse(41.8,25.4,3.2,4.4,0,0,7); g.fill(); g.fillStyle=acs; g.beginPath(); g.ellipse(22.2,25.4,1.5,2.4,0,0,7); g.ellipse(41.8,25.4,1.5,2.4,0,0,7); g.fill();
  } else if(ai===8){ // cheveux châtains + grosse barbe
    g.fillStyle=A.hair; g.beginPath(); g.ellipse(32,19,9.2,8.4,0,Math.PI,0); g.fill(); g.fillRect(22.8,17.5,3,6); g.fillRect(38.2,17.5,3,6); g.beginPath(); g.moveTo(28,11); g.quadraticCurveTo(34,7,40,12); g.lineTo(38,15); g.fill();
    g.fillStyle=shade('#8a4a22',.9); g.beginPath(); g.moveTo(24,26); g.quadraticCurveTo(32,44,40,26); g.lineTo(38,29); g.quadraticCurveTo(32,31,26,29); g.fill(); g.fillRect(28.4,29.8,7.2,1.8);
    g.strokeStyle='#6a4a30'; g.lineWidth=1; g.beginPath(); g.moveTo(26,21.8); g.lineTo(30.6,22); g.moveTo(33.4,22); g.lineTo(38,21.8); g.stroke();
  } else if(ai===9){ // casque robotique à visière lumineuse
    const hg=g.createLinearGradient(20,10,44,40); hg.addColorStop(0,'#3a4258'); hg.addColorStop(1,'#14171f'); g.fillStyle=hg; g.beginPath(); g.ellipse(32,24,10.8,13,0,0,7); g.fill();
    g.strokeStyle='rgba(255,255,255,.25)'; g.lineWidth=1; g.stroke(); g.fillStyle='#0a0c12'; g.beginPath(); g.moveTo(23.4,19); g.lineTo(40.6,19); g.lineTo(38.6,31); g.lineTo(25.4,31); g.closePath(); g.fill();
    const vg=g.createLinearGradient(0,19,0,31); vg.addColorStop(0,'#5aa0ff'); vg.addColorStop(1,'#a060ff'); g.fillStyle=vg; g.beginPath(); g.moveTo(32,21); g.lineTo(37.4,29); g.lineTo(26.6,29); g.closePath(); g.fill();
    g.fillStyle='#0a0c12'; g.beginPath(); g.moveTo(32,24.2); g.lineTo(34.6,28.2); g.lineTo(29.4,28.2); g.closePath(); g.fill(); g.fillStyle=acs; g.fillRect(30.6,10.4,2.8,4); return;
  } else { // cheveux bouclés + bonnet médic
    g.fillStyle=A.hair; for(let k=0;k<9;k++){ g.beginPath(); g.arc(24.4+k*1.9,17.4-Math.sin(k/8*Math.PI)*5,2.6,0,7); g.fill(); }
    const hc=g.createLinearGradient(0,9,0,21); hc.addColorStop(0,acs); hc.addColorStop(1,acd); g.fillStyle=hc; g.beginPath(); g.ellipse(32,18.4,9.6,8,0,Math.PI,0); g.fill(); g.fillRect(22.4,17.6,19.2,2.6);
    g.fillStyle='#fff'; g.fillRect(30.8,11,2.4,6.4); g.fillRect(28.8,13,6.4,2.4);
  }
  g.strokeStyle='rgba(0,0,0,.5)'; g.lineWidth=1; g.beginPath(); g.ellipse(32,24.6,8.2,10.2,0,.2,Math.PI-.2); g.stroke();
}
function makeSprite(ci,ai,type,frame,skin,sc){
  sc=sc||1.5; const c=document.createElement('canvas'); c.width=64*sc; c.height=128*sc; const g=c.getContext('2d'); g.scale(sc,sc);
  const A=AGENTS[ai]; let tc=PAL[ci%8].slice(); if(skin==='as_shadow') tc=tc.map(v=>v*.5+14|0); else if(skin==='as_frost') tc=tc.map(v=>v*.45+135|0); else if(skin==='as_divin') tc=[250,205,60];
  const tcs='rgb('+tc+')', tcd='rgb('+tc.map(v=>v*.5|0)+')', acs=skin==='as_divin'?'#fff4b0':skin==='as_frost'?'#bfe8ff':skin==='as_shadow'?'#b070ff':'rgb('+A.color+')';
  const leg=(x,dy,dx)=>{ const y1=119+dy; vg(g,x+dx,72,12,y1-72,'#3a4152','#1c1f28'); ol(g,x+dx,72,12,y1-72); box(g,'rgba(0,0,0,.35)',x+dx+5,76,1,y1-84);
    g.fillStyle='#15120f'; g.fillRect(x+dx-1,y1-3,14,9); box(g,'rgba(255,255,255,.12)',x+dx,y1-3,12,2); box(g,'#2a2f3a',x+dx,100+dy*.5,12,5); };
  leg(20,frame===1?-6:0,frame===1?-1:0); leg(33,frame===2?-6:0,frame===2?1:0);
  vg(g,10,38,9,34,'#323848','#1c1f28'); ol(g,10,38,9,34); vg(g,45,38,9,34,'#323848','#1c1f28'); ol(g,45,38,9,34);
  vg(g,17,36,30,38,'#434b5e','#262a36'); ol(g,17,36,30,38);
  vg(g,20,39,24,30,tcs,tcd); ol(g,20,39,24,30); box(g,'rgba(0,0,0,.3)',31,39,2,30); box(g,'rgba(0,0,0,.35)',22,56,8,8); box(g,'rgba(0,0,0,.35)',34,56,8,8); box(g,'rgba(255,255,255,.2)',21,40,22,2);
  box(g,'#14161c',17,70,30,4); box(g,'#8a8a8a',30,70,4,4); box(g,acs,10,46,9,5); box(g,acs,45,46,9,5);
  drawHead(g,ai);
  const gun=(x,y,w,h,cl)=>{ g.fillStyle=cl||'#14161b'; g.fillRect(x,y,w,h); box(g,'rgba(255,255,255,.15)',x,y,w,1); };
  if(type==='fist'){ g.fillStyle=A.skin; g.beginPath(); g.arc(28,60,5.2,0,7); g.arc(39,60,5.2,0,7); g.fill(); g.strokeStyle='rgba(0,0,0,.5)'; g.lineWidth=1; g.stroke(); }
  else if(type==='pistol'){ gun(26,56,13,6); gun(33,60,4,9); } else if(type==='smg'){ gun(16,55,34,7); gun(34,60,5,10); gun(14,56,6,4,'#222'); }
  else if(type==='shotgun'){ gun(10,55,44,6,'#1b1d22'); gun(22,58,16,4,'#5a3a1c'); gun(42,60,5,9,'#3a2a14'); }
  else if(type==='sniper'||type==='dmr'){ gun(6,55,54,5); gun(26,50,16,5,'#0e0f13'); gun(40,59,5,10); gun(8,57,12,6,'#3a3a3a'); }
  else { gun(10,55,44,7); gun(36,60,5,10); gun(42,52,10,3,'#333'); }
  if(type!=='fist'){ g.fillStyle='#16181d'; g.beginPath(); g.arc(27,60,4.6,0,7); g.fill(); g.beginPath(); g.arc(40,60,4.6,0,7); g.fill(); }
  return c;
}
function spriteFor(e){
  const type=curW(e).type, ph=Math.floor(e.walkPh)%4, sp=Math.hypot(e.vx,e.vy), fr=sp<.3?0:(ph===0?1:ph===2?2:0), key=e.ci+'_'+e.ai+'_'+type+'_'+fr+'_'+e.skin;
  return spriteCache[key]||(spriteCache[key]=makeSprite(e.ci,e.ai,type,fr,e.skin));
}

/* ====================== RENDU 3D ====================== */
function initGfx(){ img=b.createImageData(RW,RH); px=new Uint32Array(img.data.buffer); }
const CLP={};
function projClassic(x,y,z){ if(!CLP.inv) return {ok:false,x:LW/2,y:LH/2}; const sx=x-CLP.vx, sy=y-CLP.vy, ty=CLP.inv*(-CLP.pY*sx+CLP.pX*sy), tx=CLP.inv*(CLP.dY*sx-CLP.dX*sy); if(ty<.2) return {ok:false,x:LW/2,y:LH/2}; const bx=RW/2*(1+tx/ty), by=CLP.hz+(CLP.ez-z)*CLP.scaleV/ty, r=CLP.rect||[0,0,LW,LH]; return {ok:true,x:r[0]+bx/RW*r[2],y:r[1]+by/RH*r[3]}; }
function render3D(v){
  const T=TH, dX=Math.cos(v.a), dY=Math.sin(v.a), pl=Math.tan(S.set.fov*Math.PI/360)/zoomCur, pX=-dY*pl, pY=dX*pl, scaleV=(RW/2)/pl;
  const bob=Math.sin(v.walkPh*2)*1.6*(v===me?bobAmt:Math.min(1,Math.hypot(v.vx,v.vy)/WALK)), ez=.5+(v.z||0)-(v.crouch||0)*.08, hz=Math.round(RH/2+bob+(v.crouch||0)*6+Math.max(-.6,Math.min(.6,v.pitch||0))*scaleV);
  const indoor=floorT[Math.floor(v.y)*MW+Math.floor(v.x)]===6, LM=T.light;
  for(let x=0;x<RW;x++){ const cx=2*x/RW-1, ang=Math.atan2(dY+pY*cx,dX+pX*cx); skyU[x]=(((ang/(Math.PI*2))%1+1)%1*T.skyW)|0; }
  const rx0=dX-pX, ry0=dY-pY, rx1=dX+pX, ry1=dY+pY;
  for(let y=0;y<RH;y++){
    const p=y-hz, row=y*RW;
    if(p===0){ const c=0xff000000|(HB<<16)|(HG<<8)|HR; for(let x=0;x<RW;x++) px[row+x]=c; continue; }
    const rd=(p>0?ez:1-ez)*scaleV/Math.abs(p), fog=Math.min(.78,Math.max(0,(rd-5)/28)), lm=(1-fog)*(1-Math.min(.35,rd/60))*LM, fr=HR*fog, fgc=HG*fog, fb=HB*fog;
    let fx=v.x+rd*rx0, fy=v.y+rd*ry0; const sx=rd*(rx1-rx0)/RW, sy=rd*(ry1-ry0)/RW;
    if(p>0){
      for(let x=0;x<RW;x++){ const ix=Math.floor(fx), iy=Math.floor(fy); let ft=0,tx=0,ty=0;
        if(ix>=0&&iy>=0&&ix<MW&&iy<MH){ ft=floorT[iy*MW+ix]; tx=((fx-ix)*64)|0; ty=((fy-iy)*64)|0; }
        const t=T.f[ft][(ty<<6)+tx];
        px[row+x]=0xff000000|((((t>>16)&255)*lm+fb)<<16)|((((t>>8)&255)*lm+fgc)<<8)|(((t&255)*lm+fr)|0); fx+=sx; fy+=sy; }
    } else {
      const sv=Math.max(0,Math.min(T.skyH-1,((-p)/(RH/2))*(T.skyH*.9)))|0;
      for(let x=0;x<RW;x++){ const ix=Math.floor(fx), iy=Math.floor(fy);
        if(indoor&&ix>=0&&iy>=0&&ix<MW&&iy<MH&&floorT[iy*MW+ix]===6){ const t=T.ceil[((((fy-iy)*64)|0)<<6)+(((fx-ix)*64)|0)];
          px[row+x]=0xff000000|((((t>>16)&255)*lm*.85)<<16)|((((t>>8)&255)*lm*.85)<<8)|((t&255)*lm*.85); }
        else px[row+x]=T.sky[(T.skyH-1-sv)*T.skyW+skyU[x]]|0xff000000;
        fx+=sx; fy+=sy; }
    }
  }
  for(let x=0;x<RW;x++){
    const cx=2*x/RW-1, rdx=dX+pX*cx, rdy=dY+pY*cx; cast(v.x,v.y,rdx,rdy);
    const d=Math.max(.05,R.d); zbuf[x]=d; const lh=scaleV/d, top=hz-(1-ez)*lh, ys=Math.max(0,Math.floor(top)), ye=Math.min(RH-1,Math.floor(top+lh));
    const tex=wallTex(R.cell,R.mx,R.my); let tx=(R.wx*64)|0; if(R.side===0&&rdx>0) tx=63-tx; if(R.side===1&&rdy<0) tx=63-tx;
    const sun=R.side===0?(rdx>0?.92:.72):(rdy>0?.8:1), fog=Math.min(.78,Math.max(0,(d-5)/28)), lm=sun*(1-fog)*(1-Math.min(.3,d/70))*LM, fr=HR*fog, fgc=HG*fog, fb=HB*fog, step=64/lh; let tp=(ys-top)*step;
    const il=1/lh; for(let y=ys;y<=ye;y++){ const t=tex[((tp&63)<<6)+tx]; tp+=step; const f=(y-top)*il, ao=lm*(f>.84?1-(f-.84)*1.3:f<.08?.9+f*1.2:1); px[y*RW+x]=0xff000000|((((t>>16)&255)*ao+fb)<<16)|((((t>>8)&255)*ao+fgc)<<8)|(((t&255)*ao+fr)|0); }
  }
  b.putImageData(img,0,0);
  const inv=1/(pX*dY-dX*pY), list=[]; CLP.inv=inv; CLP.vx=v.x; CLP.vy=v.y; CLP.pX=pX; CLP.pY=pY; CLP.dX=dX; CLP.dY=dY; CLP.hz=hz; CLP.ez=ez; CLP.scaleV=scaleV;
  for(const e of ents){ if(!e.alive||e===v||e.hid) continue; const sx=e.x-v.x, sy=e.y-v.y, ty=inv*(-pY*sx+pX*sy); if(ty<.2) continue; list.push({e,ty,tx:inv*(dY*sx-dX*sy)}); }
  for(const c of CHESTS){ const sx=c.x-v.x, sy=c.y-v.y, ty=inv*(-pY*sx+pX*sy); if(ty<.2||ty>22) continue; list.push({chest:c,ty,tx:inv*(dY*sx-dX*sy)}); }
  list.sort((a,c)=>c.ty-a.ty); b.imageSmoothingEnabled=true;
  for(const s of list){
    if(s.chest){ drawChest3D(s,hz,ez,scaleV); continue; }
    const e=s.e, ty=s.ty, scx=RW/2*(1+s.tx/ty), hh=scaleV/ty*.62, bottom=hz+(ez-e.z)*scaleV/ty, top=bottom-hh, w=hh*.5, x0=Math.floor(scx-w/2), x1=Math.ceil(scx+w/2), spr=spriteFor(e);
    const ci=Math.min(RW-1,Math.max(0,Math.floor(scx)));
    if(ty<zbuf[ci]){ b.fillStyle='rgba(0,0,0,.35)'; b.beginPath(); b.ellipse(scx,bottom-1,w*.42,Math.max(1,w*.09),0,0,7); b.fill(); }
    let c=Math.max(0,x0);
    while(c<Math.min(RW,x1)){ if(ty>=zbuf[c]){ c++; continue; } let c2=c; while(c2<Math.min(RW,x1)&&ty<zbuf[c2]) c2++;
      const u0=(c-x0)/(x1-x0)*SPW, u1=(c2-x0)/(x1-x0)*SPW; b.drawImage(spr,u0,0,Math.max(.5,u1-u0),SPH,c,top,c2-c,hh); c=c2; }
    if(e.flash>0&&ty<zbuf[ci]){ b.fillStyle='rgba(255,230,140,.9)'; b.beginPath(); b.arc(scx-w*.02,top+hh*.46,Math.max(1.5,w*.12),0,7); b.fill(); }
    if(e.team!==v.team){ if(e.hitShow>0){ b.fillStyle='rgba(0,0,0,.6)'; b.fillRect(scx-w*.4,top-5,w*.8,3); b.fillStyle='#ff5252'; b.fillRect(scx-w*.4,top-5,w*.8*(e.hp/e.maxhp),3); } }
    else { b.fillStyle=e.hex; b.beginPath(); b.moveTo(scx,top-2); b.lineTo(scx-4,top-9); b.lineTo(scx+4,top-9); b.closePath(); b.fill(); }
  }
  if(me.radarT>0&&me.alive){
    for(const s of list){ if(!s.e||s.e.team===me.team) continue; const scx=RW/2*(1+s.tx/s.ty), hh=scaleV/s.ty*.62, bottom=hz+(ez-s.e.z)*scaleV/s.ty; b.strokeStyle='#ffe14a'; b.lineWidth=1.5; b.strokeRect(scx-hh*.22,bottom-hh,hh*.44,hh); }
    for(const e of ents){ if(e.team===me.team||!e.alive) continue; const sx=e.x-v.x, sy=e.y-v.y, ty=inv*(-pY*sx+pX*sy), tx=inv*(dY*sx-dX*sy); if(ty<.2){ const ex=tx>0?RW-8:8; b.fillStyle='#ffe14a'; b.fillRect(ex-3,RH/2-8,6,16); } }
  }
}

function drawChest3D(s,hz,ez,scaleV){
  const c=s.chest, ty=s.ty, scx=RW/2*(1+s.tx/ty), sz=scaleV/ty*.3, bottom=hz+ez*scaleV/ty, w=sz*1.5, ci=Math.min(RW-1,Math.max(0,Math.floor(scx)));
  if(scx+w<0||scx-w>RW||ty>=zbuf[ci]) return;
  const col=c.type==='heal'?['#2f9a5a','#58e08a']:c.type==='power'?['#3a6fd0','#7ab4ff']:['#b8860b','#ffd24a'];
  b.save(); b.beginPath(); b.rect(Math.max(0,scx-w),0,Math.min(RW,scx+w)-Math.max(0,scx-w),RH); b.clip();
  b.fillStyle='rgba(0,0,0,.35)'; b.beginPath(); b.ellipse(scx,bottom,w*.6,sz*.12,0,0,7); b.fill();
  if(c.open){ b.fillStyle='#3a2a1a'; b.fillRect(scx-w*.5,bottom-sz*.5,w,sz*.5); b.fillStyle='#1a120a'; b.fillRect(scx-w*.4,bottom-sz*.5,w*.8,sz*.12); b.restore(); return; }
  b.fillStyle=col[0]; b.fillRect(scx-w*.5,bottom-sz*.62,w,sz*.62); b.fillStyle=col[1]; b.fillRect(scx-w*.5,bottom-sz*.8,w,sz*.2); b.fillStyle='#14161c'; b.fillRect(scx-w*.07,bottom-sz*.62,w*.14,sz*.3);
  const gl=.35+.25*Math.sin(gT*4+c.x); b.fillStyle='rgba('+(c.type==='heal'?'88,224,138':c.type==='power'?'122,180,255':'255,210,74')+','+gl+')'; b.beginPath(); b.ellipse(scx,bottom-sz*.4,w*.9,sz*.9,0,0,7); b.fill();
  b.restore();
}

/* ====================== ARMES A LA PREMIERE PERSONNE ====================== */
const VM={rifle:{L:360,bw:118,tw:34,c1:'#17191f',c2:'#3a3f4c',scope:0,pump:0},smg:{L:290,bw:110,tw:40,c1:'#1a1c22',c2:'#454a58',scope:0,pump:0},
 shotgun:{L:380,bw:122,tw:46,c1:'#16171c',c2:'#383c47',scope:0,pump:1},dmr:{L:410,bw:108,tw:30,c1:'#1b1d23',c2:'#434856',scope:1,pump:0},
 sniper:{L:440,bw:108,tw:26,c1:'#14161b',c2:'#383c48',scope:2,pump:0},pistol:{L:200,bw:86,tw:42,c1:'#1c1e24',c2:'#555b6a',scope:0,pump:0}};
function skinOf(){ const it=SHOP.find(x=>x.id===S.eq.wskin); return it&&it.c1?it:null; }
function gloveOf(){ const it=SHOP.find(x=>x.id===S.eq.glove); return it&&it.c?it.c:null; }
function drawFists(e){
  const w=curW(e), k=e.cd>0?Math.min(1,e.cd/w.rate):0, pun=Math.sin(k*Math.PI), side=Math.floor(gT*3.3+e.kills)%2, gl=gloveOf()||'#c89a72', sk=e.agent.skin;
  ctx.save(); for(let h=0;h<2;h++){ const act=(h===side)?pun:0, x=LW*(h?.62:.38)+Math.sin(e.walkPh*1.1+h*3)*8*bobAmt+(h?-1:1)*act*-60, y=LH-90-act*210+Math.abs(Math.cos(e.walkPh))*8*bobAmt+(e.equipT>0?e.equipT/.45*200:0), s=1+act*.5;
    ctx.fillStyle='#2b3140'; ctx.fillRect(x-34*s,y+30,68*s,230); ctx.fillStyle=gl.length===7?gl:sk; const g2=ctx.createRadialGradient(x-8,y-6,6,x,y,52*s); g2.addColorStop(0,gl); g2.addColorStop(1,'#1a1410'); ctx.fillStyle=g2; ctx.beginPath(); ctx.ellipse(x,y,48*s,42*s,0,0,7); ctx.fill(); ctx.strokeStyle='#000'; ctx.lineWidth=3; ctx.stroke(); }
  ctx.restore();
}
function drawViewmodel(e){
  const w=curW(e); if(w.type==='fist'){ drawFists(e); return; } const d=VM[w.type], ads=e.ads; if(ads&&w.scope) return;
  const mv=bobAmt, rl=e.reloadT>0?Math.sin(Math.min(1,1-e.reloadT/w.reload)*Math.PI):0, eq=e.equipT>0?e.equipT/.45:0, sprint=e.sprint?1:0, sk=skinOf(), gl=gloveOf();
  const bx=(ads?LW*.5:LW*.72)+Math.sin(e.walkPh)*9*mv+swayX*(ads?.3:1)+sprint*40;
  const by=LH+30+Math.abs(Math.cos(e.walkPh))*9*mv+rl*190+eq*230+e.kick*24+(ads?-30:0)+sprint*70;
  ctx.save(); ctx.translate(bx,by); ctx.rotate((ads?0:-.16)-sprint*.5+rl*.25); const sc=ads?.9:1; ctx.scale(sc,sc);
  const L=d.L, bw=d.bw, tw=d.tw, c1=sk?sk.c1:d.c1, c2=sk?sk.c2:d.c2, ac=e.rar[e.cur]>0?RAR[e.rar[e.cur]].c:(sk?sk.ac:'rgb('+e.agent.color+')');
  const sl=ctx.createLinearGradient(-90,0,90,0); sl.addColorStop(0,'#232836'); sl.addColorStop(.5,'#3a4152'); sl.addColorStop(1,'#232836');
  ctx.fillStyle=sl; ctx.beginPath(); ctx.moveTo(-70,40); ctx.lineTo(-30,-60); ctx.lineTo(40,-60); ctx.lineTo(95,40); ctx.closePath(); ctx.fill();
  const gb=ctx.createLinearGradient(-bw/2,0,bw/2,0); gb.addColorStop(0,c1); gb.addColorStop(.5,c2); gb.addColorStop(1,c1);
  ctx.fillStyle=gb; ctx.beginPath(); ctx.moveTo(-bw/2,-20); ctx.lineTo(bw/2,-20); ctx.lineTo(tw/2,-L); ctx.lineTo(-tw/2,-L); ctx.closePath(); ctx.fill(); ctx.strokeStyle='rgba(0,0,0,.7)'; ctx.lineWidth=3; ctx.stroke();
  ctx.fillStyle='rgba(255,255,255,.14)'; ctx.beginPath(); ctx.moveTo(-6,-20); ctx.lineTo(6,-20); ctx.lineTo(3,-L); ctx.lineTo(-3,-L); ctx.closePath(); ctx.fill();
  ctx.fillStyle=ac; ctx.fillRect(-bw*.3,-L*.45,bw*.6*(tw/bw+.35),5);
  ctx.fillStyle='#08090b'; ctx.fillRect(-tw*.28,-L-14,tw*.56,16); ctx.fillStyle='#d8d8d8'; ctx.fillRect(-2,-L-26,4,14);
  if(w.type==='rifle'||w.type==='smg'){ ctx.fillStyle='#0d0f13'; ctx.beginPath(); ctx.moveTo(-bw*.05,-28); ctx.lineTo(bw*.17,-28); ctx.quadraticCurveTo(bw*.26,10,bw*.12,46); ctx.lineTo(-bw*.02,40); ctx.quadraticCurveTo(bw*.04,6,-bw*.05,-28); ctx.fill(); ctx.strokeStyle='#000'; ctx.lineWidth=2; ctx.stroke(); }
  ctx.fillStyle='#0b0c10'; ctx.fillRect(-bw*.26,-52,bw*.18,12); ctx.fillRect(bw*.08,-52,bw*.18,12);
  if(d.pump){ const pg=ctx.createLinearGradient(-60,0,60,0); pg.addColorStop(0,'#2a1c0e'); pg.addColorStop(.5,'#6b4824'); pg.addColorStop(1,'#2a1c0e'); ctx.fillStyle=pg; ctx.fillRect(-tw*.9,-L*.62,tw*1.8,62); ctx.strokeStyle='#000'; ctx.lineWidth=2; ctx.strokeRect(-tw*.9,-L*.62,tw*1.8,62); }
  if(d.scope){ const r=d.scope===2?34:22, sg=ctx.createLinearGradient(-r,0,r,0); sg.addColorStop(0,'#0c0d10'); sg.addColorStop(.5,'#3e434f'); sg.addColorStop(1,'#0c0d10');
    ctx.fillStyle=sg; ctx.fillRect(-r,-L*.62,r*2,L*.4); ctx.fillStyle='#10131a'; ctx.beginPath(); ctx.ellipse(0,-L*.62,r,r*.45,0,0,7); ctx.fill(); ctx.fillStyle='rgba(120,190,255,.5)'; ctx.beginPath(); ctx.ellipse(0,-L*.62,r*.7,r*.3,0,0,7); ctx.fill(); ctx.fillStyle='#16181d'; ctx.fillRect(-6,-L*.22,12,20); }
  const gg=ctx.createRadialGradient(-6,-4,4,0,0,40); gg.addColorStop(0,gl||'#3a3f4b'); gg.addColorStop(1,gl?'#000':'#14161b'); ctx.fillStyle=gg;
  ctx.beginPath(); ctx.ellipse(bw*.18,-12,38,34,0,0,7); ctx.fill(); ctx.strokeStyle='#000'; ctx.lineWidth=2; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(-tw*.55-8,-L*(d.pump?.75:.45),30,30,0,0,7); ctx.fill(); ctx.stroke();
  if(e.flash>0){ ctx.fillStyle='rgba(255,240,170,.95)'; ctx.beginPath(); for(let i=0;i<14;i++){ const r=i%2?14:46, a=i*Math.PI/7; ctx.lineTo(Math.cos(a)*r,-L-26+Math.sin(a)*r); } ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
function drawScope(){
  const cx=LW/2, cy=LH/2, R=Math.min(LH*.46,330); ctx.save();
  ctx.fillStyle='#000'; ctx.beginPath(); ctx.rect(0,0,LW,LH); ctx.arc(cx,cy,R,0,Math.PI*2,true); ctx.fill('evenodd');
  const vg=ctx.createRadialGradient(cx,cy,R*.72,cx,cy,R); vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(0,0,0,.55)'); ctx.fillStyle=vg; ctx.beginPath(); ctx.arc(cx,cy,R,0,6.3); ctx.fill();
  ctx.strokeStyle='#15171c'; ctx.lineWidth=10; ctx.beginPath(); ctx.arc(cx,cy,R+3,0,6.3); ctx.stroke(); ctx.strokeStyle='rgba(120,130,150,.5)'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(cx,cy,R-3,0,6.3); ctx.stroke();
  ctx.strokeStyle='rgba(0,0,0,.92)'; ctx.lineWidth=1.6; ctx.beginPath(); ctx.moveTo(cx-R,cy); ctx.lineTo(cx-26,cy); ctx.moveTo(cx+26,cy); ctx.lineTo(cx+R,cy); ctx.moveTo(cx,cy-R); ctx.lineTo(cx,cy-26); ctx.moveTo(cx,cy+26); ctx.lineTo(cx,cy+R); ctx.stroke();
  ctx.lineWidth=6; ctx.beginPath(); ctx.moveTo(cx-R,cy); ctx.lineTo(cx-R*.55,cy); ctx.moveTo(cx+R*.55,cy); ctx.lineTo(cx+R,cy); ctx.moveTo(cx,cy-R); ctx.lineTo(cx,cy-R*.55); ctx.moveTo(cx,cy+R*.55); ctx.lineTo(cx,cy+R); ctx.stroke();
  ctx.fillStyle='rgba(0,0,0,.9)'; for(let k=1;k<=4;k++){ for(const s of [-1,1]){ ctx.beginPath(); ctx.arc(cx+s*k*26,cy,1.8,0,6.3); ctx.fill(); ctx.beginPath(); ctx.arc(cx,cy+s*k*26,1.8,0,6.3); ctx.fill(); } }
  ctx.fillStyle='#ff3030'; ctx.beginPath(); ctx.arc(cx,cy,2.4,0,6.3); ctx.fill(); ctx.restore();
}

/* ====================== HUD ====================== */
function txt(s,x,y,size,color,align,weight){ ctx.font=(weight||'700')+' '+size+'px system-ui,Segoe UI,Arial,sans-serif'; ctx.fillStyle=color||'#fff'; ctx.textAlign=align||'left'; ctx.textBaseline='alphabetic'; ctx.fillText(s,x,y); }
function stxt(s,x,y,size,color,align,weight){ ctx.save(); ctx.shadowColor='rgba(0,0,0,.85)'; ctx.shadowBlur=8; txt(s,x,y,size,color,align,weight); ctx.restore(); }
function mapImage(cs){
  const key=CUR.name+MW+'x'+MH+cs; if(mmCache&&mmKey===key) return mmCache;
  const c=document.createElement('canvas'); c.width=MW*cs; c.height=MH*cs; const g=c.getContext('2d');
  const wc=['','#7a4a40','#6f6f6c','#8f866f','#6b4a2a','#4a5a78','#2f5a2a','#8a8a80','#5a7a8a','#7a5a34','#5a8aa8','#7a9a4a','#2a5a3a','#8a8780','#e6e6ea'];
  const FC={0:'#2c2f36',1:'#2c2f36',2:'#2c2f36',3:'#8a8a8a',4:'#8d8a82',5:'#2c5230',6:'#4a3f33',9:'#7d5d3b',10:'#d2c28e',12:'#d6dee8',13:'#3f6e3b',14:'#6e6d68',16:'#2f78b4',17:'#9a9648',18:'#7a5a34',19:'#6f7176'};
  const brm=!!(CUR.br&&CUR.sea);
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){ const c1=map[y][x]; if(brm&&CUR.sea[y*MW+x]){ g.fillStyle='#17405f'; g.fillRect(x*cs,y*cs,cs,cs); continue; }
    if(brm){ const f=floorT[y*MW+x]; if(c1){ g.fillStyle=FC[f]||'#3f6e3b'; g.fillRect(x*cs,y*cs,cs,cs); g.fillStyle=(c1===6||c1===12)?'#1f4a24':c1===13?'#9a968c':c1===9?'#8a5a2a':c1===5?'#b04a3a':c1===14?'#f1f1f4':(wc[c1]||'#888'); if(c1>=4||c1===6){ const q=Math.max(1,cs-1); g.fillRect(x*cs+((cs-q)>>1),y*cs+((cs-q)>>1),q,q); } else g.fillRect(x*cs,y*cs,cs,cs); } else { g.fillStyle=FC[f]||'#3f6e3b'; g.fillRect(x*cs,y*cs,cs,cs); } continue; }
    if(c1) g.fillStyle=CUR.theme===6?(c1===9||c1===5?'#8a6a3a':'#6b7384'):wc[c1]; else { const f=floorT[y*MW+x]; g.fillStyle=CUR.theme===6?(f===9?'#6a4a22':f===10?'#1f5a6a':f===3?'#4a3a22':f===7?'#5a3a1c':f===8?'#1c4a5a':'#151922'):f<=3?'#262930':f===5?'#24402a':f===6?'#46403a':'#3a3c40'; } g.fillRect(x*cs,y*cs,cs,cs); }
  mmCache=c; mmKey=key; return c;
}
/* ---- Spike : ennemis repérés (minimap) — marqueur rouge, mémoire de la dernière position ~3 s (S.set.spotT) ---- */
let SPOT={}; const spotT=()=>{ const v=+(S.set&&S.set.spotT); return v>0?Math.min(10,v):3; };
function updateSpots(now){
  if(state==='freeze'||state==='menu') SPOT={};
  const net=!!(NET.on&&NET.spike), mates=net?null:ents.filter(e=>e.team===me.team&&e.alive);
  for(const en of ents){ if(en.team===me.team) continue; if(!en.alive){ delete SPOT[en.id]; continue; }
    let seen=false;
    if(net) seen=!en.hid;
    else for(const m of mates){ const dx=en.x-m.x, dy=en.y-m.y, d=Math.hypot(dx,dy); if(d>46) continue; if(d>2.2){ let da=Math.atan2(dy,dx)-m.a; da=Math.atan2(Math.sin(da),Math.cos(da)); if(Math.abs(da)>1.15) continue; } if(los(m,en)){ seen=true; break; } }
    if(seen) SPOT[en.id]={x:en.x,y:en.y,t:now}; }
  for(const id in SPOT) if(!ents.some(e=>e.id==id&&e.alive)) delete SPOT[id]; }
function drawMinimap(){
  const cs=MODE.br?3:4, ox=16, oy=16, PH=(typeof IS_TOUCH!=='undefined'&&IS_TOUCH&&LH<=600&&!MOB); if(PH){ ctx.save(); ctx.scale(.6,.6); drawMinimap2(cs,ox,oy); ctx.restore(); } else if(MOB){ const k=Math.min(1,(LW*.43)/(MW*cs+16)); ctx.save(); ctx.translate(0,112); ctx.scale(k,k); drawMinimap2(cs,ox,oy); ctx.restore(); } else if(MODE.br){ ctx.save(); ctx.scale(.84,.84); drawMinimap2(cs,ox,oy); ctx.restore(); } else drawMinimap2(cs,ox,oy);
}
function drawMinimap2(cs,ox,oy){
  const im=mapImage(cs); ctx.fillStyle='rgba(8,10,16,.72)'; ctx.fillRect(ox-4,oy-4,MW*cs+8,MH*cs+8); ctx.drawImage(im,ox,oy);
  if(storm){ ctx.save(); ctx.beginPath(); ctx.rect(ox,oy,MW*cs,MH*cs); ctx.clip(); ctx.fillStyle='rgba(140,70,255,.35)'; ctx.beginPath(); ctx.rect(ox,oy,MW*cs,MH*cs); ctx.arc(ox+storm.cx*cs,oy+storm.cy*cs,Math.max(1,storm.r)*cs,0,7,true); ctx.fill('evenodd'); ctx.strokeStyle='#fff'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.arc(ox+storm.cx*cs,oy+storm.cy*cs,Math.max(1,storm.r)*cs,0,7); ctx.stroke(); ctx.restore(); }
  if(CUR.sites){ for(const s of CUR.sites){ ctx.fillStyle=s.n==='A'?'rgba(255,138,31,.9)':'rgba(53,216,255,.9)'; ctx.beginPath(); ctx.arc(ox+s.x*cs,oy+s.y*cs,8,0,7); ctx.fill(); txt(s.n,ox+s.x*cs,oy+s.y*cs+5,14,'#06080c','center','800'); }
    ctx.fillStyle='#ff9a5a'; txt('ATT',ox+6*cs,oy+22*cs,9,'#ff9a5a','center','800'); txt('DÉF',ox+58*cs,oy+21*cs,9,'#5ab8ff','center','800'); }
  if(CUR&&CUR.houses) for(const H of CUR.houses){ if(!H.tall) continue; ctx.fillStyle='#fff'; ctx.fillRect(ox+(H.x+H.w/2)*cs-3,oy+(H.y+H.h/2)*cs-3,6,6); ctx.fillStyle='#ff8a2a'; ctx.fillRect(ox+(H.x+H.w/2)*cs-2,oy+(H.y+H.h/2)*cs-2,4,4); }
  for(const c of CHESTS){ if(c.open) continue; ctx.fillStyle=c.type==='heal'?'#58e08a':c.type==='power'?'#7ab4ff':'#ffd24a'; ctx.fillRect(ox+c.x*cs-1.5,oy+c.y*cs-1.5,3,3); }
  const v=me.alive?me:viewer(), mates=MODE.br?(BRSZ>1?ents.filter(e=>e.team===v.team&&e.alive):[v]):ents.filter(e=>e.team===me.team&&e.alive);
  if(MODE.spike){ const now=performance.now(); updateSpots(now); for(const en of ents){ if(en.team===me.team||!en.alive) continue; const rd=me.radarT>0&&me.alive; if(rd&&!en.hid){ ctx.fillStyle='#ffe14a'; ctx.beginPath(); ctx.arc(ox+en.x*cs,oy+en.y*cs,3,0,7); ctx.fill(); continue; }
      const sp=SPOT[en.id]; if(!sp) continue; const T=spotT(), age=(now-sp.t)/1000; if(age>=T) continue; const live=age<.25, a=live?1:Math.min(1,(T-age)/Math.min(1,T)); ctx.globalAlpha=a; ctx.fillStyle='#ff3030'; ctx.beginPath(); ctx.arc(ox+sp.x*cs,oy+sp.y*cs,live?3.4:2.8,0,7); ctx.fill(); ctx.strokeStyle='#fff'; ctx.lineWidth=1; ctx.stroke(); if(live){ ctx.strokeStyle='rgba(255,60,60,.7)'; ctx.beginPath(); ctx.arc(ox+sp.x*cs,oy+sp.y*cs,6+Math.sin(now/120)*1.5,0,7); ctx.stroke(); } ctx.globalAlpha=1; } }
  else if(!MODE.br) for(const en of ents){ if(en.team===me.team||!en.alive) continue; let sp=me.radarT>0&&me.alive; if(!sp) for(const m of mates){ if(Math.hypot(en.x-m.x,en.y-m.y)<14&&los(m,en)){sp=true;break;} }
    if(sp){ ctx.fillStyle=en.hex; ctx.beginPath(); ctx.arc(ox+en.x*cs,oy+en.y*cs,2.6,0,7); ctx.fill(); } }
  for(const m of mates){ ctx.fillStyle=m===me?'#fff':m.hex; ctx.beginPath(); ctx.arc(ox+m.x*cs,oy+m.y*cs,m===me?3:2.4,0,7); ctx.fill();
    if(m===v){ ctx.strokeStyle='#fff'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.moveTo(ox+m.x*cs,oy+m.y*cs); ctx.lineTo(ox+(m.x+Math.cos(m.a)*2)*cs,oy+(m.y+Math.sin(m.a)*2)*cs); ctx.stroke(); } }
}
function drawDrop(){
  ctx.fillStyle='#0a0d14'; ctx.fillRect(0,0,LW,LH); const cs=Math.min(LW/MW,(LH-110)/MH), ox=(LW-MW*cs)/2, oy=90; ctx.imageSmoothingEnabled=false;
  const im=mapImage(Math.max(3,Math.floor(cs))); ctx.drawImage(im,ox,oy,MW*cs,MH*cs);
  for(const c of CHESTS){ ctx.fillStyle=c.type==='heal'?'#58e08a':c.type==='power'?'#7ab4ff':'#ffd24a'; ctx.fillRect(ox+c.x*cs-2,oy+c.y*cs-2,4,4); }
  const px_=ox+dropC.x*cs, py_=oy+dropC.y*cs; ctx.strokeStyle='#ffd24a'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(px_,py_,14+Math.sin(performance.now()/180)*3,0,7); ctx.moveTo(px_-24,py_); ctx.lineTo(px_+24,py_); ctx.moveTo(px_,py_-24); ctx.lineTo(px_,py_+24); ctx.stroke();
  stxt('CHOISIS TON POINT DE LARGAGE',LW/2,44,40,'#fff','center','800'); stxt('Stick gauche / souris / flèches : déplacer · ✕ / Entrée / clic : sauter ici · '+Math.ceil(dropC.t)+' s',LW/2,74,18,'#9aa3c4','center','600');
  stxt('Pas d\'arme au départ : cherche les coffres (jaune = butin, bleu = armes rares, vert = soins)',LW/2,LH-14,17,'#c3c9e2','center','600');
}
function e_rc(e,s,sel){ const r=e.rar[s]; return r>0?RAR[r].c:(sel?'#fff':'#8a93b3'); }
function drawZone(v){
  if(!storm||!me.alive) return; const now=performance.now(), cx=LW/2, dx=storm.cx-me.x, dy=storm.cy-me.y, dist=Math.hypot(dx,dy), out=dist>storm.r, ph=Math.max(0,storm.ph);
  /* alerte avant le rétrécissement */
  if(storm.mode==='wait'&&storm.t<=10&&storm.ph<4&&state==='live'){ const p=.6+.4*Math.sin(now/120); ctx.fillStyle='rgba(255,138,42,'+(.25+.2*p)+')'; ctx.fillRect(cx-230,70,460,38); stxt('⚠ LA ZONE SE REFERME DANS '+Math.max(0,Math.ceil(storm.t))+' s',cx,97,22,'#ffd9a8','center','800'); }
  else if(storm.mode==='shrink'){ ctx.fillStyle='rgba(120,60,200,.35)'; ctx.fillRect(cx-170,70,340,30); stxt('LA ZONE SE REFERME',cx,92,17,'#e4d4ff','center','800'); const k=1-Math.max(0,storm.t)/storm.dur; ctx.fillStyle='rgba(255,255,255,.25)'; ctx.fillRect(cx-160,95,320,3); ctx.fillStyle='#c8a8ff'; ctx.fillRect(cx-160,95,320*k,3); }
  /* hors zone : vignette rouge + dégâts par seconde */
  if(out){ const p=.55+.45*Math.sin(now/150), gr=ctx.createRadialGradient(LW/2,LH/2,LH*.3,LW/2,LH/2,LH*.95); gr.addColorStop(0,'rgba(120,0,200,0)'); gr.addColorStop(1,'rgba(150,20,220,'+(.35+.25*p)+')'); ctx.fillStyle=gr; ctx.fillRect(0,0,LW,LH);
    ctx.fillStyle='rgba(60,10,90,.8)'; ctx.fillRect(cx-170,LH/2-150,340,44); stxt('HORS DE LA ZONE',cx,LH/2-128,20,'#f1d6ff','center','800'); stxt('−'+STORM_D[ph]+' PV / seconde',cx,LH/2-110,14,'#ffb4b4','center','700'); }
  /* flèche vers la zone sûre */
  if(state==='live'){ const th=Math.atan2(dy,dx)-me.a, ax=cx, ay=MOB?LH-470:LH-150, c=out?'#d6a8ff':'rgba(214,184,255,.6)'; ctx.save(); ctx.translate(ax,ay); ctx.rotate(th+Math.PI/2); ctx.fillStyle=c; ctx.beginPath(); ctx.moveTo(0,-15); ctx.lineTo(11,10); ctx.lineTo(0,5); ctx.lineTo(-11,10); ctx.closePath(); ctx.fill(); ctx.restore(); stxt(Math.max(0,Math.round(dist-storm.r))+' m',ax,ay+32,13,c,'center','700'); }
}
function drawXhair(){
    const w=curW(me), xc=XH[(SHOP.find(x=>x.id===S.eq.xhair)||{k:'cyan'}).k]||XH.cyan;
    if(!me.ads){ const sp=5+(me.ads?0:w.hip*220)+me.bloom*300+Math.hypot(me.vx,me.vy)*3;
      ctx.strokeStyle=hitT>0?(hitHead?'#ff4040':'#fff'):xc; ctx.lineWidth=2.5; ctx.beginPath();
      ctx.moveTo(LW/2-sp-11,LH/2);ctx.lineTo(LW/2-sp,LH/2); ctx.moveTo(LW/2+sp,LH/2);ctx.lineTo(LW/2+sp+11,LH/2); ctx.moveTo(LW/2,LH/2-sp-11);ctx.lineTo(LW/2,LH/2-sp); ctx.moveTo(LW/2,LH/2+sp);ctx.lineTo(LW/2,LH/2+sp+11); ctx.stroke();
      ctx.fillStyle='#fff'; ctx.fillRect(LW/2-1.5,LH/2-1.5,3,3); }
    if(hitT>0){ ctx.strokeStyle=hitHead?'#ff3b3b':'#fff'; ctx.lineWidth=3; const q=hitT/.18, r1=10+(1-q)*6, r2=r1+10; ctx.beginPath(); [[1,1],[-1,1],[1,-1],[-1,-1]].forEach(([a,c])=>{ ctx.moveTo(LW/2+a*r1,LH/2+c*r1); ctx.lineTo(LW/2+a*r2,LH/2+c*r2); }); ctx.stroke(); }
}
function popPos(p,now){
  let x=LW/2+30+p.jx, y=LH/2-30;
  if(p.e){ const g3=(typeof G3!=='undefined'&&G3.active&&G3.active()&&G3.proj), z=(p.e.z||0)+(g3?.82:.72)*(p.e.bscale||1); const r=g3?G3.proj(p.e.x,p.e.y,z):projClassic(p.e.x,p.e.y,z); if(r.ok){ x=r.x+p.jx; y=r.y-16; } }
  const a=Math.min(1,(now-p.t0)/900), rise=1-Math.pow(1-a,3); y-=rise*46*(MOB?.8:1);
  const m=MOB?44:70; x=Math.max(m,Math.min(LW-m,x)); y=Math.max(MOB?96:88,Math.min(LH-(MOB?360:190),y));
  const mm=MOB?[230,330]:[380,250]; if(x<mm[0]&&y<mm[1]) y=mm[1];
  return [x,y];
}
function drawCombatFeedback(){
  const now=performance.now();
  for(let i=dmgPops.length-1;i>=0;i--){ if(now-dmgPops[i].t>1000) dmgPops.splice(i,1); }
  for(const p of dmgPops){
    const age=(now-p.t)/1000, al=age<.55?1:Math.max(0,1-(age-.55)/.45), pun=1+.55*Math.max(0,1-(now-p.t)/140), [x,y]=popPos(p,now);
    ctx.save(); ctx.globalAlpha=al; ctx.translate(x,y); ctx.scale(pun,pun);
    const hd=p.h, sz=hd?42:30; stxt(String(Math.round(p.d)),0,0,sz,hd?'#ff4a3a':'#ffffff','center','800');
    if(hd) stxt('TÊTE',0,-sz+2,11,'#ffb0a0','center','800');
    ctx.restore();
  }
  const kb=killB; if(kb){ const T=2.1, a=(now-kb.t)/1000; if(a>=T){ killB=null; return; }
    const inT=Math.min(1,a/.18), outT=a>T-.35?(a-(T-.35))/.35:0, e1=1-Math.pow(1-inT,3), al=Math.min(1,inT*1.4)*(1-outT);
    const cx=LW/2, cy=LH/2+(MOB?58:112)-outT*14, hw=(MOB?(kb.h?200:165):(kb.h?190:160))*e1;
    ctx.save(); ctx.globalAlpha=al; ctx.translate(cx,cy); ctx.scale(1+.18*(1-e1),1+.18*(1-e1));
    ctx.fillStyle='rgba(8,10,16,.78)'; ctx.fillRect(-hw,-26,hw*2,56);
    ctx.fillStyle=kb.h?'#ff4a3a':'#ffd24a'; ctx.fillRect(-hw,-26,4,56); ctx.fillRect(hw-4,-26,4,56);
    if(e1>.55){ stxt(kb.h?'ÉLIMINATION · TIR À LA TÊTE':'ÉLIMINATION',0,-4,kb.h?15:17,kb.h?'#ff9a8a':'#ffd24a','center','800'); stxt(kb.n+(kb.w?'  ·  '+kb.w:''),0,18,15,'#fff','center','700'); }
    if(kb.s>1){ const lb=kb.s===2?'DOUBLE':kb.s===3?'TRIPLE':'SÉRIE ×'+kb.s; stxt(lb,0,-36,13,'#ff8a3a','center','800'); }
    ctx.restore(); }
}

function drawSquad(v){
  if(!MODE.br||BRSZ<2||!ents.length) return;
  const tm=ents.filter(e=>e.team===me.team&&!e.boss).sort((a,b)=>a.slot-b.slot), x0=MOB?8:16, w=MOB?132:178, rh=MOB?30:40, y0=MOB?LH-640:268;
  stxt('ÉQUIPE · '+tm.filter(e=>e.alive).length+'/'+tm.length,x0,y0-6,MOB?10:12,'#9fb4e0','left','800');
  tm.forEach((e,i)=>{ const y=y0+i*(rh+3); ctx.fillStyle=e.alive?'rgba(8,10,16,.66)':'rgba(40,10,10,.55)'; ctx.fillRect(x0,y,w,rh);
    ctx.fillStyle=e.hex; ctx.fillRect(x0,y,3,rh);
    stxt((e===me?'TOI':e.name),x0+9,y+(MOB?12:15),MOB?10:13,e.alive?'#fff':'#8a8f9c','left','700');
    if(e.alive){ const bw=w-14, bx=x0+9, by=y+rh-(MOB?10:13); ctx.fillStyle='rgba(255,255,255,.14)'; ctx.fillRect(bx,by,bw,MOB?5:7); const f=Math.max(0,e.hp)/(e.maxhp||100); ctx.fillStyle=f>.5?'#5aff8a':f>.25?'#ffc84a':'#ff5a5a'; ctx.fillRect(bx,by,bw*f,MOB?5:7);
      if(e!==me){ const d=Math.round(Math.hypot(e.x-v.x,e.y-v.y)); stxt(d+' m'+(e.hp<40?' · BLESSÉ':''),x0+w-4,y+(MOB?12:15),MOB?9:11,e.hp<40?'#ffb04a':'#9fb4e0','right','600'); } }
    else stxt('ÉLIMINÉ',x0+w-4,y+(MOB?12:15),MOB?9:11,'#ff7a7a','right','700'); });
  const g3=(typeof G3!=='undefined'&&G3.active&&G3.active()&&G3.proj);
  for(const e of tm){ if(e===v||!e.alive) continue; const r=g3?G3.proj(e.x,e.y,(e.z||0)+1.25):projClassic(e.x,e.y,(e.z||0)+1.0); if(!r.ok) continue;
    const d=Math.hypot(e.x-v.x,e.y-v.y), sc=Math.max(.7,Math.min(1.1,14/(d+6))); ctx.fillStyle='#5aff8a'; ctx.beginPath(); ctx.moveTo(r.x,r.y); ctx.lineTo(r.x-6*sc,r.y-10*sc); ctx.lineTo(r.x+6*sc,r.y-10*sc); ctx.closePath(); ctx.fill();
    stxt(e.name,r.x,r.y-14*sc,Math.round((MOB?10:12)*sc+1),'#b8ffcc','center','700'); }
}

function drawNadeHUD(v){
  const cl=!(typeof G3!=='undefined'&&G3.active&&G3.active());
  if(cl&&(SMOKES.length||NADES.length)){ for(const sm of SMOKES){ const m=smokeAt(sm), c=projClassic(sm.x,sm.y,(sm.z||0)+1.1); if(!c.ok||m.r<.2) continue; const e2=projClassic(sm.x+Math.cos(v.a+1.5708)*m.r,sm.y+Math.sin(v.a+1.5708)*m.r,(sm.z||0)+1.1); const r=Math.max(10,Math.abs((e2.ok?e2.x:c.x+80)-c.x))*1.2, gr=ctx.createRadialGradient(c.x,c.y,0,c.x,c.y,r); gr.addColorStop(0,'rgba(200,205,212,'+(.95*m.fade)+')'); gr.addColorStop(.6,'rgba(190,195,204,'+(.7*m.fade)+')'); gr.addColorStop(1,'rgba(190,195,204,0)'); ctx.fillStyle=gr; ctx.beginPath(); ctx.arc(c.x,c.y,r,0,7); ctx.fill(); }
    for(const n of NADES){ const c=projClassic(n.x,n.y,n.z); if(c.ok){ ctx.fillStyle=n.k==='frag'?'#4a5a36':'#aab3c0'; ctx.beginPath(); ctx.arc(c.x,c.y,5,0,7); ctx.fill(); } } }
  if(nadeFlash>0){ ctx.fillStyle='rgba(255,250,235,'+Math.min(.95,nadeFlash)+')'; ctx.fillRect(0,0,LW,LH); }
  if(disorT>0){ const a=Math.min(1,disorT)*(.5+.15*Math.sin(gT*9)), gr=ctx.createRadialGradient(LW/2,LH/2,LH*.18,LW/2,LH/2,LH*.75); gr.addColorStop(0,'rgba(30,20,20,0)'); gr.addColorStop(1,'rgba(30,20,20,'+a+')'); ctx.fillStyle=gr; ctx.fillRect(0,0,LW,LH); }
  if(S.set.hud===0||!me.alive||!MODE.br) return;
  drawInvHUD();
}
const INV_SLOTS=[['band','3','Bandage','+25 PV · 1 s','#58e08a'],['kit','4','Kit de soins','+75 PV · 2 s','#58e08a'],['frag','5','Grenade','explosive','#ffb04a'],['smoke','6','Fumigène','écran de fumée','#cfd6e6']];
function invCount(k){ return k==='band'?(me.hb||0):k==='kit'?(me.hk||0):(nades(me)[k]||0); }
function drawInvIcon(k,x,y,s,c){ ctx.save(); ctx.translate(x,y);
  if(k==='band'){ ctx.fillStyle='#e9e2d0'; ctx.beginPath(); ctx.arc(0,0,s*.5,0,7); ctx.fill(); ctx.fillStyle='#bfb8a4'; ctx.beginPath(); ctx.arc(0,0,s*.22,0,7); ctx.fill(); ctx.fillStyle='#d94a4a'; ctx.fillRect(-s*.5,-s*.08,s,s*.16); }
  else if(k==='kit'){ ctx.fillStyle='#f2f4f2'; ctx.fillRect(-s*.55,-s*.42,s*1.1,s*.84); ctx.fillStyle='#d83a3a'; ctx.fillRect(-s*.1,-s*.3,s*.2,s*.6); ctx.fillRect(-s*.3,-s*.1,s*.6,s*.2); }
  else if(k==='frag'){ ctx.fillStyle='#55683d'; ctx.beginPath(); ctx.arc(0,s*.08,s*.42,0,7); ctx.fill(); ctx.fillStyle='#2e3a22'; ctx.fillRect(-s*.1,-s*.46,s*.2,s*.18); ctx.strokeStyle='#c9c9c9'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(s*.18,-s*.42,s*.12,0,7); ctx.stroke(); }
  else { ctx.fillStyle='#aab3c0'; ctx.fillRect(-s*.3,-s*.4,s*.6,s*.85); ctx.fillStyle='#6c7686'; ctx.fillRect(-s*.3,-s*.4,s*.6,s*.16); ctx.fillStyle='#e8ecf4'; ctx.fillRect(-s*.14,-s*.12,s*.28,s*.28); }
  ctx.restore(); }
function drawInvHUD(){
  if(!MODE.br||S.set.hud===0||!me.alive) return;
  const touch=(typeof IS_TOUCH!=='undefined'&&IS_TOUCH); if(touch) return;   /* sur téléphone : boutons tactiles dédiés (DOM) */
  const w=76,h=54,gp=6, x0=Math.round(LW/2-(w*4+gp*3)/2), y0=LH-h-18;
  for(let i=0;i<4;i++){ const s=INV_SLOTS[i], n=invCount(s[0]), sel=CONS.sel===s[0], x=x0+i*(w+gp);
    ctx.fillStyle=sel?'rgba(26,34,58,.92)':'rgba(8,10,16,.66)'; ctx.fillRect(x,y0,w,h); ctx.fillStyle=n>0?s[4]:'#3a4052'; ctx.fillRect(x,y0+h-3,w,3);
    if(sel){ ctx.strokeStyle='#ffd24a'; ctx.lineWidth=2.5; ctx.strokeRect(x+1,y0+1,w-2,h-2); }
    ctx.globalAlpha=n>0?1:.35; drawInvIcon(s[0],x+24,y0+h/2-2,22); ctx.globalAlpha=1;
    stxt(s[1],x+7,y0+14,11,sel?'#ffd24a':'#9aa3c4','left','800'); stxt('×'+n,x+w-8,y0+h-10,20,n>0?'#fff':'#5f6a80','right','800'); }
  const k=CONS.sel; if(k){ const s=INV_SLOTS.find(a=>a[0]===k); stxt(s[2]+' sélectionné — '+s[3]+'  ·  clic / '+s[1]+' : '+((k==='band'||k==='kit')?'utiliser':'lancer')+'  ·  1 / 2 : armes',LW/2,y0-8,13,'#fff','center','700'); }
  else if(nades(me).frag+nades(me).smoke+(me.hb||0)+(me.hk||0)>0) stxt('3 bandage · 4 kit · 5 grenade · 6 fumigène   (H : soin auto)',LW/2,y0-8,11,'#9fb4e0','center','600');
}
let lootShow={o:null,t0:0};
function drawPickupPanel(){
  if(!me.alive||state!=='live') return;
  const o=nearChest||nearLoot; if(!o){ lootShow.o=null; return; }
  const now=performance.now(); if(lootShow.o!==o){ lootShow.o=o; lootShow.t0=now; }
  const age=(now-lootShow.t0)/1000, chest=!!nearChest; if(!chest&&age>6.5) return;
  const a=chest?1:(age<5?1:Math.max(0,1-(age-5)/1.5)); if(a<=0) return;
  const touch=(typeof IS_TOUCH!=='undefined'&&IS_TOUCH), w=MOB?206:264, h=chest?50:60, x=Math.round(LW/2-w/2), y=MOB?LH-Math.round(398*LH/844)-h:(touch?LH-96-h:LH-150-h);
  let col,title,sub;
  if(chest){ col=o.type==='heal'?'#58e08a':o.type==='power'?'#7ab4ff':'#ffd24a'; title=o.type==='heal'?'Coffre de soins':o.type==='power'?'Coffre rare':'Coffre'; sub='Maintiens '+(touch?'F':'F / ▢')+' pour ouvrir'; }
  else { const wp=WEAPONS[o.wi]; col=RAR[o.r].c; title=wp.name; sub=RAR[o.r].n+' · '+wp.dmg+' dég. · '+wp.mag+' balles'; }
  ctx.save(); ctx.globalAlpha=a; ctx.fillStyle='rgba(8,10,16,.8)'; ctx.fillRect(x,y,w,h); ctx.fillStyle=col; ctx.fillRect(x,y,4,h);
  stxt(title,x+14,y+(chest?20:21),MOB?14:16,col,'left','800'); stxt(sub,x+14,y+(chest?38:39),MOB?11:12,'#dfe6f5','left','600');
  if(!chest){ ctx.fillStyle='rgba(255,255,255,.14)'; ctx.fillRect(x+w-44,y+h/2-14,32,28); stxt(touch?'F':'F',x+w-28,y+h/2+5,15,'#fff','center','800'); stxt('Ramasser',x+14,y+h-7,MOB?9:10,'#9fb4e0','left','700'); }
  else { ctx.fillStyle='rgba(255,255,255,.16)'; ctx.fillRect(x+14,y+h-8,w-28,4); ctx.fillStyle='#ffd24a'; ctx.fillRect(x+14,y+h-8,(w-28)*Math.min(1,me.openT/.7),4); }
  ctx.restore();
}
function drawBRTop(v){
  if(typeof G3!=='undefined'&&G3.tod===2) stxt('🔦 Lampe '+(G3.flashOn?'ALLUMÉE':'éteinte')+' · '+(((S.set.keys&&S.set.keys.flash)||'KeyT').replace('Key','')),LW/2,MOB?84:80,MOB?11:13,G3.flashOn?'#ffe9a0':'#7f8aa8','center','700');
  const cx=LW/2, al=BRG.guest?BRG.alive:ents.filter(e=>e.alive&&!e.boss).length; ctx.fillStyle='rgba(8,10,16,.72)'; ctx.fillRect(cx-190,0,380,60); drawBossBar(v);
  stxt('👥 '+al,cx-110,40,32,'#fff','center','800'); stxt('⚔ '+me.kills,cx+10,40,32,'#ffd24a','center','800');
  const st=storm?(storm.mode==='wait'?'Zone dans '+Math.max(0,Math.ceil(storm.t))+' s':'Zone se ferme '+Math.max(0,Math.ceil(storm.t))+' s'):'';
  stxt(st,cx+110,38,15,'#d6b8ff','center','700'); stxt((BRSZ>1?['','DUO','TRIO','ESCOUADE'][BRSZ-1]+' · '+brTeamsLeft()+' éq. · ':'')+'BATTLE ROYALE · IA '+DIFFS[gd].name,cx,56,11,'#9aa3c4','center','600');
}
function drawHUD(v){
  if(S.set.hud===0&&me.alive&&state!=='matchEnd'){ drawXhair(); drawCombatFeedback(); return; }
  const cx=LW/2, PH0=(typeof IS_TOUCH!=='undefined'&&IS_TOUCH&&LH<=600&&LW>=900); if(PH0){ ctx.save(); ctx.translate(cx,0); ctx.scale(.78,.78); ctx.translate(-cx,0); } if(MODE.br){ drawBRTop(v); drawZone(v); drawSquad(v); } else if(MODE.dm||MODE.train){ drawDMTop(v); } else { ctx.fillStyle='rgba(8,10,16,.72)'; ctx.fillRect(cx-210,0,420,64); ctx.fillStyle=TEAMS[0].hex; ctx.fillRect(cx-210,0,6,64); ctx.fillStyle=TEAMS[1].hex; ctx.fillRect(cx+204,0,6,64);
  stxt(String(score[0]),cx-130,42,38,TEAMS[0].hex,'center','800'); stxt(String(score[1]),cx+130,42,38,TEAMS[1].hex,'center','800');
  const tm=Math.max(0,Math.ceil(MODE.spike&&SPK.planted?SPK.t:roundT)); stxt(Math.floor(tm/60)+':'+String(tm%60).padStart(2,'0'),cx,36,26,roundT<10?'#ff7070':'#fff','center','700');
  stxt((MODE.spike?role(me.team)+' · ':'')+'MANCHE '+round+' · 1er à '+need+(NET.on?' · EN LIGNE':' · IA '+DIFFS[gd].name),cx,56,11,'#9aa3c4','center','600');
  for(let t=0;t<2;t++) ents.filter(e=>e.team===t).forEach((e,i)=>{ ctx.fillStyle=e.alive?e.hex:'#2a2f40'; ctx.fillRect(t===0?cx-190+i*14:cx+110+i*14,50,10,8); }); }
  if(PH0) ctx.restore();
  if(S.set.minimap) drawMinimap();
  drawModeExtras(v);
  { const cl=callAt(v); if(cl) stxt('📍 '+cl,16,(MODE.br?MH*3:MH*4)+46,18,'#ffd24a','left','800'); }
  ctx.save(); if(MOB){ ctx.translate(LW,0); ctx.scale(.82,.82); ctx.translate(-LW,150); }
  feed.forEach((f,i)=>{ const y=34+i*30, t=(f.head?' ◎ ':' ▸ '); ctx.font='700 17px system-ui,Segoe UI,Arial';
    const wB=ctx.measureText(f.b).width, wM=ctx.measureText(t).width, wA=ctx.measureText(f.a).width; ctx.fillStyle='rgba(8,10,16,.6)'; ctx.fillRect(LW-24-wA-wM-wB-14,y-18,wA+wM+wB+20,26);
    txt(f.b,LW-30,y,17,f.bh,'right','700'); txt(t,LW-30-wB,y,17,f.head?'#ffd24a':'#ddd','right','700'); txt(f.a,LW-30-wB-wM,y,17,f.ah,'right','700'); }); ctx.restore();
  if(me.alive&&state!=='matchEnd'){
    drawXhair();
    drawCombatFeedback();
    const TCH=(typeof IS_TOUCH!=='undefined'&&IS_TOUCH)&&!MOB, PH=TCH&&LH<=600; ctx.save(); if(PH){ ctx.translate(232,LH-6); ctx.scale(.6,.6); ctx.translate(-24,-(LH-24)); } else if(TCH) ctx.translate(200,0); if(MOB){ ctx.translate(8,LH-352); ctx.scale(.78,.78); ctx.translate(-24,-LH); }
    const ag=me.agent; ctx.fillStyle='rgba(8,10,16,.7)'; ctx.fillRect(24,LH-96,300,72);
    stxt(String(Math.ceil(me.hp)),40,LH-42,46,me.hp<35?'#ff6060':'#fff','left','800'); ctx.fillStyle='#2a2f40'; ctx.fillRect(130,LH-62,180,10); ctx.fillStyle=me.shieldT>0?'#ffb04a':'#58e08a'; ctx.fillRect(130,LH-62,180*me.hp/me.maxhp,10); ctx.fillStyle='#2a2f40'; ctx.fillRect(130,LH-48,180,6); ctx.fillStyle='#5ab4ff'; ctx.fillRect(130,LH-48,180*me.armor/75,6);
    txt(ag.name+(me.shieldT>0?' · BOUCLIER':'')+(me.boostT>0?' · ADRÉNALINE':'')+(me.sprint?' · COURSE':'')+(me.crouch>.5?' · ACCROUPI':''),130,LH-72,14,'rgb('+ag.color+')','left','700');
    ctx.restore();
    ctx.save(); if(PH){ ctx.translate(LW-86,0); ctx.scale(.66,.66); ctx.translate(-(LW-24),0); } else if(MOB){ ctx.translate(LW-8,0); ctx.scale(.78,.78); ctx.translate(-(LW-24),0); } else if(TCH){ ctx.translate(LW-24,0); ctx.scale(.84,.84); ctx.translate(-(LW-24),0); }
    for(let s=0;s<2;s++){ if(PH&&me.cur!==s) continue; const ww=WEAPONS[me.weapons[s]], sel=me.cur===s, y0=(PH?10:MOB?100:TCH?80:LH-164)+(PH?0:s*62);
      ctx.fillStyle=sel?'rgba(20,26,44,.88)':'rgba(8,10,16,.55)'; ctx.fillRect(LW-344,y0,320,56); if(sel){ ctx.fillStyle='#ffd24a'; ctx.fillRect(LW-344,y0,4,56); }
      txt((s+1)+'  '+ww.name,LW-330,y0+22,14,e_rc(me,s,sel),'left','700');
      if(sel&&me.reloadT>0){ txt('RECHARGEMENT',LW-40,y0+46,18,'#ffd24a','right','800'); ctx.fillStyle='#2a2f40'; ctx.fillRect(LW-330,y0+38,170,6); ctx.fillStyle='#ffd24a'; ctx.fillRect(LW-330,y0+38,170*(1-me.reloadT/ww.reload),6); }
      else if(ww.type!=='fist'){ stxt(String(me.ammos[s]),LW-92,y0+48,34,sel&&me.ammos[s]<=Math.ceil(ww.mag*.25)?'#ff6060':(sel?'#fff':'#8a93b3'),'right','800'); txt('/ '+ww.mag,LW-86,y0+48,16,'#8a93b3','left','700'); } }
    ctx.restore();
    if(me.alive&&me.healT>0){ const k=1-me.healT/(me.healDur||1); ctx.fillStyle='rgba(8,10,16,.75)'; ctx.fillRect(LW/2-110,LH/2+70,220,34); ctx.fillStyle='#2a2f40'; ctx.fillRect(LW/2-96,LH/2+88,192,8); ctx.fillStyle='#58e08a'; ctx.fillRect(LW-LW/2-96,LH/2+88,192*k,8); stxt(HEALS[me.healK].n+'…',LW/2,LH/2+84,15,'#e8fff0','center','700'); }
    ctx.save(); if(PH){ ctx.translate(232,LH-6); ctx.scale(.6,.6); ctx.translate(-24,-(LH-24)); } else if(TCH) ctx.translate(200,0); if(MOB){ ctx.translate(8,LH-352); ctx.scale(.78,.78); ctx.translate(-24,-LH); }
    const rdy=me.abCd<=0; ctx.fillStyle='rgba(8,10,16,.7)'; ctx.fillRect(24,LH-150,300,44); txt('L1  '+ag.ab.name.toUpperCase(),40,LH-120,18,rdy?'#ffe14a':'#7f88aa','left','800');
    ctx.fillStyle='#2a2f40'; ctx.fillRect(190,LH-130,120,8); ctx.fillStyle=rdy?'#ffe14a':'#6a7396'; ctx.fillRect(190,LH-130,120*(rdy?1:1-me.abCd/ag.ab.cd),8); ctx.restore();
  }
  if(!me.alive&&state!=='matchEnd'){ stxt('ÉLIMINÉ'+(MODE.br&&brPlace?' — #'+brPlace:(MODE.br&&BRSZ>1?' — équipe encore en vie':'')),LW/2,LH-86,30,'#ffb4b4','center','800'); stxt('👁 '+v.name+'   ·   ◀ ▶ / L1 R1 / clic : changer de joueur'+(MODE.br?'   ·   ✕ / Entrée : quitter':''),LW/2,LH-52,20,'#fff','center','700'); }
  if(storm&&me.alive){ const outside=Math.hypot(me.x-storm.cx,me.y-storm.cy)>storm.r; if(outside){ const g=ctx.createRadialGradient(LW/2,LH/2,LH*.3,LW/2,LH/2,LH*.9); g.addColorStop(0,'rgba(150,80,255,0)'); g.addColorStop(1,'rgba(150,80,255,.5)'); ctx.fillStyle=g; ctx.fillRect(0,0,LW,LH); stxt('DANS LA TEMPÊTE !',LW/2,150,30,'#d6b8ff','center','800'); } }
  drawPickupPanel();
  toasts.forEach((t,i)=>{ const a=Math.min(1,t.t*1.6); let fs=MOB?12:14; ctx.font='700 '+fs+'px system-ui'; let w=ctx.measureText(t.s).width; if(w>LW-40){ fs=Math.max(9,Math.floor(fs*(LW-40)/w)); ctx.font='700 '+fs+'px system-ui'; w=ctx.measureText(t.s).width; } const y=(MOB?112:104)+i*(fs+12); ctx.globalAlpha=a*.8; ctx.fillStyle='rgba(8,10,16,.72)'; ctx.fillRect(LW/2-w/2-10,y-fs-3,w+20,fs+10); ctx.globalAlpha=a; ctx.fillStyle=t.c; ctx.fillRect(LW/2-w/2-10,y-fs-3,3,fs+10); stxt(t.s,LW/2,y,fs,t.c,'center','700'); ctx.globalAlpha=1; });
  { const vg=ctx.createRadialGradient(LW/2,LH/2,LH*.5,LW/2,LH/2,LH*.95); vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(0,0,0,.38)'); ctx.fillStyle=vg; ctx.fillRect(0,0,LW,LH); }
  if(mythicT>0){ const a=Math.min(1,mythicT/2); ctx.fillStyle='rgba(255,200,40,'+(.25*a)+')'; ctx.fillRect(0,0,LW,LH); stxt('✨ COFFRE MYTHIQUE ✨',LW/2,LH/2-40,72,'#ffe27a','center','800'); stxt('Skins en or divin + crédits illimités à vie !',LW/2,LH/2+20,30,'#fff','center','700'); }
  drawNadeHUD(v);
  if(hurtT>0&&me.alive){ const rel=hurtAng-me.a-Math.PI/2; ctx.strokeStyle='rgba(255,50,50,'+Math.min(1,hurtT*1.6)+')'; ctx.lineWidth=14; ctx.beginPath(); ctx.arc(LW/2,LH/2,200,rel-.35,rel+.35); ctx.stroke();
    const g=ctx.createRadialGradient(LW/2,LH/2,LH*.35,LW/2,LH/2,LH*.85); g.addColorStop(0,'rgba(255,0,0,0)'); g.addColorStop(1,'rgba(255,0,0,'+Math.min(.45,hurtT*.7)+')'); ctx.fillStyle=g; ctx.fillRect(0,0,LW,LH); }
  if(state==='freeze'){ if(MODE.br){ stxt('ATTERRISSAGE',LW/2,LH/2-40,60,'#fff','center','800'); stxt('Ramasse du butin dans les coffres !',LW/2,LH/2+20,26,'#ffd24a','center','700'); } else { stxt('MANCHE '+round,LW/2,LH/2-70,64,'#fff','center','800'); stxt(String(Math.max(1,Math.ceil(stateT))),LW/2,LH/2+10,90,'#ffd24a','center','800'); stxt(MODE.name+' · Équipe '+TEAMS[me.team].n+' · '+CUR.name,LW/2,LH/2+60,22,TEAMS[me.team].hex,'center','700'); } }
  if(state==='roundEnd'){ const c=lastRoundWinner>=0?TEAMS[lastRoundWinner].hex:'#ddd'; ctx.fillStyle='rgba(0,0,0,.35)'; ctx.fillRect(0,LH/2-90,LW,170); stxt(banner,LW/2,LH/2-10,70,c,'center','800'); stxt(bannerSub,LW/2,LH/2+50,40,'#fff','center','700'); }
  if(state==='matchEnd'){ const win=rewardInfo&&rewardInfo.win, now=performance.now(), cx=LW/2;
    ctx.fillStyle=win?'rgba(20,14,0,.78)':'rgba(0,0,0,.72)'; ctx.fillRect(0,0,LW,LH);
    if(win){ for(let k=0;k<70;k++){ const sp=.25+((k*37)%10)/22, x=((k*97)%LW), y=((now*sp*.12+k*131)%(LH+40))-20; ctx.fillStyle=['#ffd24a','#ff7a4a','#7ad0ff','#a8ff7a','#ff8ad8'][k%5]; ctx.save(); ctx.translate(x,y); ctx.rotate(now/400+k); ctx.fillRect(-4,-2,8,4); ctx.restore(); } }
    const k0=Math.min(1,(now-(matchEndT||now))/450); ctx.save(); ctx.translate(cx,150); ctx.scale(.6+.4*k0,.6+.4*k0); stxt(banner,0,0,96,win?'#ffd24a':'#ff7070','center','800'); ctx.restore();
    const cw=Math.min(680,LW-16), x0=cx-cw/2, sq=MODE.br&&BRSZ>1, bt=MOB?.8:1;
    stxt(MODE.br?(sq?(win?'Ton équipe gagne':'Équipe #'+brPlace+' / '+brTeamsN)+' · '+BRN+' joueurs':'Place #'+brPlace+' / '+BRN):TEAMS[0].n+' '+score[0]+'  -  '+score[1]+' '+TEAMS[1].n,cx,MOB?190:205,MOB?24:34,'#fff','center','700');
    if(rewardInfo&&MODE.ranked) stxt((rewardInfo.rpd>0?'+':'')+rewardInfo.rpd+' RP · '+TIERS[Math.min(6,Math.floor(S.rp/100))]+' ('+S.rp+')',cx,236,20,rewardInfo.rpd>0?'#8aff9a':'#ff9a9a','center','700');
    const cards=[['ÉLIMINATIONS',String(matchKills)],['TÊTES',String(matchHeads)],['DÉGÂTS',String(Math.round(matchDmg))],[MODE.br?'SURVIE':'MANCHES',MODE.br?Math.floor(gT/60)+':'+String(Math.floor(gT%60)).padStart(2,'0'):String(matchRoundsWon)]];
    const cwid=(cw-12)/4, cy0=MOB?210:262;
    cards.forEach((c,i)=>{ const x=x0+i*(cwid+4); ctx.fillStyle='rgba(20,26,44,.85)'; ctx.fillRect(x,cy0,cwid,MOB?56:74); ctx.fillStyle=win?'#ffd24a':'#5be3ff'; ctx.fillRect(x,cy0,cwid,3); stxt(c[1],x+cwid/2,cy0+(MOB?36:48),MOB?24:34,'#fff','center','800'); stxt(c[0],x+cwid/2,cy0+(MOB?51:66),MOB?9:11,'#9aa3c4','center','700'); });
    if(MODE.br&&finalRank.length){ let y=cy0+(MOB?72:90); const rows=(title,L,fn)=>{ ctx.fillStyle='rgba(8,10,16,.75)'; ctx.fillRect(x0,y,cw,22+L.length*(MOB?20:24)); stxt(title,x0+10,y+15,11,'#9aa3c4','left','700'); L.forEach((r,i)=>{ const yy=y+22+(MOB?15:18)+i*(MOB?20:24); fn(r,i,yy); }); y+=30+L.length*(MOB?20:24); };
      const fs=MOB?12:15;
      if(sq) rows('CLASSEMENT DES ÉQUIPES',teamRank.slice(0,5),(r,i,yy)=>{ if(r.me){ ctx.fillStyle='rgba(91,227,255,.18)'; ctx.fillRect(x0,yy-(MOB?14:17),cw,MOB?20:24); } stxt('#'+(r.p>=99?'?':r.p),x0+10,yy,fs,i===0?'#ffd24a':'#c3c9e2','left','800'); stxt(r.n.map(n=>n.split('_')[0]).join(' · '),x0+(MOB?44:56),yy,MOB?10:13,r.me?'#5be3ff':'#fff','left','700'); stxt(r.k+' él · '+r.d+' dég',x0+cw-10,yy,MOB?10:13,'#c3c9e2','right','700'); });
      rows(sq?'JOUEURS':'CLASSEMENT',finalRank.slice(0,sq?5:6),(r,i,yy)=>{ if(r.me){ ctx.fillStyle='rgba(91,227,255,.18)'; ctx.fillRect(x0,yy-(MOB?14:17),cw,MOB?20:24); } stxt('#'+(r.p>=99?'?':r.p),x0+10,yy,fs,i===0?'#ffd24a':'#c3c9e2','left','800'); stxt(r.n+(r.ally&&!r.me?' (équipe)':''),x0+(MOB?44:56),yy,fs,r.me?'#5be3ff':(r.ally?'#9affb4':'#fff'),'left','700'); stxt(r.k+' élim. · '+(r.d||0)+' dég.',x0+cw-10,yy,MOB?11:14,'#c3c9e2','right','700'); }); }
    if(rewardInfo) stxt((S.unlimited?'∞ crédits illimités':'+'+rewardInfo.gain+' crédits')+'  (IA '+rewardInfo.diff+' x'+rewardInfo.mult+')',cx,LH-70,26,'#ffd24a','center','800');
    stxt('✕ / Entrée : retour au lobby',cx,LH-34,20,'#9aa3c4','center','600'); }
  if(paused){ ctx.fillStyle='rgba(0,0,0,.65)'; ctx.fillRect(0,0,LW,LH); stxt('PAUSE',LW/2,LH/2-10,90,'#fff','center','800'); stxt('Options / Échap : reprendre   ·   ○ / Retour arrière : quitter vers le lobby',LW/2,LH/2+50,24,'#9aa3c4','center','600'); }
}
function render(){
  const dpr=Math.min(window.devicePixelRatio||1,2), W=Math.floor(innerWidth*dpr), H=Math.floor(innerHeight*dpr);
  if(cv.width!==W||cv.height!==H){ cv.width=W; cv.height=H; }
  { const asp=W/H; if(asp<1.2){ LW=520; } else if(typeof IS_TOUCH!=='undefined'&&IS_TOUCH&&H<560*dpr){ LW=Math.round(520*asp); } else LW=Math.max(1280,Math.round(720*asp)); LH=Math.round(LW/asp); MOB=LW<900; }
  const s=W/LW, ox=0, oy=0;
  const use3=G3.active();
  ctx.setTransform(1,0,0,1,0,0); ctx.fillStyle='#000'; ctx.fillRect(0,0,W,H);
  if(state==='menu'&&use3){ G3.show(true); G3.renderStage(); ctx.clearRect(0,0,W,H); return; }
  if(state==='menu'||!me||!px||!TH){ if(G3.ok) G3.show(false); return; }
  if(state==='drop'){ if(G3.ok) G3.show(false); ctx.setTransform(s,0,0,s,ox,oy); drawDrop(); return; }
  const v=viewer();
  if(use3){ G3.show(true); G3.render(v); ctx.clearRect(0,0,W,H); ctx.setTransform(s,0,0,s,ox,oy); ctx.save(); ctx.beginPath(); ctx.rect(0,0,LW,LH); ctx.clip();
    if(v.alive&&me&&v===me&&me.ads&&curW(me).scope) drawScope(); drawHUD(v); if(S.set.fps) stxt(G3.fps+' FPS',LW-8,14,10,'#7dffb0','right'); ctx.restore(); return; }
  if(G3.ok) G3.show(false);
  render3D(v);
  ctx.setTransform(s,0,0,s,ox,oy); ctx.save(); ctx.beginPath(); ctx.rect(0,0,LW,LH); ctx.clip(); ctx.imageSmoothingEnabled=true;
  const sh=S.set.shake?shake*10:0; const cbw=Math.min(LW,LH*16/9), cbh=cbw*9/16, cbx=(LW-cbw)/2, cby=(LH-cbh)/2; CLP.rect=[cbx,cby,cbw,cbh]; ctx.fillStyle='#000'; ctx.fillRect(0,0,LW,LH); ctx.drawImage(buf,0,0,RW,RH,cbx+(Math.random()-.5)*sh,cby+(Math.random()-.5)*sh,cbw,cbh);
  if(v===me&&me.alive){ drawViewmodel(me); if(me.ads&&curW(me).scope) drawScope(); }
  drawHUD(v); ctx.restore();
}

/* ====================== THEME 6 : NEXUS (métal graphite, blanc industriel, cyan, orange, touches de rouge) ====================== */
function buildTheme6(){
  if(THC[6]) return THC[6];
  const T={wall:[],f:[],haze:[84,96,126],light:.92,music:{base:174,sc:[0,3,5,7,10],ms:330}}; const W=(t,a)=>{ T.wall[t]=a; };
  const rivets=(g,y)=>{ g.fillStyle='rgba(0,0,0,.45)'; for(let x=4;x<64;x+=12){ g.beginPath(); g.arc(x,y,1.3,0,7); g.fill(); } };
  const steel=(base,acc)=>mkTex((g,w,h)=>{ g.fillStyle=lg(g,0,h,shade(base,1.12),shade(base,.82)); g.fillRect(0,0,w,h);
    box(g,'rgba(0,0,0,.4)',0,31,w,2); box(g,'rgba(0,0,0,.3)',31,0,2,31); box(g,'rgba(255,255,255,.1)',0,0,w,1); rivets(g,5); rivets(g,59);
    if(acc){ box(g,acc,0,12,w,2); g.shadowColor=acc; g.shadowBlur=6; box(g,acc,0,12,w,1); g.shadowBlur=0; } grain(g,w,h,500,.1); });
  W(1,[steel('#454b57','#35d8ff'),steel('#3b414c',null),steel('#4d5461','#35d8ff')]);
  W(2,[mkTex((g,w,h)=>{ box(g,'#d4d8dc',0,0,w,h); box(g,'#b9bec4',0,31,w,2); box(g,'#ff8a1f',0,40,w,8); for(let k=0;k<6;k++){ g.fillStyle='#14161a'; g.beginPath(); g.moveTo(k*12,40); g.lineTo(k*12+6,40); g.lineTo(k*12-2,48); g.lineTo(k*12-8,48); g.fill(); } box(g,'#2a2d33',8,8,22,16); for(let k=0;k<5;k++) box(g,'#8a9099',10,10+k*3,18,1); rivets(g,60); grain(g,w,h,450,.08); })]);
  W(3,[mkTex((g,w,h)=>{ box(g,'#9ea3a9',0,0,w,h); box(g,'#7d838b',0,48,w,16); g.fillStyle=lg(g,12,34,'#1a2e44','#0b1622'); g.fillRect(6,12,52,22); box(g,'rgba(60,220,255,.55)',6,12,52,2); box(g,'rgba(255,255,255,.12)',10,16,12,16); box(g,'#d6dade',6,34,52,2); box(g,'rgba(255,138,31,.9)',0,56,w,3); grain(g,w,h,400,.09); })]);
  W(4,[mkTex((g,w,h)=>{ box(g,'#23262c',0,0,w,h); box(g,'#ff8a1f',2,2,60,4); box(g,'#ff8a1f',2,58,60,4); box(g,'#ff8a1f',2,2,4,60); box(g,'#ff8a1f',58,2,4,60); box(g,'#3a3e47',10,10,44,44); g.fillStyle='#ff8a1f'; for(let k=0;k<4;k++){ g.beginPath(); g.moveTo(18,16+k*10); g.lineTo(32,24+k*10); g.lineTo(46,16+k*10); g.lineTo(46,20+k*10); g.lineTo(32,28+k*10); g.lineTo(18,20+k*10); g.fill(); } grain(g,w,h,300,.08); })]);
  const cont=(c1,c2,txt)=>mkTex((g,w,h)=>{ box(g,c1,0,0,w,h); for(let x=0;x<64;x+=6){ box(g,c2,x,4,3,56); } box(g,'rgba(0,0,0,.5)',0,0,w,4); box(g,'rgba(0,0,0,.5)',0,60,w,4); box(g,'#d8dce0',24,26,16,10); g.fillStyle='#111'; g.font='bold 8px monospace'; g.fillText(txt,26,34); box(g,'rgba(255,255,255,.12)',0,5,w,2); grain(g,w,h,500,.12); });
  W(5,[cont('#c8641a','#a8500f','03'),cont('#4a5a6e','#3a4858','12'),cont('#7a8088','#60666e','07'),cont('#a62a2a','#841c1c','A1')]);
  W(6,[mkTex((g,w,h)=>{ box(g,'#2a2d34',0,0,w,h); const cols=['#35d8ff','#ff8a1f','#9aa1ab','#d8dce0','#a62a2a']; for(let k=0;k<5;k++){ g.fillStyle=lg(g,0,64,shade(cols[k],1.15),shade(cols[k],.55)); g.fillRect(0,4+k*12,64,8); box(g,'rgba(255,255,255,.35)',0,5+k*12,64,1); } for(let x=8;x<64;x+=22) box(g,'#14161a',x,0,4,64); grain(g,w,h,300,.08); })]);
  W(7,[mkTex((g,w,h)=>{ box(g,'#1b2230',0,0,w,h); g.fillStyle=lg(g,6,58,'#2a6a8a','#0a1a2a'); g.fillRect(6,6,52,52); g.strokeStyle='rgba(120,230,255,.7)'; g.lineWidth=1.5; g.beginPath(); g.moveTo(10,50); g.lineTo(28,14); g.moveTo(26,54); g.lineTo(44,18); g.stroke(); box(g,'#aab0b8',30,6,4,52); box(g,'#aab0b8',6,30,52,4); box(g,'#14161a',2,2,60,4); box(g,'#14161a',2,58,60,4); grain(g,w,h,250,.08); })]);
  W(8,[mkTex((g,w,h)=>{ box(g,'#1a1d24',0,0,w,h); for(let k=0;k<3;k++){ g.shadowColor='#35d8ff'; g.shadowBlur=8; box(g,'#0e3a4a',6+k*19,8,16,24); box(g,'#35d8ff',8+k*19,12,12,2); box(g,'#35d8ff',8+k*19,18,8,2); box(g,'#35d8ff',8+k*19,24,10,2); g.shadowBlur=0; } box(g,'#ff8a1f',6,42,52,6); box(g,'#a62a2a',6,52,14,4); grain(g,w,h,250,.08); })]);
  W(9,[mkTex((g,w,h)=>{ box(g,'#5a5e66',0,0,w,h); g.fillStyle='#2a2d33'; g.fillRect(4,4,56,56); box(g,'#8a8f98',6,6,52,52); box(g,'#ff8a1f',6,28,52,8); g.strokeStyle='#14161a'; g.lineWidth=3; g.strokeRect(6,6,52,52); g.beginPath(); g.moveTo(6,6); g.lineTo(58,58); g.moveTo(58,6); g.lineTo(6,58); g.stroke(); grain(g,w,h,350,.12); })]);
  const sign=(letter,col)=>mkTex((g,w,h)=>{ box(g,'#14161c',0,0,w,h); g.shadowColor=col; g.shadowBlur=14; g.fillStyle=col; g.font='900 54px system-ui,Arial'; g.textAlign='center'; g.fillText(letter,32,50); g.shadowBlur=0; box(g,col,4,6,56,3); box(g,col,4,56,56,3); grain(g,w,h,200,.07); });
  T.signs=[sign('A','#ff8a1f'),sign('B','#35d8ff')];
  const fl=(base,tr)=>mkTex((g,w,h)=>{ box(g,base,0,0,w,h); grain(g,w,h,900,.13); tr&&tr(g,w,h); });
  const plates=(g)=>{ g.strokeStyle='rgba(0,0,0,.35)'; g.lineWidth=1; g.strokeRect(.5,.5,63,63); g.beginPath(); g.moveTo(32,0); g.lineTo(32,64); g.moveTo(0,32); g.lineTo(64,32); g.stroke(); for(const [x,y] of [[5,5],[59,5],[5,59],[59,59]]){ g.fillStyle='rgba(0,0,0,.4)'; g.beginPath(); g.arc(x,y,1.5,0,7); g.fill(); } };
  T.f[0]=fl('#4a4e56',plates); T.f[1]=fl('#4a4e56',(g,w,h)=>{ plates(g); box(g,'#ff8a1f',0,29,64,2); box(g,'#ff8a1f',0,34,64,1); });
  T.f[2]=fl('#4a4e56',(g,w,h)=>{ plates(g); box(g,'#35d8ff',30,0,2,64); box(g,'rgba(53,216,255,.25)',28,0,6,64); });
  T.f[3]=fl('#2a2c32',(g,w,h)=>{ for(let k=0;k<8;k++){ g.fillStyle=k%2?'#ff8a1f':'#16181c'; g.beginPath(); g.moveTo(k*10,0); g.lineTo(k*10+8,0); g.lineTo(k*10-8,h); g.lineTo(k*10-16,h); g.fill(); } box(g,'rgba(0,0,0,.35)',0,h-4,w,4); });
  T.f[4]=fl('#3a3d44',(g,w,h)=>{ g.strokeStyle='rgba(180,190,205,.28)'; g.lineWidth=2; for(let a=0;a<8;a++){ g.beginPath(); g.moveTo(a*8,0); g.lineTo(a*8,64); g.moveTo(0,a*8); g.lineTo(64,a*8); g.stroke(); } });
  T.f[5]=fl('#2c2e34',(g,w,h)=>{ for(let k=0;k<40;k++) box(g,'rgba(255,255,255,.05)',rnd(0,64),rnd(0,64),rnd(2,8),1); });
  T.f[6]=fl('#8a8f96',(g,w,h)=>{ g.strokeStyle='rgba(0,0,0,.2)'; for(let a=0;a<4;a++){ g.strokeRect(a*16+.5,.5,16,64); g.strokeRect(.5,a*16+.5,64,16); } });
  T.f[7]=mkTex(pad('rgba(255,138,31,.95)')); T.f[8]=mkTex(pad('rgba(53,216,255,.95)'));
  const site=(letter,col)=>fl('#3a3e46',(g,w,h)=>{ plates(g); g.strokeStyle=col; g.lineWidth=3; g.strokeRect(4,4,56,56); g.shadowColor=col; g.shadowBlur=10; g.fillStyle=col; g.font='900 44px system-ui,Arial'; g.textAlign='center'; g.fillText(letter,32,47); g.shadowBlur=0; });
  T.f[9]=site('A','#ff8a1f'); T.f[10]=site('B','#35d8ff');
  T.ceil=mkTex((g,w,h)=>{ box(g,'#2a2d34',0,0,w,h); box(g,'#14161a',0,30,w,4); box(g,'#14161a',30,0,4,h); g.shadowColor='#bfe8ff'; g.shadowBlur=10; box(g,'#e8f6ff',8,12,48,6); g.shadowBlur=0; box(g,'#ff8a1f',8,46,48,2); grain(g,w,h,200,.08); });
  T.sky=skyTex(['#141a38','#4a4a7a','#b86a6a','#f0a56a'],'rgba(200,170,200,.35)','rgba(255,225,180,1)');
  T.skyW=512; T.skyH=128; THC[6]=T; return T;
}

/* barre de vie du boss le plus proche (visible quand il est en vue) */
function drawBossBar(v){ let b=null,bd=34; for(const e of ents){ if(!e.boss||!e.alive) continue; const d=Math.hypot(e.x-v.x,e.y-v.y); if(d<bd&&los(v,e)){ bd=d; b=e; } } if(!b) return;
  const cx=LW/2, w=360, k=Math.max(0,b.hp/b.maxhp); ctx.fillStyle='rgba(8,10,16,.8)'; ctx.fillRect(cx-w/2-6,70,w+12,34); ctx.fillStyle='#3a1208'; ctx.fillRect(cx-w/2,86,w,12); ctx.fillStyle='#ff4a1c'; ctx.fillRect(cx-w/2,86,w*k,12); ctx.strokeStyle='#ffb04a'; ctx.lineWidth=1; ctx.strokeRect(cx-w/2,86,w,12);
  stxt(b.name+'   BOSS',cx,82,14,'#ffb04a','center','800'); }
