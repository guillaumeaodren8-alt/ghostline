'use strict';
/* Armes, raretés, hitboxes, coffres et combat */
const WEAPONS=[
 {id:'ar',type:'rifle',name:'AR-7 Fusil d\'assaut',dmg:26,rate:.12,mag:30,reload:2.1,spread:.009,hip:.014,pellets:1,auto:true,zoom:1.5},
 {id:'smg',type:'smg',name:'SMG-9',dmg:14,rate:.075,mag:35,reload:1.8,spread:.02,hip:.02,pellets:1,auto:true,zoom:1.3},
 {id:'sg',type:'shotgun',name:'SG-12 Pompe',dmg:13,rate:.85,mag:6,reload:2.7,spread:.045,hip:.035,pellets:8,auto:false,zoom:1.2,falloff:true},
 {id:'dmr',type:'dmr',name:'M-14 Tireur d\'élite',dmg:48,rate:.42,mag:10,reload:2.4,spread:.003,hip:.03,pellets:1,auto:false,zoom:2.3},
 {id:'sn',type:'sniper',name:'LR-90 Sniper',dmg:70,rate:1.3,mag:5,reload:3.1,spread:.0015,hip:.06,pellets:1,auto:false,zoom:3.6,scope:true},
 {id:'pi',type:'pistol',name:'P-12 Pistolet',dmg:26,rate:.2,mag:12,reload:1.5,spread:.007,hip:.012,pellets:1,auto:false,zoom:1.35},
 {id:'fist',type:'fist',name:'Poings',dmg:18,rate:.45,mag:999,reload:0,spread:0,hip:0,pellets:1,auto:true,zoom:1,melee:1.3}
];
const FIST=6;
const RAR=[{n:'Commun',c:'#d0d0d0',m:1},{n:'Peu commun',c:'#5adf5a',m:1.1},{n:'Rare',c:'#4aa8ff',m:1.2},{n:'Épique',c:'#c070ff',m:1.35},{n:'Légendaire',c:'#ffc83a',m:1.55}];
const PISTOL=5;
/* Hitboxes : multiplicateurs par zone, configurables par arme via w.hb = {head,body,leg} */
const HITBOX={head:4,body:1,leg:.8}, HIT_HEAD_Z=.54, HIT_LEG_Z=.24;
const HIT_OVERRIDE={sg:{head:1.5},sn:{head:1.8,leg:.95},smg:{head:2.5},pi:{head:3},dmr:{head:3}};
WEAPONS.forEach(w=>{ w.hb=Object.assign({},HITBOX,HIT_OVERRIDE[w.id]||{},w.hb||{}); });

/* ====================== COFFRES / ARMES / ARMURE ====================== */
function giveWeapon(e,wi,r){
  let s; if(e.weapons[0]===FIST) s=0; else if(e.weapons[1]===FIST) s=1; else s=e.cur;
  e.weapons[s]=wi; e.rar[s]=r; e.ammos[s]=WEAPONS[wi].mag; e.reloadT=0; if(s!==e.cur&&e.weapons[e.cur]===FIST) switchTo(e,s);
}
function rollRar(minR){ const w=[50,28,14,6,2], r=Math.random()*100; let a=0; for(let i=0;i<5;i++){ a+=w[i]; if(r<a) return Math.max(i,minR||0); } return Math.max(0,minR||0); }
/* ====================== BUTIN AU SOL (style Fortnite : on choisit de ramasser ou non) ====================== */
let LOOT=[], nearLoot=null;
function dropLoot(x,y,wi,r,spread){ if(wi==null||wi===FIST) return; const a=Math.random()*6.28, d=spread===false?0:.35+Math.random()*.25;
  const nx=x+Math.cos(a)*d, ny=y+Math.sin(a)*d, ok=(typeof cellAt==='function')?cellAt(Math.floor(nx),Math.floor(ny))===0:true;
  LOOT.push({x:ok?nx:x,y:ok?ny:y,wi,r:r||0,t:0,ph:Math.random()*6.28}); if(LOOT.length>48) LOOT.shift(); }
