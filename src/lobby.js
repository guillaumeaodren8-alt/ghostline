'use strict';
/* ====================== LOBBY 3D ======================
   Menu complet : navigation gauche, agent/arme en 3D au centre, panneau contextuel, barre de configuration en bas. */
const menuEl=document.getElementById('menu'), navEl=document.getElementById('nav'), bodyEl=document.getElementById('body'), footEl=document.getElementById('foot'), topEl=document.getElementById('top'), bgEl=document.getElementById('bg'), cfgEl=document.getElementById('cfgbar'), hudEl=document.getElementById('stagehud');
const NAV=[['home','ACCUEIL'],['play','JOUER'],['custom','PARTIE PERSONNALISÉE'],['ranked','CLASSÉ'],['train','ENTRAÎNEMENT'],['br','BATTLE ROYALE'],['agents','AGENTS'],['arsenal','ARSENAL'],['shop','BOUTIQUE'],['skins','CASIER'],['chal','DÉFIS'],['set','PARAMÈTRES'],['prof','PROFIL']];
const CFGSCR=['play','custom','ranked','train','br'];
const ROLES={dash:'Duelliste',shield:'Sentinelle',radar:'Éclaireur',boost:'Assaut',heal:'Soutien'};
const ROLEDESC={dash:'Entre en premier grâce à sa mobilité. Fragile mais rapide.',shield:'Tient une position et encaisse les dégâts.',radar:'Révèle les ennemis pour son équipe.',boost:'Agressif : cadence et vitesse accrues sur de courtes fenêtres.',heal:'Garde son équipe en vie avec des soins.'};
let shopSel=null, shopArm=null, scr='home', focus=0, resetArm=false, ddOpen=null, rebind=null, skTab='askin', anim='idle', netMsg='';
const TCOL=['#b87333','#c8ccd4','#ffd24a','#7ee0e0','#b48cff','#5affc8','#ff6a6a'];
const portraitCache={};
function myLevel(){ return 1+Math.floor(Math.sqrt((S.xp||0)/60)); }
function myTier(){ return Math.min(6,Math.floor(S.rp/100)); }
function bar(p,c){ return '<div class="bar"><i style="width:'+Math.round(Math.max(0,Math.min(1,p))*100)+'%;'+(c?'background:'+c:'')+'"></i></div>'; }
function itemState(it){ return {own:S.owned[it.id],eq:S.eq[it.kind]===it.id}; }
function cyc(v,n,d){ return (v+d+n)%n; }
function rowH(label,val,a,v){ return '<div class="row fi" data-a="'+a+'" data-v="'+(v==null?'':v)+'"><span class="l">'+label+'</span><span class="v"><button class="ar" data-a="'+a+'" data-v="'+(v==null?'':v)+'" data-d="-1">◀</button><span class="vv">'+val+'</span><button class="ar" data-a="'+a+'" data-v="'+(v==null?'':v)+'" data-d="1">▶</button></span></div>'; }
const SEC=(t)=>'<div class="sec">'+t+'</div>';

/* ---------- barre de configuration ---------- */
function npOpts(){ return cfg.type==='br'?[20,30,50,70,100]:[4,6,8,10,12,14,16]; }
function mapName(i){ return i<0?'Aléatoire':MAPDEFS[i].name; }
function ddDefs(){
  const L=[], t=cfg.type;
  L.push({k:'type',label:'MODE',val:(TYPES.find(x=>x[0]===t)||TYPES[0])[1],opts:TYPES.map(x=>x[1]),cur:TYPES.findIndex(x=>x[0]===t)});
  if(t==='tact'||t==='elim') L.push({k:'fmt',label:'FORMAT',val:cfg.fmt+'v'+cfg.fmt,opts:['1v1','2v2','3v3','5v5'],cur:[1,2,3,5].indexOf(cfg.fmt)});
  if(t==='dm'||t==='br'){ const o=npOpts(); if(!o.includes(cfg.np)) cfg.np=t==='br'?o[1]:o[o.length-1]; L.push({k:'np',label:'JOUEURS',val:String(cfg.np),opts:o.map(String),cur:o.indexOf(cfg.np)}); }
  if(t==='tact'||t==='elim') L.push({k:'npx',label:'JOUEURS',val:String(cfg.fmt*2),opts:[String(cfg.fmt*2)],cur:0,fixed:1});
  if(t==='dm'&&(cfg.vis===1||cfg.vis===2)){ const TO=['','1v1','2v2','1v2']; L.push({k:'tfmt',label:'ÉQUIPES',val:cfg.tfmt?cfg.tfmt:'Chacun pour soi',opts:['Chacun pour soi','1v1','2v2','1v2'],cur:Math.max(0,TO.indexOf(cfg.tfmt||''))}); }
  if(t!=='train') L.push({k:'vis',label:'PARTIE',val:['Solo (bots)','Public (en ligne)','Privé (en ligne)','Entraînement'][cfg.vis|0],opts:['Solo (bots)','Public (en ligne)','Privé (en ligne)','Entraînement'],cur:cfg.vis|0});
  if(t==='ranked') L.push({k:'rk',label:'RANG',val:TIERS[myTier()]+' · '+S.rp+' RP',opts:[TIERS[myTier()]],cur:0,fixed:1});
  else if(t!=='train') L.push({k:'dl',label:'BOTS',val:DLEVELS[cfg.dl|0][0],opts:DLEVELS.map(x=>x[0]),cur:cfg.dl|0});
  if(t!=='br'){ L.push({k:'map',label:'CARTE',val:mapName(cfg.map),opts:['Aléatoire'].concat(MAPDEFS.map(m=>m.name)),cur:cfg.map+1}); }
  else L.push({k:'mapbr',label:'CARTE',val:'Île de Fer',opts:['Île de Fer'],cur:0,fixed:1});
  return L;
}
function cfgBar(){
  if(!CFGSCR.includes(scr)) return '';
  const dd=ddDefs(), M=MODES[modeIndex(cfg.type,cfg.fmt)];
  let h='<div class="dds">';
  for(const d of dd){ const open=ddOpen===d.k&&!d.fixed;
    h+='<div class="dd fi'+(d.fixed?' fx':'')+(open?' open':'')+'" data-a="dd" data-v="'+d.k+'"><small>'+d.label+'</small><b>'+d.val+(d.fixed?'':' <i>▾</i>')+'</b>';
    if(open){ h+='<div class="ddl">'+d.opts.map((o,i)=>'<div class="ddi'+(i===d.cur?' on':'')+'" data-a="ddset" data-v="'+d.k+':'+i+'">'+o+'</div>').join('')+'</div>'; }
    h+='</div>'; }
  h+='</div>';
  const online=(cfg.vis===1||cfg.vis===2);
  h+='<div class="playwrap"><div class="pinfo">'+M.name.toUpperCase()+(netMsg?'<br><span class="no">'+netMsg+'</span>':'')+'</div><div class="big go fi" data-a="play">'+(online?'REJOINDRE':'JOUER')+'</div></div>';
  return h;
}
/* ---------- panneaux ---------- */
function agentBlock(){ const A=AGENTS[cfg.agent];
  return '<div class="ag"><div class="arr fi" data-a="agent" data-d="-1">◀</div><div class="agi"><span class="role" style="color:rgb('+A.color+')">'+ROLES[A.ab.kind].toUpperCase()+'</span><h2>'+A.name.toUpperCase()+'</h2><span class="ab">'+A.ab.name+' · '+A.ab.cd+' s</span></div><div class="arr fi" data-a="agent" data-d="1">▶</div></div>'; }
