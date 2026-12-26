'use strict';
/* Comptes GHOSTLINE : e-mail + mot de passe, pseudo, liste d'amis, présence et invitations de salon.
   Tout passe par des fonctions SQL « gl_* » (Supabase) appelées en HTTPS, sans SDK. */
const ACC={ s:null, fr:[], frErr:'', hb:null, poll:null,
  cfg(){ return window.ONLINE||{}; }, ready(){ const c=ACC.cfg(); return !!(c.supabaseUrl&&c.anonKey); },
  load(){ try{ ACC.s=JSON.parse(localStorage.getItem('gl_acc')||'null'); }catch(e){ ACC.s=null; } },
  save(){ try{ ACC.s?localStorage.setItem('gl_acc',JSON.stringify(ACC.s)):localStorage.removeItem('gl_acc'); }catch(e){} },
  jwt(){ return ''; }, pseudo(){ return ACC.s&&ACC.s.pseudo||''; },
  async rpc(fn,args){ const c=ACC.cfg(); let r; try{ r=await fetch(c.supabaseUrl+'/rest/v1/rpc/'+fn,{method:'POST',headers:{'Content-Type':'application/json',apikey:c.anonKey,Authorization:'Bearer '+c.anonKey},body:JSON.stringify(args||{})}); }catch(e){ const x=new Error('Pas de connexion internet.'); x.net=1; throw x; }
    const j=await r.json().catch(()=>null); if(!r.ok){ const x=new Error((j&&j.message)||('Erreur '+r.status)); x.expired=/Session expirée/.test(x.message); throw x; } return j; },
  async signup(email,pw,pseudo){ ACC.s=await ACC.rpc('gl_signup',{p_email:email,p_pw:pw,p_pseudo:pseudo}); ACC.apply(); return true; },
  async login(email,pw){ ACC.s=await ACC.rpc('gl_login',{p_email:email,p_pw:pw}); ACC.apply(); },
  async refresh(){ if(!ACC.s) return; try{ const j=await ACC.rpc('gl_me',{p_token:ACC.s.token}); ACC.s.pseudo=j.pseudo; ACC.s.email=j.email; ACC.apply(); }catch(e){ if(e.expired){ ACC.s=null; ACC.save(); ACC.badge(); } } },
  apply(){ ACC.save(); const p=ACC.pseudo(); if(p&&typeof S!=='undefined'){ S.name=p; try{ save(); }catch(e){} } ACC.badge(); try{ if(typeof renderLobby==='function'&&state==='menu') renderLobby(); }catch(e){} ACC.beat(); ACC.loadFriends(); },
  logout(){ try{ if(ACC.s) ACC.rpc('gl_logout',{p_token:ACC.s.token}).catch(()=>{}); }catch(e){} ACC.s=null; ACC.fr=[]; ACC.save(); ACC.badge(); },
  label(){ return ACC.s?('👤 '+(ACC.pseudo()||'Compte')):'👤 CONNEXION'; },
  reqCount(){ return ACC.fr.filter(f=>f.rel==='incoming').length; },
  badge(){ const b=document.getElementById('accbtn'); if(b) b.textContent=ACC.label(); const f=document.getElementById('frbtn'); if(f){ f.innerHTML=ACC.frLabel(); } },
  frLabel(){ const n=ACC.reqCount(), on=ACC.fr.filter(f=>f.rel==='accepted'&&f.online).length; return '👥 AMIS'+(n?' <i class="bdg">'+n+'</i>':(on?' <i class="bdg on">'+on+'</i>':'')); },
  /* présence : dit aux amis où je suis (code du salon) */
  async beat(){ if(!ACC.s) return; const inRoom=(typeof NET!=='undefined'&&NET.on&&NET.code)?NET.code:''; try{ await ACC.rpc('gl_presence_set',{p_token:ACC.s.token,p_room:inRoom,p_mode:inRoom?'dm':''}); }catch(e){ if(e.expired){ ACC.s=null; ACC.save(); ACC.badge(); } } },
  async loadFriends(){ if(!ACC.s) return; try{ ACC.fr=await ACC.rpc('gl_friends_list',{p_token:ACC.s.token})||[]; ACC.frErr=''; }catch(e){ ACC.frErr=e.message; if(e.expired){ ACC.s=null; ACC.save(); } } ACC.badge(); if(ACC.view==='friends') ACC.drawFriends(); },
  async addFriend(p){ const r=await ACC.rpc('gl_friend_add',{p_token:ACC.s.token,p_pseudo:p}); await ACC.loadFriends(); return r.result; },
  async accept(u){ await ACC.rpc('gl_friend_accept',{p_token:ACC.s.token,p_uid:u}); await ACC.loadFriends(); },
  async remove(u){ await ACC.rpc('gl_friend_remove',{p_token:ACC.s.token,p_uid:u}); await ACC.loadFriends(); },
  joinRoom(code){ const m=document.getElementById('accm'); if(m) m.style.display='none'; ACC.view=''; if(typeof NET!=='undefined'&&NET.on){ netMsg='Quitte d’abord ta partie en cours.'; return; }
    if(typeof Net==='undefined'||!Net.join){ return; } netMsg='Connexion à la salle '+code+'…'; try{ renderLobby(); }catch(e){} Net.join(code).then(()=>{ netMsg=''; }).catch(e=>{ netMsg=(e&&String(e).length<80?e:'Salle injoignable')+' — réessaie.'; try{ renderLobby(); }catch(x){} }); },
  ui(){ if(ACC.done) return; ACC.done=1;
    const st=document.createElement('style'); st.textContent='#accm{position:fixed;inset:0;z-index:100000;background:rgba(4,6,10,.88);display:none;align-items:center;justify-content:center}#accm .bx{width:min(420px,94vw);max-height:92vh;overflow:auto;background:#0b0e14;border:1px solid #ff4a1c;border-radius:12px;padding:18px;color:#fff;font:600 14px system-ui}#accm input{width:100%;box-sizing:border-box;margin:5px 0 10px;padding:10px;border-radius:8px;border:1px solid #333a4d;background:#06080c;color:#fff;font:600 15px system-ui}#accm button{padding:9px 13px;margin:4px 4px 0 0;border-radius:8px;border:0;background:#ff4a1c;color:#fff;font:800 13px system-ui;cursor:pointer}#accm button.g{background:#232a3b;color:#fff}#accm button.s{padding:6px 10px;font-size:12px}#accm .er{color:#ff8a8a;min-height:18px;margin-top:6px}#accm .ok{color:#58e08a}#accm .fr{display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid #1c2232}#accm .fr b{flex:1}#accm .fr small{color:#8a93a8;font-weight:600}#accm .dot{width:9px;height:9px;border-radius:50%;background:#444c60}#accm .dot.on{background:#3ddc84}#accm h4{margin:14px 0 4px;color:#ff4a1c;font:800 12px system-ui;letter-spacing:.1em}#accm .code{font:900 22px ui-monospace,monospace;letter-spacing:.2em;color:#fff}.bdg{font-style:normal;background:#ff4a1c;color:#fff;border-radius:9px;padding:0 6px;margin-left:4px;font-size:11px}.bdg.on{background:#2fae6a}';
    document.head.appendChild(st);
    const m=document.createElement('div'); m.id='accm'; m.onclick=e=>{ if(e.target===m){ m.style.display='none'; ACC.view=''; } }; document.body.appendChild(m); ACC.badge();
  },
  close(){ const m=document.getElementById('accm'); if(m) m.style.display='none'; ACC.view=''; },
  openFriends(){ if(!ACC.s) return ACC.open('Connecte-toi pour ajouter des amis.'); const m=document.getElementById('accm'); m.style.display='flex'; ACC.view='friends'; ACC.drawFriends(); ACC.loadFriends(); },
  drawFriends(){ const m=document.getElementById('accm'); if(!m||ACC.view!=='friends') return; const typed=(document.getElementById('fp')||{}).value||'', msg=(document.getElementById('fer')||{}).innerHTML||'';
    const inc=ACC.fr.filter(f=>f.rel==='incoming'), out=ACC.fr.filter(f=>f.rel==='outgoing'), fr=ACC.fr.filter(f=>f.rel==='accepted').sort((a,b)=>(b.online-a.online)||a.pseudo.localeCompare(b.pseudo));
    const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
    let h='<div class="bx"><div style="display:flex;align-items:center"><h3 style="margin:0;flex:1">Amis</h3><button class="g s" id="fc">Fermer</button></div>';
    h+='<h4>AJOUTER UN AMI</h4><div style="display:flex;gap:6px"><input id="fp" maxlength="14" placeholder="Son pseudo exact" value="'+esc(typed)+'" style="margin:5px 0"><button id="fa" style="margin:5px 0">Ajouter</button></div><div class="er" id="fer">'+msg+'</div>';
    if(typeof NET!=='undefined'&&NET.on&&NET.code) h+='<h4>TON SALON</h4><div class="fr"><span class="code">'+NET.code+'</span><b></b><button class="s" id="fcp">Copier le code</button></div><small style="color:#8a93a8">Tes amis connectés voient ce salon et peuvent le rejoindre en un clic.</small>';
    if(inc.length){ h+='<h4>DEMANDES REÇUES</h4>'; inc.forEach(f=>{ h+='<div class="fr"><b>'+esc(f.pseudo)+'</b><button class="s" data-ac="'+f.uid+'">Accepter</button><button class="g s" data-rm="'+f.uid+'">Refuser</button></div>'; }); }
    h+='<h4>MES AMIS ('+fr.length+')</h4>'; if(!fr.length) h+='<small style="color:#8a93a8">Aucun ami pour l’instant. Envoie une demande avec son pseudo.</small>';
    fr.forEach(f=>{ h+='<div class="fr"><span class="dot'+(f.online?' on':'')+'"></span><b>'+esc(f.pseudo)+(f.online?'<br><small>'+(f.room?'dans le salon '+f.room:'en ligne')+'</small>':'<br><small>hors ligne</small>')+'</b>'+(f.online&&f.room?'<button class="s" data-jn="'+f.room+'">Rejoindre</button>':'')+'<button class="g s" data-rm="'+f.uid+'" title="Retirer">✕</button></div>'; });
    if(out.length){ h+='<h4>DEMANDES ENVOYÉES</h4>'; out.forEach(f=>{ h+='<div class="fr"><b>'+esc(f.pseudo)+'</b><small>en attente</small><button class="g s" data-rm="'+f.uid+'">Annuler</button></div>'; }); }
    if(ACC.frErr) h+='<div class="er">'+esc(ACC.frErr)+'</div>'; h+='</div>'; m.innerHTML=h;
    const er=(t,ok)=>{ const e=document.getElementById('fer'); e.textContent=t; e.className='er'+(ok?' ok':''); };
    document.getElementById('fc').onclick=ACC.close;
    const add=async()=>{ const v=document.getElementById('fp').value.trim(); if(!v) return; try{ const r=await ACC.addFriend(v); document.getElementById('fp').value=''; er(r==='sent'?'Demande envoyée à '+v+'.':r==='accepted'?v+' est maintenant ton ami !':r==='already'?'Vous êtes déjà amis.':'Demande déjà en attente.',1); }catch(e){ er(e.message); } };
    document.getElementById('fa').onclick=add; document.getElementById('fp').onkeydown=e=>{ if(e.key==='Enter') add(); };
    const cp=document.getElementById('fcp'); if(cp) cp.onclick=()=>{ try{ navigator.clipboard.writeText(NET.code); cp.textContent='Copié !'; }catch(e){} };
    m.querySelectorAll('[data-ac]').forEach(b=>b.onclick=()=>ACC.accept(b.dataset.ac).catch(e=>er(e.message)));
    m.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>ACC.remove(b.dataset.rm).catch(e=>er(e.message)));
    m.querySelectorAll('[data-jn]').forEach(b=>b.onclick=()=>ACC.joinRoom(b.dataset.jn));
  },
  open(msg){ const m=document.getElementById('accm'); m.style.display='flex'; ACC.view='acc';
    if(!ACC.ready()){ m.innerHTML='<div class="bx"><h3 style="margin:0 0 8px">Compte</h3><p>Les comptes en ligne ne sont pas disponibles sur cette version. Tu peux jouer en invité avec le pseudo de ton choix.</p><label>Pseudo</label><input id="ap" maxlength="14" value="'+((typeof S!=='undefined'&&S.name)||'')+'"><button id="ag">Valider le pseudo</button> <button class="g" id="ac">Fermer</button></div>';
      document.getElementById('ag').onclick=()=>{ const v=document.getElementById('ap').value.trim().slice(0,14); if(v){ S.name=v; try{ save(); }catch(e){} } ACC.close(); }; document.getElementById('ac').onclick=ACC.close; return; }
    if(ACC.s){ m.innerHTML='<div class="bx"><h3 style="margin:0 0 8px">Connecté</h3><p>'+(ACC.s.email||'')+'<br>Pseudo : <b>'+ACC.pseudo()+'</b></p><button id="af">👥 Mes amis</button> <button id="al" class="g">Se déconnecter</button> <button class="g" id="ac">Fermer</button></div>';
      document.getElementById('af').onclick=ACC.openFriends; document.getElementById('al').onclick=()=>{ ACC.logout(); ACC.open(); }; document.getElementById('ac').onclick=ACC.close; return; }
    m.innerHTML='<div class="bx"><h3 style="margin:0 0 8px">Connexion / Inscription</h3><label>E-mail</label><input id="ae" type="email" autocomplete="email"><label>Mot de passe (6 caractères min.)</label><input id="aw" type="password" autocomplete="current-password"><label>Pseudo (inscription seulement)</label><input id="ap" maxlength="14"><div><button id="ai">Se connecter</button><button id="as">Créer le compte</button><button class="g" id="ag">Jouer en invité</button></div><div class="er" id="aer">'+(msg||'')+'</div></div>';
    const V=id=>document.getElementById(id).value.trim(), er=(t,ok)=>{ const e=document.getElementById('aer'); e.textContent=t; e.className='er'+(ok?' ok':''); };
    document.getElementById('ai').onclick=async()=>{ try{ er('Connexion…',1); await ACC.login(V('ae'),document.getElementById('aw').value); ACC.close(); }catch(e){ er(e.message); } };
    document.getElementById('as').onclick=async()=>{ const p=V('ap'); if(p.length<2) return er('Choisis un pseudo (2 caractères min.).'); try{ er('Création…',1); await ACC.signup(V('ae'),document.getElementById('aw').value,p); ACC.close(); }catch(e){ er(e.message); } };
    document.getElementById('ag').onclick=()=>{ const p=V('ap'); if(p.length>=2){ S.name=p; try{ save(); }catch(e){} } ACC.close(); }; }
};
ACC.load(); if(ACC.s){ ACC.refresh().then(()=>{ ACC.badge(); ACC.beat(); ACC.loadFriends(); }); }
addEventListener('DOMContentLoaded',()=>ACC.ui()); if(document.readyState!=='loading') ACC.ui();
/* Pas de fenêtre compte en partie ; présence toutes les 25 s ; liste d'amis rafraîchie toutes les 10 s (fenêtre ouverte) ou 30 s. */
setInterval(()=>{ const inGame=(typeof state!=='undefined')&&state!=='menu'&&state!=='menu_pending'; if(inGame){ const m=document.getElementById('accm'); if(m&&m.style.display!=='none'){ m.style.display='none'; ACC.view=''; } } },250);
setInterval(()=>{ if(ACC.s&&!document.hidden) ACC.beat(); },25000);
setInterval(()=>{ if(ACC.s&&!document.hidden&&(ACC.view==='friends'||(Date.now()%30000<10000))) ACC.loadFriends(); },10000);
