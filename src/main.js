'use strict';
/* État global, audio, géométrie, match, Battle Royale, boucle principale */

/* ====================== ETAT GLOBAL ====================== */
const cv=document.getElementById('cv'), ctx=cv.getContext('2d');
const buf=document.createElement('canvas'); buf.width=RW; buf.height=RH;
const b=buf.getContext('2d');
let img=null, px=null;
let state='menu', stateT=0, roundT=0, gT=0, round=0, score=[0,0], need=2, paused=false, banner='', bannerSub='', rewardInfo=null;
let AUTOPLAY=false, ents=[], me=null, feed=[], zbuf=new Float32Array(RW), skyU=new Int32Array(RW), zoomCur=1;
let hitT=0, hitHead=false, hurtT=0, hurtAng=0, shake=0, lastRoundWinner=-1, bobAmt=0, swayX=0, matchKills=0, matchHeads=0, matchRoundsWon=0;
let mdx=0, mouseFire=false, mouseAds=false, wheelSw=false;
const keys={}, kEdge={};
let PARTY=[]; let TK={}; function tk(t){ return TK[t]||(TK[t]={}); }
let teamRank=[], winTeam=-1, BRSZ=1, brTeamsN=0, lastKillT=0, lastStreak=0, matchEndT=0, dmgPops=[], killB=null, matchDmg=0, finalRank=[], BRN=30, gd=2, MODE=MODES[2], specId=-1, toasts=[], mythicT=0, clickE=false, mdy=0, nearChest=null, brPlace=0, storm=null, dropC={x:48,y:32,t:30}, brSpots=[], drops=null, mmCache=null, mmKey='';
function applyQuality(){ const q=QUAL[S.set.quality==null?1:S.set.quality]; RW=q[0]; RH=q[1]; buf.width=RW; buf.height=RH; zbuf=new Float32Array(RW); skyU=new Int32Array(RW); img=b.createImageData(RW,RH); px=new Uint32Array(img.data.buffer); }
function toast(s,c){ toasts.unshift({s,c:c||'#fff',t:3.2}); if(toasts.length>4) toasts.pop(); }

/* ====================== GEOMETRIE ====================== */
const R={d:0,side:0,wx:0,cell:0,mx:0,my:0};
let CZ=-1;
function cast(ox,oy,dx,dy){
  let mx=Math.floor(ox), my=Math.floor(oy);
  const ddx=Math.abs(1/(dx||1e-9)), ddy=Math.abs(1/(dy||1e-9));
  let sx,sy,sdx,sdy;
  if(dx<0){sx=-1;sdx=(ox-mx)*ddx}else{sx=1;sdx=(mx+1-ox)*ddx}
  if(dy<0){sy=-1;sdy=(oy-my)*ddy}else{sy=1;sdy=(my+1-oy)*ddy}
  let side=0,c=0,n=0; R.gd=-1;
  while(n++<120){ if(sdx<sdy){sdx+=ddx;mx+=sx;side=0}else{sdy+=ddy;my+=sy;side=1} c=cellAt(mx,my); if(c===10){ if(R.gd<0){ R.gd=side===0?sdx-ddx:sdy-ddy; R.gx=mx; R.gy=my; } c=0; continue; } if(c){ if(CZ>=0&&HAS_H&&CZ>=gh(mx,my)+((CUR.tall&&CUR.tall[my*MW+mx])?2.6:1.3)+.35){ c=0; continue; } break; } }
  const d=side===0?sdx-ddx:sdy-ddy;
  R.d=d;R.side=side;R.cell=c;R.mx=mx;R.my=my;
  const hit=side===0?oy+d*dy:ox+d*dx; R.wx=hit-Math.floor(hit);
  return d;
}
function castZ(e,dx,dy){ CZ=HAS_H?(e.z||0)+.9:-1; const d=cast(e.x,e.y,dx,dy); CZ=-1; return d; }
function canStand(x,y,r){ return !cellAt(Math.floor(x-r),Math.floor(y-r))&&!cellAt(Math.floor(x+r),Math.floor(y-r))&&!cellAt(Math.floor(x-r),Math.floor(y+r))&&!cellAt(Math.floor(x+r),Math.floor(y+r)); }
function stepOK(e,x,y){ if(!HAS_H) return true; const r=.2, m=e.z+.22; return gh(x-r,y-r)<=m&&gh(x+r,y-r)<=m&&gh(x-r,y+r)<=m&&gh(x+r,y+r)<=m; }
function moveEnt(e,dx,dy){ if(canStand(e.x+dx,e.y,.2)&&stepOK(e,e.x+dx,e.y)) e.x+=dx; if(canStand(e.x,e.y+dy,.2)&&stepOK(e,e.x,e.y+dy)) e.y+=dy; }
function hOK(a,b){ return !HAS_H||Math.abs(HGT[a]-HGT[b])<=.2; }
function los(a,t){ const dx=t.x-a.x, dy=t.y-a.y, d=Math.hypot(dx,dy); if(d<.01) return true; CZ=HAS_H?(a.z||0)+.9:-1; cast(a.x,a.y,dx/d,dy/d); CZ=-1; return R.d>=d-.05; }
function losPt(ax,ay,tx,ty){ const dx=tx-ax, dy=ty-ay, d=Math.hypot(dx,dy); if(d<.01) return true; cast(ax,ay,dx/d,dy/d); return R.d>=d-.05; }
function angDiff(a,b){ let d=a-b; while(d>Math.PI)d-=2*Math.PI; while(d<-Math.PI)d+=2*Math.PI; return d; }
function turnTo(e,want,dt,rate){ const d=angDiff(want,e.a), m=rate*dt; e.a+=Math.max(-m,Math.min(m,d)); }
const NB=[[1,0],[-1,0],[0,1],[0,-1]];
function bfsFrom(gx,gy){
  bfsD.fill(-1); let qh=0,qt=0; bfsD[gy*MW+gx]=0; bfsQ[qt++]=gy*MW+gx;
  while(qh<qt){ const c=bfsQ[qh++], cx=c%MW, cy=(c/MW)|0, dd=bfsD[c];
    for(const o of NB){ const nx=cx+o[0], ny=cy+o[1]; if(cellAt(nx,ny)||bfsD[ny*MW+nx]>=0||!hOK(c,ny*MW+nx)) continue; bfsD[ny*MW+nx]=dd+1; bfsQ[qt++]=ny*MW+nx; } }
}
function nextStep(x,y,tx,ty){
  const sx=Math.floor(x), sy=Math.floor(y), gx=Math.floor(tx), gy=Math.floor(ty);
  if(sx===gx&&sy===gy) return {x:tx,y:ty};
  bfsFrom(gx,gy); let best=null,bd=1e9;
  for(const o of NB){ const nx=sx+o[0], ny=sy+o[1]; if(cellAt(nx,ny)||!hOK(sy*MW+sx,ny*MW+nx)) continue; const dd=bfsD[ny*MW+nx]; if(dd>=0&&dd<bd){bd=dd;best={x:nx+.5,y:ny+.5};} }
  return best||{x:tx,y:ty};
}
function findCover(e,fx,fy){ // cellule proche hors de vue du point (fx,fy)
  const sx=Math.floor(e.x), sy=Math.floor(e.y); bfsFrom(sx,sy);
  let best=null,bd=99;
  for(let dy=-8;dy<=8;dy++)for(let dx=-8;dx<=8;dx++){ const cx=sx+dx, cy=sy+dy; if(cellAt(cx,cy)) continue; const d=bfsD[cy*MW+cx]; if(d<1||d>=bd||d>9) continue;
    if(!losPt(fx,fy,cx+.5,cy+.5)){ bd=d; best={x:cx+.5,y:cy+.5}; } }
  return best;
}