function nearestLoot(e,r){ let best=null,bd=r*r; for(const l of LOOT){ const d=(l.x-e.x)**2+(l.y-e.y)**2; if(d<bd){bd=d;best=l;} } return best; }
function pickLoot(e,l){ const i=LOOT.indexOf(l); if(i<0) return; LOOT.splice(i,1);
  let s=e.weapons[0]===FIST?0:e.weapons[1]===FIST?1:e.cur; const old=e.weapons[s], oldR=e.rar[s];
  if(old!==FIST&&old!=null) dropLoot(e.x,e.y,old,oldR);
  e.weapons[s]=l.wi; e.rar[s]=l.r; e.ammos[s]=WEAPONS[l.wi].mag; e.reloadT=0; if(s!==e.cur) switchTo(e,s); else { e.equipT=.45; e.firedLast=true; }
  if(e.human){ snd('buy',.9); toast(RAR[l.r].n+' · '+WEAPONS[l.wi].name,RAR[l.r].c); } else if(e.remote) BRG.say(e,RAR[l.r].n+' · '+WEAPONS[l.wi].name,RAR[l.r].c,'buy'); }
/* ====================== SOINS (inventaire dédié, style Fortnite) ====================== */
const HEALS={band:{n:'Bandage',hp:25,t:1,key:'hb',max:15},kit:{n:'Kit de soins',hp:75,t:2,key:'hk',max:4}};
function healStart(e,k){ if(!MODE.br||!e.alive||e.healT>0) return false; const H=HEALS[k], say=s=>{ if(e.human) toast(s,'#ff9a9a'); else if(e.remote) BRG.say(e,s,'#ff9a9a'); }; if(e.hp>=e.maxhp-.5){ say('PV déjà au maximum'); return false; } if(!(e[H.key]>0)){ say('Aucun '+H.n.toLowerCase()+' en stock'); return false; } e.healK=k; e.healT=e.healDur=H.t; e.reloadT=0; e.ads=false; return true; }
function healAuto(e){ const miss=e.maxhp-e.hp; if((e.hk||0)>0&&(miss>=60||!(e.hb>0))) return healStart(e,'kit'); if((e.hb||0)>0) return healStart(e,'band'); return healStart(e,'kit'); }
function healTick(e,dt){ if(!(e.healT>0)) return; if(!e.alive){ e.healT=0; return; } e.healT-=dt; if(e.healT<=0){ e.healT=0; const H=HEALS[e.healK]; if(H&&e[H.key]>0){ e[H.key]--; e.hp=Math.min(e.maxhp,e.hp+H.hp); if(e.human){ snd('buy',.8); toast('+'+H.hp+' PV','#58e08a'); } else if(e.remote) BRG.say(e,'+'+H.hp+' PV','#58e08a','buy'); } } }
function giveHeal(e,k,n){ const H=HEALS[k]; e[H.key]=Math.min(H.max,(e[H.key]||0)+n); }
function openChest(e,c){
  if(c.open) return; c.open=true; c.prog=0; if(e.human) snd('buy',.9); else if(e.remote) BRG.say(e,'','','buy');
  const say=(s,col)=>{ if(e.human) toast(s,col); else if(e.remote) BRG.say(e,s,col); };
  if(c.type==='heal'&&MODE.br){ const nb=2+(Math.random()*3|0); giveHeal(e,'band',nb); const kk=Math.random()<.55; if(kk) giveHeal(e,'kit',1); e.armor=Math.min(75,e.armor+25); say('+ '+nb+' bandages'+(kk?' · + kit de soins':''),'#58e08a'); }
  else if(c.type==='heal'){ e.hp=Math.min(e.maxhp,e.hp+55); e.armor=Math.min(75,e.armor+(MODE.br?35:25)); say('+ Soins & armure','#58e08a'); }
  else { const pool=MODE.br?[0,1,2,3,4,4,5]:[0,1,2,3,4], wi=pool[Math.random()*pool.length|0]; let r=rollRar(c.type==='power'?2:0); if(wi===PISTOL) r=Math.min(r,2);
    if(e.human){ dropLoot(c.x,c.y,wi,r,false); if(Math.random()<.6) dropLoot(c.x,c.y,pool[Math.random()*pool.length|0],rollRar(0)); say('Butin au sol — F pour ramasser','#ffd24a'); e.armor=Math.min(75,e.armor+15); }
    else { giveWeapon(e,wi,r); if(Math.random()<.5){ e.hp=Math.min(e.maxhp,e.hp+25); } e.armor=Math.min(75,e.armor+15); } }
  if(MODE.br&&c.type!=='heal'){ const pr=c.type==='power'?1.7:1; if(Math.random()<.16*pr){ giveNade(e,'frag',1); say('+ Grenade explosive','#ffb04a'); } if(Math.random()<.2*pr){ giveNade(e,'smoke',1); say('+ Grenade fumigène','#cfd6e6'); } }
  if(MODE.br&&c.type!=='heal'&&Math.random()<.4){ const nb=1+(Math.random()*2|0); giveHeal(e,'band',nb); say('+ '+nb+' bandage'+(nb>1?'s':''),'#58e08a'); }
  if(e.human&&!S.unlimited&&Math.random()<.0002) grantMythic();
}
function nearestChest(e,r){ let best=null,bd=r*r; for(const c of CHESTS){ if(c.open) continue; const d=(c.x-e.x)**2+(c.y-e.y)**2; if(d<bd){bd=d;best=c;} } return best; }

