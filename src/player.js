'use strict';
/* Entrées clavier/manette, mouvement du joueur, saut, visée, aide à la visée */

/* ====================== ENTREES ====================== */
let prevBtn=[];
function getPad(){ try{ const l=navigator.getGamepads?navigator.getGamepads():[]; for(const g of l) if(g&&g.connected) return g; }catch(e){} return null; }
function btn(g,i){ return !!(g&&g.buttons[i]&&g.buttons[i].pressed); }
function pressed(g,i){ return btn(g,i)&&!prevBtn[i]; }
function dz(v){ const a=Math.abs(v); return a<.14?0:Math.sign(v)*((a-.14)/.86); }
/* ---- Inventaire de consommables (BR) : emplacements 3 Bandage · 4 Kit · 5 Grenade · 6 Fumigène ----
   1er appui = sélectionne (comme une arme) · tir / 2e appui = utilise. Un changement d'arme désélectionne. */
const CONS={sel:null,fl:false}, CONS_N={band:'Bandage',kit:'Kit de soins',frag:'Grenade explosive',smoke:'Fumigène'};
function consCount(e,k){ return k==='band'?(e.hb||0):k==='kit'?(e.hk||0):((nades(e)[k])||0); }
function consUse(k,o){ if(k==='band') o.hb=true; else if(k==='kit') o.hk=true; else { if(nades(me).sel!==k) o.ntype=true; o.nade=true; } }
function consInput(o){
  const live=MODE.br&&me&&me.alive&&(state==='live'||state==='freeze')&&!paused;
  if(!live){ CONS.sel=null; CONS.fl=!!o.fire; o.pick=null; return; }
  if(o.sw||o.sw1||o.sw2) CONS.sel=null;
  const gSel=(CONS.sel==='frag'||CONS.sel==='smoke');
  if(o.ntype&&!o.pick&&gSel) CONS.sel=CONS.sel==='frag'?'smoke':'frag';
  if(o.pick){ const k=o.pick; o.pick=null;
    if(CONS.sel===k) consUse(k,o);
    else if(consCount(me,k)<=0) toast('Aucun · '+CONS_N[k],'#ff9a9a');
    else { CONS.sel=k; snd('sw',.5); if((k==='frag'||k==='smoke')&&nades(me).sel!==k) o.ntype=true; } }
  if(CONS.sel){ const f=!!o.fire; if(f&&!CONS.fl) consUse(CONS.sel,o); CONS.fl=f; o.fire=false; } else CONS.fl=!!o.fire;
  if(CONS.sel&&consCount(me,CONS.sel)<=0&&!(me.healT>0)&&!(me.nadeCd>0)) CONS.sel=null;
}
function kPress(c){ if(kEdge[c]){kEdge[c]=false;return true;} return false; }
const NOINP={lookY:0,jump:false,use:false,mx:0,my:0,look:0,fire:false,ads:false,crouch:false,reload:false,ability:false,sw:false,sw1:false,sw2:false,sprintT:false,pause:false,confirm:false,back:false,up:false,down:false,left:false,right:false,l1:false,r1:false,anyPad:false};
let inp=Object.assign({},NOINP);
function readInput(dt){
  const g=getPad(), o=Object.assign({},NOINP), sens=[.6,.85,1.1,1.4,1.8][S.set.sens-1];
  if(g){
    o.mx=dz(g.axes[0]||0); o.my=-dz(g.axes[1]||0);
    const rx=dz(g.axes[2]||0); o.look=Math.sign(rx)*Math.pow(Math.abs(rx),1.7)*3.4*sens;
    o.fire=btn(g,7)||btn(g,5); o.ads=btn(g,6); o.crouch=btn(g,1); o.jump=btn(g,0); o.use=btn(g,2);
    { const ry=dz(g.axes[3]||0); o.lookY=-Math.sign(ry)*Math.pow(Math.abs(ry),1.7)*2.3*sens; }
    o.reload=pressed(g,2); o.hb=pressed(g,14); o.hk=pressed(g,15); o.sw=pressed(g,3); o.ability=pressed(g,4); o.sprintT=pressed(g,10);
    o.sw1=pressed(g,12); o.sw2=pressed(g,13); o.pause=pressed(g,9); o.confirm=pressed(g,0); o.back=pressed(g,1);
    o.up=pressed(g,12)||(!window.__vcur&&dz(g.axes[1]||0)<-.6&&!prevBtn.sU); o.down=pressed(g,13)||(!window.__vcur&&dz(g.axes[1]||0)>.6&&!prevBtn.sD);
    o.left=pressed(g,14); o.right=pressed(g,15); o.l1=pressed(g,4); o.r1=pressed(g,5);
    o.anyPad=g.buttons.some(x=>x.pressed);
    const nb=g.buttons.map(x=>x.pressed); nb.sU=dz(g.axes[1]||0)<-.6; nb.sD=dz(g.axes[1]||0)>.6; prevBtn=nb;
  } else prevBtn=[];
  if(keys[keyOf('fwd')]) o.my+=1; if(keys[keyOf('back')]) o.my-=1; if(keys[keyOf('left')]) o.mx-=1; if(keys[keyOf('right')]) o.mx+=1;
  if(keys.ArrowLeft) o.look-=2.0*sens; if(keys.ArrowRight) o.look+=2.0*sens;
  o.look+=mdx*.0022*sens/Math.max(dt,.001)*(mouseAds?.55:1); o.lookY+=-mdy*.0022*sens/Math.max(dt,.001)*(mouseAds?.55:1); o.mdxRaw=mdx; o.mdyRaw=mdy; mdx=0; mdy=0;
  if(S.set.invY) o.lookY=-o.lookY;
  o.jump=o.jump||!!keys[keyOf('jump')]; o.use=o.use||!!keys[keyOf('use')]; o.click=clickE; clickE=false;
  o.fire=o.fire||mouseFire; o.ads=o.ads||mouseAds; o.crouch=o.crouch||!!keys[keyOf('crouch')]||!!keys.KeyC;
  o.sprintT=o.sprintT||kPress('ShiftLeft'); { o.heal=kPress('KeyH'); if(MODE.br){ if(kPress('Digit3')) o.pick='band'; if(kPress('Digit4')) o.pick='kit'; if(kPress('Digit5')) o.pick='frag'; if(kPress('Digit6')) o.pick='smoke'; } } { const tj=(typeof TJ!=='undefined'&&TJ.flash); if(typeof G3!=='undefined'&&MODE.br&&o.human!==false&&(kPress(keyOf('flash'))||tj)){ if(G3.tod===2){ G3.flashOn=!G3.flashOn; snd('sw',.5); } } if(tj) TJ.flash=false; } o.nade=o.nade||kPress(keyOf('nade'))||(typeof TJ!=='undefined'&&TJ.nade); o.ntype=o.ntype||kPress(keyOf('ntype'))||(typeof TJ!=='undefined'&&TJ.ntype); if(typeof TJ!=='undefined'){ TJ.nade=false; TJ.ntype=false; } o.reload=o.reload||kPress(keyOf('reload')); o.ability=o.ability||kPress(keyOf('ability'));
  const q=kPress('KeyQ'); o.sw=o.sw||q||wheelSw; wheelSw=false; o.l1=o.l1||q; o.r1=o.r1||kPress('KeyE');
  o.sw1=o.sw1||kPress(keyOf('slot1')); o.sw2=o.sw2||kPress(keyOf('slot2'));
  o.pause=o.pause||kPress('Escape'); o.confirm=o.confirm||kPress('Enter'); o.back=o.back||kPress('Backspace');
  o.up=o.up||kPress('ArrowUp'); o.down=o.down||kPress('ArrowDown');
  if(state==='menu'){ o.left=o.left||kPress('ArrowLeft'); o.right=o.right||kPress('ArrowRight'); }
  if(typeof TJ!=='undefined'&&!g){ o.mx+=TJ.mx; o.my+=TJ.my; o.jump=o.jump||TJ.jump; o.use=o.use||TJ.use; o.crouch=o.crouch||TJ.crouch; o.reload=o.reload||TJ.reload; o.ability=o.ability||TJ.ability; o.sw=o.sw||TJ.sw; o.hb=o.hb||TJ.hb; o.hk=o.hk||TJ.hk; if(TJ.pk){ o.pick=TJ.pk; TJ.pk=null; } o.sprintT=o.sprintT||TJ.sprintT; o.pause=o.pause||TJ.pause; o.click=o.click||clickE;
    o.confirm=o.confirm||TJ.use; TJ.jump=TJ.reload=TJ.ability=TJ.sw=TJ.sprintT=TJ.pause=false; }
  consInput(o);
  const l=Math.hypot(o.mx,o.my); if(l>1){o.mx/=l;o.my/=l;}
  inp=o; return o;
}
window.addEventListener('keydown',ev=>{ if(ev.target&&ev.target.tagName==='INPUT') return; ensureAudio(); if(!keys[ev.code]) kEdge[ev.code]=true; keys[ev.code]=true; if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(ev.code)) ev.preventDefault(); });
window.addEventListener('keyup',ev=>{ keys[ev.code]=false; kEdge[ev.code]=false; });
window.addEventListener('mousemove',ev=>{ if(state!=='menu'){ mdx+=ev.movementX||0; mdy+=ev.movementY||0; } });
window.addEventListener('mousedown',ev=>{ ensureAudio(); if(state==='menu') return; if(ev.button===0){ mouseFire=true; clickE=true; } if(ev.button===2) mouseAds=true; if(state==='drop') return; try{ if(document.pointerLockElement!==cv) cv.requestPointerLock(); }catch(e){} });
window.addEventListener('mouseup',ev=>{ if(ev.button===0) mouseFire=false; if(ev.button===2) mouseAds=false; });
window.addEventListener('wheel',()=>{ wheelSw=true; });
window.addEventListener('contextmenu',ev=>ev.preventDefault());
window.addEventListener('blur',()=>{ for(const k in keys) keys[k]=false; mouseFire=mouseAds=false; });