/* ====================== ENTITES & MATCH ====================== */
function shuffle(a){ for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];} return a; }
function curW(e){ return WEAPONS[e.weapons[e.cur]]; }
function mkEnt(team,ai,prim,human,name,id,ci,w2){
  const ag=AGENTS[ai]; if(ci==null) ci=team; if(w2==null) w2=PISTOL;
  return {id,team,ci,hex:'rgb('+PAL[ci%8].join(',')+')',skin:human?S.eq.askin:(Math.random()<.5?'as_def':['as_shadow','as_frost','as_def'][Math.random()*3|0]),z:0,vz:0,pitch:0,armor:0,openT:0,rar:[0,0],chestT:null,roam:null,
    ai,agent:ag,human,name,diff:gd,weapons:[prim,w2],cur:0,ammos:[WEAPONS[prim].mag,WEAPONS[w2].mag],
    x:0,y:0,a:0,vx:0,vy:0,hp:ag.hp,maxhp:ag.hp,alive:true,reloadT:0,equipT:0,cd:0,abCd:0,dashT:0,dashDx:0,dashDy:0,shieldT:0,radarT:0,boostT:0,
    flash:0,kick:0,bloom:0,kills:0,walkPh:0,hitShow:0,ads:false,crouch:0,sprint:false,firedLast:false,
    tgt:null,seen:[],senseT:0,own:{},react:0,jit:0,jT:0,strafeT:0,strafeDir:1,pathT:0,step:null,spawnDelay:0,burst:0,pause:0,
    route:[],ri:0,stage:[],holdAng:0,coverPt:null,coverT:0,stuckT:0,seenT:0};
}
const BOTW=[[0,1,2,3,4],[0,0,1,3,3,4],[0,0,1,1,3,4,4],[0,0,0,1,3,3,4,4],[0,0,0,3,3,4,4,4]];
function botPrim(d){ const w=[[0,1,2],[0,1,2,3],[0,0,1,2,3,4],[0,0,1,3,3,4],[0,0,3,4,4,1]][d]; return w[Math.random()*w.length|0]; }
function startMatch(){
  cfg.mode=modeIndex(cfg.type,cfg.fmt); MODE=MODES[cfg.mode]; gd=DLEVELS[cfg.dl|0][1]; if(MODE.ranked) gd=TIERDIFF[Math.min(6,Math.floor(S.rp/100))]; if(MODE.train) gd=0;
  need=cfg.bo===3?2:3; ATK=0; HALF=MODE.ranked?4:3; if(MODE.spike) need=HALF+1; matchDmg=0; dmgPops=[]; killB=null; lastKillT=0; lastStreak=0; finalRank=[]; showBoard=false; score=[0,0]; round=0; feed=[]; matchKills=matchHeads=matchRoundsWon=0; rewardInfo=null; toasts=[]; specId=-1; brPlace=0; storm=null;
  if(MODE.br) return BRG.guest?BRG.startGuest():startBR(); if(MODE.dm) return startDM(); if(MODE.train) return startTrain();
  const myT=cfg.team, enT=1-myT, n=MODE.size, others=shuffle(AGENTS.map((_,i)=>i).filter(i=>i!==cfg.agent));
  ents=[]; let id=0;
  me=mkEnt(myT,cfg.agent,cfg.weapon,true,S.name||'TOI',id++); ents.push(me);
  for(let k=0;k<n-1;k++){ const f=PARTY[k]; ents.push(mkEnt(myT,f?f.ai:others[k],botPrim(gd),false,f?f.name:AGENTS[others[k]].name,id++)); }
  shuffle(AGENTS.map((_,i)=>i)).slice(0,n).forEach(i=>ents.push(mkEnt(enT,i,botPrim(gd),false,AGENTS[i].name,id++)));
  if(MODE.spike) ents.forEach(e=>{ e.money=1000; e.weapons=[PISTOL,PISTOL]; });
  startRound();
}
function assignRoutes(t){
  const bots=ents.filter(e=>e.team===t&&!e.human), lanes=shuffle(LANESET[sd(t)].slice()), D=DIFFS[gd];
  const es=spawns[1-sd(t)], ex=es.reduce((a,p)=>a+p[0],0)/es.length, ey=es.reduce((a,p)=>a+p[1],0)/es.length;
  const ctr=snapOpen(MW/2+(sd(t)?1:-1)*3,MH/2), enemy=snapOpen(ex,ey);
  const base=gd>=3?[8,18,30]:[6+Math.random()*4,16+Math.random()*6,26+Math.random()*8];
  bots.forEach((e,i)=>{
    const L=gd>=3?lanes[i%lanes.length]:lanes[Math.random()*lanes.length|0];
    e.route=gd===0?[enemy]:[...L,ctr,enemy]; e.ri=0; e.holdAng=sd(t)===0?0:Math.PI;
    e.stage=gd===0?[0]:[base[0]+(gd>=3?0:Math.random()*3),base[1],base[2],D.aggr];
    e.chestT=null; const mine=CHESTS.filter(c=>!c.open&&(sd(t)===0?c.x<MW/2:c.x>=MW/2)).sort((a,b)=>Math.hypot(a.x-e.x,a.y-e.y)-Math.hypot(b.x-e.x,b.y-e.y));
    if(mine.length&&Math.random()<[.25,.45,.6,.75,.9][gd]){ e.chestT=mine[Math.min(mine.length-1,i%2)]; }
  });
}
function startRound(){
  if(MODE.spike&&round===HALF){ ATK=1-ATK; ents.forEach(e=>{ e.money=1000; e.weapons=[PISTOL,PISTOL]; e.rar=[0,0]; e.armor=0; }); toast('CHANGEMENT DE CÔTÉ','#5be3ff'); }
  LOOT.length=0; round++; roundT=ROUND_TIME; gT=0; state='freeze'; stateT=MODE.spike?(round===1||round===HALF+1?9:7):3.5; banner=''; TK={}; for(const c of CHESTS){ c.open=false; c.prog=0; }
  [0,1].forEach(t=>{
    const sp=shuffle(spawns[sd(t)].slice());
    ents.filter(e=>e.team===t).forEach((e,i)=>{
      const s=sp[i%sp.length]; e.x=s[0]; e.y=s[1]; e.a=sd(t)===0?0:Math.PI; e.vx=e.vy=0; e.hp=e.maxhp; e.alive=true;
      e.ammos=[WEAPONS[e.weapons[0]].mag,WEAPONS[PISTOL].mag]; e.cur=0; e.plantT=e.defT=0; e.reloadT=e.equipT=e.cd=e.abCd=0;
      e.dashT=e.shieldT=e.radarT=e.boostT=e.flash=e.kick=e.bloom=e.hitShow=0; e.z=e.vz=e.pitch=e.openT=0; if(!MODE.spike){ e.armor=0; e.rar=[0,0]; } e.chestT=null; e.ads=false; e.sprint=false; e.crouch=0;
      e.tgt=null; e.seen=[]; e.own={}; e.step=null; e.pathT=0; e.burst=0; e.pause=0; e.coverPt=null; e.stuckT=0;
      e.spawnDelay=gd>=3?Math.random()*.3:Math.random()*1.2;
    });
    assignRoutes(t);
  });
  if(MODE.spike){ spikeRound(); ents.forEach(botBuy); }
  hitT=hurtT=0; zoomCur=1;
}
function endRound(w,why){
  if(state!=='live') return;
  state='roundEnd'; stateT=3.8; lastRoundWinner=w;
  if(MODE.spike) spikeEconomy(w);
  if(w>=0){ score[w]++; banner=why||('MANCHE '+TEAMS[w].n); if(w===me.team){ matchRoundsWon++; if(me.alive) S.stats.clean++; } } else banner='ÉGALITÉ';
  bannerSub=score[0]+' - '+score[1]; snd('round',1);
}
function aliveCount(t){ let n=0; for(const e of ents) if(e.team===t&&e.alive) n++; return n; }
function hpSum(t){ let n=0; for(const e of ents) if(e.team===t&&e.alive) n+=e.hp; return n; }
function grantMythic(){
  S.owned.ws_divin=S.owned.gl_divin=S.owned.as_divin=1; S.eq.wskin='ws_divin'; S.eq.glove='gl_divin'; S.eq.askin='as_divin'; S.unlimited=true; S.credits=999999999; S.pity=0; mythicT=7; snd('buy',1); save();
}
function finishMatch(){
  matchEndT=performance.now();
  if(MODE.br&&!BRG.guest){ const alive=ents.filter(x=>x.alive&&!x.boss); if(alive.length){ const wt=alive[0].team; for(const m of ents) if(m.team===wt&&!m.boss) m.place=1; }
    const pl=ents.filter(x=>!x.boss); const tm={}; for(const x of pl){ const t=tm[x.team]||(tm[x.team]={t:x.team,p:x.place||99,k:0,d:0,hex:x.hex,me:false,n:[]}); t.p=Math.min(t.p,x.place||99); t.k+=x.kills||0; t.d+=Math.round(x.dmgDone||0); t.me=t.me||x===me; t.n.push(x.name); }
    teamRank=Object.values(tm).sort((a,b)=>a.p-b.p||b.k-a.k).slice(0,6);
    finalRank=pl.slice().sort((a,b)=>((a.place||99)-(b.place||99))||((b.kills||0)-(a.kills||0))).slice(0,6).map(x=>({n:x.name,k:x.kills||0,p:x.place||99,d:Math.round(x.dmgDone||0),me:x===me,hex:x.hex,team:x.team,ally:x.team===me.team})); winTeam=(alive[0]||{}).team; }
  if(BRG.host&&MODE.br) BRG.sendEnd();
  const D=DIFFS[gd]; let win, base, gain;
  if(MODE.br){ win=brPlace===1; const pl=Math.max(1,brPlace); base=30+(Math.max(1,brTeamsN)-pl)*7*BRSZ+matchKills*28+(win?220:0); }
  else if(MODE.dm&&NET.on&&NET.tfmt){ win=!!(NET.tm&&NET.tm.win===me.team); brPlace=win?1:2; base=(win?200:60)+me.kills*8+matchHeads*5; }
  else if(MODE.dm){ const L=ents.slice().sort((a,b)=>b.kills-a.kills); brPlace=L.indexOf(me)+1; win=brPlace===1; base=(win?220:70)+me.kills*8+matchHeads*5; }
  else if(MODE.train){ win=false; base=0; }
  else { win=score[me.team]>score[1-me.team]; base=(win?200:60)+matchKills*8+matchHeads*5+matchRoundsWon*25; if(MODE.size<5) base*=.7; }
  if(MODE.ranked) base*=1.25;
  gain=Math.round(base*D.mult*.42); let rpd=0;
  if(MODE.ranked){ rpd=win?25:-15; S.rp=Math.max(0,S.rp+rpd); }
  if(!S.unlimited) S.credits+=gain; S.stats.matches++;
  if(win){ S.stats.wins++; if(gd>=3) S.stats.hardWin++; if(gd===4) S.stats.impWin++; if(MODE.br) S.stats.brWin++; }
  histPush(win,gain);
  S.pity=(S.pity||0)+1; if(Math.random()<.0012+Math.min(.004,S.pity*.00004)) grantMythic();
  rewardInfo={gain,win,base,mult:D.mult,diff:D.name,rpd,place:brPlace};
  const TMO=MODE.dm&&NET.on&&NET.tfmt; banner=TMO?(NET.tm&&NET.tm.win<0?'ÉGALITÉ':(win?'VICTOIRE !':'DÉFAITE')):((MODE.br||MODE.dm)?(win?(MODE.br?'TOP 1 !':'1ER !'):'#'+brPlace):(win?'VICTOIRE !':'DÉFAITE')); bannerSub=TMO?(NET.tfmt+' · '+(NET.tk?NET.tk[me.team]+' - '+NET.tk[1-me.team]:'')+' · '+me.kills+' éliminations'):((MODE.br||MODE.dm)?(MODE.dm?me.kills+' éliminations':''):score[0]+' - '+score[1]); snd(win?'win':'lose',.9); state='matchEnd'; save();
}