/* ====================== COMBAT ====================== */
function specList(){ const al=ents.filter(e=>e.alive&&e!==me&&!e.boss); const mates=al.filter(e=>e.team===me.team); return mates.length?mates:al; }
function specCycle(d){ const L=specList(); if(!L.length) return; let i=L.findIndex(e=>e.id===specId); i=i<0?0:(i+d+L.length)%L.length; specId=L[i].id; }
function viewer(){ if(!me) return {x:14,y:10,a:0,vx:0,vy:0,walkPh:0,z:0,pitch:0}; if(me.alive) return me; const L=specList(); let f=L.find(e=>e.id===specId); if(!f&&L.length){ f=L[0]; specId=f.id; } return f||me; }
function switchTo(e,i){ if(i===e.cur||!e.alive) return; if(e.healT>0){ e.healT=0; if(e.human) toast('Soin interrompu','#ffb4b4'); } e.cur=i; e.reloadT=0; e.equipT=.45; e.ads=false; e.firedLast=true; if(e.human) snd('sw',.7); }
function startReload(e){ const w=curW(e); if(e.reloadT>0||e.ammos[e.cur]>=w.mag||e.equipT>0) return; e.reloadT=w.reload; e.ads=false; snd('reload',e.human?.7:.3*Math.max(0,1-Math.hypot(e.x-viewer().x,e.y-viewer().y)/14)); }
function onNoise(src,rad){
  for(const o of ents){ if(o.team===src.team||!o.alive||o.human) continue; const D=DIFFS[o.diff]; if(!D.hear) continue;
    const d=Math.hypot(o.x-src.x,o.y-src.y); if(d>Math.min(rad,D.hear)) continue;
    const err=(gd>=4?.4:gd>=3?1.2:2.5); (D.share?tk(o.team):o.own)[src.id]={x:src.x+(Math.random()-.5)*err,y:src.y+(Math.random()-.5)*err,t:gT}; }
}
function shoot(e,extra,dmgMul){
  const w=curW(e); if(MODE.train&&e.human){ TR.shots++; if(TR.t0==null) TR.t0=TR.t; } e.ammos[e.cur]--; e.cd=w.rate/(e.boostT>0?1.8:1); e.flash=w.melee?0:.07; e.kick=1; e.bloom=Math.min(.045,e.bloom+(w.auto?.004:.01));
  const v=viewer(), dv=Math.hypot(e.x-v.x,e.y-v.y), rm=RAR[e.rar[e.cur]||0].m, mel=w.melee||0;
  snd(mel?'sw':'shot',e.human?1:.7*Math.max(0,1-dv/26),{w:w.type,pan:(e.human||dv<.5)?0:Math.sin(Math.atan2(e.y-v.y,e.x-v.x)-v.a)});
  onNoise(e,mel?4:(w.pellets>1||w.scope?20:16));
  const eye=.5+e.z-(e.crouch||0)*.08;
  for(let p=0;p<w.pellets;p++){
    const ang=e.a+(Math.random()-.5)*2*(w.spread+extra), dx=Math.cos(ang), dy=Math.sin(ang), wall=castZ(e,dx,dy), gd=R.gd, gx=R.gx, gy=R.gy, sl=e.pitch+(Math.random()-.5)*2*(w.spread+extra)*.8;
    let best=null,bt=mel?Math.min(wall,mel):wall,bz=0;
    for(const o of ents){ if(o.team===e.team||!o.alive) continue; const vx=o.x-e.x, vy=o.y-e.y, t=vx*dx+vy*dy; if(t<.1||t>bt) continue; const perp=Math.abs(vx*dy-vy*dx); if(perp>=(mel?.42:.23*(o.bscale||1))) continue;
      const hh=(eye+sl*t-o.z)/(o.bscale||1); if(hh<-.03||hh>.66) continue; best=o;bt=t;bz=hh; }
    if(gd>=0&&gd<bt&&!mel&&map[gy]&&map[gy][gx]===10) breakGlass(gx,gy,dx,dy);
    if(typeof G3!=='undefined'&&G3.ok) G3.onShot(e,w,dx,dy,sl,bt,best,eye);
    if(BRG.host) BRG.evShot(e,ang,sl,bt,best);
    if(best){ const perpH=Math.abs((best.x-e.x)*dy-(best.y-e.y)*dx), zone=mel?'body':(bz>HIT_HEAD_Z&&perpH<.16?'head':(bz<HIT_LEG_Z?'leg':'body')), head=zone==='head'; let dmg=w.dmg*dmgMul*rm*w.hb[zone]; if(w.falloff) dmg*=Math.max(.25,1-bt/9); damage(best,dmg,e,head,w,zone); }
  }
  if(e.ammos[e.cur]<=0&&!mel) startReload(e);
}
/* retour de combat (chiffres + bannière) — commun au jeu local et aux événements confirmés par le serveur */
function fbHit(v,dd,head){ const nw=performance.now(), dv=Math.round(Math.max(1,dd)), pp=dmgPops.find(q=>q.e===v&&!q.done&&nw-q.t<380&&nw-q.t0<750);
  if(pp){ pp.d+=dv; pp.h=pp.h||!!head; pp.t=nw; } else { dmgPops.push({t:nw,t0:nw,d:dv,h:!!head,e:v,jx:(Math.random()-.5)*36}); if(dmgPops.length>10) dmgPops.shift(); } }