function panelHome(){ const Q=[['Solo','1','◆'],['Duo','2','◆◆'],['Trio','3','◆◆◆'],['Escouade','4','◆◆◆◆']], cs=Math.max(1,Math.min(4,cfg.squad|0||1)), tot=Math.max(cs*2,Math.floor(cfg.np/cs)*cs), ct=cfg.tod|0;
  const TD=[['Jour','☀'],['Coucher','🌇'],['Nuit','🌙']];
  return '<div class="hm"><div class="hmk">MODE PRINCIPAL</div><h2>BATTLE <span>ROYALE</span></h2><div class="hmt">Jusqu’à 100 joueurs · Île de Fer · tempête mortelle</div>'+
   '<div class="sqh">ÉQUIPES</div><div class="sqs">'+Q.map((q,i)=>'<div class="sq fi'+(cs===i+1?' on':'')+'" data-a="sq" data-v="'+(i+1)+'"><i>'+q[2]+'</i><b>'+q[0]+'</b><small>'+q[1]+' joueur'+(i?'s':'')+'</small></div>').join('')+'</div>'+
   '<div class="sqh">PÉRIODE</div><div class="sqs tds">'+TD.map((q,i)=>'<div class="sq fi'+(ct===i?' on':'')+'" data-a="tod" data-v="'+i+'"><i style="font-size:18px">'+q[1]+'</i><b>'+q[0]+'</b></div>').join('')+'</div>'+
   '<div class="sqh">JOUEURS</div><div class="chips">'+npOpts().map(n=>'<button class="chip fi'+(cfg.np===n?' on':'')+'" data-a="hnp" data-v="'+n+'">'+n+'</button>').join('')+'</div>'+'<div class="sqi">'+tot+' participants · '+Math.round(tot/cs)+' équipes · dernière équipe en vie</div>'+
   '<div class="big go fi hmgo" data-a="homeplay">JOUER</div>'+
   '<div class="sqh">AUTRES MODES</div><div class="chips">'+[['tact','Spike 5v5'],['dm','Deathmatch'],['ranked','Classé'],['train','Stand de tir'],['custom','Personnalisée']].map(m=>'<button class="chip fi" data-a="'+(m[0]==='custom'?'nav':m[0]==='ranked'||m[0]==='train'?'nav':'hmode')+'" data-v="'+m[0]+'">'+m[1]+'</button>').join('')+'</div></div>'; }
function panelPlay(){ const M=MODES[modeIndex(cfg.type,cfg.fmt)], D=DLEVELS[cfg.dl|0];
  let t='';
  if(cfg.type==='tact'||cfg.type==='ranked') t='Équipe <b>attaquante</b> contre <b>défenseurs</b>. Les attaquants posent le Spike sur le site A ou B (maintiens F), les défenseurs l\'empêchent ou le désamorcent. Économie : achète tes armes à chaque manche. Changement de côté à la mi-temps.';
  else if(cfg.type==='elim') t='Manches classiques : la dernière équipe en vie remporte la manche. Premier à 2 manches.';
  else if(cfg.type==='dm'&&cfg.tfmt) t='Duel d’équipes '+cfg.tfmt+' contre les membres de ton groupe (tirs alliés désactivés, réapparition après chaque mort). Le chef compose les équipes (bouton ⚔ Équipes) puis lance : première équipe à '+({'1v1':10,'2v2':20,'1v2':15}[cfg.tfmt])+' éliminations ou meilleur score après 5 minutes.';
  else if(cfg.type==='dm') t='Tout le monde contre tout le monde. Tu réapparais après chaque mort. Premier à '+Math.max(10,Math.round(cfg.np*2.5))+' éliminations ou meilleur score après 5 minutes.';
  else if(cfg.type==='train') t='Cibles statiques, précision et éliminations affichées. G / B : changer d\'arme · U : remettre les stats à zéro · [ ] : sensibilité · Échap : quitter.';
  else t='Largue-toi sur l\'île, fouille les coffres, survis à la tempête. Dernier en vie gagne.';
  let sqh=''; if(cfg.type==='br'){ const Q=[['Solo','1','◆'],['Duo','2','◆◆'],['Trio','3','◆◆◆'],['Escouade','4','◆◆◆◆']], cs=Math.max(1,Math.min(4,cfg.squad|0||1)); const tot=Math.max(cs*2,Math.floor(cfg.np/cs)*cs);
    const TD=[['Jour','☀'],['Coucher','🌇'],['Nuit','🌙']], ct=cfg.tod|0; sqh='<div class="sqh">PÉRIODE</div><div class="sqs tds">'+TD.map((q,i)=>'<div class="sq fi'+(ct===i?' on':'')+'" data-a="tod" data-v="'+i+'"><i style="font-size:18px">'+q[1]+'</i><b>'+q[0]+'</b></div>').join('')+'</div>'+(ct===2?'<div class="sqi">Lampe d\'arme : touche '+((S.set.keys&&S.set.keys.flash)||'T').replace('Key','')+'</div>':'')+'<div class="sqh">ÉQUIPES</div><div class="sqs">'+Q.map((q,i)=>'<div class="sq fi'+(cs===i+1?' on':'')+'" data-a="sq" data-v="'+(i+1)+'"><i>'+q[2]+'</i><b>'+q[0]+'</b><small>'+q[1]+' joueur'+(i?'s':'')+' / équipe</small></div>').join('')+'</div><div class="sqi">'+tot+' participants · '+(tot/cs)+' '+(cs>1?'équipes':'joueurs')+' — victoire : '+(cs>1?'dernière équipe en vie':'dernier en vie')+'</div>'; }
  return '<div class="side"><div class="box">'+t+'</div>'+sqh+(cfg.type==='train'?'':'<div class="kv"><span>Difficulté des bots</span><b>'+(cfg.type==='ranked'?TIERS[myTier()]:D[0])+'</b></div><div class="kv"><span>Crédits (x)</span><b>'+DIFFS[cfg.type==='ranked'?TIERDIFF[myTier()]:D[1]].mult+'</b></div>')+
    '<div class="kv"><span>Arme principale</span><b>'+WEAPONS[cfg.weapon].name+'</b></div>'+(cfg.type==='ranked'?'<div class="kv"><span>Classé</span><b>+25 RP victoire / −15 défaite</b></div>':'')+'</div>'; }
