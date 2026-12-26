'use strict';
/* ====================== AUDIO (Web Audio, tout est synthétisé) ======================
   Trois bus séparés : effets (sfx), musique, interface (ui) + volume général. */
let AC=null, BUS=null, musicTimer=null, mStep=0, ambNode=null, ambKey='';
function ensureAudio(){ try{ if(!AC){ AC=new (window.AudioContext||window.webkitAudioContext)(); BUS={m:AC.createGain(),sfx:AC.createGain(),mus:AC.createGain(),ui:AC.createGain()}; BUS.sfx.connect(BUS.m); BUS.mus.connect(BUS.m); BUS.ui.connect(BUS.m); BUS.m.connect(AC.destination); }
  if(AC.state==='suspended') AC.resume(); applyVolumes(); }catch(e){} }
function applyVolumes(){ if(!BUS) return; BUS.m.gain.value=S.set.master; BUS.sfx.gain.value=S.set.sfx; BUS.mus.gain.value=S.set.music; BUS.ui.gain.value=S.set.ui==null?.7:S.set.ui; }
let noiseBuf=null;
function noise(len){ const n=Math.floor(AC.sampleRate*len), bf=AC.createBuffer(1,n,AC.sampleRate), d=bf.getChannelData(0); for(let i=0;i<n;i++) d[i]=Math.random()*2-1; return bf; }
function nz(t,dur,freq,q,type,g0,dest,pan,decay){ const s=AC.createBufferSource(); if(!noiseBuf) noiseBuf=noise(1.2); s.buffer=noiseBuf; const f=AC.createBiquadFilter(); f.type=type||'lowpass'; f.frequency.value=freq; f.Q.value=q||.7; const g=AC.createGain(); g.gain.setValueAtTime(g0,t); g.gain.exponentialRampToValueAtTime(.0005,t+dur*(decay||1)); s.connect(f); f.connect(g); let out=g; if(pan&&AC.createStereoPanner){ const p=AC.createStereoPanner(); p.pan.value=Math.max(-1,Math.min(1,pan)); g.connect(p); out=p; } out.connect(dest); s.start(t,Math.random()*.5); s.stop(t+dur+.05); }
function tone(t,dur,f0,f1,type,g0,dest,pan){ const o=AC.createOscillator(), g=AC.createGain(); o.type=type||'sine'; o.frequency.setValueAtTime(f0,t); if(f1) o.frequency.exponentialRampToValueAtTime(f1,t+dur); g.gain.setValueAtTime(g0,t); g.gain.exponentialRampToValueAtTime(.0005,t+dur); o.connect(g); let out=g; if(pan&&AC.createStereoPanner){ const p=AC.createStereoPanner(); p.pan.value=Math.max(-1,Math.min(1,pan)); g.connect(p); out=p; } out.connect(dest); o.start(t); o.stop(t+dur+.03); }
/* snd(type, volume, options) : options.w = type d'arme, options.pan = -1..1 */
function snd(kind,vol,o){
  try{
    ensureAudio(); if(!AC||!BUS) return; vol=Math.max(0,Math.min(1,vol==null?1:vol)); if(vol<.02) return; o=o||{}; const t=AC.currentTime, pan=o.pan||0, W=o.w||'rifle', SX=BUS.sfx, UI=BUS.ui;
    if(kind==='shot'||kind==='boom'){
      const P={rifle:[2600,.12,.5,1],smg:[3400,.07,.34,1],shotgun:[1300,.3,.9,.6],dmr:[1900,.2,.7,.6],sniper:[1100,.45,1,.5],pistol:[3000,.09,.4,1]}[W]||[2400,.1,.4,1];
      nz(t,P[1],P[0],.8,'lowpass',P[2]*vol,SX,pan,1); nz(t,P[1]*.5,P[0]*2.5,1,'highpass',P[2]*.25*vol,SX,pan,1); tone(t,P[1]*1.4,170*P[3],40,'sine',P[2]*.9*vol,SX,pan);
      if(W==='sniper'||W==='shotgun') nz(t+.05,.5,500,.6,'lowpass',.18*vol,SX,pan,1.5);
    } else if(kind==='reload'){ tone(t,.05,900,500,'square',.06*vol,SX,pan); nz(t+.35,.05,3000,2,'bandpass',.12*vol,SX,pan); tone(t+.9,.06,600,300,'square',.08*vol,SX,pan); nz(t+1.1,.08,1800,1,'bandpass',.14*vol,SX,pan); }
    else if(kind==='step'){ nz(t,.09,o.surf==='metal'?1800:o.surf==='sand'?700:1000,.9,'bandpass',.11*vol,SX,pan,1); tone(t,.07,90,50,'sine',.12*vol,SX,pan); }
    else if(kind==='impact'){ nz(t,.1,o.surf==='metal'?4200:2200,2,'bandpass',.13*vol,SX,pan,1); tone(t,.06,o.surf==='metal'?2400:600,300,'triangle',.05*vol,SX,pan); }
    else if(kind==='hit'||kind==='head'){ tone(t,.1,kind==='head'?1500:950,null,'sine',.18*vol,UI); if(kind==='head') tone(t+.04,.1,2000,null,'sine',.12*vol,UI); }
    else if(kind==='kill'){ tone(t,.12,520,null,'square',.07*vol,UI); tone(t+.09,.2,780,null,'square',.07*vol,UI); }
    else if(kind==='ab'){ tone(t,.28,300,1000,'sawtooth',.07*vol,SX,pan); nz(t,.3,2000,1,'bandpass',.08*vol,SX,pan); }
    else if(kind==='round'){ tone(t,.5,660,null,'sine',.15*vol,UI); tone(t+.15,.45,880,null,'sine',.1*vol,UI); }
    else if(kind==='win'){ [523,659,784,1047].forEach((f,i)=>tone(t+i*.14,.4,f,null,'triangle',.14*vol,UI)); }
    else if(kind==='lose'){ [392,330,262,196].forEach((f,i)=>tone(t+i*.2,.5,f,null,'sawtooth',.08*vol,UI)); }
    else if(kind==='plant'){ for(let i=0;i<3;i++) tone(t+i*.18,.1,1200,null,'square',.08*vol,UI); }
    else if(kind==='beep'){ tone(t,.07,1500,null,'square',.07*vol,SX,pan); }
    else if(kind==='ring'){ tone(t,2.6,3900,3800,'sine',.12*vol,SX); try{ const g=SX.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value,t); g.linearRampToValueAtTime(.35*(S.set.sfx==null?.9:S.set.sfx),t+.08); g.linearRampToValueAtTime(S.set.sfx==null?.9:S.set.sfx,t+2.8); }catch(e){} }
    else if(kind==='explode'){ nz(t,1.6,500,.7,'lowpass',.9*vol,SX,0,1); tone(t,1.2,90,25,'sine',.9*vol,SX); }
    else if(kind==='sw'){ nz(t,.06,2200,1.5,'bandpass',.1*vol,SX,pan); tone(t,.05,500,300,'square',.04*vol,SX,pan); }
    else if(kind==='ui'){ tone(t,.07,820,1100,'sine',.12*vol,UI); }
    else if(kind==='buy'){ tone(t,.08,880,null,'sine',.12*vol,UI); tone(t+.07,.12,1320,null,'sine',.12*vol,UI); }
    else if(kind==='chest'){ nz(t,.2,1500,1,'bandpass',.12*vol,SX,pan); tone(t+.1,.3,660,1320,'triangle',.1*vol,SX,pan); }
    else tone(t,.1,600,null,'sine',.1*vol,UI);
  }catch(e){}
}
function ambience(){ try{ if(!AC||!BUS) return; const key=(state==='menu'?'menu':(CUR&&CUR.name)||'x'); if(key===ambKey) return; ambKey=key; if(ambNode){ try{ ambNode.stop(); }catch(e){} }
  const s=AC.createBufferSource(); s.buffer=noise(4); s.loop=true; const f=AC.createBiquadFilter(); f.type='lowpass'; f.frequency.value=state==='menu'?260:(G3&&G3.night?380:620); const g=AC.createGain(); g.gain.value=state==='menu'?.05:.09; s.connect(f); f.connect(g); g.connect(BUS.sfx); s.start(); ambNode=s;
  const lfo=AC.createOscillator(), lg=AC.createGain(); lfo.frequency.value=.12; lg.gain.value=140; lfo.connect(lg); lg.connect(f.frequency); lfo.start(); }catch(e){} }
