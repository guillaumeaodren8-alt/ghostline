'use strict';
/* ====================== MODES DE JEU ======================
   Tactique Spike (attaquants / défenseurs, sites A/B, pose et désamorçage, manches, économie, changement de côté),
   Élimination (manches classiques), Deathmatch (réapparition), Entraînement (cibles), Battle Royale (main.js). */
let ATK=0, HALF=3, SITES=[], SPK={planted:false,t:0,x:0,y:0,plan:0,planter:-1,defer:-1,lastB:0,buyI:0,defPts:[]}, DM={target:20,time:300}, TR={shots:0,hits:0,kills:0,t:0}, showBoard=false;
const PRICES=[[1,1600,'SMG-9'],[2,1900,'SG-12 Pompe'],[0,2900,'AR-7 Fusil d\'assaut'],[3,3300,'M-14 Tireur d\'élite'],[4,4500,'LR-90 Sniper'],[-1,650,'Armure (+50)']];
function sd(t){ return (MODE&&MODE.spike)?(t===ATK?0:1):t; }
function mapSites(){ if(CUR&&CUR.sites) return CUR.sites.map(s=>({n:s.n,x:s.x+.5,y:s.y+.5,r:2.6}));
  return [[.76,.24],[.76,.76]].map((p,i)=>{ const o=snapOpen(MW*p[0],MH*p[1]); return {n:'AB'[i],x:o.x,y:o.y,r:2.6}; }); }
function role(t){ return t===ATK?'ATTAQUE':'DÉFENSE'; }