function panelCustom(){ return '<div class="side wide">'+SEC('OPTIONS DE LA PARTIE')+rowH('Meilleur des',cfg.bo===3?'3 manches':'5 manches','bo')+rowH('Ton équipe','<span style="color:'+TEAMS[cfg.team].hex+'">● '+TEAMS[cfg.team].n+'</span>','team')+rowH('Arme principale',WEAPONS[cfg.weapon].name,'weapon')+'<div class="box" style="margin-top:8px">Tous les réglages de la partie sont dans la barre du bas : mode, format, nombre de joueurs, visibilité, difficulté et carte.</div></div>'; }
function panelAgents(){ const A=AGENTS[cfg.agent], k=A.ab.kind;
  const list=AGENTS.map((a,i)=>'<div class="ac fi'+(i===cfg.agent?' on':'')+'" data-a="agentset" data-v="'+i+'" style="--c:rgb('+a.color+')"><i></i><b>'+a.name+'</b><small>'+ROLES[a.ab.kind]+'</small></div>').join('');
  const an=[['idle','IDLE'],['run','COURIR'],['shoot','TIRER'],['win','VICTOIRE'],['lose','DÉFAITE']].map(a=>'<button class="chip'+(anim===a[0]?' on':'')+'" data-a="anim" data-v="'+a[0]+'">'+a[1]+'</button>').join('');
  return '<div class="agl">'+list+'</div><div class="anims">'+an+'<span class="hint">Glisse la souris sur l\'agent pour le faire tourner</span></div><div class="sheet" style="--c:rgb('+A.color+')"><h3>'+A.name.toUpperCase()+'</h3><div class="role">'+ROLES[k]+'</div><p>'+ROLEDESC[k]+'</p><div class="kv"><span>Santé</span><b>'+A.hp+'</b></div>'+bar(A.hp/130,'rgb('+A.color+')')+'<div class="kv"><span>Vitesse</span><b>'+Math.round(A.spd*100)+'%</b></div>'+bar((A.spd-.8)/.4,'rgb('+A.color+')')+
    '<div class="abil"><b>'+A.ab.name+'</b><small>Recharge '+A.ab.cd+' s · touche E / L1</small><p>'+A.ab.desc+'</p></div><div class="fi chip big2" data-a="agentpick" data-v="'+cfg.agent+'">✔ AGENT SÉLECTIONNÉ</div></div>'; }
function panelArsenal(){ const w=WEAPONS[cfg.weapon], hb=w.hb||{head:3,body:1,leg:.75}, rpm=w.rate>0?Math.round(60/w.rate):0;
  const list=WEAPONS.map((x,i)=>'<div class="ac wc fi'+(i===cfg.weapon?' on':'')+'" data-a="weaponset" data-v="'+i+'"><b>'+x.name+'</b><small>'+(x.melee?'Mêlée':x.type)+'</small></div>').join('');
  const sk=SHOP.filter(i=>i.kind==='wskin').map(it=>{ const st=itemState(it); return '<div class="chip fi'+(st.eq?' on':'')+'" data-a="buy" data-v="'+it.id+'">'+it.name+(st.own?'':' · '+(it.mythic?'🔒':it.price+'$'))+'</div>'; }).join('');
  const pel=w.pellets>1?' ×'+w.pellets:'';
  return '<div class="agl">'+list+'</div><div class="sheet" style="--c:#5be3ff"><h3>'+w.name.toUpperCase()+'</h3><div class="role">'+(w.melee?'Mêlée':w.auto?'Automatique':'Semi-automatique')+'</div>'+
    '<div class="kv"><span>Dégâts (corps)</span><b>'+w.dmg+pel+'</b></div>'+bar(w.dmg*Math.min(w.pellets,3)/110)+
    '<div class="kv"><span>Tête / corps / jambes</span><b>×'+hb.head+' / ×'+hb.body+' / ×'+hb.leg+'</b></div>'+
    '<div class="kv"><span>Cadence</span><b>'+rpm+' c/min</b></div>'+bar(Math.min(1,rpm/860))+
    '<div class="kv"><span>Précision</span><b>'+Math.round((1-Math.min(.9,w.spread*14))*100)+'%</b></div>'+bar(1-Math.min(.9,w.spread*14))+
    '<div class="kv"><span>Chargeur</span><b>'+(w.mag>900?'∞':w.mag)+'</b></div><div class="kv"><span>Rechargement</span><b>'+(w.reload?w.reload+' s':'—')+'</b></div><div class="kv"><span>Zoom</span><b>×'+w.zoom+'</b></div>'+
    (w.falloff?'<div class="box">Dégâts décroissants avec la distance.</div>':'')+SEC('SKIN D\'ARME')+'<div class="chips">'+sk+'</div></div>'; }
function panelSkins(){ const kinds=['askin','wskin','glove','xhair']; const tabs=kinds.map(k=>'<button class="chip'+(skTab===k?' on':'')+'" data-a="sktab" data-v="'+k+'">'+KIND[k]+'</button>').join('');
  const items=SHOP.filter(i=>i.kind===skTab).map(it=>{ const st=itemState(it); return '<div class="sk fi'+(st.eq?' on':'')+'" data-a="buy" data-v="'+it.id+'"><b>'+it.name+'</b><span>'+(st.eq?'<i class="ok">✔ Équipé</i>':st.own?'Équiper':it.mythic?'🔒 Coffre mythique':'<i class="gold">'+(S.unlimited?'0':it.price)+' crédits</i>')+'</span></div>'; }).join('');
  return '<div class="anims">'+tabs+'</div><div class="skl">'+items+'</div><div class="hint2">Crédits : <b class="gold">'+(S.unlimited?'∞':S.credits)+'</b> — gagnés en jouant. Les tenues s\'appliquent à ton agent en jeu (visible en 3D).</div>'; }
/* défis journaliers / hebdomadaires */
const DPOOL=[['Chasseur','Fais {n} éliminations','kills',[8,12,16],120],['Tireur','{n} tirs à la tête','heads',[2,4,6],150],['Compétiteur','Joue {n} matchs','matches',[1,2,3],100],['Vainqueur','Gagne {n} match','wins',[1,1,2],200],['Magicien','Utilise {n} capacités','abil',[4,6,8],100],['Pilleur','Ouvre {n} coffres','chests',[2,3,4],110],['Sniper','{n} éliminations au sniper','snKills',[1,2,3],160]];
function seedRnd(s){ let h=2166136261; for(const c of s) h=Math.imul(h^c.charCodeAt(0),16777619); return ()=>{ h^=h<<13; h^=h>>>17; h^=h<<5; return ((h>>>0)%10000)/10000; }; }
function ensureDaily(){ const d=new Date(), day=d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(), wk=d.getFullYear()+'w'+Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/6048e5);
  if(S.daily.day!==day){ S.daily.day=day; S.daily.base=Object.assign({},S.stats); } if(S.daily.wk!==wk){ S.daily.wk=wk; S.daily.wbase=Object.assign({},S.stats); }
  function gen(seed,mul){ const r=seedRnd(seed), pool=DPOOL.slice(), out=[]; for(let i=0;i<3;i++){ const p=pool.splice(Math.floor(r()*pool.length),1)[0], lv=Math.min(2,Math.floor(r()*3)); out.push({id:seed+i,name:p[0],desc:p[1].replace('{n}',p[3][lv]*mul),key:p[2],goal:p[3][lv]*mul,reward:p[4]*mul}); } return out; }
  return {daily:gen('d'+day,1),weekly:gen('w'+wk,4)}; }
