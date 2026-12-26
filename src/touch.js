'use strict';
/* Commandes tactiles (mobile / tablette) : joystick, visée au doigt, boutons d'action */
const TJ={jump:false,crouch:false,use:false,reload:false,ability:false,sw:false,sprintT:false,pause:false,sw1:false,sw2:false,flash:false,nade:false,ntype:false,hb:false,hk:false,mx:0,my:0};
const IS_TOUCH=(('ontouchstart' in window)||navigator.maxTouchPoints>0)&&window.matchMedia&&window.matchMedia('(pointer:coarse)').matches;
(function(){
if(!IS_TOUCH) return;
document.documentElement.classList.add('touch');
const st=document.createElement('style'); st.textContent=`
#tc{position:fixed;inset:0;z-index:2;display:none;touch-action:none;-webkit-user-select:none;user-select:none}
#tc *{touch-action:none;-webkit-tap-highlight-color:transparent}
#tc .tb{position:absolute;border-radius:50%;background:rgba(10,18,36,.55);border:2px solid rgba(255,255,255,.35);color:#fff;font:800 10px system-ui;display:flex;align-items:center;justify-content:center;text-align:center;letter-spacing:.5px}
#tc .tb.on{background:rgba(255,138,58,.7);border-color:#fff}
#tc .big{width:80px;height:80px;font-size:14px;background:rgba(224,60,40,.55)}
#tc #tjs{position:absolute;left:3vw;bottom:5vh;width:130px;height:130px;border-radius:50%;background:rgba(10,18,36,.35);border:2px solid rgba(255,255,255,.3)}
#tc #tjk{position:absolute;left:40px;top:40px;width:46px;height:46px;border-radius:50%;background:rgba(91,227,255,.6);border:2px solid #fff}
#tc #tq{position:absolute;right:14px;top:70px;padding:10px 14px;background:rgba(10,18,36,.8);border:1px solid #5be3ff;color:#fff;font:800 13px system-ui;border-radius:8px;display:none}
#tc .tb{width:48px;height:48px}
#tc .big{width:80px;height:80px}
#tc [data-k=fire]{right:14px;bottom:18px}
#tc [data-k=ads]{right:104px;bottom:22px;width:54px;height:54px}
#tc [data-k=reload]{right:166px;bottom:26px;width:46px;height:46px}
#tc [data-k=jump]{right:14px;bottom:106px}
#tc [data-k=crouch]{right:68px;bottom:106px}
#tc [data-k=use]{right:122px;bottom:106px}
#tc [data-k=sw]{right:176px;bottom:106px}
#tc [data-k=pb]{right:176px;bottom:160px}
#tc [data-k=pk]{right:122px;bottom:160px}
#tc [data-k=pf]{right:68px;bottom:160px}
#tc [data-k=ps]{right:14px;bottom:160px}
#tc [data-k=ability]{right:14px;bottom:214px;width:44px;height:44px}
#tc [data-k=flash]{right:68px;bottom:214px;width:44px;height:44px}
#tc [data-k=nade]{right:122px;bottom:214px;width:44px;height:44px}
#tc [data-k=ntype]{right:176px;bottom:214px;width:44px;height:44px}
#tc [data-k=pause]{right:12px;top:12px;width:42px;height:42px}
#tc .sl{border-radius:12px;flex-direction:column;gap:0;font-size:9px;background:rgba(10,18,36,.62)}
#tc .sl svg{width:26px;height:26px;margin-top:2px}
#tc .sl b{position:absolute;right:5px;bottom:2px;font:800 14px system-ui;text-shadow:0 1px 2px #000}
#tc .sl.z{opacity:.38}
#tc .sl.sel{background:rgba(255,138,58,.35);border-color:#ffd24a;box-shadow:0 0 0 2px rgba(255,210,74,.55),0 0 14px rgba(255,210,74,.5)}
#tc [data-k=fire].use{background:rgba(60,190,110,.65);font-size:12px}
@media (orientation:portrait){
#tc [data-k=fire]{bottom:30px}
#tc [data-k=ads]{bottom:34px}
#tc [data-k=reload]{bottom:38px}
#tc .tb:not(.big):not([data-k=ads]):not([data-k=reload]):not([data-k=pause]):not([data-k=ability]):not([data-k=flash]):not([data-k=nade]):not([data-k=ntype]){width:52px;height:52px}
#tc [data-k=jump],#tc [data-k=crouch],#tc [data-k=use],#tc [data-k=sw]{bottom:126px}
#tc [data-k=pb],#tc [data-k=pk],#tc [data-k=pf],#tc [data-k=ps]{bottom:188px}
#tc [data-k=ability],#tc [data-k=flash],#tc [data-k=nade],#tc [data-k=ntype]{bottom:250px;width:48px;height:48px}
#tc [data-k=jump],#tc [data-k=ps],#tc [data-k=ability]{right:14px}
#tc [data-k=crouch],#tc [data-k=pf],#tc [data-k=flash]{right:72px}
#tc [data-k=use],#tc [data-k=pk],#tc [data-k=nade]{right:130px}
#tc [data-k=sw],#tc [data-k=pb],#tc [data-k=ntype]{right:188px}}`; document.head.appendChild(st);
const SV={"pb": "<svg viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"12\" r=\"9\" fill=\"#e9e2d0\"/><circle cx=\"12\" cy=\"12\" r=\"4\" fill=\"#bfb8a4\"/><rect x=\"3\" y=\"10.5\" width=\"18\" height=\"3\" fill=\"#d94a4a\"/></svg>", "pk": "<svg viewBox=\"0 0 24 24\"><rect x=\"2\" y=\"5\" width=\"20\" height=\"15\" rx=\"2\" fill=\"#f2f4f2\"/><rect x=\"10.3\" y=\"8\" width=\"3.4\" height=\"9\" fill=\"#d83a3a\"/><rect x=\"7.5\" y=\"10.8\" width=\"9\" height=\"3.4\" fill=\"#d83a3a\"/></svg>", "pf": "<svg viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"14\" r=\"8\" fill=\"#55683d\"/><rect x=\"10\" y=\"3\" width=\"4\" height=\"4\" fill=\"#2e3a22\"/><circle cx=\"16.5\" cy=\"4.5\" r=\"2.5\" fill=\"none\" stroke=\"#ccc\" stroke-width=\"1.4\"/></svg>", "ps": "<svg viewBox=\"0 0 24 24\"><rect x=\"6\" y=\"4\" width=\"12\" height=\"17\" rx=\"2\" fill=\"#aab3c0\"/><rect x=\"6\" y=\"4\" width=\"12\" height=\"4\" fill=\"#6c7686\"/><rect x=\"9.5\" y=\"11\" width=\"5\" height=\"5\" fill=\"#e8ecf4\"/></svg>"};
const tc=document.createElement('div'); tc.id='tc';
tc.innerHTML='<div id="tjs"><div id="tjk"></div></div>'+
 [['fire','TIR','big',[],'F'],['ads','VISER','',[],'A'],['jump','SAUT','',[],'J'],['crouch','ACCR.','',[],'C'],['reload','RECH.','',[],'R'],['sw','ARME','',[],'S'],['use','F','',[],'U'],
  ['pb','','sl',[],'1'],['pk','','sl',[],'2'],['pf','','sl',[],'3'],['ps','','sl',[],'4'],
  ['ability','CAP.','',[],'B'],['flash','LAMPE','',[],'L'],['nade','GREN.','',[],'G'],['ntype','TYPE','',[],'V'],['pause','II','',[],'P']]
 .map(b=>'<div class="tb '+b[2]+'" data-b="'+b[1]+'" data-k="'+b[0]+'">'+(b[2]==='sl'?SV[b[0]]+'<b></b>':b[1])+'</div>').join('')+'<div id="tq">QUITTER</div>';
document.body.appendChild(tc);
const knob=document.getElementById('tjk'), js=document.getElementById('tjs'); let jid=null, jc=null, lid=null, lp=null;
const set=(k,v)=>{ if(k==='fire') mouseFire=v; else if(k==='ads') mouseAds=v; else if(k==='crouch') TJ.crouch=v; else if(k==='use') TJ.use=v; else if(['pb','pk','pf','ps'].includes(k)){ if(v) TJ.pk={pb:'band',pk:'kit',pf:'frag',ps:'smoke'}[k]; } else if(v) TJ[k]=true; };
const down=(el)=>{ el.classList.add('on'); const k=el.dataset.k; set(k,true); if(k==='fire') clickE=true; }, up=(el)=>{ el.classList.remove('on'); const k=el.dataset.k; if(['fire','ads','crouch','use'].includes(k)) set(k,false); };
const holders=new Map();
tc.addEventListener('touchstart',ev=>{ ensureAudio(); for(const t of ev.changedTouches){ const el=document.elementFromPoint(t.clientX,t.clientY), b=el&&el.closest&&el.closest('.tb');
    if(b){ holders.set(t.identifier,b); down(b); continue; }
    const r=js.getBoundingClientRect(); if(el&&(el===js||el===knob||el.closest('#tjs'))&&jid===null){ jid=t.identifier; jc=[r.left+r.width/2,r.top+r.height/2]; continue; }
    if(el&&el.id==='tq'){ showMenu(); continue; }
    if(lid===null&&t.clientX>innerWidth*.3){ lid=t.identifier; lp=[t.clientX,t.clientY]; clickE=true; } } ev.preventDefault(); },{passive:false});
tc.addEventListener('touchmove',ev=>{ for(const t of ev.changedTouches){
    if(t.identifier===jid){ let dx=t.clientX-jc[0], dy=t.clientY-jc[1]; const l=Math.hypot(dx,dy), m=60; if(l>m){ dx*=m/l; dy*=m/l; } knob.style.left=(40+dx*.9)+'px'; knob.style.top=(40+dy*.9)+'px'; TJ.mx=dx/m; TJ.my=-dy/m; if(l>m*1.35&&!TJ.sprinting){ TJ.sprinting=true; TJ.sprintT=true; } }
    else if(t.identifier===lid){ mdx+=(t.clientX-lp[0])*1.7; mdy+=(t.clientY-lp[1])*1.7; lp=[t.clientX,t.clientY]; } } ev.preventDefault(); },{passive:false});
const end=ev=>{ for(const t of ev.changedTouches){ if(t.identifier===jid){ jid=null; TJ.mx=TJ.my=0; TJ.sprinting=false; knob.style.left=knob.style.top='40px'; }
    else if(t.identifier===lid){ lid=null; } if(holders.has(t.identifier)){ up(holders.get(t.identifier)); holders.delete(t.identifier); } } ev.preventDefault(); };
tc.addEventListener('touchend',end,{passive:false}); tc.addEventListener('touchcancel',end,{passive:false});
const SLK={pb:'band',pk:'kit',pf:'frag',ps:'smoke'}, slEl={}, fireEl=tc.querySelector('[data-k=fire]'); for(const k in SLK) slEl[k]=tc.querySelector('[data-k='+k+']');
setInterval(()=>{ if(typeof me!=='undefined'&&me&&typeof CONS!=='undefined'){ const br=!!(MODE&&MODE.br); for(const k in SLK){ const el=slEl[k], kind=SLK[k], n=br?consCount(me,kind):0; el.style.display=br?'flex':'none'; el.firstElementChild.nextElementSibling.textContent=n; el.classList.toggle('z',n<=0); el.classList.toggle('sel',CONS.sel===kind); } const ul=br&&CONS.sel; const lb=ul?((CONS.sel==='band'||CONS.sel==='kit')?'SOIGNER':'LANCER'):'TIR'; if(fireEl.textContent!==lb) fireEl.textContent=lb; fireEl.classList.toggle('use',!!ul); } },100);
setInterval(()=>{ const padOn=(typeof getPad==='function')&&!!getPad(); if(padOn) window.__padSeen=Date.now(); const inGame=state!=='menu'&&state!=='menu_pending'&&!padOn; tc.style.display=inGame?'block':'none'; document.getElementById('tq').style.display=(paused||state==='matchEnd')?'block':'none'; },250);
})();