/* ====================== BATTLE ROYALE ====================== */
const BR_PROF=[{n:'AGRESSIF',pref:.6,ag:[.8,1],bold:.9,cov:0,flank:1},{n:'DÉFENSIF',pref:1.25,ag:[.15,.35],bold:.2,cov:1,flank:0},{n:'TACTIQUE',pref:1,ag:[.45,.65],bold:.5,cov:1,flank:1},{n:'SNIPER',pref:1.7,ag:[.2,.4],bold:.25,cov:1,flank:0},{n:'SUPPORT',pref:1,ag:[.35,.55],bold:.4,cov:1,flank:1}];
function startBR(){ nadeReset(); if(typeof G3!=='undefined') G3.flashOn=false;
  ents=[]; let id=0; const names=['Kira','Odin','Lynx','Mako','Zed','Vex','Juno','Rook','Echo','Axel','Nyx','Sol','Pike','Dax','Rin','Bolt','Ash','Cleo','Tano','Ivo','Mira','Hex','Orla','Jett','Ruby','Finn','Lola','Kane','Yuki'];
  me=mkEnt(0,cfg.agent,FIST,true,S.name||'TOI',id++,0,FIST); ents.push(me);
  const SQ=Math.max(BRG.host?BRG.roster.length:1,Math.min(4,cfg.squad|0||1)); BRN=Math.max(10,Math.min(100,cfg.np||30)); BRN=Math.max(SQ*2,Math.floor(BRN/SQ)*SQ); BRSZ=SQ; brTeamsN=BRN/SQ; me.team=0; me.ci=0; me.hex='rgb('+PAL[0].join(',')+')';
  for(let k=1;k<BRN;k++){ const ai=Math.random()*AGENTS.length|0, tm=Math.floor(k/SQ); const e=mkEnt(tm,ai,FIST,false,names[(k-1)%names.length]+'_'+(10+k),id++,tm%8,FIST); e.slot=k%SQ; ents.push(e); }
  me.slot=0;
  for(const e of ents){ e.ammos=[999,999]; e.hp=e.maxhp=100; e.alive=true; e.hb=e.human?3:(e.hb||0); e.hk=e.human?1:0; e.healT=0; if(!e.human){ e.diff=Math.max(1,Math.min(4,gd)); e.hb=Math.random()<.5?1:0; const P=BR_PROF[Math.random()*BR_PROF.length|0]; e.prof=P.n; e.pm=P; e.bold=Math.random()<P.bold; e.aggr=P.ag[0]+Math.random()*(P.ag[1]-P.ag[0]); } }
  mkBosses(ents.length);
  if(BRG.host) BRG.setupRemotes();
  setTimeout(()=>{ if(MODE.br&&!(typeof IS_TOUCH!=='undefined'&&IS_TOUCH)) toast('Maisons à étage : repère-les en orange sur la mini-carte — escalier à l\'intérieur','#ffb04a'); },3500);
  gT=0; roundT=0; TK={}; hitT=hurtT=0; zoomCur=1;
  const SPN=(CUR&&CUR.spawnPts)||null; brSpots=ents.slice(1).map(()=>{ if(SPN&&SPN.length){ const p=SPN[Math.random()*SPN.length|0]; return snapOpen(p[0],p[1]); } return snapOpen(4+Math.random()*(MW-8),4+Math.random()*(MH-8)); });
  dropC={x:MW/2,y:MH/2,t:30}; state='drop';
}
const BOSSES={ scorpion:{name:'SCORPION',hp:650,w:0,rar:3,sc:1.18,dmg:1.15,spd:.9,ci:3,drop:[[0,4],[4,3]]}, yeti:{name:'YÉTI',hp:760,w:2,rar:4,sc:1.28,dmg:1.3,spd:.85,ci:6,drop:[[2,4],[3,4]]}, titan:{name:'TITAN',hp:900,w:1,rar:3,sc:1.3,dmg:1.4,spd:.75,ci:5,drop:[[0,4],[1,4]]}, warden:{name:'GARDIEN',hp:820,w:3,rar:4,sc:1.22,dmg:1.35,spd:.85,ci:2,drop:[[3,4],[4,4]]} };
function mkBosses(id){ const L=(CUR&&CUR.lairs)||[]; L.forEach((l,i)=>{ const B=BOSSES[l.kind]; if(!B) return; const e=mkEnt(100+i,(i*3+1)%AGENTS.length,B.w,false,'☠ '+B.name,id+i,B.ci,PISTOL);
    e.boss=l.kind; e.bscale=B.sc; e.dmgBoost=B.dmg; e.spdMul=B.spd; e.diff=3; e.hp=e.maxhp=B.hp; e.armor=75; e.rar=[B.rar,0]; e.ammos=[999,999]; e.alive=true; e.home={x:l.x,y:l.y}; e.bdrop=B.drop; e.x=l.x; e.y=l.y; e.z=gh(l.x,l.y); e.spawnDelay=0; e.bold=true; ents.push(e); }); }
