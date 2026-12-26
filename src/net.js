'use strict';
/* ====================== CLIENT RÉSEAU ======================
   Se connecte au serveur DUEL (WebSocket), envoie les commandes à 30 Hz, prédit son propre déplacement
   (réconciliation douce avec la position serveur) et interpole les autres joueurs (100 ms de retard). */
const NET={on:false,ws:null,id:-1,token:null,code:'',priv:false,seq:0,sendT:0,buf:new Map(),stime:0,rtt:0,tries:0,snapT:0,lastTele:-1,ended:false,pending:{}};
const Net={
  url(){ let u=''; try{ u=(S.set&&S.set.server)||''; }catch(e){} if(!u||(/localhost|127\.0\.0\.1/.test(u)&&window.ONLINE&&window.ONLINE.wsUrl&&!/localhost|127\.0\.0\.1/.test(location.host))) u=defaultServer(); return u; },
  warm(){ try{ const u=window.ONLINE&&window.ONLINE.wsUrl; if(u) fetch(u.replace(/^ws/,'http'),{mode:'no-cors',cache:'no-store'}).catch(()=>{}); }catch(e){} },
  join(joinCode){ return new Promise((res,rej)=>{
    const url=Net.url(), priv=cfg.vis===2||!!joinCode, t0=Date.now(), deadline=t0+80000; let code=joinCode||'', finished=false, tries=0;
    if(priv&&!joinCode){ code=(window.prompt('Salle privée : saisis un code à 4 lettres pour rejoindre, ou laisse vide pour en créer une.','')||'').trim(); }
    const fail=m=>{ if(finished) return; finished=true; rej(m); };
    const attempt=()=>{ if(finished) return; tries++; let w, opened=false, over=false;
      if(Date.now()-t0>3500){ netMsg='Réveil du serveur… (jusqu’à 1 min la première fois)'; try{ renderLobby(); }catch(e){} }
      try{ w=new WebSocket(url); }catch(e){ return fail('adresse invalide'); }
      const retry=()=>{ if(over||finished) return; over=true; clearTimeout(to); try{ w.close(); }catch(e){} if(Date.now()>deadline) return fail('délai dépassé'); setTimeout(attempt,1500); };
      const to=setTimeout(retry,opened?15000:9000);
      w.onopen=()=>{ opened=true; clearTimeout(to); setTimeout(()=>{ if(!finished&&!over&&NET.ws!==w) retry(); },12000);
        NET.pending={t:'join',jwt:(typeof ACC!=='undefined'?ACC.jwt():''),name:S.name||'Joueur',agent:cfg.agent,weapon:Math.min(4,cfg.weapon),priv,code,map:cfg.map,ticket:(typeof GRP!=='undefined'&&GRP.goTicket)||''}; w.send(JSON.stringify(NET.pending)); };
      w.onmessage=ev=>{ let m; try{ m=JSON.parse(ev.data); }catch(e){ return; }
        if(m.t==='welcome'&&!finished){ finished=true; over=true; clearTimeout(to); NET.ws=w; Net.begin(m,false); res(); }
        else if(m.t==='err'&&!finished){ over=true; finished=true; clearTimeout(to); try{ w.close(); }catch(e){} rej(m.msg); }
        else if(NET.ws===w) Net.msg(m); };
      w.onerror=()=>{ if(!opened) retry(); };
      w.onclose=()=>{ if(NET.ws===w&&NET.on&&!NET.ended) Net.lost(); else if(!finished&&!over) retry(); };
    };
    attempt(); }); },
  begin(m,re){ NET.on=true; NET.ended=false; NET.id=m.id; NET.token=m.token; NET.code=m.code; NET.priv=m.priv; NET.tries=0; try{ sessionStorage.setItem('duel_token',m.token); }catch(e){}
    if(!re){ NET.spike=!!m.sp; cfg.type=NET.spike?'tact':'dm'; cfg.mode=NET.spike?modeIndex('tact',5):modeIndex('dm',1); MODE=MODES[cfg.mode]; gd=2; ensureAudio(); loadMap(MAPDEFS[m.map]); useTheme(curTheme); applyQuality(); mmCache=null; menuEl.style.display='none'; CHESTS=[];
      ents=[]; NET.buf=new Map(); me=mkEnt(m.id,cfg.agent,Math.min(4,cfg.weapon),true,S.name||'TOI',m.id,m.id%8); me.team=(m.team===0||m.team===1)?m.team:m.id; NET.tfmt=m.fmt||''; NET.tk=[0,0]; NET.tm=null; score=[0,0]; if(NET.tfmt){ me.hex=TEAMS[me.team].hex; } ents.push(me); DM.target=m.kills; roundT=m.time; if(NET.spike){ ATK=m.sp.atk; HALF=m.sp.half; need=m.sp.need; round=0; SITES=mapSites(); SPK.planted=false; SPK.t=0; SPK.buyI=0; me.money=1000; me.weapons=[PISTOL,PISTOL]; me.armor=0; me.cur=1; me.ammos=[WEAPONS[PISTOL].mag,WEAPONS[PISTOL].mag]; } score=[0,0]; feed=[]; toasts=[]; matchKills=matchHeads=0; matchDmg=0; dmgPops=[]; killB=null; lastKillT=0; lastStreak=0; rewardInfo=null; specId=-1; paused=false; state=NET.spike?'freeze':'live'; stateT=NET.spike?9:0; gT=0; hitT=hurtT=0; zoomCur=1; startMusic();
      toast('Salle '+m.code+(m.priv?' (privée) — partage ce code':' (publique)'),'#5be3ff'); }
    else toast('Reconnecté','#58e08a'); },
  msg(m){
    if(m.t==='snap') Net.snap(m);
    else if(m.t==='end'){ NET.ended=true; NET.tm=m.tm||null; if(NET.spike&&m.tm) score=m.tm.tk.slice(); for(const r of m.rank){ const e=ents.find(x=>x.id===r.id); if(e){ e.kills=r.k; e.deaths=r.d; } } me.kills=(m.rank.find(r=>r.id===NET.id)||{k:me.kills}).k; finishMatch(); }
    else if(m.t==='restart'){ NET.ended=false; state='live'; matchKills=0; rewardInfo=null; menuEl.style.display='none'; toast('Nouvelle partie !','#5be3ff'); }
    else if(m.t==='bought'){ if(!me) return; me.money=m.mo; if(m.ok){ me.armor=m.ar; if(m.w!==PISTOL){ me.weapons[0]=m.w; me.ammos[0]=WEAPONS[m.w].mag; me.cur=0; me.reloadT=0; } snd('buy',.7); } else toast('Pas assez d’argent','#ff6a6a'); }
    else if(m.t==='pong'){ NET.rtt=performance.now()-m.c; } },
  snap(m){ NET.stime=m.time; roundT=m.time; if(m.tk){ NET.tk=m.tk; score=m.tk.slice(); } NET.snapT=performance.now(); const seen=new Set();
    for(const p of m.ps){ seen.add(p.id); let e=p.id===NET.id?me:ents.find(x=>x.id===p.id);
      if(p.hid){ if(!e){ e=mkEnt(p.id,p.ag,PISTOL,false,p.n,p.id,p.id%8); e.team=(p.tm===0||p.tm===1)?p.tm:p.id; if(p.tm===0||p.tm===1) e.hex=TEAMS[p.tm].hex; e.x=e.y=-50; ents.push(e); } e.hid=true; e.name=p.n; e.kills=p.k; e.deaths=p.d; e.alive=!!p.al; e.netAl=!!p.al; NET.buf.delete(p.id); continue; }
      if(e) e.hid=false;
      if(!e){ e=mkEnt(p.id,p.ag,p.w,false,p.n,p.id,p.id%8); e.team=(p.tm===0||p.tm===1)?p.tm:p.id; if(p.tm===0||p.tm===1) e.hex=TEAMS[p.tm].hex; e.x=p.x; e.y=p.y; ents.push(e); toast(p.n+' a rejoint la partie','#9aa3c4'); }
      if(NET.spike){ e.money=p.mo; e.armor=p.ar; if(p.pw!==undefined) e.weapons[0]=p.pw; }
      e.name=p.n; e.kills=p.k; e.deaths=p.d; e.hpPrev=(typeof e.hp==='number'?e.hp:p.hp); e.hp=p.hp; e.hpEv=undefined; e.netAl=!!p.al;
      if(p.id===NET.id){ const was=e.alive; if(p.tl!==NET.lastTele){ NET.lastTele=p.tl; e.x=p.x; e.y=p.y; e.z=p.z; e.vx=e.vy=0; e.hp=e.maxhp=AGENTS[e.ai].hp; e.ammos=[WEAPONS[e.weapons[0]].mag,WEAPONS[PISTOL].mag]; e.cur=0; e.reloadT=0; if(!was&&p.al) specId=-1; }
        if(NET.spike){ if(e.weapons[0]===PISTOL) e.cur=1; e.plantT=(e.team===ATK)?(p.pp||0)*3.2:0; e.defT=(e.team!==ATK)?(p.pp||0)*5:0; }
        e.alive=!!p.al; if(e.alive){ const dx=p.x-e.x, dy=p.y-e.y, d=Math.hypot(dx,dy); if(d>.8){ e.x=p.x; e.y=p.y; } else { e.x+=dx*.12; e.y+=dy*.12; } } }
      else { let b=NET.buf.get(p.id); if(!b){ b=[]; NET.buf.set(p.id,b); } b.push({t:m.tick,x:p.x,y:p.y,z:p.z,a:p.a,p:p.p}); if(b.length>12) b.shift(); e.alive=!!p.al; e.weapons[0]=p.w===5?e.weapons[0]:p.w; e.cur=p.w===5?1:0; e.flash=p.fl?.07:e.flash; e.shieldT=p.sh?1:0; e.agent=AGENTS[p.ag]; e.ai=p.ag; } }
    for(let i=ents.length-1;i>=0;i--){ if(!seen.has(ents[i].id)){ NET.buf.delete(ents[i].id); ents.splice(i,1); } }
    if(NET.spike&&m.sp){ const s=m.sp; ATK=s.atk; round=s.rd; const ns=s.ph==='live'?'live':(s.ph==='roundEnd'?'roundEnd':'freeze'); if(state!=='matchEnd'&&!NET.ended){ if(state!==ns&&ns==='live') snd('round',.6); state=ns; } stateT=s.t; SPK.planted=!!s.pl; if(s.pl){ SPK.x=s.pl[0]; SPK.y=s.pl[1]; SPK.t=s.pl[2]; } }
    for(const ev of m.ev) Net.event(ev); },
  event(ev){ const e=id=>ents.find(x=>x.id===id);
    if(ev.t==='shot'){ const s=e(ev.src); if(!s||s===me) return; const dx=ev.ex-s.x, dy=ev.ey-s.y, d=Math.hypot(dx,dy)||.01, eye=.5+(s.z||0); s.kick=1; s.flash=.07; try{ G3.onShot(s,curW(s),dx/d,dy/d,(ev.ez-eye)/d,d,ev.hit,eye); }catch(x){} const v=viewer(), dv=Math.hypot(s.x-v.x,s.y-v.y); snd('shot',.7*Math.max(0,1-dv/26),{w:curW(s).type,pan:Math.sin(Math.atan2(s.y-v.y,s.x-v.x)-v.a)}); }
    else if(ev.t==='hit'){ if(ev.src===NET.id){ hitT=.18; hitHead=ev.head; const dv=e(ev.dst); if(dv){ dv.hitShow=1.5; const prev=(typeof dv.hpEv==='number')?dv.hpEv:(typeof dv.hpPrev==='number'?dv.hpPrev:ev.hp), dd=(typeof ev.d==='number')?ev.d:Math.max(1,prev-ev.hp); dv.hpEv=ev.hp; matchDmg+=dd; fbHit(dv,dd,ev.head); } snd(ev.head?'head':'hit',.8); } if(ev.dst===NET.id){ me.hp=ev.hp; hurtT=.7; shake=Math.max(shake,.25); snd('hit',.6); const s=e(ev.src); if(s) hurtAng=Math.atan2(s.y-me.y,s.x-me.x); } }
    else if(ev.t==='plant'){ SPK.planted=true; SPK.x=ev.x; SPK.y=ev.y; snd('plant',1); toast('SPIKE POSÉ — '+ev.site,'#ff8a3a'); banner='SPIKE POSÉ'; bannerSub=''; spkBannerT=2; }
    else if(ev.t==='defuse'){ SPK.planted=false; snd('win',.6); }
    else if(ev.t==='boom'){ SPK.planted=false; snd('explode',1); try{ if(G3.ok&&G3.boom) G3.boom(ev.x,ev.y); }catch(x){} }
    else if(ev.t==='rstart'){ banner=''; bannerSub=''; toast('MANCHE '+ev.rd+' — '+(me.team===ev.atk?'TU ATTAQUES':'TU DÉFENDS'),'#5be3ff'); }
    else if(ev.t==='rend'){ banner=ev.why||''; bannerSub=ev.sc[0]+' - '+ev.sc[1]; score=ev.sc.slice(); snd('round',1); if(ev.w===me.team){ matchRoundsWon++; } }
    else if(ev.t==='side'){ toast('CHANGEMENT DE CÔTÉ','#5be3ff'); }
    else if(ev.t==='kill'){ const s=e(ev.src), d=e(ev.dst); if(s&&d){ feed.unshift({a:s.name,ah:s.hex,b:d.name,bh:d.hex,head:ev.head,t:5.5}); if(feed.length>6) feed.pop(); } if(ev.src===NET.id){ matchKills++; S.stats.kills++; if(ev.head){ matchHeads++; S.stats.heads++; } snd('kill',.9); if(d) fbKill(d,ev.head,WEAPONS[ev.w]||curW(s||me)); } if(ev.dst===NET.id){ me.alive=false; me.hp=0; } if(d) d.alive=false; } },
  lost(){ if(NET.tries>=4){ Net.leave(true,'Connexion perdue.'); return; } NET.tries++; toast('Connexion perdue — reconnexion… ('+NET.tries+')','#ffb454');
    setTimeout(()=>{ if(!NET.on) return; let ws; try{ ws=new WebSocket(Net.url()); }catch(e){ return Net.lost(); }
      ws.onopen=()=>ws.send(JSON.stringify({t:'join',token:NET.token})); ws.onmessage=ev=>{ let m; try{ m=JSON.parse(ev.data); }catch(e){ return; } if(m.t==='welcome'){ NET.ws=ws; Net.begin(m,true); } else if(m.t==='err'){ Net.leave(true,m.msg); } else if(NET.ws===ws) Net.msg(m); };
      ws.onerror=()=>{}; ws.onclose=()=>{ if(NET.ws===ws&&NET.on&&!NET.ended) Net.lost(); else if(NET.ws!==ws&&NET.on&&NET.tries<4&&!NET.ws) Net.lost(); }; NET.ws=null; setTimeout(()=>{ if(NET.on&&!NET.ws) Net.lost(); },2500); },1500); },
  leave(silent,msg){ try{ if(NET.ws&&NET.ws.readyState===1) NET.ws.send(JSON.stringify({t:'leave'})); NET.ws&&NET.ws.close(); }catch(e){} NET.ws=null; NET.on=false; NET.buf=new Map(); if(msg) netMsg=msg; showMenu(); },
  send(dt){ if(!NET.ws||NET.ws.readyState!==1) return; NET.sendT-=dt; if(NET.sendT>0) return; NET.sendT=1/30; const i=inp; NET.seq++;
    NET.ws.send(JSON.stringify({t:'in',seq:NET.seq,mx:+i.mx.toFixed(3),my:+i.my.toFixed(3),a:+me.a.toFixed(3),p:+me.pitch.toFixed(3),fire:!!i.fire&&me.alive,use:!!i.use,jump:!!i.jump,crouch:me.crouch>.5,reload:!!i.reload,sw:!!i.sw,ab:!!i.ability}));
    NET.pingT=(NET.pingT||0)+1; if(NET.pingT%60===0) NET.ws.send(JSON.stringify({t:'ping',c:performance.now()})); }
};
/* interpolation des autres joueurs : on affiche l'état d'il y a 100 ms (3 ticks serveur) */
function netInterp(){ const tickNow=((performance.now()-NET.snapT)/1000)*30; for(const e of ents){ if(e===me) continue; const b=NET.buf.get(e.id); if(!b||!b.length) continue; const last=b[b.length-1], tt=last.t+tickNow-3; let a=b[0],c=b[b.length-1];
    for(let k=b.length-1;k>0;k--) if(b[k-1].t<=tt){ a=b[k-1]; c=b[k]; break; }
    const f=c.t===a.t?1:Math.max(0,Math.min(1,(tt-a.t)/(c.t-a.t))), nx=a.x+(c.x-a.x)*f, ny=a.y+(c.y-a.y)*f; e.vx=(nx-e.x)*14; e.vy=(ny-e.y)*14; e.walkPh+=Math.hypot(nx-e.x,ny-e.y)*1.5; e.x=nx; e.y=ny; e.z=a.z+(c.z-a.z)*f; let da=c.a-a.a; while(da>Math.PI)da-=6.2832; while(da<-Math.PI)da+=6.2832; e.a=a.a+da*f; e.pitch=a.p+(c.p-a.p)*f; } }
function netTick(dt){
  if(inp.pause&&!NET.ended){ paused=!paused; if(paused){ try{ document.exitPointerLock&&document.exitPointerLock(); }catch(e){} } }
  if(paused&&inp.back){ Net.leave(); return; }
  if(state==='matchEnd'){ if(inp.confirm||inp.back||inp.click){ Net.leave(); } return; }
  mythicT=Math.max(0,mythicT-dt); for(const t of toasts) t.t-=dt; toasts=toasts.filter(t=>t.t>0); for(const f of feed) f.t-=dt; feed=feed.filter(f=>f.t>0);
  hitT=Math.max(0,hitT-dt); hurtT=Math.max(0,hurtT-dt); shake=Math.max(0,shake-dt*1.5); showBoard=!!keys[keyOf('board')]||btnBoard();
  for(const e of ents) tickEnt(e,dt);
  if(!me.alive&&(inp.l1||inp.r1||inp.left||inp.right||inp.click)) specCycle((inp.l1||inp.left)?-1:1);
  if(NET.spike&&state==='freeze') buyInput();
  if(!paused){ playerUpdate(dt); Net.send(dt); } netInterp();
}

setTimeout(()=>Net.warm(),600);