function musicTick(){
  try{
    if(!AC||AC.state!=='running'||!BUS) return; ambience(); if(state==='menu') return;
    const vol=(state==='live'?.5:1); const M=(TH||buildTheme(0)).music, t=AC.currentTime, sc=M.sc;
    const play=(f,dur,g0,type)=>tone(t,dur,f,null,type,g0*vol,BUS.mus);
    const n=sc[(mStep*3+(mStep>>2))%sc.length]+(mStep%16<8?0:5);
    play(M.base*2*Math.pow(2,n/12),.45,.07,'triangle');
    if(mStep%4===0) play(M.base/2*Math.pow(2,sc[(mStep>>2)%sc.length]/12),.9,.12,'sine');
    if(mStep%8===4) play(M.base*Math.pow(2,(n+7)/12),.6,.04,'sawtooth');
    mStep++;
  }catch(e){}
}
function startMusic(){ if(musicTimer) clearInterval(musicTimer); ambKey=''; const ms=((TH||buildTheme(0)).music.ms)|0; musicTimer=setInterval(musicTick,ms); }

/* ====================== THÈME D'ACCUEIL ÉPIQUE (composition originale, synthétisée en direct) ======================
   Ré mineur, 92 BPM : cordes, cuivres héroïques, violoncelles en croches, taikos de guerre, cymbale. */