/* ---------- Spike ---------- */
function spikeRound(){
  SITES=mapSites(); SPK.planted=false; SPK.t=0; SPK.planter=-1; SPK.defer=-1; SPK.lastB=0; SPK.plan=Math.random()<.5?0:1; SPK.buyI=0; SPK.defPts=[];
  const defs=ents.filter(e=>e.team!==ATK), es=spawns[1]; const cx=es.reduce((a,p)=>a+p[0],0)/es.length, cy=es.reduce((a,p)=>a+p[1],0)/es.length;
  defs.forEach((e,i)=>{ const s=SITES[i%2], dx=cx-s.x, dy=cy-s.y, l=Math.hypot(dx,dy)||1, k=Math.min(4.2,l*.5); SPK.defPts[e.id]=snapOpen(s.x+dx/l*k,s.y+dy/l*k); });
  pickPlanter();
}
function pickPlanter(){ const a=ents.filter(e=>e.team===ATK&&e.alive&&!e.human); SPK.planter=a.length?a[Math.random()*a.length|0].id:-1; }
function spikeGoal(e){
  if(e.team===ATK){
    if(!SPK.planted){ const s=SITES[SPK.plan], isP=e.id===SPK.planter; return {x:s.x,y:s.y,r:isP?s.r*.55:s.r+1.8,act:isP?'plant':null}; }
    return {x:SPK.x,y:SPK.y,r:3.4,act:null}; }
  if(!SPK.planted){ const p=SPK.defPts[e.id]||SITES[0]; return {x:p.x,y:p.y,r:1.8,act:null}; }
  return {x:SPK.x,y:SPK.y,r:1.1,act:'defuse'};
}
function spikeAct(e,act,dt){
  if(act==='plant'&&!SPK.planted){ e.plantT=(e.plantT||0)+dt; if(e.plantT>=3.2) doPlant(e); }
  else if(act==='defuse'&&SPK.planted){ const d=SPK.defer>=0?ents[SPK.defer]:null; if(d&&d!==e&&d.alive&&d.defT>0) return; SPK.defer=e.id; e.defT=(e.defT||0)+dt; if(e.defT>=5) doDefuse(e); }
}
function inSite(e){ for(const s of SITES) if(Math.hypot(e.x-s.x,e.y-s.y)<s.r) return s; return null; }
function doPlant(e){ SPK.planted=true; SPK.x=e.x; SPK.y=e.y; SPK.t=40; SPK.lastB=41; e.plantT=0; e.money=(e.money||0)+300; snd('plant',1); toast('SPIKE POSÉ — '+(inSite(e)||{n:'?'}).n,'#ff8a3a'); banner='SPIKE POSÉ'; bannerSub=''; spkBannerT=2; }
function doDefuse(e){ SPK.planted=false; SPK.defused=true; e.defT=0; snd('win',.6); endRound(e.team,'SPIKE DÉSAMORCÉ'); }
let spkBannerT=0;
function humanSpike(e,i,dt){ // maintien F : pose / désamorçage
  if(typeof NET!=='undefined'&&NET.on) return; /* en ligne : le serveur décide */
  const moving=Math.hypot(i.mx,i.my)>.2;
  if(!i.use||moving||!e.alive||state!=='live'){ if(!(nearChest&&i.use)){ e.plantT=0; e.defT=0; } return; }
  if(e.team===ATK&&!SPK.planted&&inSite(e)){ spikeAct(e,'plant',dt); e._hp='plant'; }
  else if(e.team!==ATK&&SPK.planted&&Math.hypot(e.x-SPK.x,e.y-SPK.y)<1.5){ spikeAct(e,'defuse',dt); e._hp='defuse'; }
}
function spikeTick(dt){
  if(state!=='live') return;
  const aA=aliveCount(ATK), aD=aliveCount(1-ATK);
  if(SPK.planted){
    SPK.t-=dt; const sec=Math.ceil(SPK.t), step=SPK.t>10?1:SPK.t>5?.5:.25; const k=Math.floor(SPK.t/step); if(k!==SPK.lastB){ SPK.lastB=k; const dv=Math.hypot(me.x-SPK.x,me.y-SPK.y); snd('beep',.5*Math.max(.2,1-dv/30)); }
    if(SPK.t<=0){ SPK.planted=false; spikeBoom(); endRound(ATK,'EXPLOSION DU SPIKE'); return; }
    if(aD===0){ endRound(ATK,'DÉFENSEURS ÉLIMINÉS'); return; }
  } else {
    if(aD===0) endRound(ATK,'DÉFENSEURS ÉLIMINÉS'); else if(aA===0) endRound(1-ATK,'ATTAQUANTS ÉLIMINÉS'); else if(roundT<=0) endRound(1-ATK,'TEMPS ÉCOULÉ');
  }
  if(SPK.planter>=0&&(!ents[SPK.planter]||!ents[SPK.planter].alive)&&!SPK.planted) pickPlanter();
  for(const e of ents){ if(!e._pl&&!e._hp){ if(!e.human||!(inp.use)){ e.plantT=0; e.defT=0; } } e._pl=false; e._hp=null; }
}
function spikeBoom(){ snd('explode',1); if(typeof G3!=='undefined'&&G3.ok&&G3.boom) G3.boom(SPK.x,SPK.y); for(const e of ents){ if(!e.alive) continue; const d=Math.hypot(e.x-SPK.x,e.y-SPK.y); if(d<5){ e.hp-=Math.round(220*(1-d/5)); if(e.hp<=0){ e.hp=0; e.alive=false; e.deaths=(e.deaths||0)+1; } } } }
function spikeEconomy(w){
  for(const e of ents){ const win=e.team===w; e.money=Math.min(9000,(e.money||0)+(win?3000:1900)+(e.alive&&e.team===ATK&&SPK.planted?0:0)); if(!e.alive){ e.weapons=[PISTOL,PISTOL]; e.rar=[0,0]; e.armor=0; } }
}
function botBuy(e){ if(e.human) return; let m=e.money||0; const w=[[4500,[4,3,0]],[3300,[3,0,0]],[2900,[0,0,1]],[1900,[2,1]],[1600,[1]]]; for(const [c,L] of w){ if(m>=c&&(e.weapons[0]===PISTOL||e.weapons[0]===FIST)){ const wi=L[Math.random()*L.length|0], p=PRICES.find(x=>x[0]===wi); if(p&&m>=p[1]){ e.weapons[0]=wi; e.ammos[0]=WEAPONS[wi].mag; e.rar[0]=0; e.money-=p[1]; break; } } }
  if(e.money>=3700&&e.armor<50){ e.armor=50; e.money-=650; } }