function dropConfirm(){
  const sp=snapOpen(dropC.x,dropC.y); ents.forEach((e,i)=>{ if(e.boss) return; const s=i===0?sp:(e.remote?snapOpen(sp.x+(Math.random()-.5)*3,sp.y+(Math.random()-.5)*3):brSpots[i-1]); e.x=s.x; e.y=s.y; e.z=gh(s.x,s.y); e.a=Math.random()*6.28; e.vx=e.vy=0; e.spawnDelay=Math.random()*2.5+1; e.pathT=Math.random()*.3; if(e.remote) BRG.teleported(e); });
  const FN=(CUR&&CUR.fin)||null, fp=FN&&FN.length?FN[Math.random()*FN.length|0]:null, fo=fp?snapOpen(fp[0]+(Math.random()-.5)*6,fp[1]+(Math.random()-.5)*6):null, cx=MW/2+(Math.random()-.5)*30, cy=MH/2+(Math.random()-.5)*16, fin=fo?{x:fo.x,y:fo.y}:(Math.random()<.25?{x:MW/2+(Math.random()-.5)*14,y:MH/2+(Math.random()-.5)*10}:{x:12+Math.random()*(MW-24),y:9+Math.random()*(MH-18)});
  storm={cx,cy,r:Math.hypot(MW,MH)*.55,r0:Math.hypot(MW,MH)*.55,r1:Math.hypot(MW,MH)*.55,cx0:cx,cy0:cy,cx1:cx,cy1:cy,ph:-1,t:25,mode:'wait',dur:25,fin};
  state='freeze'; stateT=2.2; banner=''; snd('round',.7);
}
const STORM_R=[44,30,19,11,5], STORM_W=[40,32,26,20,14], STORM_S=[28,24,20,16,12], STORM_D=[1.2,2.2,3.5,5.5,9];
function stormTick(dt){
  const s=storm; if(!s) return; s.t-=dt;
  if(s.mode==='wait'){ if(s.t<=0){ if(s.ph>=4){ s.t=999; return; } s.ph++; s.mode='shrink'; s.dur=s.t=STORM_S[s.ph]; s.r0=s.r; s.cx0=s.cx; s.cy0=s.cy; s.r1=STORM_R[s.ph];
      const allow=Math.max(0,s.r0-s.r1)*.9, fx=s.fin.x-s.cx0, fy=s.fin.y-s.cy0, fd=Math.hypot(fx,fy)||1, mv=Math.min(fd,allow)*(s.ph>=4?1:.85), jx=(Math.random()-.5)*2, jy=(Math.random()-.5)*2; s.cx1=s.cx0+fx/fd*mv+jx; s.cy1=s.cy0+fy/fd*mv+jy; toast('La tempête se referme !','#b48cff'); } }
  else { const k=1-Math.max(0,s.t)/s.dur; s.r=s.r0+(s.r1-s.r0)*k; s.cx=s.cx0+(s.cx1-s.cx0)*k; s.cy=s.cy0+(s.cy1-s.cy0)*k; if(s.t<=0){ s.mode='wait'; s.t=STORM_W[Math.min(4,s.ph)]; } }
  for(const e of ents){ if(!e.alive||e.boss) continue; if(Math.hypot(e.x-s.cx,(e.y-s.cy)*1.0)>s.r){ e.stormT=(e.stormT||0)+dt; if(e.stormT>=.5){ e.stormT-=.5; const dm=STORM_D[Math.max(0,s.ph)]*.5; e.hp-=dm; if(e.human){ hurtT=.3; snd('hit',.3); } else if(e.remote&&BRG.host) BRG.to(e,{k:'hurt',a:0,st:1}); if(e.hp<=0){ e.hp=0; e.alive=false; brDie(e,null); } } } else e.stormT=0; }
}
function brTeamsLeft(){ if(BRG.guest) return BRG.tl; const t=new Set(); for(const x of ents) if(x.alive&&!x.boss) t.add(x.team); return t.size; }
function brDie(v,src){
  if(v.boss){ feed.unshift({a:src?src.name:'?',ah:src?src.hex:'#fff',b:v.name,bh:'#ff8a3a',head:false,t:7}); if(feed.length>6) feed.pop(); for(const d of (v.bdrop||[])) dropLoot(v.x,v.y,d[0],d[1],true); dropLoot(v.x,v.y,PISTOL===5?4:0,4,true);
    if(src&&src.alive){ src.hp=Math.min(src.maxhp,src.hp+60); src.armor=75; if(src.human){ toast('BOSS ÉLIMINÉ : '+v.name.replace('☠ ',''),'#ffb04a'); snd('win',.8); } else if(src.remote) BRG.say(src,'BOSS ÉLIMINÉ : '+v.name.replace('☠ ',''),'#ffb04a','win'); } return; }
  const left=ents.filter(x=>x.alive&&!x.boss).length; const tl=brTeamsLeft(); v.place=left+1; if(BRSZ>1){ if(!ents.some(x=>x.alive&&!x.boss&&x.team===v.team)){ v.tplace=tl+1; for(const m of ents) if(m.team===v.team&&!m.boss&&!m.alive) m.tplace=tl+1; for(const m of ents) if(m.team===v.team&&!m.boss) m.place=tl+1; } else v.place=0; } feed.unshift({a:src?src.name:'Tempête',ah:src?src.hex:'#b48cff',b:v.name,bh:v.hex,head:false,t:5.5}); if(feed.length>6) feed.pop();
  if(v===me) brPlace=BRSZ>1?(me.place||0):left+1;
  if(BRSZ>1&&!ents.some(x=>x.alive&&!x.boss&&x.team===me.team)&&!brPlace) brPlace=tl+1;
  if(tl<=1){ const w=ents.find(x=>x.alive&&!x.boss); if(w&&w.team===me.team) brPlace=1; else if(!brPlace) brPlace=tl+1; if(BRG.host) brPlace=BRG.teamPlace(); finishMatch(); }
}
function brGoal(e){
  if(e.unT>0&&e.roam){ e.unT-=.034; if(Math.hypot(e.roam.x-e.x,e.roam.y-e.y)>2) return e.roam; e.unT=0; }
  const s=storm, D=DIFFS[e.diff]||DIFFS[2];
  if(s&&Math.hypot(e.x-s.cx,e.y-s.cy)>Math.max(2,s.r-(s.mode==='shrink'?9:6))) return {x:s.cx,y:s.cy,flee:1};
  const armed=e.weapons[0]!==FIST||e.weapons[1]!==FIST, hurt=e.hp<55;
  /* escouade : rester groupé autour du chef (le joueur, ou le coéquipier au plus petit slot), chacun sur un angle différent */
  let lead=null; if(BRSZ>1&&!e.human){ for(const o of ents){ if(o!==e&&o.alive&&o.team===e.team&&!o.boss&&(!lead||o.slot<lead.slot)) lead=o; } if(lead&&lead.slot>e.slot&&!lead.human) lead=null; }
  if(lead){ const dl=Math.hypot(lead.x-e.x,lead.y-e.y), a=lead.a+Math.PI+(e.slot-1.5)*1.1, off=4+e.slot*.8; if(dl>(armed?14:10)) return snapOpen(lead.x+Math.cos(a)*off,lead.y+Math.sin(a)*off); e.mateAt=lead; }
  /* blessé : on cherche des soins, sinon on se planque */
  if(hurt){ let bc=null,bd=1e9; for(const c of CHESTS){ if(c.open||c.type!=='heal') continue; const d=Math.hypot(c.x-e.x,c.y-e.y); if(d<bd&&d<50){bd=d;bc=c;} } if(bc) return {x:bc.x,y:bc.y,chest:bc}; }
  /* butin au sol à proximité */
  if(!armed||Math.random()<.02){ let bl=null,bd=armed?18:45; for(const l of LOOT){ const d=Math.hypot(l.x-e.x,l.y-e.y); if(d<bd){bd=d;bl=l;} } if(bl){ if(bd<1.1){ giveWeapon(e,bl.wi,bl.r); LOOT.splice(LOOT.indexOf(bl),1); } else return {x:bl.x,y:bl.y}; } }
  const need=!armed||hurt;
  const c=nearestChest(e,need?(armed?70:160):(e.aggr>.6?10:20)); if(c&&(!armed||c.type!=='heal'||e.hp<90)){ e.rush=false; return {x:c.x,y:c.y,chest:c}; }
  if(!armed){ let bt=null,bd=1e9; for(const o of ents){ if(o===e||!o.alive||o.boss||o.team===e.team) continue; const d=Math.hypot(o.x-e.x,o.y-e.y); if(d<bd){bd=d;bt=o;} } if(bt){ e.rush=true; return {x:bt.x,y:bt.y}; } }
  /* chasse : bot armé et en forme → va vers l'ennemi le plus proche (tiers-partie, accrochages) */
  if(armed&&e.hp>=50&&gT>6){ if(!e.huntT||e.huntT<=0){ e.huntT=3+Math.random()*3; let bt=null,bd=(30+e.aggr*55)*(D.hear?1:.6); for(const o of ents){ if(o===e||!o.alive||o.boss||o.team===e.team) continue; const d=Math.hypot(o.x-e.x,o.y-e.y); if(d<bd){bd=d;bt=o;} } e.huntO=bt; } e.huntT-=0.03; if(e.huntO&&e.huntO.alive) return {x:e.huntO.x,y:e.huntO.y}; }
  if(lead&&Math.hypot(lead.x-e.x,lead.y-e.y)>6) return snapOpen(lead.x+Math.cos(lead.a+Math.PI+(e.slot-1.5)*1.1)*(4+e.slot*.8),lead.y+Math.sin(lead.a+Math.PI+(e.slot-1.5)*1.1)*(4+e.slot*.8));
  if(!e.roam||Math.hypot(e.roam.x-e.x,e.roam.y-e.y)<2||Math.random()<.002){ const a=Math.random()*6.28, r=Math.random()*(s?Math.max(3,s.r-8):20); e.roam=snapOpen((s?s.cx:MW/2)+Math.cos(a)*r,(s?s.cy:MH/2)+Math.sin(a)*r*.7); }
  return e.roam;
}