/* ====================== UPDATE ====================== */
function aimAssist(e,dt,w,i){
  const lvl=S.set.aim|0; if(!lvl||!getPad()||!e.alive) return;
  let best=null,bs=1e9;
  for(const o of ents){ if(o.team===e.team||!o.alive) continue; const dx=o.x-e.x, dy=o.y-e.y, d=Math.hypot(dx,dy); if(d>26||d<.4) continue;
    const da=angDiff(Math.atan2(dy,dx),e.a), cone=(.085+.045*lvl)*Math.max(.55,Math.min(1.6,6/d+.4)); if(Math.abs(da)>cone) continue;
    if(!los(e,o)) continue; const tz=o.z+.4, dp=(tz-(.5+e.z))/d-e.pitch; const sc=Math.abs(da)+Math.abs(dp)*.6; if(sc<bs){ bs=sc; best={o,da,dp,d}; } }
  e.aaT=best?best.o:null; if(!best) return;
  // ralentissement + aimant (Fortnite-like)
  const strength=[0,.35,.6,.9][lvl], active=(i.fire||e.ads)?1:.45;
  e.a+=best.da*Math.min(1,strength*active*dt*5);
  e.pitch+=best.dp*Math.min(1,strength*active*dt*4);
}
function playerUpdate(dt){
  const e=me, w=curW(e), i=inp, can=e.alive&&(state==='live'||state==='freeze'); if(!BRG.guest) healTick(e,dt);
  if(!e.alive){ e.ads=false; nearChest=null; nearLoot=null; return; }
  const slow=(e.aaT&&getPad()&&S.set.aim)?[1,.9,.78,.62][S.set.aim]:1;
  if(can){ e.ads=i.ads&&!e.sprint&&e.reloadT<=0&&e.equipT<=0; const rs=(e.ads?(w.scope?.4:.62):1)*slow; e.a+=i.look*dt*rs; e.pitch=Math.max(-.6,Math.min(.6,e.pitch+i.lookY*dt*rs)); e.crouch+=((i.crouch?1:0)-e.crouch)*Math.min(1,dt*10); }
  const moveIn=Math.hypot(i.mx,i.my);
  if(i.sprintT) e.sprint=!e.sprint;
  if(moveIn<.2||e.ads||e.crouch>.3||i.fire) e.sprint=false;
  if(state==='live'){
    const fx=Math.cos(e.a), fy=Math.sin(e.a), mx=fx*i.my-fy*i.mx, my=fy*i.my+fx*i.mx;
    const spd=WALK*e.agent.spd*(e.healT>0?.45:1)*(e.ads?.7:1)*(e.sprint&&i.my>.3?1.4:1)*(1-e.crouch*.5)*(e.boostT>0?1.25:1);
    if(e.dashT>0){ e.vx=e.dashDx*WALK*2.6; e.vy=e.dashDy*WALK*2.6; } else { const k=Math.min(1,dt*(e.z>0?3:9)); e.vx+=(mx*spd-e.vx)*k; e.vy+=(my*spd-e.vy)*k; }
    moveEnt(e,e.vx*dt,e.vy*dt); e.walkPh+=Math.hypot(e.vx,e.vy)*dt*1.5;
    if(i.jump&&onGround(e)&&e.crouch<.4){ e.vz=2.6; }
    if(e.sprint){ e.noiseT=(e.noiseT||0)-dt; if(e.noiseT<=0){ e.noiseT=.5; onNoise(e,8); } }
    if(BRG.guest) BRG.guestActions(e,i,dt); else playerActions(e,i,dt,e===me);
  } else { e.vx=e.vy=0; }
  zoomCur+=((e.ads?curW(e).zoom:1)-zoomCur)*Math.min(1,dt*12);
  bobAmt+=(Math.min(1,Math.hypot(e.vx,e.vy)/WALK)-bobAmt)*Math.min(1,dt*8);
  swayX+=(-i.look*14-swayX)*Math.min(1,dt*8);
}
function playerActions(e,i,dt,isMe){
  const w=curW(e);
  if(i.ability) useAbility(e);
    if(MODE.br){ if(i.ntype) cycleNade(e); if(i.nade) throwNade(e); }
    if(i.sw) switchTo(e,1-e.cur); if(i.sw1) switchTo(e,0); if(i.sw2) switchTo(e,1);
    if(i.hb) healStart(e,'band'); else if(i.hk) healStart(e,'kit'); else if(i.heal) healAuto(e);
    const w2=curW(e); if(i.reload&&w2.type!=='fist') startReload(e);
    if(isMe) aimAssist(e,dt,w2,i);
    // coffres
    const nc=nearestChest(e,1.35); if(isMe) nearChest=nc;
    if(nc&&i.use){ e.openT+=dt; nc.prog=e.openT/.7; if(e.openT>=.7){ openChest(e,nc); e.openT=0; if(isMe) nearChest=null; } } else { e.openT=0; if(nc) nc.prog=0; }
    const nl=nc?null:nearestLoot(e,1.3); if(isMe) nearLoot=nl; if(nl&&i.use&&!e.useLast){ pickLoot(e,nl); if(isMe) nearLoot=null; } e.useLast=i.use;
    if(MODE.spike) humanSpike(e,i,dt);
    const trig=i.fire&&(w2.auto||!e.firedLast)&&!(e.healT>0);
    if(trig&&e.cd<=0&&e.reloadT<=0&&e.equipT<=0){
      if(e.ammos[e.cur]>0){ const sp=Math.hypot(e.vx,e.vy)/WALK; shoot(e,Math.max(0,(e.ads?0:w2.hip)+sp*(e.ads?.003:.016)*(e.sprint?2:1)-e.crouch*.004+e.bloom+(e.z>0?.025:0)),1); } else startReload(e);
    }
    e.firedLast=i.fire;
}
function separate(){
  const L=ents.filter(e=>e.alive);
  for(let i=0;i<L.length;i++) for(let j=i+1;j<L.length;j++){ const a=L[i], c=L[j], dx=c.x-a.x, dy=c.y-a.y, d=Math.hypot(dx,dy);
    if(d<.45&&d>.001){ const p=(.45-d)/2/d; moveEnt(a,-dx*p,-dy*p); moveEnt(c,dx*p,dy*p); } }
}