function humanBuy(idx){ const p=PRICES[idx]; if(!p||!me.alive||(state!=='freeze')||!MODE.spike) return; if(NET.on){ try{ NET.ws.send(JSON.stringify({t:'buy',i:idx})); }catch(e){} return; } if((me.money||0)<p[1]){ toast('Pas assez d\'argent','#ff6a6a'); return; } me.money-=p[1]; if(p[0]<0){ me.armor=50; } else { me.weapons[0]=p[0]; me.ammos[0]=WEAPONS[p[0]].mag; me.rar[0]=0; me.cur=0; } snd('buy',.9); toast('Acheté : '+p[2],'#ffd24a'); }
function buyInput(){ if(!MODE.spike||state!=='freeze'||!me||!me.alive) return;
  if(inp.up&&state==='freeze') SPK.buyI=(SPK.buyI+PRICES.length-1)%PRICES.length; if(inp.down) SPK.buyI=(SPK.buyI+1)%PRICES.length; if(inp.confirm) humanBuy(SPK.buyI);
  for(let k=0;k<PRICES.length;k++) if(kPress('Digit'+(k+3))) humanBuy(k); }

/* ---------- Deathmatch ---------- */
function dmSpawn(e){ const all=spawns[0].concat(spawns[1]); let sc=all.map(s=>{ let m=1e9; for(const o of ents){ if(o===e||!o.alive) continue; m=Math.min(m,Math.hypot(o.x-s[0],o.y-s[1])); } return {s,m}; }).sort((a,b)=>b.m-a.m); const s=sc[Math.random()*Math.min(4,sc.length)|0].s;
  e.x=s[0]; e.y=s[1]; e.a=Math.random()*6.28; e.vx=e.vy=0; e.hp=e.maxhp; e.alive=true; e.ammos=[WEAPONS[e.weapons[0]].mag,WEAPONS[PISTOL].mag]; e.cur=0; e.reloadT=e.equipT=e.cd=e.abCd=0; e.z=e.vz=e.pitch=0; e.shieldT=2.2; e.armor=0; e.tgt=null; e.seen=[]; e.own={}; e.step=null; e.respawnT=0; e.spawnDelay=Math.random()*.4; }
function startDM(){
  const n=Math.max(4,Math.min(16,cfg.np||8)), names=['Kira','Odin','Lynx','Mako','Zed','Vex','Juno','Rook','Echo','Axel','Nyx','Sol','Pike','Dax','Rin'];
  ents=[]; me=mkEnt(0,cfg.agent,cfg.weapon,true,S.name||'TOI',0,0); ents.push(me);
  for(let k=1;k<n;k++){ const e=mkEnt(k,Math.random()*AGENTS.length|0,botPrim(gd),false,names[(k-1)%names.length],k,k%8); e.route=[]; e.stage=[]; ents.push(e); }
  LOOT.length=0; CHESTS=[]; DM.target=Math.max(10,Math.round(n*2.5)); roundT=DM.time; gT=0; for(const e of ents) dmSpawn(e); state='freeze'; stateT=3; banner=''; hitT=hurtT=0; zoomCur=1; TK={};
}
function dmKill(v,src){ v.deaths=(v.deaths||0)+1; v.respawnT=2.8; feed.unshift({a:src?src.name:'Zone',ah:src?src.hex:'#b48cff',b:v.name,bh:v.hex,head:false,t:5.5}); if(feed.length>6) feed.pop(); if(src&&src.kills>=DM.target) finishMatch(); }
function dmTick(dt){ roundT-=dt; for(const e of ents) if(!e.alive&&e.respawnT>0){ e.respawnT-=dt; if(e.respawnT<=0){ dmSpawn(e); if(e===me) specId=-1; } } if(roundT<=0) finishMatch(); }