function dropUpdate(dt){
  { const SPN=(CUR&&CUR.spawnPts)||null, q=SPN&&SPN.length?SPN[Math.random()*SPN.length|0]:null, rp=q?snapOpen(q[0],q[1]):snapOpen(6+Math.random()*(MW-12),6+Math.random()*(MH-12)); dropC.x=rp.x; dropC.y=rp.y; dropConfirm(); return; }
  dropC.t-=dt; const i=inp, sp=22*dt;
  dropC.x+=(i.mx*sp)+(i.mdxRaw||0)*.05; dropC.y+=(-i.my*sp)+(i.mdyRaw||0)*.05;
  if(keys.ArrowLeft) dropC.x-=sp; if(keys.ArrowRight) dropC.x+=sp; if(keys.ArrowUp) dropC.y-=sp; if(keys.ArrowDown) dropC.y+=sp;
  dropC.x=Math.max(2,Math.min(MW-2,dropC.x)); dropC.y=Math.max(2,Math.min(MH-2,dropC.y));
  if(i.confirm||i.click||i.jump&&!AUTOPLAY||dropC.t<=0||AUTOPLAY) dropConfirm();
}
function btnBoard(){ const g=getPad(); return !!(g&&g.buttons[8]&&g.buttons[8].pressed); }
function histPush(win,gain){ try{ S.hist.unshift({t:Date.now(),mode:MODE.name,map:CUR?CUR.name:'',win,gain,k:me.kills,d:me.deaths||0,sc:MODE.br||MODE.dm?('#'+brPlace):(score[0]+'-'+score[1]),rp:rewardInfo?rewardInfo.rpd:0}); S.hist.length=Math.min(S.hist.length,20); S.xp=(S.xp||0)+Math.round(gain*.6+me.kills*5); }catch(e){} }
function update(dt){
  readInput(dt);
  if(LD.busy&&state!=='menu'){ return; }
  if(state==='menu'){ menuInput(); return; }
  if(BRG.guest&&BRG.on){ BRG.tick(dt); return; }
  if(NET.on){ netTick(dt); return; }
  if(state==='menu_pending') state='freeze';
  const HG=BRG.host&&BRG.on;
  if(HG) BRG.hostSend(dt);
  if(inp.pause&&(state==='live'||state==='freeze'||state==='roundEnd')){ paused=!paused; if(paused){ try{ document.exitPointerLock&&document.exitPointerLock(); }catch(e){} } if(!HG) return; }
  if(paused){ if(inp.back){ if(HG) BRG.hostQuit(); else showMenu(); return; } if(!HG) return; }
  if(state==='matchEnd'){ if(inp.confirm||inp.back||inp.click) showMenu(); return; }
  if(state==='drop'){ dropUpdate(dt); return; }
  mythicT=Math.max(0,mythicT-dt); for(const t of toasts) t.t-=dt; toasts=toasts.filter(t=>t.t>0);
  if(HG) BRG.hostFrame(dt);
  for(const e of ents) tickEnt(e,dt);
  for(const f of feed) f.t-=dt; feed=feed.filter(f=>f.t>0);
  hitT=Math.max(0,hitT-dt); hurtT=Math.max(0,hurtT-dt); shake=Math.max(0,shake-dt*1.5);
  if(me&&!me.alive&&(state==='live'||state==='roundEnd')){ if(inp.l1||inp.r1||inp.left||inp.right||inp.click){ specCycle((inp.l1||inp.left)?-1:1); } }
  if(MODE.br&&me&&!me.alive&&state==='live'&&(inp.confirm||inp.back)){ if(BRG.host&&BRG.guestsAlive()){ if(!BRG.nagT||performance.now()-BRG.nagT>3000){ BRG.nagT=performance.now(); toast('Tes amis jouent encore : tu les regardes (pause → quitter pour arrêter pour tous)','#ffb04a'); } } else finishMatch(); return; }
  showBoard=!!keys[keyOf('board')]||btnBoard();
  if(state==='freeze'){ buyInput(); stateT-=dt; playerUpdate(dt); if(stateT<=0){ state='live'; snd('round',.6); } }
  else if(state==='live'){
    gT+=dt;
    if(AUTOPLAY) botUpdate(me,dt); else if(!(paused&&HG)) playerUpdate(dt);
    for(const e of ents) if(!e.human&&!e.remote) botUpdate(e,dt);
    if(HG) BRG.hostPre(dt);
    separate();
    if(MODE.br||MODE.train){ nadeTick(dt); }
    if(MODE.br){ stormTick(dt); }
    else if(MODE.dm){ dmTick(dt); }
    else if(MODE.train){ trainTick(dt); }
    else if(MODE.spike){ roundT-=dt; spikeTick(dt); }
    else {
      roundT-=dt;
      const a0=aliveCount(0), a1=aliveCount(1);
      if(a0===0||a1===0) endRound(a0===0&&a1===0?-1:(a0===0?1:0));
      else if(roundT<=0){ const h0=hpSum(0), h1=hpSum(1); endRound(a0!==a1?(a0>a1?0:1):(h0===h1?-1:(h0>h1?0:1))); }
    }
  } else if(state==='roundEnd'){
    stateT-=dt; playerUpdate(dt);
    if(stateT<=0){ const w=lastRoundWinner; if(w>=0&&score[w]>=need) finishMatch(); else startRound(); }
  }
}

let last=performance.now();
function frame(now){ const dt=Math.min(.05,(now-last)/1000); last=now; try{ update(dt); if(state==='menu'&&!(G3.ok&&G3.active())) bgFx(now); render(); }catch(err){ console.error(err); } requestAnimationFrame(frame); }
renderLobby(); requestAnimationFrame(frame);