function panelChal(){ const D=ensureDaily();
  const row=(c,base)=>{ const v=Math.min(c.goal,(S.stats[c.key]||0)-((base||{})[c.key]||0)), done=v>=c.goal, cl=S.claimed[c.id]; return '<div class="row fi" data-a="claimx" data-v="'+c.id+'"><span class="l" style="flex:1"><b>'+c.name+'</b> — '+c.desc+bar(v/c.goal,done?'#ffd24a':'')+'<small>'+v+' / '+c.goal+'</small></span><span class="v">'+(cl?'<span class="ok">✔ Récupéré</span>':done?'<button class="btn g" data-a="claimx" data-v="'+c.id+'">+'+c.reward+'</button>':'<span class="gold">'+c.reward+' cr.</span>')+'</span></div>'; };
  let h='<div class="scroll">'+SEC('DÉFIS DU JOUR')+D.daily.map(c=>row(c,S.daily.base)).join('')+SEC('DÉFIS DE LA SEMAINE')+D.weekly.map(c=>row(c,S.daily.wbase)).join('')+SEC('DÉFIS PERMANENTS');
  CHAL.forEach(c=>{ const v=Math.min(c.goal,c.f(S.stats)), done=v>=c.goal, cl=S.claimed[c.id]; h+='<div class="row fi" data-a="claim" data-v="'+c.id+'"><span class="l" style="flex:1"><b>'+c.name+'</b> — '+c.desc+bar(v/c.goal,done?'#ffd24a':'')+'<small>'+v+' / '+c.goal+'</small></span><span class="v">'+(cl?'<span class="ok">✔ Récupéré</span>':done?'<button class="btn g" data-a="claim" data-v="'+c.id+'">+'+c.reward+'</button>':'<span class="gold">'+c.reward+' cr.</span>')+'</span></div>'; });
  return h+'</div>'; }
const KEYACT=[['fwd','Avancer','KeyW'],['back','Reculer','KeyS'],['left','Gauche','KeyA'],['right','Droite','KeyD'],['jump','Sauter','Space'],['crouch','S\'accroupir','ControlLeft'],['reload','Recharger','KeyR'],['flash','Lampe d\'arme (nuit)','KeyT'],['nade','Lancer grenade','KeyG'],['ntype','Changer de grenade','KeyV'],['ability','Capacité','KeyE'],['use','Interagir / Spike / Coffre','KeyF'],['slot1','Arme 1','Digit1'],['slot2','Arme 2','Digit2'],['board','Scores','Tab']];
function keyOf(a){ return (S.set.keys&&S.set.keys[a])||KEYACT.find(x=>x[0]===a)[2]; }
function keyName(c){ return c.replace('Key','').replace('Digit','').replace('Control','Ctrl ').replace('Arrow','Flèche ').replace('Space','Espace'); }
function panelSet(){ const s=S.set, pc=v=>Math.round(v*100)+'%';
  const eng=G3.ok?(s.engine==='classic'?'Classique (raycasting)':'WebGL 3D (Three.js)'):'Classique — WebGL indisponible';
  return '<div class="scroll">'+SEC('AFFICHAGE')+rowH('Moteur graphique',eng,'set','engine')+rowH('Préréglage graphique',QNAME[s.quality]+(s.gx&&Object.keys(s.gx).length?' · personnalisé':''),'set','quality')+rowH('Ombres',GX().sh?'Oui':'Non','set','gsh')+rowH('Effets (explosions, fumée, particules)',['Réduits','Moyens','Élevés','Maximum'][GX().fx],'set','gfx')+rowH('Lumières dynamiques (lampadaires)',['Aucune','Peu','Normal','Beaucoup'][GX().lt],'set','glt')+rowH('Intensité lampe d\'arme',Math.round((S.set.flash==null?1:S.set.flash)*100)+'%','set','flash')+rowH('Occlusion ambiante (AO)',GX().ao?'Oui':'Non','set','gao')+rowH('Bloom (lueur)',GX().bl?'Oui':'Non','set','gbl')+rowH('Brouillard',GXFOG[GX().fog],'set','gfog')+rowH('Distance d\'affichage',['Courte','Moyenne','Longue','Très longue'][GX().dist],'set','gdist')+rowH('Qualité des textures',GXTEX[GX().tex],'set','gtex')+rowH('Résolution 3D',Math.round((s.res||1)*100)+'%','set','res')+rowH('Champ de vision',s.fov+'°','set','fov')+rowH('Plein écran',document.fullscreenElement?'Oui':'Non','set','full')+rowH('Afficher le HUD',s.hud===0?'Non':'Oui','set','hud')+rowH('Afficher les FPS',s.fps?'Oui':'Non','set','fps')+rowH('Mini-carte',s.minimap?'Activée':'Désactivée','set','minimap')+rowH('Tremblement de caméra',s.shake?'Oui':'Non','set','shake')+
    SEC('AUDIO')+rowH('Volume général',pc(s.master),'set','master')+rowH('Effets sonores',pc(s.sfx),'set','sfx')+rowH('Musique',pc(s.music),'set','music')+rowH('Interface',pc(s.ui),'set','ui')+
    SEC('COMMANDES')+rowH('Sensibilité',('●'.repeat(s.sens)+'○'.repeat(5-s.sens)),'set','sens')+rowH('Aide à la visée (manette)',['Désactivée','Faible','Moyenne','Forte'][s.aim],'set','aim')+rowH('Inverser l\'axe vertical',s.invY?'Oui':'Non','set','invY')+
    KEYACT.map(k=>'<div class="row fi" data-a="rebind" data-v="'+k[0]+'"><span class="l">'+k[1]+'</span><span class="v"><span class="keycap">'+(rebind===k[0]?'Appuie sur une touche…':keyName(keyOf(k[0])))+'</span></span></div>').join('')+
    '<div class="row fi" data-a="rebindreset"><span class="l">Rétablir les touches par défaut</span><span class="v"><button class="btn d" data-a="rebindreset">Réinitialiser</button></span></div>'+
    SEC('MULTIJOUEUR')+'<div class="row"><span class="l">Adresse du serveur</span><span class="v"><input id="srv" class="inp" value="'+(s.server||defaultServer())+'" spellcheck="false"></span></div>'+
    SEC('DONNÉES')+'<div class="row fi" data-a="reset"><span class="l">Réinitialiser la progression (crédits, défis, boutique)</span><span class="v"><button class="btn d" data-a="reset">'+(resetArm?'Confirmer ?':'Réinitialiser')+'</button></span></div></div>'; }