/* ---------- Entraînement ---------- */
function trReset(full){ TR={shots:0,hits:0,heads:0,dmg:0,kills:0,t:0,t0:null,tl:[],lastHitShot:-1}; }
function startTrain(){
  ents=[]; me=mkEnt(0,cfg.agent,cfg.weapon,true,S.name||'TOI',0,0); ents.push(me); trReset();
  let id=1; const labels=[]; CUR.rangeLabels=labels;
  const add=(x,y,mv,nm)=>{ const e=mkEnt(1,Math.random()*AGENTS.length|0,FIST,false,nm||'Cible',id,1+(id%6)); e.passive=true; e.diff=0; e.home=[x,y]; e.x=x; e.y=y; e.z=gh(x,y); e.a=Math.PI; e.mv=mv?Object.assign({fwd:true,t:0,hold:0,dodgeT:0,jt:1+Math.random()*1.5,hx:x,hy:y},mv):null; ents.push(e); id++; return e; };
  const X0=5.5;
  for(const d of [5,10,20,30,50]){ add(X0+d,19.5,null,'Cible '+d+' m'); add(X0+d,24.5,null,'Cible '+d+' m'); labels.push({x:X0+d,y:22,t:d+' m'}); }
  /* cibles mobiles (nord) */
  add(24,5,{k:'line',a:[16,5],b:[44,5],sp:2.0},'Mobile lent');
  add(24,7.5,{k:'line',a:[22,7.5],b:[42,7.5],sp:4.2,rc:1},'Mobile rapide');
  add(34,12.5,{k:'line',a:[22,12.5],b:[46,12.5],sp:2.6},'Passe-couvert');
  add(47.2,12.5,{k:'pop',a:[47.2,12.5],b:[47.2,6.5],sp:6,dwell:1.8},'Surgissant');
  add(40,3,{k:'line',a:[40,3],b:[40,13],sp:2.4},'Vertical');
  labels.push({x:30,y:3,t:'CIBLES MOBILES'});
  /* bots d'entraînement (sud) */
  add(18,34,null,'Bot immobile'); add(18,37,null,'Bot immobile');
  add(24,32,{k:'line',a:[22,32],b:[40,32],sp:1.6},'Bot marcheur');
  add(24,34,{k:'line',a:[22,34],b:[46,34],sp:4.4},'Bot coureur');
  add(32,38,{k:'rand',box:[24,36,40,42],sp:3.2},'Bot latéral');
  add(30,30.5,{k:'line',a:[24,30.5],b:[44,30.5],sp:2.4,jump:6.4},'Bot sauteur');
  add(40,40,{k:'rand',box:[34,38,52,42],sp:3.8,jump:6.8,rcmin:.5},'Bot aérien');
  add(44,36,{k:'line',a:[42,36],b:[56,36],sp:3.0,dodge:1},'Bot esquive');
  labels.push({x:30,y:29,t:'BOTS D\'ENTRAÎNEMENT'});
  me.x=X0; me.y=22.5; me.z=gh(me.x,me.y); me.a=0;
  LOOT.length=0; CHESTS=[]; roundT=0; gT=0; state='freeze'; stateT=1.2; banner=''; hitT=hurtT=0; zoomCur=1; TK={};
}
function trainKill(v,src){ if(src&&src.human) TR.kills++; v.respawnT=1.4; }
function trMove(e,dt){
  const m=e.mv; const t0x=me.x-e.x, t0y=me.y-e.y; e.a=Math.atan2(t0y,t0x); let vx=0,vy=0;
  if(m){
    if(m.k==='line'||m.k==='pop'){ const tg=m.fwd?m.b:m.a, dx=tg[0]-e.x, dy=tg[1]-e.y, d=Math.hypot(dx,dy);
      if(m.hold>0) m.hold-=dt; else { if(d<.3){ m.fwd=!m.fwd; m.hold=m.k==='pop'?m.dwell:(m.pause||0); } else { vx=dx/d*m.sp; vy=dy/d*m.sp; } }
      if(m.rc){ m.t-=dt; if(m.t<=0){ m.fwd=!m.fwd; m.t=.5+Math.random()*1.3; } } }
    else if(m.k==='rand'){ m.t-=dt; if(m.t<=0||!m.hd){ m.t=(m.rcmin||.7)+Math.random()*1.2; m.hd=Math.random()*6.28; } vx=Math.cos(m.hd)*m.sp; vy=Math.sin(m.hd)*m.sp; const b=m.box; if(e.x<b[0]&&vx<0||e.x>b[2]&&vx>0){ m.hd=Math.PI-m.hd; vx=-vx; } if(e.y<b[1]&&vy<0||e.y>b[3]&&vy>0){ m.hd=-m.hd; vy=-vy; } }
    if(m.jump){ m.jt-=dt; if(m.jt<=0&&onGround(e)){ e.vz=m.jump; m.jt=1.2+Math.random()*1.4; } }
    if(m.dodge){ if(m.dodgeT>0){ m.dodgeT-=dt; const px=-Math.sin(e.a), py=Math.cos(e.a); vx=px*m.dir*5.5; vy=py*m.dir*5.5; } else if(me.flash>.03){ let da=Math.abs(angDiff(Math.atan2(e.y-me.y,e.x-me.x),me.a)); if(da<.16){ m.dodgeT=.35; m.dir=Math.random()<.5?-1:1; } } }
  }
  e.vx=vx; e.vy=vy; if(vx||vy){ moveEnt(e,vx*dt,vy*dt); e.walkPh+=Math.hypot(vx,vy)*dt*1.5; }
}
function trainTick(dt){ TR.t+=dt; for(const e of ents){ if(!e.alive){ if(e.respawnT>0){ e.respawnT-=dt; if(e.respawnT<=0){ e.alive=true; e.hp=e.maxhp; e.x=e.home[0]; e.y=e.home[1]; e.respawnT=0; e.vz=0; } } continue; } if(e.passive&&e.mv) trMove(e,dt); else if(e.passive) e.a=Math.atan2(me.y-e.y,me.x-e.x); }
  if(inp.nade) trWeapon(1); if(kPress('KeyB')) trWeapon(-1);
  if(kPress('KeyU')){ trReset(); toast('Statistiques réinitialisées','#5be3ff'); }
  if(kPress('BracketRight')){ S.set.sens=Math.min(5,S.set.sens+1); toast('Sensibilité '+S.set.sens+'/5','#5be3ff'); } if(kPress('BracketLeft')){ S.set.sens=Math.max(1,S.set.sens-1); toast('Sensibilité '+S.set.sens+'/5','#5be3ff'); }
}
function trWeapon(d){ const cur=me.weapons[0]===FIST&&me.cur===0?6:me.weapons[0]; const nx=(cur+d+WEAPONS.length)%WEAPONS.length; me.weapons[0]=nx; me.ammos[0]=WEAPONS[nx].mag; me.cur=0; me.equipT=.4; me.reloadT=0; snd('sw',.7); }

