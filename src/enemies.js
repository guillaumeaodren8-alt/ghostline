'use strict';
/* IA des bots */

/* ====================== IA TACTIQUE ====================== */
function record(e,o,D){ (D.share?tk(e.team):e.own)[o.id]={x:o.x,y:o.y,t:gT}; }
function sense(e,D){
  e.seen=[];
  for(const o of ents){
    if(o.team===e.team||!o.alive) continue;
    if(o.boss&&!e.boss&&(!e.bold||e.hp<80||(e.weapons[0]===FIST&&e.weapons[1]===FIST))&&Math.hypot(o.x-e.x,o.y-e.y)>9) continue;
    const dx=o.x-e.x, dy=o.y-e.y; if(dx>D.sight||dx<-D.sight||dy>D.sight||dy<-D.sight) continue; const d=Math.hypot(dx,dy); if(d>D.sight) continue;
    const dang=Math.abs(angDiff(Math.atan2(dy,dx),e.a)); if(dang>D.fov&&d>2.2&&!(e.boss&&d<16)) continue;
    if(!los(e,o)) continue; if(SMOKES.length&&smokeBlocks(e.x,e.y,o.x,o.y)) continue;
    e.seen.push({o,d,dang}); record(e,o,D);
  }
}
function bestKnown(e,D){
  if(!D.mem) return null;
  const K=D.share?tk(e.team):e.own; let best=null,bd=1e9,bid=null;
  for(const id in K){ const k=K[id], o=ents[id]; if(!o||!o.alive||gT-k.t>D.mem) continue; const d=Math.hypot(k.x-e.x,k.y-e.y); if(d<bd&&d<30){bd=d;best=k;bid=id;} }
  return best?{k:best,id:bid,K}:null;
}
function botUpdate(e,dt){
  if(e.healT>0) healTick(e,dt);
  if(state!=='live'||!e.alive||e.passive) return;
  const D=DIFFS[e.diff];
  if(e.spawnDelay>0){ e.spawnDelay-=dt; return; }
  e.senseT-=dt; if(e.senseT<=0){ e.senseT=ents.length>40?.16:.07; sense(e,D); }
  let tg=null;
  if(e.seen.length){ let bs=1e9; for(const s of e.seen){ const sc=s.d+s.dang*4-(s.o===e.tgt?3:0); if(sc<bs){bs=sc;tg=s.o;} } }
  if(MODE.br&&!e.boss&&tg){ const armedB=e.weapons[0]!==FIST||e.weapons[1]!==FIST; if(!armedB&&!e.rush&&Math.hypot(tg.x-e.x,tg.y-e.y)>(tg.weapons[0]!==FIST||tg.weapons[1]!==FIST?0:1.6)) tg=null; }
  if(MODE.br&&!(e.healT>0)&&e.hp<e.maxhp-18&&(!tg||(e.hp<45&&Math.hypot(tg.x-e.x,tg.y-e.y)>11))&&((e.hb||0)>0||(e.hk||0)>0)) healAuto(e);
  if(tg!==e.tgt){ if(tg){ e.react=D.react[0]+Math.random()*(D.react[1]-D.react[0]); if(D.share&&e.seenT>0) e.react*=.7; } e.tgt=tg; }
  e.seenT=tg?2:Math.max(0,e.seenT-dt);
  if(curW(e).type==='fist'&&e.equipT<=0){ const o=1-e.cur; if(e.weapons[o]!==FIST) switchTo(e,o); }
  const w=curW(e), spdBase=WALK*e.agent.spd*D.spd*(e.boostT>0?1.25:1)*(e.spdMul||1)*(e.healT>0?.5:1);
  let mvx=0,mvy=0,spd=spdBase,moveIntent=false;
  const fx=Math.cos(e.a), fy=Math.sin(e.a);
  const hurt=e.hp<e.maxhp*.38;
  if(tg){
    const dx=tg.x-e.x, dy=tg.y-e.y, dist=Math.hypot(dx,dy);
    if(MODE.br&&e.gn&&!(e.nadeCd>0)) botNades(e,tg,dist,dt);
    e.jT-=dt; if(e.jT<=0){ e.jT=.35; e.jit=(Math.random()-.5)*2*D.jit; }
    const want=Math.atan2(dy,dx)+e.jit; turnTo(e,want,dt,D.turn); e.react-=dt;
    { const tz=tg.z+(gd>=3?.52:.4), ps=(tz-(.5+e.z))/Math.max(.5,dist)+(Math.random()-.5)*D.jit*.5; e.pitch+=(Math.max(-.6,Math.min(.6,ps))-e.pitch)*Math.min(1,dt*D.turn*1.2); }
    if(gd>=3&&onGround(e)&&Math.random()<dt*.5&&dist>4&&D.move>.5) e.vz=2.6;
    const aligned=Math.abs(angDiff(want,e.a))<.05+D.jit*.5;
    if(MODE.br&&e.equipT<=0&&e.reloadT<=0&&!e.boss){ const o=1-e.cur, w2=WEAPONS[e.weapons[o]]; if(w2&&w2.type!=='fist'&&e.ammos[o]>0){ const sc=(ww,d)=>ww.type==='fist'?-9:(d<6?(ww.type==='shotgun'?4:ww.type==='smg'?3:ww.type==='rifle'?2:1):d<16?(ww.type==='rifle'?4:ww.type==='dmr'?3.5:ww.type==='smg'?2.5:2):(ww.type==='sniper'?4:ww.type==='dmr'?3.8:ww.type==='rifle'?3:1)); if(sc(w2,dist)>sc(w,dist)+1.2&&e.cd<=0) switchTo(e,o); } }
    const pref=Math.min(22,(w.type==='fist'?.8:w.type==='shotgun'?3:(w.type==='sniper'||w.type==='dmr')?13:w.type==='smg'?6:8)*(e.pm?e.pm.pref:1));
    e.strafeT-=dt; if(e.strafeT<=0){ e.strafeT=(.5+Math.random()*.9)/(.4+D.move); e.strafeDir=Math.random()<.5?-1:1; if(e.pm&&e.pm.flank&&BRSZ>1&&Math.random()<.8) e.strafeDir=(e.slot%2?1:-1); }
    let sx=-fy*e.strafeDir*D.move*.6, sy=fx*e.strafeDir*D.move*.6;
    if(D.cs&&aligned&&e.cd<.15&&dist>3.5){ sx=sy=0; }
    mvx=sx; mvy=sy;
    const adv=D.move*(dist>pref+3?.6:dist<pref-3?-.6:0); mvx+=fx*adv; mvy+=fy*adv;
    if(MODE.br&&!e.boss&&dist>pref+2&&D.move>0){ e.pathT-=dt; if(e.pathT<=0||!e.step){ e.step=nextStep(e.x,e.y,tg.x,tg.y); e.pathT=.3; } const stx=e.step.x-e.x, sty=e.step.y-e.y, std=Math.hypot(stx,sty)||1; if(!(w.type==='sniper'&&dist<30&&e.react<=0)){ mvx=stx/std*.9+sx*.35; mvy=sty/std*.9+sy*.35; } }
    if(D.cover&&(e.reloadT>0||hurt||(e.pm&&e.pm.cov&&dist>5&&e.hp<85))){ e.coverT-=dt; if(e.coverT<=0||!e.coverPt){ e.coverPt=findCover(e,tg.x,tg.y); e.coverT=.7; }
      if(e.coverPt){ const cx=e.coverPt.x-e.x, cy=e.coverPt.y-e.y, cd=Math.hypot(cx,cy)||1; if(cd>.5){ mvx=cx/cd; mvy=cy/cd; } } }
    if(e.boss){ const hx=e.home.x-e.x, hy=e.home.y-e.y, hd=Math.hypot(hx,hy); if(hd>14){ mvx=hx/hd; mvy=hy/hd; } }
    if(e.ammos[e.cur]<=0&&e.cur===0&&gd>=3&&dist<14) switchTo(e,1);
    const inRange=w.melee?dist<w.melee*.9:true;
    const ready=!(e.healT>0)&&inRange&&e.react<=0&&e.reloadT<=0&&e.equipT<=0&&e.ammos[e.cur]>0&&e.cd<=0&&e.pause<=0&&aligned;
    if(ready){
      if(e.burst<=0) e.burst=w.auto?D.burst[0]+(Math.random()*(D.burst[1]-D.burst[0]+1)|0):1;
      const spv=Math.hypot(e.vx,e.vy)/WALK;
      shoot(e,(D.spread+spv*.02*(D.cs?.4:1)+(w.auto?.006:0)+(e.z>0?.03:0))*(MODE.br&&!e.boss?.8:1),D.dmg*(e.dmgBoost||1));
      e.burst--; if(e.burst<=0) e.pause=w.auto?.25+Math.random()*(.9-D.mem/20):.12+Math.random()*.3;
    }
    const k=e.agent.ab.kind;
    if(D.abil&&e.abCd<=0){
      if((k==='shield'||k==='boost')&&dist<14) useAbility(e);
      else if(k==='heal'&&hurt) useAbility(e);
      else if(k==='dash'&&hurt&&D.abil>1){ e.vx=-fx*3; e.vy=-fy*3; useAbility(e); }
    }
    moveIntent=Math.hypot(mvx,mvy)>.1;
  } else {
    if(e.cur===1&&e.equipT<=0&&WEAPONS[e.weapons[0]].type!=='fist') switchTo(e,0);
    e.pitch*=.9;
    if(w.type!=='fist'&&e.ammos[e.cur]<w.mag*.45) startReload(e);
    const kn=bestKnown(e,D);
    const k=e.agent.ab.kind;
    if(D.abil&&e.abCd<=0){ if(k==='heal'&&e.hp<e.maxhp*.7) useAbility(e); else if(k==='radar'&&D.abil>1&&gT>14&&!kn) useAbility(e); }
    if(hurt&&D.cover&&kn){ e.coverT-=dt; if(e.coverT<=0||!e.coverPt){ e.coverPt=findCover(e,kn.k.x,kn.k.y); e.coverT=.8; }
      if(e.coverPt){ const cx=e.coverPt.x-e.x, cy=e.coverPt.y-e.y, cd=Math.hypot(cx,cy)||1; if(cd>.6){ mvx=cx/cd; mvy=cy/cd; turnTo(e,Math.atan2(kn.k.y-e.y,kn.k.x-e.x),dt,D.turn); moveIntent=true; } } }
    else if(kn&&!e.boss){
      const sx=kn.k.x-e.x, sy=kn.k.y-e.y, sd=Math.hypot(sx,sy);
      if(sd<1.8){ delete kn.K[kn.id]; }
      else { e.pathT-=dt; if(e.pathT<=0||!e.step){ e.step=nextStep(e.x,e.y,kn.k.x,kn.k.y); e.pathT=.25; }
        const stx=e.step.x-e.x, sty=e.step.y-e.y, std=Math.hypot(stx,sty)||1; mvx=stx/std; mvy=sty/std; spd*=.85; moveIntent=true;
        turnTo(e,Math.atan2(sty,stx),dt,D.turn); }
    } else if(MODE.spike&&(e._sg=spikeGoal(e))){
      const sg=e._sg, sd2=Math.hypot(sg.x-e.x,sg.y-e.y);
      if(sd2<sg.r){ spd=0; if(sg.act){ spikeAct(e,sg.act,dt); e._pl=true; } else turnTo(e,(e.team===ATK?0:Math.PI)+(sd(e.team)===0?0:0)+Math.sin(gT*1.1+e.id)*.7,dt,2.5); }
      else { e.pathT-=dt; if(e.pathT<=0||!e.step){ e.step=nextStep(e.x,e.y,sg.x,sg.y); e.pathT=.25; }
        const stx=e.step.x-e.x, sty=e.step.y-e.y, std=Math.hypot(stx,sty)||1; mvx=stx/std; mvy=sty/std; moveIntent=true; spd*=1.08; turnTo(e,Math.atan2(sty,stx),dt,D.turn*.8); }
    } else if(e.boss){
      const hx=e.home.x-e.x, hy=e.home.y-e.y, hd=Math.hypot(hx,hy);
      if(hd>2.5){ e.pathT-=dt; if(e.pathT<=0||!e.step){ e.step=nextStep(e.x,e.y,e.home.x,e.home.y); e.pathT=.4; } const stx=e.step.x-e.x, sty=e.step.y-e.y, std=Math.hypot(stx,sty)||1; mvx=stx/std; mvy=sty/std; moveIntent=true; turnTo(e,Math.atan2(sty,stx),dt,2.5); }
      else { spd=0; turnTo(e,e.a+Math.sin(gT*.7+e.id)*.6,dt,1.2); }
    } else if(MODE.br){
      e.stkT=(e.stkT||0)+dt; if(e.stkT>3){ e.stkT=0; if(e.stkP&&Math.hypot(e.x-e.stkP.x,e.y-e.stkP.y)<1.2&&!tg&&!(e.healT>0)){ e.unT=5; e.roam=snapOpen(e.x+(Math.random()-.5)*30,e.y+(Math.random()-.5)*20); e.step=null; } e.stkP={x:e.x,y:e.y}; }
      const g=brGoal(e), sd=Math.hypot(g.x-e.x,g.y-e.y);
      if(g.chest&&sd<1.1){ spd=0; e.openT+=dt; if(e.openT>=.7){ e.openT=0; openChest(e,g.chest); } }
      else { e.openT=0; e.pathT-=dt; if(e.pathT<=0||!e.step){ e.step=nextStep(e.x,e.y,g.x,g.y); e.pathT=.3+Math.random()*.1; }
        const stx=e.step.x-e.x, sty=e.step.y-e.y, std=Math.hypot(stx,sty)||1; mvx=stx/std; mvy=sty/std; moveIntent=true; if(g.flee) spd*=1.1;
        turnTo(e,Math.atan2(sty,stx),dt,D.turn*.8); }
    } else if(e.chestT&&!e.chestT.open&&gT<30){
      const c=e.chestT, sd=Math.hypot(c.x-e.x,c.y-e.y);
      if(sd<1.1){ spd=0; e.openT+=dt; if(e.openT>=.7){ e.openT=0; openChest(e,c); e.chestT=null; e.step=null; } }
      else { e.pathT-=dt; if(e.pathT<=0||!e.step){ e.step=nextStep(e.x,e.y,c.x,c.y); e.pathT=.25; }
        const stx=e.step.x-e.x, sty=e.step.y-e.y, std=Math.hypot(stx,sty)||1; mvx=stx/std; mvy=sty/std; moveIntent=true; spd*=1.1; turnTo(e,Math.atan2(sty,stx),dt,D.turn*.8); }
    } else {
      const late=gT>D.aggr||e.ri>=e.route.length;
      let pt=late?null:e.route[Math.min(e.ri,e.route.length-1)];
      if(late){ let bd=1e9; for(const o of ents){ if(o.team===e.team||!o.alive) continue; const d=Math.hypot(o.x-e.x,o.y-e.y); if(d<bd){bd=d;pt=o;} } }
      if(pt){
        const sd=Math.hypot(pt.x-e.x,pt.y-e.y);
        if(!late&&sd<1.6&&gT<(e.stage[e.ri]||0)){
          e.holdAng+=0; turnTo(e,e.holdAng+Math.sin(gT*1.3+e.id)*.5,dt,2.5); spd=0;
        } else if(!late&&sd<1.6){ e.ri++; e.step=null; }
        else { e.pathT-=dt; if(e.pathT<=0||!e.step){ e.step=nextStep(e.x,e.y,pt.x,pt.y); e.pathT=.25; }
          const stx=e.step.x-e.x, sty=e.step.y-e.y, std=Math.hypot(stx,sty)||1; mvx=stx/std; mvy=sty/std; moveIntent=true;
          spd*=(gd>=3?1.1:1.15); turnTo(e,Math.atan2(sty,stx),dt,D.turn*.8); }
      }
    }
  }
  if(SMOKES.length&&(mvx||mvy)){ const L=Math.hypot(mvx,mvy)||1; if(inSmoke(e.x+mvx/L*2.4,e.y+mvy/L*2.4,.3)&&!inSmoke(e.x,e.y,0)){ const q=mvx; mvx=-mvy; mvy=q; } }
  const ml=Math.hypot(mvx,mvy); if(ml>1){mvx/=ml;mvy/=ml;}
  const k2=Math.min(1,dt*8); e.vx+=(mvx*spd-e.vx)*k2; e.vy+=(mvy*spd-e.vy)*k2;
  moveEnt(e,e.vx*dt,e.vy*dt); e.walkPh+=Math.hypot(e.vx,e.vy)*dt*1.5;
  if(moveIntent&&Math.hypot(e.vx,e.vy)<.35){ e.stuckT+=dt; if(e.stuckT>1){ e.stuckT=0; e.step=null; e.vx+=(Math.random()-.5)*4; e.vy+=(Math.random()-.5)*4; if(!tg&&!MODE.br&&e.ri<e.route.length-1) e.ri++; } } else e.stuckT=0;
}

function botNades(e,tg,dist,dt){ const g=e.gn; if(!g||!e.alive) return;
  if(g.smoke>0&&e.hp<48&&dist<30&&Math.random()<dt*.7){ g.sel='smoke'; const p0=e.pitch; e.pitch=Math.tan(.12); throwNade(e); e.pitch=p0; e.coverT=0; return; }
  if(g.frag>0&&e.diff>=2&&dist>6&&dist<15&&Math.random()<dt*.45&&los(e,tg)&&!smokeBlocks(e.x,e.y,tg.x,tg.y)){ g.sel='frag'; const p0=e.pitch; e.pitch=Math.tan(Math.max(0,Math.min(.6,(dist-7)/13))); throwNade(e); e.pitch=p0; } }