/* Paysage obligatoire sur mobile : verrouillage d'orientation + écran « tourne ton téléphone » en portrait */
(function(){
  if(!IS_TOUCH) return;
  const st=document.createElement('style'); st.textContent='#rot{position:fixed;inset:0;z-index:99999;background:#080e1c;color:#fff;display:none;flex-direction:column;align-items:center;justify-content:center;font:800 18px system-ui;text-align:center;gap:18px}#rot i{font-size:64px;display:block;animation:rotp 1.6s ease-in-out infinite}@keyframes rotp{0%,30%{transform:rotate(0)}70%,100%{transform:rotate(-90deg)}}@media (orientation:portrait){#rot{display:flex}}.portok #rot{display:none!important}#rot button{font:800 14px system-ui;color:#fff;background:#1d3552;border:1px solid #5be3ff;border-radius:10px;padding:12px 20px}';
  document.head.appendChild(st);
  const d=document.createElement('div'); d.id='rot'; d.innerHTML='<i>📱</i><div>Tourne ton téléphone<br><span style="font:600 13px system-ui;color:#9aa3c4">Le mode paysage est recommandé</span></div><button id="portbtn">Jouer en portrait</button>'; document.body.appendChild(d);
  try{ if(sessionStorage.getItem('portok')) document.documentElement.classList.add('portok'); }catch(e){}
  document.getElementById('portbtn').onclick=()=>{ document.documentElement.classList.add('portok'); try{ sessionStorage.setItem('portok','1'); }catch(e){} };
  const lock=()=>{ try{ screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{}); }catch(e){} };
  lock(); addEventListener('touchstart',function f(){ try{ const el=document.documentElement; if(!document.fullscreenElement&&el.requestFullscreen) el.requestFullscreen().then(lock).catch(lock); else lock(); }catch(e){} },{once:true,passive:true});
})();