/* ---------- HUD des modes ---------- */
function drawDMTop(v){
  const cx=LW/2; ctx.fillStyle='rgba(8,10,16,.72)'; ctx.fillRect(cx-230,0,460,60); ctx.fillStyle='#5be3ff'; ctx.fillRect(cx-230,0,5,60);
  if(MODE.dm&&NET.on&&NET.tfmt){ const tm=Math.max(0,Math.ceil(roundT)), mt=me.team, a=NET.tk?NET.tk[mt]:0, b=NET.tk?NET.tk[1-mt]:0;
    stxt(String(a),cx-150,42,36,TEAMS[mt].hex,'center','800'); stxt(Math.floor(tm/60)+':'+String(tm%60).padStart(2,'0'),cx,36,26,'#fff','center','700'); stxt(String(b),cx+150,42,36,TEAMS[1-mt].hex,'center','800');
    stxt('DUEL D’ÉQUIPES '+NET.tfmt+' · premier à '+DM.target,cx,54,11,'#9aa3c4','center','600'); stxt('MON ÉQUIPE',cx-150,16,11,'#9aa3c4','center','700'); stxt('ADVERSAIRES',cx+150,16,11,'#9aa3c4','center','700'); }
  else if(MODE.dm){ const L=ents.slice().sort((a,b)=>b.kills-a.kills), lead=L[0], tm=Math.max(0,Math.ceil(roundT));
    stxt(String(me.kills),cx-150,42,36,'#5be3ff','center','800'); stxt(Math.floor(tm/60)+':'+String(tm%60).padStart(2,'0'),cx,36,26,'#fff','center','700');
    stxt(String(lead.kills),cx+150,42,36,lead===me?'#ffd24a':'#ff7a7a','center','800'); stxt('DEATHMATCH · premier à '+DM.target+' · meilleur : '+lead.name,cx,54,11,'#9aa3c4','center','600'); stxt('TOI',cx-150,16,11,'#9aa3c4','center','700'); }
  else drawTrainPanel(v);
}
function drawModeExtras(v){
  if(MODE.spike){
    const cx=LW/2, tm=Math.max(0,Math.ceil(roundT));
    stxt(role(me.team),cx,86,13,me.team===ATK?'#ff9a4a':'#5be3ff','center','800');
    if(SPK.planted){ stxt('SPIKE '+Math.max(0,Math.ceil(SPK.t))+'s',cx,104,15,SPK.t<10?'#ff5050':'#ffb347','center','800'); }
    const prog=me.plantT>0?me.plantT/3.2:me.defT>0?me.defT/5:0;
    if(prog>0&&me.alive){ ctx.fillStyle='rgba(8,10,16,.8)'; ctx.fillRect(cx-110,LH*.62,220,16); ctx.fillStyle=me.plantT>0?'#ffb347':'#5be3ff'; ctx.fillRect(cx-108,LH*.62+2,216*Math.min(1,prog),12); stxt(me.plantT>0?'POSE DU SPIKE…':'DÉSAMORÇAGE…',cx,LH*.62-6,13,'#fff','center','700'); }
    else if(me.alive&&state==='live'){ if(me.team===ATK&&!SPK.planted&&inSite(me)) stxt('Maintiens F : poser le spike',cx,LH*.64,14,'#ffd24a','center','700'); else if(me.team!==ATK&&SPK.planted&&Math.hypot(me.x-SPK.x,me.y-SPK.y)<1.6) stxt('Maintiens F : désamorcer',cx,LH*.64,14,'#ffd24a','center','700'); }
    if(state==='freeze'&&me.alive){ const x0=LW-330, y0=170; ctx.fillStyle='rgba(8,10,16,.82)'; ctx.fillRect(x0,y0,300,34+PRICES.length*34); stxt('PHASE D\'ACHAT · '+Math.ceil(stateT)+'s',x0+12,y0+22,13,'#5be3ff','left','800'); stxt('$ '+(me.money||0),x0+288,y0+22,14,'#ffd24a','right','800');
      PRICES.forEach((p,k)=>{ const y=y0+34+k*34, ok=(me.money||0)>=p[1]; if(k===SPK.buyI){ ctx.fillStyle='rgba(91,227,255,.18)'; ctx.fillRect(x0,y,300,32); } stxt((k+3)+'  '+p[2],x0+12,y+21,14,ok?'#fff':'#6a7088','left','700'); stxt('$'+p[1],x0+288,y+21,14,ok?'#ffd24a':'#6a7088','right','700'); });
      stxt('Touches 3-8 · ou ↑↓ + ✕',x0+12,y0+30+PRICES.length*34,10,'#9aa3c4','left','600'); }
    if(spkBannerT>0){ spkBannerT-=1/60; }
  }
  if(showBoard) drawBoard();
}
function drawBoard(){
  const x0=LW/2-330, y0=110, W=660; ctx.fillStyle='rgba(6,8,14,.88)'; ctx.fillRect(x0,y0,W,60+Math.min(ents.length,16)*26+20);
  stxt('TABLEAU DES SCORES',LW/2,y0+28,17,'#fff','center','800');
  const cols=MODE.spike?['Joueur','Agent','K','D','$']:['Joueur','Agent','K','D'], xs=[x0+20,x0+250,x0+470,x0+520,x0+580];
  cols.forEach((c,i)=>stxt(c,xs[i],y0+52,11,'#8fa3d0',i>1?'right':'left','700'));
  const L=ents.slice().sort((a,b)=>(MODE.dm||MODE.train?0:a.team-b.team)||b.kills-a.kills); let y=y0+76;
  for(const e of L.slice(0,16)){ ctx.fillStyle=e===me?'rgba(91,227,255,.16)':'rgba(255,255,255,.03)'; ctx.fillRect(x0+8,y-16,W-16,24); ctx.fillStyle=e.hex; ctx.fillRect(x0+8,y-16,4,24);
    stxt(e.name+(e.alive?'':' ✝'),xs[0],y,14,e.alive?'#fff':'#7a8099','left','700'); stxt(e.agent.name,xs[1],y,13,'rgb('+e.agent.color+')','left','600'); stxt(String(e.kills),xs[2],y,14,'#fff','right','700'); stxt(String(e.deaths||0),xs[3],y,14,'#fff','right','700'); if(MODE.spike) stxt('$'+(e.money||0),xs[4],y,13,'#ffd24a','right','700'); y+=26; }
}

