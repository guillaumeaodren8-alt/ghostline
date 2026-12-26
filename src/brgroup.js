'use strict';
/* ====================== BATTLE ROYALE EN GROUPE (amis contre des bots) ======================
   Le chef du groupe (hôte) fait tourner la partie normale (île, bots, boss, butin, tempête, grenades).
   Les amis (invités) se connectent à lui par le serveur de groupes (simple relais) :
   - l'île est identique chez tous (même graine) ;
   - chaque invité déplace son personnage lui-même ; l'hôte exécute ses actions (tirs, ramassage, coffres, soins, grenades) ;
   - l'hôte renvoie ~15 fois par seconde l'état du monde (joueurs, bots, boss, butin, coffres, tempête, grenades) + les évènements. */
function mb32(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const BRG={on:false,host:false,guest:false,seed:0,idx:0,roster:[],hello:{},rem:new Map(),ended:false,
  /* hôte */ seq:0,sendT:0,evq:[],lootSig:'',chSig:'',sentLoot:false,
  /* invité */ init:null,initd:false,tp:-1,buf:new Map(),byId:new Map(),alive:0,tl:0,lastSnap:0,edges:[],held:{f:false,u:false,a:false},inT:0,fAny:false,uAny:false,snaps:0,helloT:0,
  reset(){ BRG.on=BRG.host=BRG.guest=BRG.ended=false; BRG.seed=0; BRG.idx=0; BRG.roster=[]; BRG.hello={}; BRG.rem=new Map(); BRG.seq=0; BRG.sendT=0; BRG.evq=[]; BRG.lootSig=BRG.chSig=''; BRG.init=null; BRG.initd=false; BRG.tp=-1; BRG.buf=new Map(); BRG.byId=new Map(); BRG.alive=BRG.tl=0; BRG.edges=[]; BRG.held={f:false,u:false}; BRG.snaps=0; BRG.nagT=0; },
  /* carte identique chez tous : même graine pour la génération de l'île */
  loadBR(){ const r=Math.random; if(BRG.seed) Math.random=mb32(BRG.seed); try{ loadMap(genBR()); } finally{ Math.random=r; } },
  relay(d,to){ try{ GRP.send({t:'brs',d,to}); }catch(e){} },
  toHost(d){ try{ GRP.send({t:'brc',d}); }catch(e){} },
  /* ---------- démarrage ---------- */
  onGo(m){ BRG.reset(); BRG.seed=m.seed|0; BRG.idx=m.idx|0; BRG.roster=(m.roster||[]).map(r=>({idx:r.idx,pseudo:r.pseudo}));
    try{ setType('br'); cfg.vis=0; }catch(e){}
    try{ GRP.note('🚀 Lancement du Battle Royale du groupe…','ok'); }catch(e){}
    if(BRG.idx===0) BRG.hostStart(); else BRG.guestStart(); },
  hostStart(){ BRG.host=true; cfg.squad=Math.min(4,Math.max(cfg.squad|0||1,BRG.roster.length)); BRG.hello={}; BRG.sendInit();
    const t0=performance.now(), wait=()=>{ if(!BRG.host) return; const ok=BRG.roster.slice(1).every(r=>BRG.hello[r.idx]); if(ok||performance.now()-t0>9000){ launchGame(); } else setTimeout(wait,150); }; wait(); },
  sendInit(to){ BRG.relay({k:'init',sq:cfg.squad|0,np:cfg.np|0,dl:cfg.dl|0,tod:cfg.tod|0,seed:BRG.seed,n:BRG.roster.length},to); },
  /* ---------- HÔTE ---------- */
  setupRemotes(){ BRG.on=true; BRG.rem=new Map(); BRG.ended=false; BRG.evq=[]; BRG.sentLoot=false; BRG.lootSig=BRG.chSig=''; BRG.seq=0;
    for(const r of BRG.roster){ if(r.idx===0) continue; const e=ents[r.idx]; if(!e||e.id!==r.idx) continue; const h=BRG.hello[r.idx]||{}, ai=Math.max(0,Math.min(AGENTS.length-1,h.ag|0));
      e.ai=ai; e.agent=AGENTS[ai]; e.name=String(r.pseudo||'Ami').slice(0,14); e.human=false; e.remote=true; e.slot=r.idx; e.hb=3; e.hk=1; e.bold=false; e.hp=e.maxhp=100; if(h.sk&&typeof h.sk==='string') e.skin=h.sk.slice(0,24);
      BRG.rem.set(r.idx,{e,idx:r.idx,last:performance.now(),pos:null,held:{f:false,u:false,a:false},ed:{},tp:0,known:new Set(),q:[],left:false}); } },
  teleported(e){ const r=BRG.rem.get(e.id); if(r){ r.tp++; r.pos=null; } },
  guestsAlive(){ for(const r of BRG.rem.values()) if(r.e.alive&&!r.left) return true; return false; },
  teamPlace(){ if(ents.some(x=>x.alive&&!x.boss&&x.team===0)) return 1; const t=ents.find(x=>x.team===0&&!x.boss&&x.tplace); return t?t.tplace:(brPlace||2); },
  onGuest(from,d){ if(!BRG.host||!d) return;
    if(d.k==='hello'){ BRG.hello[from]={ag:d.ag|0,sk:d.sk,n:d.n}; if(!BRG.on) BRG.sendInit(from); else BRG.sendInit(from); return; }
    const r=BRG.rem.get(from); if(!r||r.left) return; r.last=performance.now();
    if(d.k==='leave'){ BRG.guestLeft(r); return; }
    if(d.k==='in'){ const n=v=>(typeof v==='number'&&isFinite(v))?v:0; r.pos={tp:d.tp|0,x:Math.max(.3,Math.min(MW-.3,n(d.x))),y:Math.max(.3,Math.min(MH-.3,n(d.y))),z:Math.max(-1,Math.min(12,n(d.z))),a:n(d.a),p:Math.max(-1,Math.min(1,n(d.p))),vx:n(d.vx),vy:n(d.vy),cr:d.cr?1:0,ads:!!d.ads,sp:!!d.sp};
      r.held={f:!!d.f,u:!!d.u}; if(Array.isArray(d.e)) for(const k of d.e.slice(0,12)) if(typeof k==='string') r.ed[k]=true; } },
  guestLeft(r){ if(r.left) return; r.left=true; const e=r.e; if(e.alive&&!BRG.ended){ try{ damage(e,99999,e,false,{name:'départ'},'body'); }catch(x){} } try{ toast(e.name+' a quitté la partie','#ffb04a'); }catch(x){} },
  hostFrame(dt){ const t=performance.now();
    for(const r of BRG.rem.values()){ const e=r.e; if(r.left) continue;
      if(t-r.last>9000&&state!=='matchEnd'&&!BRG.ended){ BRG.guestLeft(r); continue; }
      const p=r.pos; if(p&&p.tp===r.tp&&e.alive&&state!=='drop'){ e.x=p.x; e.y=p.y; e.z=p.z; e.a=p.a; e.pitch=p.p; e.vx=p.vx; e.vy=p.vy; e.crouch=p.cr; e.sprint=p.sp; e.vz=0;
        e.ads=p.ads&&!p.sp&&e.reloadT<=0&&e.equipT<=0; e.walkPh+=Math.hypot(p.vx,p.vy)*dt*1.5; } } },
  hostPre(dt){ if(state!=='live') return;
    for(const r of BRG.rem.values()){ const e=r.e; if(r.left||!e.alive) continue; healTick(e,dt);
      if(e.sprint&&Math.hypot(e.vx,e.vy)>1){ e.noiseT=(e.noiseT||0)-dt; if(e.noiseT<=0){ e.noiseT=.5; onNoise(e,8); } }
      const E=r.ed; r.ed={}; const i={ability:E.ab,ntype:E.nt,nade:E.nd,sw:E.sw,sw1:E.s1,sw2:E.s2,hb:E.hb,hk:E.hk,heal:E.hl,reload:E.rl,use:r.held.u,fire:r.held.f&&e.alive};
      if(e.healT>0) i.fire=false; playerActions(e,i,dt,false); } },
  say(e,m,c,sn){ BRG.to(e,{k:'say',m,c,sn}); },
  to(e,ev){ const r=BRG.rem.get(e.id); if(r&&!r.left){ if(r.q.length<60) r.q.push(ev); } },
  ev(ev,x,y){ if(BRG.evq.length<120){ ev.x=x; ev.y=y; BRG.evq.push(ev); } },
  evShot(e,ang,sl,bt,best){ BRG.ev({k:'s',i:e.id,a:+ang.toFixed(3),s:+sl.toFixed(3),d:+bt.toFixed(1),b:best?best.id:-1,w:e.weapons[e.cur]},e.x,e.y); },
  hostSend(dt){ if(!BRG.on||BRG.ended||state==='drop') return; BRG.sendT-=dt; if(BRG.sendT>0) return; BRG.sendT=1/15; if(!BRG.rem.size) { BRG.evq.length=0; return; }
    const r2=v=>Math.round(v*100)/100, centers=[me].concat([...BRG.rem.values()].filter(r=>!r.left).map(r=>r.e)).filter(e=>e.alive); if(!centers.length) centers.push(me);
    for(const f of feed){ if(!f._s){ f._s=1; BRG.evq.push({k:'feed',a:f.a,ah:f.ah,b:f.b,bh:f.bh,h:f.head?1:0,x:null,y:null}); } }
    const list=[], ids=new Set();
    for(const e of ents){ let inc=e===me||e.remote||e.team===0; if(!inc){ const R=e.boss?70:52; for(const c of centers){ if(Math.abs(c.x-e.x)<R&&Math.abs(c.y-e.y)<R&&Math.hypot(c.x-e.x,c.y-e.y)<R){ inc=true; break; } } } if(inc){ list.push(e); ids.add(e.id); } }
    const packed=list.map(e=>{ const f=(e.alive?1:0)|((e.crouch>.5)?2:0)|(e.ads?4:0)|(e.sprint?8:0)|(e.reloadT>0?16:0)|(e.healT>0?32:0)|(e.shieldT>0?64:0);
      return [e.id,r2(e.x),r2(e.y),r2(e.z||0),r2(e.a),r2(e.pitch||0),Math.round(e.hp),Math.round(e.armor||0),f,e.weapons[0],e.weapons[1],e.rar[0]|0,e.rar[1]|0,e.cur,r2(e.vx),r2(e.vy)]; });
    const al=ents.filter(x=>x.alive&&!x.boss).length, tl=brTeamsLeft();
    const ls=LOOT.map(l=>[r2(l.x),r2(l.y),l.wi,l.r]); const lsig=JSON.stringify(ls); let lt=null; if(lsig!==BRG.lootSig){ BRG.lootSig=lsig; lt=ls; }
    let cs=''; for(const c of CHESTS) cs+=c.open?'1':'0'; let ch=null; if(cs!==BRG.chSig){ BRG.chSig=cs; ch=[]; CHESTS.forEach((c,i)=>{ if(c.open) ch.push(i); }); }
    const s=storm?[r2(storm.cx),r2(storm.cy),r2(storm.r),r2(storm.r0),r2(storm.r1),r2(storm.cx0),r2(storm.cy0),r2(storm.cx1),r2(storm.cy1),storm.ph,r2(storm.t),r2(storm.dur),storm.mode==='shrink'?1:0,r2(storm.fin.x),r2(storm.fin.y)]:0;
    const nd=NADES.map(n=>[r2(n.x),r2(n.y),r2(n.z),r2(n.vx),r2(n.vy),r2(n.vz),n.k==='frag'?0:1]), sm=SMOKES.map(q=>[r2(q.x),r2(q.y),r2(q.z||0),r2(q.t)]);
    const base={k:'s',n:++BRG.seq,st:state,sT:r2(stateT||0),gT:r2(gT),al,tl,e:packed,nd,sm,sto:s}; if(lt) base.lt=lt; if(ch) base.ch=ch;
    const bn=BRG.sentLoot?null:true; if(bn){ base.lt=ls; base.ch=[]; CHESTS.forEach((c,i)=>{ if(c.open) base.ch.push(i); }); }
    for(const r of BRG.rem.values()){ if(r.left) continue; const e=r.e, m=Object.assign({},base);
      const d=[]; for(const x of list){ if(!r.known.has(x.id)){ r.known.add(x.id); d.push([x.id,x.name,x.ai,x.team,x.ci,x.boss||0,x.bscale||1,x.maxhp|0,x.slot|0,x.skin||'']); } } for(const id of [...r.known]) if(!ids.has(id)) r.known.delete(id); if(d.length) m.d=d;
      if(BRG.sentLoot===false&&!r.firstSent){ m.lt=ls; m.ch=[]; CHESTS.forEach((c,i)=>{ if(c.open) m.ch.push(i); }); } r.firstSent=true;
      const g=nades(e); m.me={hp:r2(e.hp),mh:e.maxhp,ar:Math.round(e.armor||0),al:e.alive?1:0,w:e.weapons.slice(),r:e.rar.slice(),am:e.ammos.map(v=>v>900?999:v),c:e.cur,rl:r2(e.reloadT||0),eq:r2(e.equipT||0),cd:r2(e.cd||0),hb:e.hb|0,hk:e.hk|0,ht:r2(e.healT||0),hd:r2(e.healDur||0),hkd:e.healK||'band',g:[g.frag|0,g.smoke|0,g.sel],ab:r2(e.abCd||0),sh:r2(e.shieldT||0),bo:r2(e.boostT||0),k:e.kills|0,dd:Math.round(e.dmgDone||0),tp:r.tp,x:r2(e.x),y:r2(e.y),z:r2(e.z||0),nc:r2(e.nadeCd||0)};
      const evs=r.q; r.q=[]; for(const v of BRG.evq){ if(v.x==null){ evs.push(v); continue; } if(Math.abs(v.x-e.x)<60&&Math.abs(v.y-e.y)<60) evs.push(v); } if(evs.length) m.ev=evs.slice(0,90);
      BRG.relay(m,r.idx); }
    BRG.sentLoot=true; BRG.evq.length=0; },
  sendEnd(){ if(!BRG.host||!BRG.on||BRG.ended) return; BRG.ended=true; const wt=winTeam;
    for(const r of BRG.rem.values()){ if(r.left) continue; const e=r.e;
      BRG.relay({k:'end',pl:brPlace,wt,tr:teamRank,fr:finalRank.map(x=>Object.assign({},x,{me:x.n===e.name})),kl:e.kills|0,dd:Math.round(e.dmgDone||0),gT:r2s(gT)},r.idx); }
    BRG.relay({k:'end2'}); try{ GRP.send({t:'brend'}); }catch(e){} },
  hostQuit(){ showMenu(); },
  /* ---------- INVITÉ ---------- */
  guestStart(){ BRG.guest=true; BRG.on=false; BRG.initd=false; BRG.snaps=0; BRG.tp=-1; BRG.lastSnap=performance.now(); cfg.mode=modeIndex('br',cfg.fmt); const first=()=>new Promise((res,rej)=>{ const t0=performance.now(), iv=setInterval(()=>{ if(!BRG.guest){ clearInterval(iv); rej(new Error('Annulé')); } else if(BRG.initd){ clearInterval(iv); res(); } else if(performance.now()-t0>70000){ clearInterval(iv); rej(new Error('L’hôte ne répond pas.')); } else if(performance.now()-BRG.helloT>900){ BRG.helloT=performance.now(); BRG.toHost({k:'hello',ag:cfg.agent|0,sk:(S.eq&&S.eq.askin)||'',n:S.name}); } },120); });
    LD.start({sub:'BATTLE ROYALE · GROUPE',steps:[
      {n:'Connexion à l’hôte',w:6,t:80000,f:first},
      {n:'Préparation de la carte',w:14,f:()=>{ const I=BRG.init; cfg.type='br'; cfg.vis=0; cfg.squad=I.sq; cfg.np=I.np||30; cfg.dl=I.dl|0; cfg.tod=I.tod|0; ensureAudio(); cfg.mode=modeIndex('br',cfg.fmt); BRG.seed=I.seed; BRG.loadBR(); useTheme(curTheme); applyTOD(); applyQuality(); mmCache=null; }},
      {n:'Chargement des joueurs',w:3,f:()=>{ menuEl.style.display='none'; state='menu_pending'; startMatch(); }},
      {n:'Synchronisation avec l’hôte',w:6,t:80000,f:()=>new Promise((res,rej)=>{ const t0=performance.now(), iv=setInterval(()=>{ if(!BRG.guest){ clearInterval(iv); rej(new Error('Annulé')); } else if(BRG.snaps>0){ clearInterval(iv); res(); } else if(performance.now()-t0>75000){ clearInterval(iv); rej(new Error('Pas de réponse de l’hôte.')); } },100); })},
      {n:'Compilation graphique',w:40,f:()=>{ try{ render(); if(G3.active()&&me&&state==='drop'){ G3.show(true); G3.render(me); G3.show(false); } }catch(e){ console.warn('warm',e); } }},
      {n:'Finalisation',w:2,f:()=>{ startMusic(); save(); for(const k in kEdge) kEdge[k]=false; BRG.lastSnap=performance.now(); }}],
      abort:()=>{ BRG.quit(true); }}); },
  startGuest(){ const I=BRG.init, SQ=Math.max(1,Math.min(4,I.sq|0||1)); ents=[]; BRN=Math.max(10,Math.min(100,I.np||30)); BRN=Math.max(SQ*2,Math.floor(BRN/SQ)*SQ); BRSZ=SQ; brTeamsN=BRN/SQ;
    me=mkEnt(0,cfg.agent,FIST,true,S.name||'TOI',BRG.idx,0,FIST); me.team=0; me.ci=0; me.hex='rgb('+PAL[0].join(',')+')'; me.slot=BRG.idx; me.ammos=[999,999]; me.hp=me.maxhp=100; me.hb=3; me.hk=1; me.healT=0; ents.push(me); { const sp=snapOpen(MW/2,MH/2); me.x=sp.x; me.y=sp.y; me.z=gh(sp.x,sp.y); }
    gT=0; roundT=0; TK={}; hitT=hurtT=0; zoomCur=1; storm=null; state='freeze'; stateT=2.2; brPlace=0; BRG.byId=new Map(); BRG.byId.set(me.id,me); BRG.buf=new Map(); BRG.tp=-1; BRG.on=true; BRG.alive=BRN; BRG.tl=brTeamsN; BRG.lastSnap=performance.now(); BRG.edges=[]; NADES.length=0; SMOKES.length=0; LOOT.length=0; },
  onRelay(d){ if(!d) return;
    if(d.k==='init'){ if(BRG.guest&&!BRG.initd){ BRG.init=d; BRG.initd=true; } return; }
    if(!BRG.guest) return;
    if(d.k==='s'){ if(BRG.on) BRG.snap(d); return; }
    if(d.k==='end'){ BRG.finish(d); return; }
    if(d.k==='quit'){ BRG.hostGone(d.m||'L’hôte a quitté la partie.'); return; } },
  hostGone(msg){ if(!BRG.guest) return; BRG.guest=false; BRG.on=false; try{ GRP.err(msg); }catch(e){} netMsg=msg; BRG.reset(); showMenu(); },
  snap(m){ const now=performance.now(); BRG.lastSnap=now; BRG.snaps++;
    const hs=m.st==='drop'?'freeze':m.st; if(state!=='matchEnd'){ if(hs==='live'&&state!=='live') snd('round',.6); if(state==='menu_pending'||state==='freeze'||state==='live') state=hs; } stateT=m.sT; gT=m.gT; BRG.alive=m.al; BRG.tl=m.tl;
    if(m.d) for(const d of m.d){ if(BRG.byId.has(d[0])) continue; const e=mkEnt(d[3],d[2],FIST,false,d[1],d[0],d[4],FIST); e.ammos=[999,999]; if(d[5]){ e.boss=d[5]; e.bscale=d[6]; } e.maxhp=d[7]||100; e.slot=d[8]; if(d[9]) e.skin=d[9]; e.hp=e.maxhp; ents.push(e); BRG.byId.set(e.id,e); }
    const seen=new Set([me.id]);
    for(const a of m.e){ const id=a[0]; seen.add(id); const e=BRG.byId.get(id); if(!e||e===me) continue; const f=a[8];
      e.alive=!!(f&1); e.crouch=(f&2)?1:0; e.ads=!!(f&4); e.sprint=!!(f&8); e.reloadT=(f&16)?.4:0; e.healT=(f&32)?1:0; e.shieldT=(f&64)?1:0; e.hp=a[6]; e.armor=a[7]; e.weapons=[a[9],a[10]]; e.rar=[a[11],a[12]]; e.cur=a[13];
      let b=BRG.buf.get(id); if(!b){ b=[]; BRG.buf.set(id,b); e.x=a[1]; e.y=a[2]; e.z=a[3]; e.a=a[4]; } b.push({t:now,x:a[1],y:a[2],z:a[3],a:a[4],p:a[5]}); if(b.length>12) b.shift(); e.vx=a[14]; e.vy=a[15]; }
    for(let i=ents.length-1;i>=0;i--){ const e=ents[i]; if(!seen.has(e.id)){ ents.splice(i,1); BRG.byId.delete(e.id); BRG.buf.delete(e.id); } }
    const s=m.me; if(s){ const was=me.alive; me.hp=s.hp; me.maxhp=s.mh; me.armor=s.ar; me.alive=!!s.al; me.weapons=s.w; me.rar=s.r; me.ammos=s.am; me.cur=s.c; me.reloadT=s.rl; me.equipT=s.eq; me.cd=s.cd; me.hb=s.hb; me.hk=s.hk; me.healT=s.ht; me.healDur=s.hd; me.healK=s.hkd; me.gn={frag:s.g[0],smoke:s.g[1],sel:s.g[2]}; me.abCd=s.ab; me.shieldT=s.sh; me.boostT=s.bo; me.kills=s.k; me.dmgDone=s.dd; me.nadeCd=s.nc;
      if(s.tp!==BRG.tp){ BRG.tp=s.tp; me.x=s.x; me.y=s.y; me.z=s.z; me.vx=me.vy=0; if(!me.alive) me.alive=true; } if(was&&!me.alive){ specId=-1; me.vx=me.vy=0; } }
    if(m.lt){ LOOT.length=0; for(const l of m.lt) LOOT.push({x:l[0],y:l[1],wi:l[2],r:l[3],t:0,ph:Math.random()*6.28}); }
    if(m.ch){ const o=new Set(m.ch); CHESTS.forEach((c,i)=>{ const op=o.has(i); if(op&&!c.open){ c.prog=0; } c.open=op; }); }
    const st=m.sto; if(st){ storm={cx:st[0],cy:st[1],r:st[2],r0:st[3],r1:st[4],cx0:st[5],cy0:st[6],cx1:st[7],cy1:st[8],ph:st[9],t:st[10],dur:st[11],mode:st[12]?'shrink':'wait',fin:{x:st[13],y:st[14]}}; } else storm=null;
    NADES.length=0; for(const n of m.nd) NADES.push({o:null,k:n[6]?'smoke':'frag',x:n[0],y:n[1],z:n[2],vx:n[3],vy:n[4],vz:n[5],t:0,fuse:9}); SMOKES.length=0; for(const q of m.sm) SMOKES.push({x:q[0],y:q[1],z:q[2],t:q[3]});
    if(m.ev) for(const ev of m.ev) BRG.event(ev); },
  event(ev){ const E=id=>BRG.byId.get(id);
    if(ev.k==='s'){ const s=E(ev.i); if(!s) return; const w=WEAPONS[ev.w]||curW(s), dx=Math.cos(ev.a), dy=Math.sin(ev.a), eye=.5+(s.z||0); s.kick=1; s.flash=w.melee?0:.07; const best=ev.b>=0?E(ev.b):null; try{ if(typeof G3!=='undefined'&&G3.ok) G3.onShot(s,w,dx,dy,ev.s,ev.d,best||null,eye); }catch(x){}
      const v=viewer(), dv=Math.hypot(s.x-v.x,s.y-v.y), isV=(s===me); snd(w.melee?'sw':'shot',isV?1:.7*Math.max(0,1-dv/26),{w:w.type,pan:(isV||dv<.5)?0:Math.sin(Math.atan2(s.y-v.y,s.x-v.x)-v.a)}); }
    else if(ev.k==='dt'){ if(ev.n){ snd('explode',.25); try{ if(G3.nadeFx) G3.nadeFx(ev.x,ev.y,ev.z,'smoke'); }catch(x){} } else { snd('explode',1); try{ if(G3.nadeFx) G3.nadeFx(ev.x,ev.y,ev.z,'frag'); }catch(x){} } }
    else if(ev.k==='gl'){ if(map[ev.y]&&map[ev.y][ev.x]!==0) breakGlass(ev.x,ev.y,ev.dx,ev.dy); }
    else if(ev.k==='hurt'){ hurtT=ev.st?.3:.7; hurtAng=ev.a||0; shake=Math.max(shake,ev.st?0:.25); snd('hit',ev.st?.3:.6); }
    else if(ev.k==='hit'){ hitT=.18; hitHead=!!ev.h; const v=E(ev.id); if(v){ v.hitShow=1.5; } matchDmg+=Math.max(0,ev.d); snd(ev.h?'head':'hit',.8); if(v) fbHit(v,ev.d,!!ev.h); }
    else if(ev.k==='kill'){ matchKills++; S.stats.kills++; if(ev.h){ matchHeads++; S.stats.heads++; } snd('kill',.9); const v=E(ev.id)||{name:'?',x:me.x,y:me.y}; fbKill(v,!!ev.h,WEAPONS[ev.w]||curW(me)); }
    else if(ev.k==='nf'){ const k=ev.q; shake=Math.max(shake,.4+2.4*k); nadeFlash=Math.max(nadeFlash,Math.min(1,k*2.2)); if(k>.45&&!ev.b){ disorT=Math.max(disorT,1.2+3*k); snd('ring',.9); } me.vx+=ev.ax*5*k; me.vy+=ev.ay*5*k; me.vz=Math.max(me.vz||0,1.4*k); me.kick=Math.max(me.kick||0,k); }
    else if(ev.k==='say'){ if(ev.m) toast(ev.m,ev.c||'#ffffff'); if(ev.sn) snd(ev.sn,.9); }
    else if(ev.k==='feed'){ feed.unshift({a:ev.a,ah:ev.ah,b:ev.b,bh:ev.bh,head:!!ev.h,t:5.5}); if(feed.length>6) feed.pop(); } },
  finish(d){ if(state==='matchEnd'||BRG.ended) return; BRG.ended=true; brPlace=d.pl|0; winTeam=d.wt; teamRank=d.tr||[]; finalRank=(d.fr||[]).map(x=>x); me.kills=d.kl|0; me.dmgDone=d.dd|0; gT=d.gT||gT; finishMatch(); },
  /* boucle de l'invité */
  tick(dt){
    if(inp.pause&&!BRG.ended){ paused=!paused; if(paused){ try{ document.exitPointerLock&&document.exitPointerLock(); }catch(e){} } }
    if(paused&&inp.back){ BRG.quit(); return; }
    if(state==='matchEnd'){ if(inp.confirm||inp.back||inp.click) BRG.quit(); return; }
    mythicT=Math.max(0,mythicT-dt); for(const t of toasts) t.t-=dt; toasts=toasts.filter(t=>t.t>0); for(const f of feed) f.t-=dt; feed=feed.filter(f=>f.t>0);
    hitT=Math.max(0,hitT-dt); hurtT=Math.max(0,hurtT-dt); shake=Math.max(0,shake-dt*1.5); showBoard=!!keys[keyOf('board')]||btnBoard(); gT+=dt; stateT=Math.max(0,stateT-dt);
    if(nadeFlash>0) nadeFlash=Math.max(0,nadeFlash-dt*1.6); if(disorT>0) disorT=Math.max(0,disorT-dt);
    for(const e of ents) tickEnt(e,dt);
    for(const n of NADES){ n.x+=n.vx*dt; n.y+=n.vy*dt; n.vz-=9.5*dt; n.z=Math.max(.05,n.z+n.vz*dt); } for(const q of SMOKES) q.t+=dt; if(storm&&storm.t>0) storm.t-=dt;
    if(!me.alive&&(state==='live')){ if(inp.l1||inp.r1||inp.left||inp.right||inp.click) specCycle((inp.l1||inp.left)?-1:1); if(inp.confirm||inp.back){ brPlace=Math.max(1,BRG.tl)+(BRSZ>1?1:0); if(!BRG.ended){ BRG.ended=true; BRG.toHost({k:'leave'}); finishMatch(); } return; } }
    if(!paused&&(state==='live'||state==='freeze')) playerUpdate(dt);
    BRG.sendIn(dt); BRG.interp();
    if(performance.now()-BRG.lastSnap>12000&&!BRG.ended){ BRG.hostGone('Connexion à l’hôte perdue.'); } },
  guestActions(e,i,dt){ const nc=nearestChest(e,1.35); nearChest=nc; if(nc&&i.use){ e.openT+=dt; nc.prog=Math.min(1,e.openT/.7); if(e.openT>=.7) e.openT=0; } else { e.openT=0; if(nc) nc.prog=0; }
    nearLoot=nc?null:nearestLoot(e,1.3); const q=BRG.edges, add=k=>{ if(q.length<14&&!q.includes(k)) q.push(k); };
    if(i.ability) add('ab'); if(i.ntype) add('nt'); if(i.nade) add('nd'); if(i.sw) add('sw'); if(i.sw1) add('s1'); if(i.sw2) add('s2'); if(i.hb) add('hb'); else if(i.hk) add('hk'); else if(i.heal) add('hl'); if(i.reload) add('rl');
    aimAssist(e,dt,curW(e),i); if(i.fire&&!(e.healT>0)) BRG.fAny=true; if(i.use) BRG.uAny=true; },
  sendIn(dt){ BRG.inT-=dt; if(BRG.inT>0) return; BRG.inT=1/25; const r3=v=>Math.round(v*1000)/1000; const i=inp;
    BRG.toHost({k:'in',tp:BRG.tp,x:r3(me.x),y:r3(me.y),z:r3(me.z||0),a:r3(me.a),p:r3(me.pitch||0),vx:r3(me.vx||0),vy:r3(me.vy||0),cr:me.crouch>.5?1:0,ads:me.ads?1:0,sp:me.sprint?1:0,f:BRG.fAny?1:0,u:(BRG.uAny||!!i.use)?1:0,e:BRG.edges.length?BRG.edges.slice():undefined});
    BRG.fAny=false; BRG.uAny=false; BRG.edges.length=0; },
  interp(){ const rt=performance.now()-120; for(const e of ents){ if(e===me) continue; const b=BRG.buf.get(e.id); if(!b||!b.length) continue; let a=b[0],c=b[b.length-1];
      for(let k=b.length-1;k>0;k--) if(b[k-1].t<=rt){ a=b[k-1]; c=b[k]; break; }
      const f=c.t===a.t?1:Math.max(0,Math.min(1,(rt-a.t)/(c.t-a.t))), nx=a.x+(c.x-a.x)*f, ny=a.y+(c.y-a.y)*f; e.walkPh+=Math.hypot(nx-e.x,ny-e.y)*1.5; e.x=nx; e.y=ny; e.z=a.z+(c.z-a.z)*f; let da=c.a-a.a; while(da>Math.PI) da-=6.2832; while(da<-Math.PI) da+=6.2832; e.a=a.a+da*f; e.pitch=a.p+(c.p-a.p)*f; } },
  quit(silent){ const g=BRG.guest; if(g&&!BRG.ended){ BRG.toHost({k:'leave'}); } BRG.guest=false; BRG.on=false; BRG.reset(); showMenu(); },
  /* appelé par showMenu() : quitter une partie de groupe proprement */
  onMenu(){ if(BRG.host&&BRG.on&&!BRG.ended){ BRG.relay({k:'quit',m:'L’hôte a quitté la partie.'}); try{ GRP.send({t:'brend'}); }catch(e){} }
    else if(BRG.host&&BRG.on){ try{ GRP.send({t:'brend'}); }catch(e){} }
    else if(BRG.guest&&BRG.on&&!BRG.ended){ BRG.toHost({k:'leave'}); }
    if(BRG.host||BRG.guest){ BRG.reset(); } }
};
function r2s(v){ return Math.round(v*100)/100; }
