'use strict';
/* ====================== NEXUS : première carte compétitive (A / Mid / B) ======================
   Source unique = NEXUS_SPEC (rectangles, hauteurs, escaliers). Le rendu actuel (raycasting) en tire une grille
   jouable ; un futur backend Three.js extrudera les mêmes volumes (champ z/h). */
const NEXUS_SPEC={
  size:[64,44], theme:6,
  /* zones : f = sol, z = altitude en cases (non rendue par le raycaster) */
  zones:[
    {n:'Hangar Attaque',r:[1,15,11,14],f:':'},{n:'Mid',r:[24,12,16,20],f:','},
    {n:'Spawn→Mid',r:[12,20,12,4],f:'-'},{n:'Mid Bas',r:[12,26,13,3],f:'.'},{n:'Conduit A',r:[14,8,3,12],f:'.'},{n:'Conduit B',r:[14,24,3,12],f:'.'},
    {n:'A Main route',r:[8,7,3,8],f:'.'},{n:'A Lobby',r:[4,2,22,6],f:'.'},{n:'A Main',r:[26,3,14,4],f:'-'},{n:'A Short',r:[31,7,4,6],f:'.'},
    {n:'Site A',r:[40,2,20,10],f:'.'},{n:'Plante A',r:[46,4,8,6],f:'a'},{n:'Mid-A',r:[38,10,3,3],f:'.'},
    {n:'B Main route',r:[8,29,3,8],f:'.'},{n:'B Lobby',r:[4,36,20,6],f:'.'},{n:'B Main',r:[24,37,14,4],f:'-'},{n:'Mid Connector',r:[28,31,5,7],f:'.'},
    {n:'Site B',r:[40,31,20,10],f:'.'},{n:'Plante B',r:[46,33,8,6],f:'b'},{n:'Mid-B',r:[38,30,3,3],f:'.'},
    {n:'Hangar Défense',r:[52,13,11,17],f:':'},{n:'Sortie A',r:[55,11,3,3],f:'.'},{n:'Sortie B',r:[55,29,3,3],f:'.'},{n:'Défense Mid',r:[40,20,12,4],f:'-'}
  ],
  /* z : altitude de sol (0=bas, 1=plateforme, 2=haute) pour le futur moteur 3D ; stairs = escaliers entre deux altitudes */
  platforms:[{n:'Passerelle A',r:[42,2,6,3],z:1},{n:'Plateforme Mid',r:[24,12,4,4],z:1},{n:'Tour B',r:[52,35,5,4],z:1},{n:'Balcon Mid-Est',r:[36,13,4,3],z:1}],
  stairs:[{r:[40,3,2,2],dir:'e'},{r:[28,13,2,2],dir:'w'},{r:[49,36,3,2],dir:'e'},{r:[33,14,3,2],dir:'e'}],
  stairFloor:'z',
  spawns:[{team:0,r:[2,17,9,10]},{team:1,r:[55,16,6,10]}],
  solids:[ /* [x,y,w,h,char] k=caisses m=conteneurs t=tuyaux/câbles f=machines g=écrans w=portes */
    [30,18,6,8,'#'],[26,14,3,2,'m'],[37,17,2,2,'m'],[26,28,3,2,'m'],[36,28,3,2,'m'],[28,17,1,1,'t'],[38,17,1,1,'t'],[28,26,1,1,'t'],[38,26,1,1,'t'],[25,21,1,2,'k'],[34,15,1,1,'k'],[30,29,1,1,'k'],
    [6,3,2,2,'k'],[12,5,3,2,'m'],[19,3,2,1,'t'],[22,6,1,1,'k'],[27,5,2,1,'k'],[33,4,1,2,'t'],
    [44,8,3,2,'k'],[49,2,4,2,'m'],[57,8,2,3,'f'],[41,6,1,2,'t'],[53,10,2,1,'k'],[47,5,1,1,'t'],
    [6,38,3,2,'m'],[12,37,2,3,'k'],[18,39,3,2,'t'],[30,38,2,1,'k'],[35,40,2,1,'m'],[26,38,1,2,'t'],
    [43,32,6,3,'#'],[57,37,2,3,'f'],[41,38,3,2,'m'],[57,32,2,2,'m'],[54,31,2,1,'k'],[46,40,2,1,'t'],[44,36,2,2,'k'],
    [57,19,3,2,'k'],[54,25,2,2,'m'],[44,21,1,2,'t'],[47,22,1,1,'k'],[4,19,2,2,'t'],[8,25,2,1,'k'],[8,17,1,1,'t'],
    [15,13,1,1,'t'],[15,30,1,1,'t'],[18,21,1,1,'k'],[20,27,1,1,'t']
  ],
  inner:{r:[31,19,4,6],f:':',doors:[[30,21,1,2],[35,21,1,2]]}, /* Tour du Mid : salle avec 2 portes */
  signs:[{x:50,y:1,s:0},{x:57,y:1,s:0},{x:50,y:42,s:1},{x:44,y:42,s:1}], /* A orange / B cyan sur les murs du fond */
  calls:[['Spawn Attaque',6,22],['Spawn Défense',58,21],['A Lobby',14,4],['A Main',32,5],['A Short',33,9],['Site A',50,7],['Conduit A',15,13],['Mid',31,16],['Mid Haut',26,13],['Mid Bas',20,27],['Tour du Mid',33,22],['Défense Mid',45,22],['Mid Connector',30,34],['B Lobby',12,38],['B Main',31,39],['Site B',50,36],['Conduit B',15,30],['Tour B',54,36],['Sortie A',56,12],['Sortie B',56,30]],
  chests:[[10,4,'heal'],[45,8,'power'],[32,9,'heal'],[27,22,'heal'],[33,22,'power'],[55,38,'power'],[8,39,'heal'],[58,22,'heal'],[15,16,'heal'],[15,32,'heal'],[44,35,'heal'],[36,38,'heal']],
  lanes:[
    [[[9,12],[9,5],[20,4],[34,4],[46,7]],[[16,21],[24,21],[34,17]],[[9,31],[9,38],[20,38],[34,38],[46,36]],[[16,27],[26,27],[32,33],[34,38]]],
    [[[57,14],[54,8],[44,6]],[[44,21],[38,21]],[[57,30],[52,35],[44,36]],[[44,21],[34,28],[32,34]]]
  ],
  sites:[{n:'A',x:50,y:7},{n:'B',x:50,y:36}]
};
function buildNexus(sp){
  const W=sp.size[0], H=sp.size[1], G=Array.from({length:H},()=>Array(W).fill('#'));
  const R=(x,y,w,h,c)=>{ for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++) if(i>0&&j>0&&i<W-1&&j<H-1) G[j][i]=c; };
  (sp.houses||[]).forEach(h=>{ sp.platforms.push({r:h.plat,z:1}); sp.stairs.push({r:h.stairs.slice(0,4),dir:h.stairs[4]}); });
  sp.zones.forEach(z=>R(z.r[0],z.r[1],z.r[2],z.r[3],z.f));
  sp.platforms.forEach(p=>R(p.r[0],p.r[1],p.r[2],p.r[3],'|'));
  sp.stairs.forEach(s=>R(s.r[0],s.r[1],s.r[2],s.r[3],sp.stairFloor));
  sp.spawns.forEach(s=>R(s.r[0],s.r[1],s.r[2],s.r[3],'S'));
  sp.solids.forEach(s=>R(s[0],s[1],s[2],s[3],s[4]));
  (sp.houses||[]).forEach(h=>{ R(h.r[0],h.r[1],h.r[2],h.r[3],'#'); R(h.r[0]+1,h.r[1]+1,h.r[2]-2,h.r[3]-2,':'); h.doors.forEach(d=>R(d[0],d[1],d[2],d[3],':')); h.glass.forEach(d=>R(d[0],d[1],d[2],d[3],'G')); });
  { const t=sp.inner.r; R(t[0],t[1],t[2],t[3],sp.inner.f); for(const d of sp.inner.doors) R(d[0],d[1],d[2],d[3],sp.inner.f); }
  // variété de murs : bandes de panneaux, cloisons de verre, portes
  for(let y=1;y<H-1;y++) for(let x=1;x<W-1;x++){ if(G[y][x]!=='#') continue; let near=false; for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){ const c=G[y+b][x+a]; if(c&&!'#=%wmtfgk'.includes(c)) near=true; }
    if(!near) continue; const h=(x*7+y*13)%11; G[y][x]=h<4?'#':h<6?'=':h<8?'%':h<9?'f':h<10?'t':'g'; }
  for(let i=0;i<W;i++){ G[0][i]='#'; G[H-1][i]='#'; } for(let j=0;j<H;j++){ G[j][0]='#'; G[j][W-1]='#'; }
  const heights=(Hh,Wd)=>{ const L=.3;
    for(const p of sp.platforms) for(let j=p.r[1];j<p.r[1]+p.r[3];j++) for(let i=p.r[0];i<p.r[0]+p.r[2];i++) Hh[j*Wd+i]=p.z*L;
    for(const s of sp.stairs){ const [x,y,w,h]=s.r; for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++){ const t=s.dir==='e'?(i-x+1)/w:s.dir==='w'?(x+w-i)/w:s.dir==='s'?(j-y+1)/h:(y+h-j)/h; Hh[j*Wd+i]=((s.z||0)+t)*L; } } };
  const texOv=new Map(); for(const s of sp.signs) texOv.set(s.y*W+s.x,s.s);
  const calls=sp.calls.map(c=>({n:c[0],x:c[1]+.5,y:c[2]+.5}));
  return {name:'NEXUS',theme:sp.theme,desc:'Complexe industriel futuriste : A Main, grand Mid avec tour, Mid Connector vers B, conduits secrets.',
    rows:G.map(r=>r.join('')),lanes:[],lanesAbs:sp.lanes,chestQ:[],chestAbs:sp.chests.map(c=>[c[0]+.5,c[1]+.5,c[2]]),callsFull:calls,texOv,sites:sp.sites,spec:sp,heights};
}
MAPDEFS.push(buildNexus(NEXUS_SPEC));