const EPIC={on:false,t:0,step:0,out:null,wet:null,gain:null,rev:null};
function epicInit(){ if(EPIC.out||!AC||!BUS) return; EPIC.out=AC.createGain(); EPIC.out.gain.value=0; const cp=AC.createDynamicsCompressor(); cp.threshold.value=-20; cp.knee.value=8; cp.ratio.value=10; cp.attack.value=.004; cp.release.value=.25; const mg=AC.createGain(); mg.gain.value=.8; EPIC.out.connect(cp); cp.connect(mg); mg.connect(BUS.mus);
  const len=AC.sampleRate*2.6|0, ir=AC.createBuffer(2,len,AC.sampleRate); for(let c=0;c<2;c++){ const d=ir.getChannelData(c); for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.4); }
  EPIC.rev=AC.createConvolver(); EPIC.rev.buffer=ir; EPIC.wet=AC.createGain(); EPIC.wet.gain.value=.42; EPIC.rev.connect(EPIC.wet); EPIC.wet.connect(EPIC.out); }
const mf=n=>440*Math.pow(2,(n-69)/12);
function eNote(t,dur,midi,type,g0,lp,att,dest,detune,rev){ const o=AC.createOscillator(), o2=detune?AC.createOscillator():null, f=AC.createBiquadFilter(), g=AC.createGain(); o.type=type; o.frequency.value=mf(midi); if(o2){ o2.type=type; o2.frequency.value=mf(midi); o2.detune.value=detune; }
  f.type='lowpass'; f.frequency.setValueAtTime(lp[0],t); f.frequency.linearRampToValueAtTime(lp[1],t+Math.min(dur,att*2+.15)); g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(g0,t+att); g.gain.setValueAtTime(g0,t+Math.max(att,dur-.12)); g.gain.linearRampToValueAtTime(.0001,t+dur+.12);
  o.connect(f); if(o2) o2.connect(f); f.connect(g); g.connect(dest||EPIC.out); if(rev!==false) g.connect(EPIC.rev); o.start(t); o.stop(t+dur+.2); if(o2){ o2.start(t); o2.stop(t+dur+.2); } }
function eTaiko(t,v){ const o=AC.createOscillator(), g=AC.createGain(); o.type='sine'; o.frequency.setValueAtTime(130,t); o.frequency.exponentialRampToValueAtTime(42,t+.28); g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(.001,t+.7); o.connect(g); g.connect(EPIC.out); g.connect(EPIC.rev); o.start(t); o.stop(t+.8);
  const s=AC.createBufferSource(); if(!noiseBuf) noiseBuf=noise(1.2); s.buffer=noiseBuf; const f=AC.createBiquadFilter(); f.type='lowpass'; f.frequency.value=700; const g2=AC.createGain(); g2.gain.setValueAtTime(v*.55,t); g2.gain.exponentialRampToValueAtTime(.001,t+.16); s.connect(f); f.connect(g2); g2.connect(EPIC.out); g2.connect(EPIC.rev); s.start(t); s.stop(t+.25); }