function defaultServer(){ try{ if(window.ONLINE&&window.ONLINE.wsUrl) return window.ONLINE.wsUrl; if(location.protocol.startsWith('http')) return (location.protocol==='https:'?'wss://':'ws://')+location.host; }catch(e){} return 'ws://localhost:8080'; }
function panelProf(){ const st=S.stats, lv=myLevel(), lo=Math.pow(lv-1,2)*60, hi=Math.pow(lv,2)*60, p=((S.xp||0)-lo)/(hi-lo), wr=st.matches?Math.round(st.wins/st.matches*100):0, hs=st.kills?Math.round(st.heads/st.kills*100):0;
  const hist=(S.hist||[]).map(h=>'<div class="hrow '+(h.win?'w':'l')+'"><b>'+(h.win?'VICTOIRE':'DÉFAITE')+'</b><span>'+h.mode+' · '+h.map+'</span><span>'+h.sc+'</span><span>'+h.k+' / '+h.d+'</span><span class="gold">+'+h.gain+'</span></div>').join('')||'<div class="hint2">Aucun match joué pour l\'instant.</div>';
  return '<div class="scroll"><div class="prof"><div><small>PSEUDO</small><input id="pname" class="inp big" maxlength="14" value="'+(S.name||'Joueur').replace(/"/g,'')+'"></div><div><small>NIVEAU '+lv+'</small>'+bar(p,'#5be3ff')+'<small>'+(S.xp||0)+' / '+hi+' XP</small></div><div><small>RANG</small><b style="color:'+TCOL[myTier()]+'">◆ '+TIERS[myTier()]+' · '+S.rp+' RP</b></div></div>'+
    '<div class="stats">'+[['Matchs',st.matches],['Victoires',st.wins],['% victoires',wr+'%'],['Éliminations',st.kills],['Têtes',st.heads+' ('+hs+'%)'],['Capacités',st.abil],['Coffres',st.chests||0],['Crédits',S.unlimited?'∞':S.credits]].map(x=>'<div><b>'+x[1]+'</b><small>'+x[0]+'</small></div>').join('')+'</div>'+SEC('HISTORIQUE DES PARTIES')+hist+'</div>'; }
const RARN=['Standard','Rare','Épique','Légendaire','Mythique'], RARC=['#aab4c8','#4aa8ff','#c070ff','#ffc83a','#ff5a3a'];
function shopItems(){ return SHOP.filter(i=>i.kind===skTab&&i.price>0||i.kind===skTab&&i.mythic).sort((a,b)=>(a.r||0)-(b.r||0)||a.price-b.price); }
function shopCur(){ const L=shopItems(); let it=L.find(x=>x.id===shopSel); if(!it){ it=L.find(x=>!S.owned[x.id]&&!x.mythic)||L[0]; shopSel=it&&it.id; } return it; }
function panelShop(){ const kinds=['askin','wskin','glove','xhair']; const tabs=kinds.map(k=>'<button class="chip fi'+(skTab===k?' on':'')+'" data-a="sktab" data-v="'+k+'">'+KIND[k]+'</button>').join('');
  const L=shopItems(), cur=shopCur();
  const cards=L.map(it=>{ const own=S.owned[it.id], rc=RARC[it.r||0]; return '<div class="sk shc fi'+(cur&&cur.id===it.id?' sel':'')+(own?' own':'')+'" style="border-color:'+rc+'" data-a="shopsel" data-v="'+it.id+'"><i class="rb" style="background:'+rc+'">'+RARN[it.r||0]+'</i><b>'+it.name+'</b><span>'+(own?'<i class="ok">✔ Possédé</i>':it.mythic?'🔒 Coffre mythique':'<i class="gold">💰 '+it.price+'</i>')+'</span></div>'; }).join('');
  let det=''; if(cur){ const own=S.owned[cur.id], miss=cur.price-S.credits, arm=shopArm===cur.id;
    det='<div class="shd" style="border-color:'+RARC[cur.r||0]+'"><i class="rb" style="background:'+RARC[cur.r||0]+'">'+RARN[cur.r||0]+'</i><h3>'+cur.name+'</h3><div class="pr">'+(own?'<i class="ok">✔ Déjà dans ton casier</i>':cur.mythic?'Obtenu uniquement via les coffres mythiques':'<span class="gold">💰 '+cur.price+' crédits</span>')+'</div>'
      +(own||cur.mythic?'':'<div class="fi buy'+(!S.unlimited&&miss>0?' no':'')+'" data-a="shopbuy" data-v="'+cur.id+'">'+(!S.unlimited&&miss>0?'Il te manque '+miss+' crédits':arm?'✔ CONFIRMER L’ACHAT':'ACHETER')+'</div>')+(own&&S.eq[cur.kind]!==cur.id?'<div class="fi buy" data-a="buy" data-v="'+cur.id+'">ÉQUIPER</div>':'')+'</div>'; }
  return '<div class="anims">'+tabs+'</div><div class="shop"><div class="skl shg">'+cards+'</div>'+det+'</div><div class="hint2">Tes crédits : <b class="gold">'+(S.unlimited?'∞':S.credits)+'</b> — on en gagne en fin de partie (plus de victoires et de kills = plus de crédits). Aperçu 3D à gauche.</div>'; }
function panelLocker(){ const kinds=['askin','wskin','glove','xhair']; const tabs=kinds.map(k=>'<button class="chip fi'+(skTab===k?' on':'')+'" data-a="sktab" data-v="'+k+'">'+KIND[k]+'</button>').join('');
  const items=SHOP.filter(i=>i.kind===skTab&&S.owned[i.id]||i.kind===skTab&&i.price===0&&!i.mythic).sort((a,b)=>(a.r||0)-(b.r||0)).map(it=>{ const eq=S.eq[it.kind]===it.id, rc=RARC[it.r||0]; return '<div class="sk shc fi'+(eq?' on':'')+'" style="border-color:'+(eq?'#3fe08a':rc)+'" data-a="buy" data-v="'+it.id+'"><i class="rb" style="background:'+rc+'">'+RARN[it.r||0]+'</i><b>'+it.name+'</b><span>'+(eq?'<i class="ok">✔ Équipé</i>':'Équiper')+'</span></div>'; }).join('');
  return '<div class="anims">'+tabs+'</div><div class="skl shg">'+items+'</div><div class="hint2">Ton casier : ce que tu possèdes. Pour en avoir plus, va dans la <b>BOUTIQUE</b>.</div>'; }
function panelBody(){ switch(scr){ case 'home': return panelHome(); case 'play': return panelPlay(); case 'custom': return panelCustom(); case 'ranked': case 'train': case 'br': return panelPlay(); case 'agents': return panelAgents(); case 'arsenal': return panelArsenal(); case 'skins': return panelLocker(); case 'shop': return panelShop(); case 'chal': return panelChal(); case 'set': return panelSet(); default: return panelProf(); } }
const TABS=[['home','JOUER',['home','play','custom','ranked','train','br']],['arsenal','ARSENAL',['arsenal','agents']],['shop','BOUTIQUE',['shop','skins']],['set','PARAMÈTRES',['set']],['prof','PROFIL',['prof','chal']]];
function tabsHtml(){ return '<div class="tabs">'+TABS.map(t=>'<div class="tab fi'+(t[2].includes(scr)?' on':'')+'" data-a="nav" data-v="'+t[0]+'">'+t[1]+'</div>').join('')+'</div>'; }
function lobbyTop(){ return '<div class="tl"><h1 class="wm">'+WORDMARK+'</h1><span class="tag3">FPS TACTIQUE 3D</span></div>'+tabsHtml()+'<div class="tr"><button id="accbtn" class="accb" onclick="ACC.open()">'+(typeof ACC!=='undefined'?ACC.label():'')+'</button>'+'<button id="frbtn" class="accb" onclick="ACC.openFriends()">'+(typeof ACC!=='undefined'?ACC.frLabel():'')+'</button>'+installBtn()+'<div id="cred">💰 <b>'+(S.unlimited?'∞':S.credits)+'</b></div><div class="tag"><div class="lvbadge">'+myLevel()+'</div><div><b>'+(S.name||'Joueur')+'</b><small>'+TIERS[myTier()]+' · '+S.rp+' RP</small></div></div></div>'; }
function stageSync(){ if(!G3.ok||!G3.active()) return; const A=AGENTS[cfg.agent], wt=WEAPONS[cfg.weapon].type==='fist'?'rifle':WEAPONS[cfg.weapon].type;
  if(scr==='shop'&&shopCur()&&shopCur().kind==='wskin') G3.stageSet({mode:'weapon',w:wt==='rifle'||wt==='dmr'||wt==='smg'||wt==='shotgun'||wt==='sniper'||wt==='pistol'?wt:'rifle',skin:shopCur()});
  else if(scr==='arsenal') G3.stageSet({mode:'weapon',w:wt==='rifle'||wt==='dmr'||wt==='smg'||wt==='shotgun'||wt==='sniper'||wt==='pistol'?wt:'rifle',skin:SHOP.find(x=>x.id===S.eq.wskin)});
  else { let outf=S.eq.askin; if(scr==='shop'){ const it=shopCur(); if(it&&it.kind==='askin') outf=it.id; } G3.stageSet({mode:'agent',ai:cfg.agent,w:wt,outf}); } G3.stShift=scr==='home'?.14:0; try{ if(scr==='home') GRP.stage(); else G3.stageMates([],0,false); }catch(e){}
  if(scr!=='arsenal') G3.stageAnim(anim); }
function renderLobby(){
  if(scr==='home'&&(cfg.type!=='br'||cfg.vis!==0)){ setType('br'); cfg.vis=0; } if(scr==='home'&&!npOpts().includes(cfg.np)) cfg.np=30;
  menuEl.classList.toggle('g3',!!(G3.ok&&G3.active())); menuEl.dataset.scr=scr;
  topEl.innerHTML=lobbyTop();
  navEl.innerHTML=NAV.map(n=>'<div class="nv fi'+(n[0]===scr?' on':'')+'" data-a="nav" data-v="'+n[0]+'">'+n[1]+'</div>').join('');
  hudEl.innerHTML=(scr==='home'||scr==='play'||scr==='custom'||scr==='ranked'||scr==='train'||scr==='br')?agentBlock():'';
  bodyEl.className='b-'+scr; bodyEl.innerHTML=panelBody(); cfgEl.innerHTML=cfgBar(); cfgEl.style.display=cfgEl.innerHTML?'flex':'none';
  stageSync(); applyFocus();
  const pn=document.getElementById('pname'); if(pn) pn.addEventListener('input',()=>{ S.name=pn.value.slice(0,14); save(); topEl.innerHTML=lobbyTop(); });
  const sv=document.getElementById('srv'); if(sv) sv.addEventListener('input',()=>{ S.set.server=sv.value.trim(); save(); });
  footEl.innerHTML='Manette : stick gauche / croix = naviguer · ✕ valider · stick droit défiler · L1/R1 écrans &nbsp;|&nbsp; En jeu : clic tirer · clic droit zoom · F interagir · R recharger · E capacité · Tab scores · Échap pause <span id="pad"></span>';
}
let showFocus=false;
function applyFocus(){ const f=menuEl.querySelectorAll('.fi'); if(!f.length) return; focus=Math.max(0,Math.min(f.length-1,focus)); f.forEach((el,i)=>el.classList.toggle('f',showFocus&&i===focus)); const cur=f[focus]; if(showFocus&&cur){ try{ let sc=cur.parentElement; while(sc&&sc!==menuEl){ if(sc.scrollHeight>sc.clientHeight+2&&/auto|scroll/.test(getComputedStyle(sc).overflowY)) break; sc=sc.parentElement; } if(sc&&sc!==menuEl){ if(focus===0) sc.scrollTop=0; else if(focus===f.length-1) sc.scrollTop=sc.scrollHeight; else cur.scrollIntoView({block:'nearest'}); } else cur.scrollIntoView({block:'nearest'}); }catch(e){} } }
menuEl.addEventListener('mousemove',()=>{ if(showFocus){ showFocus=false; applyFocus(); } });
function setType(t){ cfg.type=t; if(t==='ranked'){ cfg.fmt=5; } if(t==='train') cfg.vis=3; else if(cfg.vis===3) cfg.vis=0; cfg.mode=modeIndex(cfg.type,cfg.fmt); ddOpen=null; }
function act(a,v,d){
  const dir=d||1; let re=true; netMsg=(a==='play')?netMsg:'';
  if(a==='tod'){ cfg.tod=+v||0; renderLobby(); return; }
  if(a==='sq'){ cfg.squad=+v||1; renderLobby(); return; }
  if(a==='nav'){ scr=v; focus=0; ddOpen=null; if(v==='ranked') setType('ranked'); else if(v==='train') setType('train'); else if(v==='br'||v==='home'){ setType('br'); if(v==='home'&&cfg.vis!==0) cfg.vis=0; } else if(v==='play'||v==='custom'){ if(cfg.type==='ranked'||cfg.type==='train'||cfg.type==='br') setType('tact'); } if(v==='agents') anim='idle'; }
  else if(a==='dd'){ const dd=ddDefs().find(x=>x.k===v); if(dd&&dd.fixed) { re=false; } else if(d){ cddCycle(v,dir); } else ddOpen=ddOpen===v?null:v; }
  else if(a==='ddset'){ const [k,i]=v.split(':'); cddSet(k,+i); ddOpen=null; }
  else if(a==='agent'){ cfg.agent=cyc(cfg.agent,AGENTS.length,dir); }
  else if(a==='agentset'||a==='agentpick'){ cfg.agent=+v; }
  else if(a==='weaponset'){ cfg.weapon=+v; }
  else if(a==='weapon'){ cfg.weapon=cyc(cfg.weapon,5,dir); }
  else if(a==='anim'){ anim=v; }
  else if(a==='sktab'){ skTab=v; }
  else if(a==='bo') cfg.bo=cfg.bo===3?5:3;
  else if(a==='team') cfg.team=1-cfg.team;
  else if(a==='play'){ if(GRP.intercept()) return; launchGame(); return; }
  else if(a==='hnp'){ cfg.np=+v; }
  else if(a==='homeplay'){ setType('br'); if(cfg.vis!==0) cfg.vis=0; if(GRP.intercept()) return; launchGame(); return; }
  else if(a==='hmode'){ setType(v); scr=v==='tact'?'play':v==='dm'?'play':v; focus=0; ddOpen=null; }
  else if(a==='claim'){ const c=CHAL.find(x=>x.id===v); if(c&&!S.claimed[c.id]&&c.f(S.stats)>=c.goal){ S.claimed[c.id]=1; S.credits+=c.reward; snd('buy',.9); } }
  else if(a==='claimx'){ const D=ensureDaily(), c=D.daily.concat(D.weekly).find(x=>x.id===v); if(c&&!S.claimed[c.id]){ const base=D.daily.includes(c)?S.daily.base:S.daily.wbase; if((S.stats[c.key]||0)-(base[c.key]||0)>=c.goal){ S.claimed[c.id]=1; S.credits+=c.reward; S.xp=(S.xp||0)+c.reward/2; snd('buy',.9); } } }
  else if(a==='shopsel'){ shopSel=v; shopArm=null; }
  else if(a==='shopbuy'){ const it=SHOP.find(x=>x.id===v); if(it&&!S.owned[it.id]&&!it.mythic){ if(!S.unlimited&&S.credits<it.price){ snd('lose',.4); re=true; } else if(shopArm!==it.id){ shopArm=it.id; snd('ui',.8); } else { if(!S.unlimited) S.credits-=it.price; S.owned[it.id]=1; S.eq[it.kind]=it.id; S.stats.bought++; shopArm=null; snd('buy',.9); save(); } } }
  else if(a==='buy'){ const it=SHOP.find(x=>x.id===v); if(it){ if(S.owned[it.id]){ S.eq[it.kind]=it.id; snd('ui',.8); } else if(!it.mythic&&(S.unlimited||S.credits>=it.price)){ if(!S.unlimited) S.credits-=it.price; S.owned[it.id]=1; S.eq[it.kind]=it.id; S.stats.bought++; snd('buy',.9); } } }
  else if(a==='rebind'){ rebind=v; }
  else if(a==='rebindreset'){ S.set.keys={}; }
  else if(a==='set'){ const s=S.set;
    if(v==='master'||v==='sfx'||v==='music'||v==='ui'){ s[v]=Math.max(0,Math.min(1,Math.round((s[v]+(d?d*.1:.1))*10)/10)); applyVolumes(); }
    else if(v==='sens') s.sens=cyc(s.sens-1,5,dir)+1;
    else if(v==='aim') s.aim=cyc(s.aim,4,dir);
    else if(v==='quality'){ s.quality=cyc(s.quality,4,dir); s.gx={}; }
    else if(v[0]==='g'&&GXP[0].hasOwnProperty(v.slice(1))){ const k=v.slice(1), cur=GX(), mx={sh:2,ao:2,bl:2,fog:3,dist:4,tex:3,lt:4,fx:4}[k]; s.gx=s.gx||{}; s.gx[k]=cyc(cur[k],mx,dir); if(JSON.stringify(Object.assign({},GXP[s.quality|0],s.gx))===JSON.stringify(GXP[s.quality|0])) delete s.gx[k]; }
    else if(v==='res') s.res=Math.max(.5,Math.min(1,Math.round(((s.res||1)+(d?d*.1:.1))*10)/10)<.5?1:Math.round(((s.res||1)+(d?d*.1:.1))*10)/10);
    else if(v==='flash') s.flash=Math.max(.4,Math.min(1.6,Math.round(((s.flash==null?1:s.flash)+(d?d*.2:.2))*10)/10))>=1.6&&!d?.4:Math.max(.4,Math.min(1.6,Math.round(((s.flash==null?1:s.flash)+(d?d*.2:.2))*10)/10));
    else if(v==='fov') s.fov=Math.max(60,Math.min(110,s.fov+(d?d*5:5)));
    else if(v==='hud') s.hud=(s.hud===0)?1:0;
    else if(v==='engine'){ s.engine=s.engine==='classic'?'webgl':'classic'; }
    else if(v==='full'){ try{ if(document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); }catch(e){} setTimeout(renderLobby,400); }
    else s[v]=s[v]?0:1; }
  else if(a==='reset'){ if(!resetArm){ resetArm=true; } else { try{ localStorage.removeItem(SAVE_KEY); }catch(e){} S.credits=300; S.rp=0; S.xp=0; S.hist=[]; S.unlimited=false; S.pity=0; S.stats={wins:0,matches:0,kills:0,heads:0,abil:0,snKills:0,clean:0,hardWin:0,impWin:0,bought:0,chests:0,brWin:0}; S.claimed={}; S.owned={ws_def:1,gl_def:1,xh_cyan:1,as_def:1}; S.eq={wskin:'ws_def',glove:'gl_def',xhair:'xh_cyan',askin:'as_def'}; resetArm=false; } }
  if(a!=='reset') resetArm=false;
  if(a!=='nav'&&a!=='claim'&&a!=='claimx'&&a!=='buy'&&a!=='reset'&&a!=='rebind') snd('ui',.5);
  save(); if(re) renderLobby();
}
function cddCycle(k,dir){ const dd=ddDefs().find(x=>x.k===k); if(!dd||dd.fixed) return; cddSet(k,cyc(dd.cur,dd.opts.length,dir)); }
function cddSet(k,i){
  if(k==='type'){ setType(TYPES[i][0]); if(cfg.type==='ranked'||cfg.type==='train'||cfg.type==='br') scr=cfg.type; else if(scr==='ranked'||scr==='train'||scr==='br') scr='play'; }
  else if(k==='fmt') cfg.fmt=[1,2,3,5][i];
  else if(k==='np') cfg.np=npOpts()[i];
  else if(k==='vis'){ cfg.vis=i; if(i===3){ setType('train'); scr='train'; } }
  else if(k==='dl') cfg.dl=i;
  else if(k==='tfmt'){ cfg.tfmt=['','1v1','2v2','1v2'][i]; if(cfg.tfmt&&cfg.vis<2) cfg.vis=2; }
  else if(k==='map') cfg.map=i-1;
  cfg.mode=modeIndex(cfg.type,cfg.fmt); }
bodyEl.parentNode.addEventListener('click',ev=>{
  ensureAudio(); const el=ev.target.closest&&ev.target.closest('[data-a]'); if(ddOpen&&!(el&&(el.dataset.a==='ddset'||el.dataset.a==='dd'))){ ddOpen=null; renderLobby(); }
  if(!el) return;
  const fis=Array.from(menuEl.querySelectorAll('.fi')); const row=el.closest('.fi'); if(row) focus=Math.max(0,fis.indexOf(row));
  act(el.dataset.a,el.dataset.v,el.dataset.d?+el.dataset.d:0);
});
/* glisser pour faire tourner l'agent / l'arme */
{ let down=false,lx=0; menuEl.addEventListener('mousedown',ev=>{ if(ev.target===menuEl||ev.target===hudEl||ev.target.id==='lobby'||ev.target.id==='bg'){ down=true; lx=ev.clientX; } }); window.addEventListener('mouseup',()=>down=false);
  window.addEventListener('mousemove',ev=>{ if(down&&state==='menu'&&G3.ok){ G3.stageDrag(ev.clientX-lx); lx=ev.clientX; } }); }
window.addEventListener('keydown',ev=>{ if(rebind&&state==='menu'){ ev.preventDefault(); ev.stopPropagation(); if(ev.code!=='Escape'){ S.set.keys[rebind]=ev.code; save(); } rebind=null; renderLobby(); } },true);
function pickMap(){ if(cfg.map>=0) return cfg.map; let m; do{ m=Math.random()*MAPDEFS.length|0; }while(MAPDEFS.length>1&&m===launch.last); return m; }
function launchGame(){
  const online=(cfg.vis===1||cfg.vis===2)&&cfg.type!=='train';
  if(online){ if(typeof Net==='undefined'||!Net.join){ netMsg='Module multijoueur indisponible.'; renderLobby(); return; }
    if(cfg.type!=='dm'&&!(GRP.goTicket)){ netMsg=cfg.type==='tact'?'Le Spike en ligne se joue avec ton groupe : invite des amis (+) puis lance depuis le groupe.':'Ce mode n’est pas encore jouable en ligne : choisis Deathmatch ou Spike en ligne avec ton groupe.'; try{ GRP.err(netMsg); }catch(e){} renderLobby(); return; }
    if(cfg.type==='dm'&&cfg.tfmt&&!(GRP.goTicket)){ netMsg='Les duels d’équipes ('+cfg.tfmt+') se jouent avec ton groupe : invite des amis (+) puis lance depuis le groupe.'; try{ GRP.err(netMsg); }catch(e){} renderLobby(); return; }
    const M=MODES[modeIndex(cfg.type,cfg.fmt)]; let joined=false;
    LD.start({sub:M.name.split(' (')[0].toUpperCase(),steps:[
      {n:'Initialisation',w:1,f:()=>{ ensureAudio(); }},
      {n:'Connexion au serveur',w:6,t:95000,f:sub=>{ sub(.1); const iv=setInterval(()=>{ if(typeof netMsg==='string'&&netMsg&&LD.lab&&!joined) LD.lab.textContent=netMsg.replace(/…$/,'')+'…'; },400); return Net.join(GRP.goCode||undefined).then(()=>{ GRP.goCode=''; GRP.goTicket=''; joined=true; clearInterval(iv); netMsg=''; },e=>{ joined=true; clearInterval(iv); netMsg=''; throw new Error((e&&String(e).length<90?e:'Serveur injoignable')+' — réessaie dans un instant, ou joue en solo.'); }); }},
      {n:'Synchronisation',w:2,f:()=>{ try{ if(typeof render==='function') render(); }catch(e){} }},
      {n:'Finalisation',w:1,f:()=>{ startMusic(); save(); }}],
      abort:()=>{ try{ if(NET.ws) NET.ws.close(); }catch(e){} NET.on=false; showMenu(); }}); return; }
  const M=MODES[modeIndex(cfg.type,cfg.fmt)];
  LD.start({sub:M.name.split(' (')[0].toUpperCase()+(M.br&&cfg.squad>1?' · '+['','','DUO','TRIO','ESCOUADE'][cfg.squad]:''),steps:[
    {n:'Initialisation',w:2,f:()=>{ ensureAudio(); cfg.mode=modeIndex(cfg.type,cfg.fmt); }},
    {n:'Chargement des ressources',w:6,f:()=>{ useTheme(curTheme); applyTOD(); applyQuality(); }},
    {n:'Préparation de la carte',w:14,f:()=>{ const M=MODES[cfg.mode]; if(M.br) BRG.loadBR(); else if(M.train) loadMap(genRange()); else { const mi=pickMap(); launch.last=mi; loadMap(MAPDEFS[mi]); } useTheme(curTheme); applyTOD(); applyQuality(); mmCache=null; }},
    {n:'Chargement des joueurs',w:3,f:()=>{ menuEl.style.display='none'; state='menu_pending'; startMatch(); }},
    {n:'Compilation graphique',w:40,f:()=>{ try{ render(); if(G3.active()&&me&&state==='drop'){ G3.show(true); G3.render(me); G3.show(false); } }catch(e){ console.warn('warm',e); } }},
    {n:'Finalisation',w:2,f:()=>{ startMusic(); save(); for(const k in kEdge) kEdge[k]=false; }}],
    abort:()=>{ menuEl.style.display='flex'; showMenu(); }});
}
function launch(){ try{ G3.lowFx=0; G3.slow=0; G3.dyn=1; }catch(e){} try{ for(const id of ['pbar','pnot','pslots']){ const d=document.getElementById(id); if(d) d.style.display='none'; } }catch(e){}
  ensureAudio(); cfg.mode=modeIndex(cfg.type,cfg.fmt); const M=MODES[cfg.mode];
  if(M.br) BRG.loadBR(); else if(M.train) loadMap(genRange()); else { const mi=pickMap(); launch.last=mi; loadMap(MAPDEFS[mi]); }
  useTheme(curTheme); applyTOD(); applyQuality(); mmCache=null;
  menuEl.style.display='none'; state='menu_pending'; startMatch(); startMusic(); save();
  for(const k in kEdge) kEdge[k]=false;
}
function showMenu(){ try{ BRG.onMenu(); }catch(e){} state='menu'; paused=false; menuEl.style.display='flex'; focus=0; ddOpen=null; renderLobby(); try{ if(document.exitPointerLock) document.exitPointerLock(); }catch(e){} }
function menuInput(){
  const fis=menuEl.querySelectorAll('.fi');
  if(inp.l1||inp.r1){ const i=NAV.findIndex(n=>n[0]===scr), n=NAV[cyc(i,NAV.length,inp.r1?1:-1)][0]; act('nav',n); return; }
  if(window.__vcur&&!(inp.up||inp.down||inp.left||inp.right)) return;
  if(!fis.length) return;
  if(inp.up||inp.down||inp.left||inp.right||inp.confirm){ if(!showFocus){ showFocus=true; applyFocus(); if(!inp.confirm) return; } }
  if(inp.up){ focus=(focus+fis.length-1)%fis.length; applyFocus(); }
  if(inp.down){ focus=(focus+1)%fis.length; applyFocus(); }
  const el=fis[focus]; if(!el) return;
  if(inp.left) act(el.dataset.a,el.dataset.v,-1);
  else if(inp.right) act(el.dataset.a,el.dataset.v,1);
  else if(inp.confirm) act(el.dataset.a,el.dataset.v,0);
  const p=document.getElementById('pad'); if(p) p.innerHTML=getPad()?' <span class="ok">🎮 Manette détectée</span>':'';
}
const BGP=Array.from({length:80},()=>({x:Math.random(),y:Math.random(),r:Math.random()*2.2+.5,v:Math.random()*.03+.01,a:Math.random()}));
function bgFx(t){
  const W=innerWidth, H=innerHeight; if(bgEl.width!==W||bgEl.height!==H){ bgEl.width=W; bgEl.height=H; } const g=bgEl.getContext('2d'), A=AGENTS[cfg.agent].color, s=t/1000;
  const gr=g.createLinearGradient(0,0,W,H); gr.addColorStop(0,'#04101c'); gr.addColorStop(.5,'rgb('+A.map(v=>v*.18+6|0)+')'); gr.addColorStop(1,'#050a14'); g.fillStyle=gr; g.fillRect(0,0,W,H);
  for(const p of BGP){ p.y-=p.v*.016; if(p.y<0){ p.y=1; p.x=Math.random(); } g.fillStyle='rgba(180,230,255,'+(.25+.35*Math.sin(s*2+p.a*9))+')'; g.beginPath(); g.arc(p.x*W,p.y*H,p.r,0,7); g.fill(); }
}
