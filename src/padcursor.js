'use strict';
/* Curseur de manette dans les menus : stick gauche = souris, ✕ = clic, stick droit = défilement.
   La croix directionnelle repasse en navigation par focus. */
const PC={x:innerWidth/2,y:innerHeight/2,on:false,last:0,prevA:false,el:null,hov:null};
(function(){
  const dz=v=>Math.abs(v)<.14?0:(v-Math.sign(v)*.14)/.86;
  function mk(){ if(PC.el) return; const d=document.createElement('div'); d.id='vcur'; d.innerHTML='<svg width="30" height="34" viewBox="0 0 30 34"><path d="M3 2 L3 26 L9.5 20.5 L14 31 L18.5 29 L14 18.8 L23 18.5 Z" fill="#fff" stroke="#ff4a1c" stroke-width="2.4" stroke-linejoin="round"/></svg>'; d.style.cssText='position:fixed;left:0;top:0;z-index:2000000;pointer-events:none;display:none;filter:drop-shadow(0 2px 4px rgba(0,0,0,.7))'; document.body.appendChild(d); PC.el=d; }
  function scroller(el){ while(el&&el!==document.body){ const s=getComputedStyle(el); if((s.overflowY==='auto'||s.overflowY==='scroll')&&el.scrollHeight>el.clientHeight+2) return el; el=el.parentElement; } return null; }
  function loop(t){ requestAnimationFrame(loop); mk(); const dt=Math.min(.05,Math.max(.001,(t-PC.last)/1000)); PC.last=t;
    const g=(typeof getPad==='function')?getPad():null, menu=(typeof state!=='undefined')&&(state==='menu'||state==='menu_pending');
    const modal=['accm','instm'].some(id=>{ const e=document.getElementById(id); return e&&e.style.display&&e.style.display!=='none'; });
    if(menu&&!modal&&g){ const ry0=dz(g.axes[3]||0); if(ry0){ const sc=scroller(document.querySelector('#menu .scroll, .scroll'))||scroller(document.querySelector('.fi.f')); const t=document.querySelector('.scroll'); const s2=sc||t; if(s2) s2.scrollTop+=ry0*900*dt; } }
    if(!g||!modal){ if(PC.on){ PC.on=false; window.__vcur=false; PC.el.style.display='none'; if(PC.hov){ PC.hov.classList.remove('f'); PC.hov=null; } } PC.prevA=false; return; }
    const ax=dz(g.axes[0]||0), ay=dz(g.axes[1]||0), ry=dz(g.axes[3]||0), mag=Math.hypot(ax,ay);
    const dpad=[12,13,14,15].some(i=>g.buttons[i]&&g.buttons[i].pressed);
    if(dpad&&PC.on){ PC.on=false; window.__vcur=false; PC.el.style.display='none'; if(PC.hov){ PC.hov.classList.remove('f'); PC.hov=null; } }
    if(mag>0){ if(!PC.on){ PC.on=true; window.__vcur=true; PC.el.style.display='block'; if(typeof showFocus!=='undefined'&&showFocus){ showFocus=false; try{ applyFocus(); }catch(e){} } }
      const sp=(260+820*mag*mag)*dt; PC.x=Math.max(0,Math.min(innerWidth-2,PC.x+ax*sp)); PC.y=Math.max(0,Math.min(innerHeight-2,PC.y+ay*sp)); }
    if(!PC.on) return;
    PC.el.style.transform='translate('+PC.x+'px,'+PC.y+'px)';
    const el=document.elementFromPoint(PC.x,PC.y);
    if(ry){ const sc=scroller(el)||document.getElementById('body'); if(sc) sc.scrollTop+=ry*900*dt; }
    /* défilement automatique quand le curseur colle le bord haut/bas d'une zone défilante */
    { const sc=scroller(el); if(sc&&!ry){ const r=sc.getBoundingClientRect(); if(PC.y>r.bottom-22) sc.scrollTop+=260*dt; else if(PC.y<r.top+22) sc.scrollTop-=260*dt; } }
    const fi=el&&el.closest&&el.closest('.fi'); if(fi!==PC.hov){ if(PC.hov) PC.hov.classList.remove('f'); if(fi) fi.classList.add('f'); PC.hov=fi; }
    const a=!!(g.buttons[0]&&g.buttons[0].pressed); if(a&&!PC.prevA&&el){ try{ el.click(); if(el.focus&&/INPUT|TEXTAREA|SELECT/.test(el.tagName)) el.focus(); }catch(e){} }
    PC.prevA=a;
  }
  requestAnimationFrame(loop);
})();