function fbKill(v,head,w){ const nw=performance.now(); for(const q of dmgPops) if(q.e===v) q.done=true; const st=(nw-lastKillT<4500)?lastStreak+1:1; lastKillT=nw; lastStreak=st; killB={t:nw,n:v.name,h:!!head,w:((w&&w.name)||'').split(' ')[0],s:st}; }
function damage(v,amt,src,head,w,zone){
  if(!v.alive) return; if(NET.on) return; if(MODE.br&&BRSZ>1&&src&&src!==v&&src.team===v.team) return; if(MODE.train&&v.human) return; if(v.shieldT>0) amt*=(MODE.dm&&v.shieldT>1.2?0:.4);
  if(MODE.train&&src&&src.human){ if(TR.lastHitShot!==TR.shots){ TR.lastHitShot=TR.shots; TR.hits++; if(TR.t0!=null){ TR.tl.push(TR.t-TR.t0); TR.t0=null; } } if(head&&TR.lastHeadShot!==TR.shots){ TR.lastHeadShot=TR.shots; TR.heads++; } TR.dmg+=Math.min(amt,Math.max(0,v.hp)); }
  if(v.armor>0&&!head){ const ab=Math.min(v.armor,amt*.6); v.armor-=ab; amt-=ab; }
  v.hp-=amt; if(v.healT>0&&amt>0){ v.healT=0; if(v.human) toast('Soin interrompu !','#ffb4b4'); else if(v.remote) BRG.say(v,'Soin interrompu !','#ffb4b4'); }
  if(BRG.host){ if(v.remote) BRG.to(v,{k:'hurt',a:src?+Math.atan2(src.y-v.y,src.x-v.x).toFixed(2):0}); if(src&&src.remote&&src!==v){ BRG.to(src,{k:'hit',id:v.id,d:+Math.min(amt,Math.max(0,v.hp+amt)).toFixed(1),h:head?1:0}); } }
  if(v.human){ hurtT=.7; hurtAng=Math.atan2(src.y-v.y,src.x-v.x); shake=Math.max(shake,.25); snd('hit',.6); }
  if(src&&!src.boss) src.dmgDone=(src.dmgDone||0)+Math.min(amt,Math.max(0,v.hp+amt)); if(src.human){ hitT=.18; hitHead=head; v.hitShow=1.5; snd(head?'head':'hit',.8); const dd=Math.min(amt+0,Math.max(0,v.hp+amt)); matchDmg+=Math.max(0,dd); fbHit(v,dd,head); }
  if(v.hp<=0){ v.hp=0; v.alive=false; if(v.weapons&&v.weapons[v.cur]!==FIST) dropLoot(v.x,v.y,v.weapons[v.cur],v.rar[v.cur],true); if(src!==v) src.kills++; v.deaths=(v.deaths||0)+1;
    if(BRG.host&&src.remote&&src!==v) BRG.to(src,{k:'kill',id:v.id,h:head?1:0,w:w?WEAPONS.indexOf(w):-1});
    if(src.human&&src!==v){ matchKills++; S.stats.kills++; if(head){ matchHeads++; S.stats.heads++; } if(w&&w.type==='sniper') S.stats.snKills++; snd('kill',.9); fbKill(v,head,w); }
    if(MODE.br) brDie(v,src); else if(MODE.dm) dmKill(v,src); else if(MODE.train) trainKill(v,src); else { feed.unshift({a:src.name,ah:src.hex,b:v.name,bh:v.hex,head,t:5.5}); if(feed.length>6) feed.pop(); } }
}
function useAbility(e){
  if(e.abCd>0||!e.alive) return; const k=e.agent.ab.kind;
  if(k==='dash'){ e.dashT=.25; const l=Math.hypot(e.vx,e.vy); if(l>.2){e.dashDx=e.vx/l;e.dashDy=e.vy/l;}else{e.dashDx=Math.cos(e.a);e.dashDy=Math.sin(e.a);} }
  else if(k==='shield') e.shieldT=4; else if(k==='radar') e.radarT=3.5; else if(k==='boost') e.boostT=3; else if(k==='heal') e.hp=Math.min(e.maxhp,e.hp+50);
  e.abCd=e.agent.ab.cd; if(e.human){ snd('ab',.9); S.stats.abil++; }
}
function tickEnt(e,dt){
  e.cd=Math.max(0,e.cd-dt); e.abCd=Math.max(0,e.abCd-dt); e.pause=Math.max(0,e.pause-dt); e.dashT=Math.max(0,e.dashT-dt); e.shieldT=Math.max(0,e.shieldT-dt);
  e.radarT=Math.max(0,e.radarT-dt); e.boostT=Math.max(0,e.boostT-dt); e.equipT=Math.max(0,e.equipT-dt); e.hitShow=Math.max(0,e.hitShow-dt);
  if(!e.remote){ const g=gh(e.x,e.y); if(e.z>g+.001||e.vz>0){ e.vz-=9.5*dt; e.z+=e.vz*dt; if(e.z<=g&&e.vz<=0){ e.z=g; e.vz=0; } } else if(e.z<g) e.z=Math.min(g,e.z+dt*2.6); else e.z=g; }
  e.flash=Math.max(0,e.flash-dt); e.kick=Math.max(0,e.kick-dt*6); e.bloom=Math.max(0,e.bloom-dt*.05);
  if(e.reloadT>0){ e.reloadT-=dt; if(e.reloadT<=0){e.reloadT=0;e.ammos[e.cur]=curW(e).mag;} }
  if(e.alive&&state==='live'&&Math.hypot(e.vx,e.vy)>.9&&onGround(e)&&(e.crouch||0)<.5){ const ph=Math.floor(e.walkPh/1.6); if(ph!==e.stepI){ e.stepI=ph; const v=viewer(), dv=Math.hypot(e.x-v.x,e.y-v.y); if(dv<15&&e!==v) snd('step',.55*(1-dv/15),{pan:Math.sin(Math.atan2(e.y-v.y,e.x-v.x)-v.a),surf:curTheme===6?'metal':curTheme===2?'sand':'conc'}); else if(e===v) snd('step',.35,{surf:curTheme===6?'metal':curTheme===2?'sand':'conc'}); } }
}