function drawTrainPanel(v){
  const cx=LW/2, acc=TR.shots?Math.round(TR.hits/TR.shots*100):0, tm=TR.tl.length?(TR.tl.reduce((a,b)=>a+b,0)/TR.tl.length):0, score=TR.hits*10+TR.heads*15+TR.kills*25;
  ctx.fillStyle='rgba(8,10,16,.72)'; ctx.fillRect(cx-150,0,300,34); stxt('STAND DE TIR',cx,16,13,'#5be3ff','center','800'); stxt('G/B arme · U reset stats · [ ] sensibilité · Échap quitter',cx,29,MOB?8:10,'#9aa3c4','center','600');
  const w=MOB?150:216, x=LW-w-10, y=MOB?96:72, rows=[['Tirs',TR.shots],['Touches',TR.hits],['Précision',acc+' %'],['Headshots',TR.heads],['Dégâts',Math.round(TR.dmg)],['Éliminations',TR.kills],['Temps',Math.floor(TR.t/60)+':'+String(Math.floor(TR.t%60)).padStart(2,'0')],['Tps moyen / touche',TR.tl.length?tm.toFixed(2)+' s':'—'],['SCORE',score]], rh=MOB?15:19;
  ctx.fillStyle='rgba(8,10,16,.72)'; ctx.fillRect(x,y,w,rows.length*rh+(MOB?24:34)+(MOB?0:WEAPONS.length*15+8)); ctx.fillStyle='#5be3ff'; ctx.fillRect(x,y,w,2);
  rows.forEach((r,i)=>{ const yy=y+(MOB?15:20)+i*rh; stxt(r[0],x+8,yy,MOB?10:12,i===8?'#ffd24a':'#9aa3c4','left',i===8?'800':'600'); stxt(String(r[1]),x+w-8,yy,MOB?11:13,i===8?'#ffd24a':'#fff','right','800'); });
  stxt('Sensibilité '+S.set.sens+'/5',x+8,y+rows.length*rh+(MOB?24:32),MOB?10:12,'#5be3ff','left','700');
  if(!MOB){ const cw=me.weapons[0]===FIST?6:me.weapons[0]; WEAPONS.forEach((q,i)=>{ const yy=y+rows.length*rh+52+i*15; stxt((i===cw?'▶ ':'  ')+q.name,x+8,yy,11,i===cw?'#fff':'#7f8aa8',i===cw?'800':'600'); }); }
  const g3=(typeof G3!=='undefined'&&G3.active&&G3.active()&&G3.proj);
  for(const L of (CUR.rangeLabels||[])){ const r=g3?G3.proj(L.x,L.y,1.5):projClassic(L.x,L.y,1.5); if(!r.ok) continue; const d=Math.hypot(L.x-v.x,L.y-v.y); const a=Math.max(.35,Math.min(1,1.4-d/60)); ctx.globalAlpha=a; stxt(L.t,r.x,r.y,Math.round(Math.max(12,Math.min(26,260/(d+8)))),'#ffd24a','center','800'); ctx.globalAlpha=1; }
}