function eSnare(t,v){ const s=AC.createBufferSource(); if(!noiseBuf) noiseBuf=noise(1.2); s.buffer=noiseBuf; const f=AC.createBiquadFilter(); f.type='bandpass'; f.frequency.value=1900; f.Q.value=.8; const g=AC.createGain(); g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(.001,t+.22); s.connect(f); f.connect(g); g.connect(EPIC.out); g.connect(EPIC.rev); s.start(t); s.stop(t+.3); }
function eCrash(t,v){ const s=AC.createBufferSource(); if(!noiseBuf) noiseBuf=noise(1.2); s.buffer=noiseBuf; s.loop=true; const f=AC.createBiquadFilter(); f.type='highpass'; f.frequency.value=5200; const g=AC.createGain(); g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v,t+.04); g.gain.exponentialRampToValueAtTime(.001,t+2.6); s.connect(f); f.connect(g); g.connect(EPIC.out); g.connect(EPIC.rev); s.start(t); s.stop(t+2.7); }
const E_CH=[[38,[50,53,57,62]],[34,[46,53,58,62]],[41,[53,57,60,65]],[36,[48,55,60,64]],[38,[50,53,57,62]],[34,[46,53,58,62]],[33,[45,52,57,61]],[33,[45,52,57,61]]];
const E_ME=[[[0,69,1.5],[1.5,74,.5],[2,72,1],[3,69,1]],[[0,70,1.5],[1.5,74,.5],[2,77,1],[3,74,1]],[[0,72,1.5],[1.5,77,.5],[2,76,1],[3,72,1]],[[0,67,1],[1,72,1],[2,76,1.5],[3.5,74,.5]],
 [[0,74,2],[2,77,1],[3,81,1]],[[0,82,1.5],[1.5,81,.5],[2,77,2]],[[0,76,1],[1,81,1],[2,80,1],[3,76,1]],[[0,81,3.2]]];
function epicStep(t,st){ const bar=(st>>3)&7, e8=st&7, beat=e8/2, B=60/92, ch=E_CH[bar], build=bar>=4?1:.8, big=(st&63)===0;
  if(e8===0){ for(const n of ch[1]) eNote(t,B*4,n,'sawtooth',.028*build,[500,1500],.5,null,7);
    for(const [b,m,d] of E_ME[bar]){ const bt=t+b*B; eNote(bt,d*B*.95,m,'sawtooth',.055,[700,3200],.05,null,9); eNote(bt,d*B*.95,m+12,'square',.012,[600,2400],.05,null,-6); eNote(bt,d*B*.95,m-12,'sawtooth',.03,[500,1400],.06,null,5); }
    if(big){ eCrash(t,.12); eTaiko(t,1); } }
  const r=ch[0]; eNote(t,B*.5*.85,r+(e8%4===3?12:0)+(e8===5?7:0),'sawtooth',.075,[260,900],.012,EPIC.out,4,false);
  if(e8===0||e8===4) eTaiko(t,e8===0?.95:.7);
  if(bar>=2&&(e8===2||e8===6)) eSnare(t,.12*build);
  if(bar>=4&&(e8===3||e8===7)) eTaiko(t,.32);
  if(e8===0&&bar%2===0) eNote(t,B*4*2,r-12,'sine',.2,[200,200],.08,EPIC.out,0,false);
  if(bar===7&&e8>=4) eTaiko(t,.4+(e8-4)*.12); if(bar===3&&e8>=6) eTaiko(t,.5); }
function epicTick(){ try{
  const want=(typeof state!=='undefined')&&(state==='menu')&&AC&&AC.state==='running'&&BUS; if(want&&!EPIC.out) epicInit(); if(!EPIC.out) return;
  const now=AC.currentTime; EPIC.out.gain.cancelScheduledValues(now); EPIC.out.gain.setTargetAtTime(want?.4:0,now,want?.4:.25);
  if(!want){ EPIC.on=false; return; }
  if(!EPIC.on||EPIC.t<now-.5){ EPIC.on=true; EPIC.t=now+.1; EPIC.step=0; }
  while(EPIC.t<now+.45){ epicStep(EPIC.t,EPIC.step); EPIC.step=(EPIC.step+1)&63; EPIC.t+=60/92/2; } }catch(e){} }
setInterval(epicTick,120);