function breakGlass(x,y,dx,dy){ map[y][x]=0; if(BRG.host) BRG.ev({k:'gl',x,y,dx:+dx.toFixed(2),dy:+dy.toFixed(2)},x,y); if(typeof G3!=='undefined'&&G3.ok&&G3.onGlass) G3.onGlass(x,y,dx,dy); try{ snd('impact',.9); }catch(e){} }

/* ====================== GRENADES (explosive + fumigène) ====================== */
const NADE_W={name:'Grenade',type:'nade'}, NADE_MAX=2, FRAG_R=7, FRAG_DMAX=175, FRAG_EXP=1.8, SMOKE_R=4.4, SMOKE_LIFE=13;
let NADES=[], SMOKES=[], nadeFlash=0, disorT=0, nadeLog=[];
function nades(e){ return e.gn||(e.gn={frag:0,smoke:0,sel:'frag'}); }
function giveNade(e,k,n){ const g=nades(e); const had=g[k]; g[k]=Math.min(NADE_MAX,g[k]+n); if(!g[g.sel]&&g[k]>0) g.sel=k; return g[k]>had; }
function cycleNade(e){ const g=nades(e); g.sel=g.sel==='frag'?'smoke':'frag'; if(e.human) snd('sw',.5); }
function throwNade(e){ const g=nades(e); let k=g.sel; if(g[k]<=0){ k=k==='frag'?'smoke':'frag'; if(g[k]<=0){ if(e.human) toast('Aucune grenade','#ff9a9a'); else if(e.remote) BRG.say(e,'Aucune grenade','#ff9a9a'); return false; } g.sel=k; } if(e.nadeCd>0||!e.alive) return false; if(e.healT>0){ e.healT=0; if(e.human) toast('Soin interrompu','#ffb4b4'); } g[k]--; e.nadeCd=.9;
  const a=e.a, p=Math.max(-.5,Math.min(.9,Math.atan(e.pitch||0))), sp=11, cp=Math.cos(p);
  NADES.push({o:e,k,x:e.x+Math.cos(a)*.4,y:e.y+Math.sin(a)*.4,z:(e.z||0)+.55,vx:Math.cos(a)*cp*sp+(e.vx||0)*.5,vy:Math.sin(a)*cp*sp+(e.vy||0)*.5,vz:Math.sin(p)*sp+2.2,t:0,fuse:k==='frag'?2.3:1.2});
  if(e.human) snd('sw',.7); else onNoise&&onNoise(e,6); return true; }
function smokeAt(s){ const g=Math.pow(Math.min(1,s.t/2.2),.65), fade=s.t>SMOKE_LIFE-4?Math.max(0,(SMOKE_LIFE-s.t)/4):1; return {r:SMOKE_R*g,fade}; }
function smokeBlocks(ax,ay,bx,by){ for(const s of SMOKES){ if(s.t<.5) continue; const m=smokeAt(s); if(m.fade<.3) continue; const r=m.r*.85, dx=bx-ax, dy=by-ay, l2=dx*dx+dy*dy; let t=l2>0?((s.x-ax)*dx+(s.y-ay)*dy)/l2:0; t=Math.max(0,Math.min(1,t)); const px=ax+dx*t-s.x, py=ay+dy*t-s.y; if(px*px+py*py<r*r) return true; } return false; }
function inSmoke(x,y,pad){ for(const s of SMOKES){ const m=smokeAt(s); if(m.fade>.3&&Math.hypot(x-s.x,y-s.y)<m.r+(pad||0)) return true; } return false; }
function fragDamage(d,blocked){ let dm=FRAG_DMAX*Math.pow(Math.max(0,1-d/FRAG_R),FRAG_EXP); if(blocked&&d>1) dm*=.3; return dm; }
function detonate(n){
  const x=n.x,y=n.y,z=n.z;
  if(BRG.host) BRG.ev({k:'dt',x:+x.toFixed(2),y:+y.toFixed(2),z:+z.toFixed(2),n:n.k==='smoke'?1:0},x,y);
  if(n.k==='smoke'){ SMOKES.push({x,y,z:Math.max(0,z-.05),t:0}); if(SMOKES.length>4) SMOKES.shift(); snd('explode',.25); if(typeof G3!=='undefined'&&G3.nadeFx) G3.nadeFx(x,y,z,'smoke'); return; }
  snd('explode',1); if(typeof G3!=='undefined'&&G3.nadeFx) G3.nadeFx(x,y,z,'frag');
  for(const e of ents){ if(!e.alive||e.boss&&false) continue; const d=Math.hypot(e.x-x,e.y-y,((e.z||0)+.4)-z); if(d>FRAG_R) continue;
    const blocked=!losPt(x,y,e.x,e.y); let dm=fragDamage(d,blocked); if(dm<1) continue; const k=Math.max(0,1-d/FRAG_R);
    if(e.human){ shake=Math.max(shake,.4+2.4*k); nadeFlash=Math.max(nadeFlash,Math.min(1,k*2.2)); if(k>.45&&!blocked){ disorT=Math.max(disorT,1.2+3*k); snd('ring',.9); } const ax=e.x-x, ay=e.y-y, al=Math.hypot(ax,ay)||1; e.vx+=ax/al*5*k; e.vy+=ay/al*5*k; e.vz=Math.max(e.vz||0,1.4*k); e.kick=Math.max(e.kick||0,k); }
    else { e.pause=Math.max(e.pause||0,.5*k); if(e.remote&&BRG.host){ const ax=e.x-x, ay=e.y-y, al=Math.hypot(ax,ay)||1; BRG.to(e,{k:'nf',q:+k.toFixed(2),b:blocked?1:0,ax:+(ax/al).toFixed(2),ay:+(ay/al).toFixed(2)}); } }
    const ar=e.armor||0, ab=Math.min(ar,dm*.3); dm-=ab; e.armor=0; damage(e,dm,n.o,false,NADE_W,'body'); e.armor=Math.max(0,ar-ab); nadeLog.push({d:+d.toFixed(2),dm:Math.round(dm),blocked}); if(nadeLog.length>40) nadeLog.shift(); }
}
function nadeTick(dt){
  for(const e of ents) if(e.nadeCd>0) e.nadeCd-=dt;
  if(nadeFlash>0) nadeFlash=Math.max(0,nadeFlash-dt*1.6); if(disorT>0) disorT=Math.max(0,disorT-dt);
  for(const n of NADES.slice()){ n.t+=dt; n.vz-=9.5*dt; let nx=n.x+n.vx*dt, ny=n.y+n.vy*dt;
    if(!canStand(nx,n.y,.08)){ n.vx*=-.4; nx=n.x; } if(!canStand(n.x,ny,.08)){ n.vy*=-.4; ny=n.y; } n.x=nx; n.y=ny; n.z+=n.vz*dt; const g=HAS_H?gh(n.x,n.y):0;
    if(n.z<g+.05){ n.z=g+.05; if(Math.abs(n.vz)>1.2) n.vz*=-.35; else n.vz=0; n.vx*=.85; n.vy*=.85; }
    if(n.t>=n.fuse){ NADES.splice(NADES.indexOf(n),1); detonate(n); } }
  for(let i=SMOKES.length-1;i>=0;i--){ SMOKES[i].t+=dt; if(SMOKES[i].t>=SMOKE_LIFE) SMOKES.splice(i,1); }
}
function nadeReset(){ NADES.length=0; SMOKES.length=0; nadeFlash=0; disorT=0; nadeLog.length=0; }
