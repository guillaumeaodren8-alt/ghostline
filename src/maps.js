'use strict';
/* Cartes (grilles → raycasting), coffres, île Battle Royale */

/* ====================== CARTES (DSL par quart, symétrie miroir) ====================== */
const WALLCH={'#':1,'=':2,'%':3,'w':4,'m':5,'t':6,'f':7,'g':8,'k':9,'G':10,'C':11,'n':12,'o':13,'u':14};
const FLOORCH={'.':0,'-':1,'|':2,'z':3,',':4,'"':5,':':6,'a':9,'b':10,'d':11,'s':12,'q':13,'r':14,'i':15,'T':4,'e':16,'F':17,'P':18,'B':19};
function mkQ(f){ return Array.from({length:15},()=>Array(26).fill(f)); }
function qr(Q,x,y,w,h,c){ for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++) if(i>=0&&i<26&&j>=0&&j<15) Q[j][i]=c; }
function qp(Q,x,y,c){ qr(Q,x,y,1,1,c); }
function qroom(Q,x,y,w,h,wall,fl,doors,open){
  qr(Q,x,y,w,h,wall); qr(Q,x+1,y+1,w-2,h-2,fl);
  if(open&&open.e) qr(Q,x+w-1,y+1,1,h-2,fl);
  if(open&&open.s) qr(Q,x+1,y+h-1,w-2,1,fl);
  if(open&&open.e&&open.s) qp(Q,x+w-1,y+h-1,fl);
  for(const d of doors||[]){ const s=d[0],o=d[1],l=d[2]||1;
    for(let k=0;k<l;k++){ if(s==='n')qp(Q,x+o+k,y,fl); if(s==='s')qp(Q,x+o+k,y+h-1,fl); if(s==='w')qp(Q,x,y+o+k,fl); if(s==='e')qp(Q,x+w-1,y+o+k,fl); } }
}
function qspawn(Q,fence){ qr(Q,1,9,3,6,'S'); qr(Q,1,8,4,1,fence); qr(Q,4,9,1,3,fence); }
const MAPDEFS=[
 { name:'Vieille Ville',theme:0,desc:'Rues pavées, avenue centrale, mairie au milieu.',fill:',',wall:'#',swap:{'#':'=','%':'#'},
   lanes:[{wp:[[11,5],[20,6]]},{wp:[[7,13],[19,13]],mid:1}],
   build(Q){
    qr(Q,1,1,25,2,'.'); qr(Q,10,1,3,13,'.'); qr(Q,11,3,1,9,'|'); qr(Q,19,3,3,9,'.'); qr(Q,20,3,1,9,'|');
    qr(Q,1,12,25,3,'.'); qr(Q,1,14,25,1,'-'); qr(Q,7,12,2,3,'z'); qspawn(Q,'w');
    qroom(Q,2,3,8,5,'#',':',[['s',3],['n',5],['e',2]]);
    qroom(Q,14,3,5,8,'%',':',[['w',3],['s',2],['n',3]]);
    qroom(Q,22,3,4,6,'=',':',[['w',2],['e',2],['s',1]]);
    qr(Q,25,13,1,2,'f'); qp(Q,23,10,'t'); qp(Q,21,10,'w'); qp(Q,24,11,'k');
    qp(Q,15,13,'m'); qp(Q,16,13,'m'); qp(Q,21,12,'m'); qp(Q,22,12,'m'); qp(Q,6,12,'k'); qp(Q,6,14,'k');
    qp(Q,5,1,'k'); qp(Q,17,11,'t'); qp(Q,12,8,'m'); qp(Q,12,9,'m');
   }},
 { name:'Néo-Tokyo',theme:1,desc:'Nuit, néons et grande tour centrale à traverser.',fill:',',wall:'=',swap:{'=':'#','#':'='},
   lanes:[{wp:[[9,2],[17,2]]},{wp:[[6,13],[18,13]],mid:1}],
   build(Q){
    qr(Q,1,1,25,3,'.'); qr(Q,8,1,3,13,'.'); qr(Q,9,4,1,8,'|'); qr(Q,16,4,3,8,'.'); qr(Q,17,4,1,8,'|');
    qr(Q,1,12,25,3,'.'); qr(Q,1,14,25,1,'-'); qspawn(Q,'w'); qr(Q,5,12,1,1,',');
    qroom(Q,2,4,5,4,'#',':',[['s',2],['e',1]]);
    qroom(Q,11,4,5,7,'=',':',[['w',3],['e',2],['s',2],['n',2]]);
    qroom(Q,20,6,6,9,'#',':',[['w',2,2],['w',6,2],['n',2,2]],{e:1,s:1});
    qp(Q,23,9,'k'); qp(Q,23,12,'k'); qp(Q,22,10,'k'); qp(Q,24,7,'t');
    qp(Q,13,13,'m'); qp(Q,14,13,'m'); qp(Q,19,10,'f'); qp(Q,5,2,'t'); qp(Q,14,2,'k'); qp(Q,3,10,',');
    qp(Q,7,11,'g'); qp(Q,6,3,'g'); qp(Q,2,12,'S');
   }},
 { name:'Souk du Désert',theme:2,desc:'Ruelles étroites, étals et cour centrale avec puits.',fill:',',wall:'#',swap:{'#':'=','%':'#'},
   lanes:[{wp:[[7,1],[19,1]]},{wp:[[7,6],[19,6]]},{wp:[[7,13],[19,13]],mid:1}],
   build(Q){
    qr(Q,1,12,25,3,'.'); qspawn(Q,'w');
    const doors=[[['s',2]],[['n',2],['e',1]],[['s',1],['w',2]],[['n',2]]];
    let n=0;
    for(const bx of [6,13,20]) for(const by of [2,7]){
      n++; if(bx===20&&by===7) continue;
      qroom(Q,bx,by,5,4,(n%2?'%':'#'),':',doors[n%4]); }
    qroom(Q,2,2,3,4,'=',':',[['s',1]]); qroom(Q,2,6,3,3,'#',':',[['e',1]]);
    qr(Q,20,10,6,2,','); qp(Q,25,14,'f'); qr(Q,22,10,1,2,'g'); qr(Q,24,12,2,1,'g'); qp(Q,20,11,'t'); qp(Q,25,11,'k'); qp(Q,12,11,'g'); qp(Q,12,12,'g');
    qp(Q,9,11,'k'); qp(Q,18,11,'k'); qp(Q,10,14,'k'); qp(Q,16,12,'m'); qp(Q,17,12,'m'); qp(Q,12,14,'t'); qp(Q,6,10,'t');
   }},
 { name:'Docks',theme:3,desc:'Chantier de conteneurs et grand entrepôt au centre.',fill:'.',wall:'=',swap:{'=':'=','#':'#'},
   lanes:[{wp:[[8,1],[19,1]]},{wp:[[8,4],[18,4]]},{wp:[[8,13],[19,13]],mid:1}],
   build(Q){
    qr(Q,1,14,25,1,'-'); qr(Q,1,12,25,1,','); qspawn(Q,'k');
    qr(Q,6,2,6,2,'m'); qr(Q,14,2,6,2,'m'); qr(Q,6,6,4,2,'m'); qr(Q,12,6,6,2,'m'); qr(Q,7,9,6,2,'m'); qr(Q,15,9,2,2,'m');
    qroom(Q,20,5,6,10,'=',':',[['w',2,2],['w',7,2],['n',2,2]],{e:1,s:1});
    qr(Q,23,8,2,1,'m'); qr(Q,22,11,2,1,'k'); qp(Q,24,13,'t');
    qp(Q,5,5,'k'); qp(Q,4,7,'k'); qp(Q,12,11,'t'); qp(Q,13,11,'t'); qp(Q,10,5,'t'); qp(Q,20,3,'k'); qp(Q,21,3,'k'); qp(Q,2,2,'t'); qp(Q,2,3,'t'); qp(Q,18,12,'k');
   }}
];
function buildRows(d){
  const Q=mkQ(d.fill); d.build(Q);
  for(let i=0;i<26;i++){ Q[0][i]=d.wall; } for(let j=0;j<15;j++) Q[j][0]=d.wall;
  d.rows=[];
  for(let y=0;y<30;y++){
    const src=y<15?Q[y]:Q[29-y].map(c=>d.swap[c]||c);
    const r=src.join(''); d.rows.push(r+r.split('').reverse().join(''));
  }
  d.chestQ=d.chestQ||[];
}
MAPDEFS.forEach(buildRows);
let map=[], floorT=new Uint8Array(MW*MH), spawns=[[],[]], LANESET=[[],[]], CUR=null, curTheme=0, CHESTS=[];
let HGT=new Float32Array(1), HAS_H=false, CC=new Float32Array(4);
function gh(x,y){ if(!HAS_H) return 0; const ix=Math.floor(x), iy=Math.floor(y); if(ix<0||iy<0||ix>=MW||iy>=MH) return 0; const i=(iy*MW+ix)*4, fx=x-ix, fy=y-iy, a=CC[i], b=CC[i+1], c=CC[i+2], d=CC[i+3]; return a+(b-a)*fx+(c-a)*fy+(a-b-c+d)*fx*fy; }
/* hauteurs aux coins de chaque case : relief lisse, mais les falaises (écart > .25) restent nettes */
function buildCC(){ CC=new Float32Array(MW*MH*4); for(let y=0;y<MH;y++) for(let x=0;x<MW;x++){ const h=HGT[y*MW+x]; if(CUR&&CUR.stair&&CUR.stair[y*MW+x]){ for(let k=0;k<4;k++) CC[(y*MW+x)*4+k]=h; continue; }
  for(let k=0;k<4;k++){ const cx=k&1, cy=k>>1; let s=0,n=0; for(let j=y+cy-1;j<=y+cy;j++) for(let i=x+cx-1;i<=x+cx;i++){ if(i<0||j<0||i>=MW||j>=MH){ s+=h; n++; continue; } const o=HGT[j*MW+i]; if(Math.abs(o-h)<=.25){ s+=o; n++; } } CC[(y*MW+x)*4+k]=s/n; } } }
function onGround(e){ return e.vz===0&&e.z<=gh(e.x,e.y)+.01; }
function cellAt(x,y){ return (x<0||y<0||x>=MW||y>=MH)?1:map[y][x]; }
function snapOpen(x,y){
  x=Math.max(1,Math.min(MW-2,Math.round(x))); y=Math.max(1,Math.min(MH-2,Math.round(y)));
  const R=(CUR&&CUR.br)?44:10;
  if(!cellAt(x,y)) return {x:x+.5,y:y+.5};
  for(let r=1;r<R;r++){ for(let j=-r;j<=r;j++){ const edge=(j===-r||j===r); for(let i=-r;i<=r;i+=(edge?1:2*r)){ if(!cellAt(x+i,y+j)) return {x:x+i+.5,y:y+j+.5}; } } }
  return {x:x+.5,y:y+.5};
}
let bfsD=new Int16Array(MW*MH), bfsQ=new Int16Array(MW*MH);
function loadMap(d){
  CUR=d; curTheme=d.theme; MH=d.rows.length; MW=d.rows[0].length; map=[]; spawns=[[],[]]; CHESTS=[]; LOOT.length=0;
  HAS_H=!!d.heights; HGT=new Float32Array(MW*MH); if(d.heights){ d.heights(HGT,MW,MH); buildCC(); }
  floorT=new Uint8Array(MW*MH); bfsD=new Int16Array(MW*MH); bfsQ=new Int16Array(MW*MH);
  for(let y=0;y<MH;y++){ const r=[];
    for(let x=0;x<MW;x++){ const ch=d.rows[y][x]; r.push(WALLCH[ch]||0);
      let f=4; if(d.biome&&((WALLCH[ch]>=11&&WALLCH[ch]<=14)||ch==='t')) f=[4,11,12,13,14][d.biome[y*d.bw+x]]; if(ch==='S'){ f=x<MW/2?7:8; spawns[x<MW/2?0:1].push([x+.5,y+.5]); } else if(FLOORCH[ch]!==undefined) f=FLOORCH[ch];
      if(d.flo&&(WALLCH[ch]||ch===':'&&false)) f=d.flo[y*d.bw+x]||f; floorT[y*MW+x]=f; }
    map.push(r); }
  LANESET=[[],[]];
  if(d.lanesAbs){ LANESET=[d.lanesAbs[0].map(l=>l.map(p=>snapOpen(p[0],p[1]))),d.lanesAbs[1].map(l=>l.map(p=>snapOpen(p[0],p[1])))]; }
  for(const L of (d.lanesAbs?[]:d.lanes||[])){
    const variants=L.mid?[L.wp.map(p=>[p[0],p[1]])]:[L.wp.map(p=>[p[0],p[1]]),L.wp.map(p=>[p[0],MH-1-p[1]])];
    for(const v of variants){ LANESET[0].push(v.map(p=>snapOpen(p[0],p[1]))); LANESET[1].push(v.map(p=>snapOpen(MW-1-p[0],p[1]))); }
  }
  for(const c of d.chestAbs||[]){ const s=snapOpen(c[0],c[1]); CHESTS.push({x:s.x,y:s.y,type:c[2],open:false,prog:0}); }
  // coffres : positions du quart mirroirées 4 fois (équité)
  for(const c of d.chestQ||[]){ const xs=[c[0],MW-1-c[0]], ys=[c[1],MH-1-c[1]]; const seen={};
    for(const x of xs) for(const y of ys){ const s=snapOpen(x,y), k=s.x+','+s.y; if(!seen[k]){ seen[k]=1; CHESTS.push({x:s.x,y:s.y,type:c[2],open:false,prog:0}); } } }
}
function thumb(d){
  const w=d.rows[0].length, h=d.rows.length, k=Math.max(2,Math.floor(208/w)), c=document.createElement('canvas'); c.width=w*k; c.height=h*k; const g=c.getContext('2d');
  const pal=[['#2a2f3c','#6a7390'],['#1c1f33','#7a5ad0'],['#b89a62','#d8c090'],['#6d7176','#c98a2a'],['#1f2d24','#5a7a5a'],['#2a2024','#a04040'],['#262a33','#e08a3a']][d.theme]||['#222','#888'];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){ const ch=d.rows[y][x]; g.fillStyle=WALLCH[ch]?pal[1]:(ch==='S'?(x<w/2?'#c04040':'#4060c0'):pal[0]); g.fillRect(x*k,y*k,k,k); }
  for(const q of d.chestQ||[]){ g.fillStyle=q[2]==='power'?'#58a0ff':'#58e08a'; for(const x of [q[0],w-1-q[0]]) for(const y of [q[1],h-1-q[1]]) g.fillRect(x*k-1,y*k-1,k+2,k+2); }
  try{ return c.toDataURL(); }catch(e){ return ''; }
}

/* ====================== COFFRES + NOUVELLES CARTES (style 2 sites + milieu) ====================== */
MAPDEFS[0].chestQ=[[16,6,'heal'],[24,5,'power'],[5,5,'heal'],[19,10,'power']];
MAPDEFS[1].chestQ=[[13,7,'heal'],[24,10,'power'],[4,5,'heal']];
MAPDEFS[2].chestQ=[[8,3,'heal'],[15,8,'power'],[22,4,'heal']];
MAPDEFS[3].chestQ=[[9,5,'heal'],[23,10,'power'],[17,4,'heal']];
MAPDEFS.push(
 { name:'Sanctuaire Perdu',theme:4,desc:'Ruines envahies par la jungle : 2 sites, couloirs et un milieu à contrôler.',fill:',',wall:'#',swap:{'#':'=','%':'#'},
   lanes:[{wp:[[8,4],[14,4]]},{wp:[[8,13],[19,13]],mid:1}],chestQ:[[18,6,'heal'],[16,12,'power'],[8,4,'heal']],
   build(Q){
    qr(Q,1,12,25,3,'.'); qr(Q,7,5,3,7,'.'); qr(Q,5,3,7,3,'.'); qr(Q,12,1,14,8,'"'); qr(Q,12,10,14,2,',');
    qr(Q,1,1,4,7,'%'); qr(Q,5,6,2,6,'#'); qr(Q,10,6,2,6,'#'); qr(Q,12,9,14,1,'#'); qr(Q,17,9,3,1,'.'); qr(Q,24,9,2,1,'.');
    qspawn(Q,'w');
    qp(Q,15,4,'w'); qp(Q,20,3,'w'); qp(Q,20,6,'w'); qp(Q,23,5,'w'); qp(Q,14,7,'k'); qp(Q,22,2,'k'); qp(Q,24,7,'k'); qp(Q,18,5,'f'); qp(Q,13,2,'t'); qp(Q,25,1,'t'); qp(Q,13,6,'t');
    qp(Q,14,11,'w'); qp(Q,16,13,'w'); qp(Q,21,11,'w'); qp(Q,23,13,'w'); qp(Q,25,14,'f'); qp(Q,19,12,'k'); qp(Q,9,2,'t'); qp(Q,6,12,'k'); qp(Q,6,14,'k');
    qroom(Q,21,10,4,3,'#',':',[['w',1],['s',1]]);
   }},
 { name:'Pagode Impériale',theme:5,desc:'Jardins, portes en bois et grande pagode au centre.',fill:',',wall:'#',swap:{'#':'=','%':'#'},
   lanes:[{wp:[[7,4],[16,4]]},{wp:[[7,12],[18,12]],mid:1}],chestQ:[[6,3,'heal'],[22,9,'power'],[14,12,'heal']],
   build(Q){
    qr(Q,1,12,25,3,'.'); qr(Q,2,1,10,8,'"'); qr(Q,12,1,1,13,'#'); qr(Q,12,4,1,2,','); qr(Q,12,12,1,2,',');
    qr(Q,13,1,13,5,'"'); qr(Q,13,6,13,5,','); qspawn(Q,'w');
    qroom(Q,5,2,5,4,'%',':',[['s',2]]); qp(Q,3,2,'t'); qp(Q,3,7,'t'); qp(Q,10,7,'f'); qp(Q,2,5,'t'); qp(Q,8,8,'k'); qp(Q,11,3,'t');
    qroom(Q,19,6,7,9,'#',':',[['w',2],['w',6,2],['n',3,2]],{e:1,s:1});
    qp(Q,22,9,'w'); qp(Q,22,12,'w'); qp(Q,24,8,'k'); qp(Q,24,13,'k');
    qp(Q,15,2,'t'); qp(Q,18,3,'f'); qp(Q,16,8,'w'); qp(Q,16,10,'w'); qp(Q,14,12,'k'); qp(Q,20,4,'k'); qp(Q,24,2,'t'); qp(Q,17,13,'w'); qp(Q,8,11,'k');
   }}
);
MAPDEFS.slice(4).forEach(buildRows);
const TEAMMAPS=MAPDEFS.slice();

/* ====================== BATTLE ROYALE : ÎLE PROCEDURALE ====================== */
function genBR_old(){
  const W=96, H=64, G=Array.from({length:H},()=>Array(W).fill('"')), chestAbs=[];
  const rr=(x,y,w,h,c)=>{ for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++) if(i>0&&j>0&&i<W-1&&j<H-1) G[j][i]=c; };
  for(let x=0;x<W;x++){ G[0][x]='='; G[H-1][x]='='; } for(let y=0;y<H;y++){ G[y][0]='='; G[y][W-1]='='; }
  const hr=[14,30,46], vr=[22,46,70];
  for(const y of hr) rr(1,y,W-2,3,'.'); for(const x of vr) rr(x,1,3,H-2,'.');
  for(const y of hr) rr(1,y+1,W-2,1,'-'); for(const x of vr) rr(x+1,1,1,H-2,'|');
  const xs=[1,25,49,73,W-1], ys=[1,17,33,49,H-1], R_=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
  for(let bi=0;bi<xs.length-1;bi++) for(let bj=0;bj<ys.length-1;bj++){
    const bx0=xs[bi]+(bi?0:0), bx1=xs[bi+1]-(bi<3?3:0), by0=ys[bj], by1=ys[bj+1]-(bj<3?3:0);
    const bw=Math.min(bx1-bx0,22), bh=by1-by0; if(bw<8||bh<8) continue;
    const n=R_(1,3);
    for(let k=0;k<n;k++){
      const w=R_(6,10), h=R_(5,8), x=R_(bx0+1,Math.max(bx0+1,bx0+bw-w-1)), y=R_(by0+1,Math.max(by0+1,by1-h-1));
      const wall=['#','=','%'][R_(0,2)]; rr(x,y,w,h,wall); rr(x+1,y+1,w-2,h-2,':');
      const sides=['n','s','w','e']; for(let d=0;d<2;d++){ const s=sides[R_(0,3)];
        if(s==='n') G[y][x+R_(1,w-2)]=':'; if(s==='s') G[y+h-1][x+R_(1,w-2)]=':'; if(s==='w') G[y+R_(1,h-2)][x]=':'; if(s==='e') G[y+R_(1,h-2)][x+w-1]=':'; }
      chestAbs.push([x+R_(1,w-2)+.5,y+R_(1,h-2)+.5,Math.random()<.6?'loot':'heal']);
      if(Math.random()<.5) chestAbs.push([x+R_(1,w-2)+.5,y+R_(1,h-2)+.5,Math.random()<.5?'loot':'power']);
    }
  }
  for(let i=0;i<260;i++){ const x=R_(2,W-3), y=R_(2,H-3); if(G[y][x]==='"') G[y][x]='t'; }
  for(let i=0;i<70;i++){ const x=R_(2,W-3), y=R_(2,H-3); if(G[y][x]==='"'||G[y][x]===',') G[y][x]='k'; }
  for(let i=0;i<40;i++){ const x=R_(2,W-3), y=R_(2,H-3); if(G[y][x]==='.') G[y][x]='m'; }
  for(let i=0;i<14;i++){ const x=R_(2,W-3), y=R_(2,H-3); if(G[y][x]==='"') rr(x,y,2,2,'f'); }
  for(const x of vr) for(const y of hr){ rr(x,y,3,3,','); }
  for(let i=0;i<30;i++){ const x=R_(3,W-4), y=R_(3,H-4); if(G[y][x]==='"'||G[y][x]===','||G[y][x]==='.') chestAbs.push([x+.5,y+.5,Math.random()<.7?'loot':'heal']); }
  { const seen=new Uint8Array(W*H), st=[[2,hr[0]+1]]; seen[(hr[0]+1)*W+2]=1;
    while(st.length){ const [x,y]=st.pop(); for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nx=x+a, ny=y+b; if(nx<0||ny<0||nx>=W||ny>=H||seen[ny*W+nx]||WALLCH[G[ny][nx]]) continue; seen[ny*W+nx]=1; st.push([nx,ny]); } }
    for(let y=0;y<H;y++) for(let x=0;x<W;x++) if(!WALLCH[G[y][x]]&&!seen[y*W+x]) G[y][x]='#';
    for(let i=chestAbs.length-1;i>=0;i--){ const c=chestAbs[i]; if(!seen[Math.floor(c[1])*W+Math.floor(c[0])]) chestAbs.splice(i,1); } }
  return {name:'Île de Fer',theme:0,desc:'30 joueurs, zone qui se referme, coffres partout.',rows:G.map(r=>r.join('')),lanes:[],chestQ:[],chestAbs,br:true};
}

/* ====================== CARTES A SITES A/B + MILIEU (inspirées de l'esprit tactique, tracé original) ====================== */
MAPDEFS.push(
 { name:'Jardin des Lanternes',theme:5,desc:'Pagodes, 2 sites A/B, lobbies, liaisons et grand milieu. Murs en bois laqué.',fill:'#',wall:'#',swap:{},
   lanes:[{wp:[[8,5],[8,3],[14,3]]},{wp:[[12,8],[12,5],[14,3]]},{wp:[[14,12],[21,12]],mid:1}],
   chestQ:[[8,3,'heal'],[22,2,'power'],[13,12,'heal'],[22,13,'power'],[12,7,'heal']],
   calls:[['A Lobby',7,3],['A Main',7,6],['A Link',12,7],['Site A',20,4],['Mid Top',22,8],['Mid Link',13,12],['Mid Jardin',21,12],['Cour Départ',7,11]],
   build(Q){
    qr(Q,5,9,6,6,','); qr(Q,4,12,2,3,','); qr(Q,10,11,8,3,'.'); qr(Q,18,9,8,6,'"');
    qr(Q,6,3,3,6,'.'); qr(Q,5,2,6,3,','); qr(Q,11,3,4,2,'.'); qr(Q,11,5,3,7,'"');
    qroom(Q,15,1,11,7,'%',',',[['w',2,2],['s',6,3]],{e:1});
    qr(Q,21,8,3,1,'.'); qp(Q,19,3,'g'); qp(Q,19,5,'g'); qp(Q,23,2,'m'); qp(Q,22,5,'m'); qp(Q,25,6,'t');
    qp(Q,24,13,'k'); qr(Q,24,11,2,2,'k'); qp(Q,21,10,'g'); qp(Q,21,13,'g'); qp(Q,13,12,'m'); qp(Q,16,11,'k'); qp(Q,16,13,'m');
    qp(Q,12,7,'t'); qp(Q,12,9,'t'); qp(Q,8,3,'g'); qp(Q,7,6,'m'); qp(Q,9,11,'t'); qp(Q,9,13,'m');
    qspawn(Q,'w');
   }},
 { name:'Temple Suspendu',theme:4,desc:'Ruines couvertes de mousse : longue allée, pièce du milieu et deux entrées par site.',fill:'#',wall:'#',swap:{},
   lanes:[{wp:[[6,5],[8,2],[14,2]]},{wp:[[10,6],[10,3],[15,3]]},{wp:[[14,12],[20,12]],mid:1}],
   chestQ:[[7,2,'heal'],[22,3,'power'],[14,12,'heal'],[24,12,'power'],[10,6,'heal']],
   calls:[['A Long',6,5],['A Lobby',11,2],['A Link',10,6],['Site A',21,4],['Mid Fenêtre',14,10],['Mid Arène',22,12],['Mid Link',14,13],['Cour Départ',7,11]],
   build(Q){
    qr(Q,5,9,6,6,'.'); qr(Q,4,12,2,3,'.'); qr(Q,5,1,2,8,'"'); qr(Q,5,1,10,2,'"'); qr(Q,9,3,3,2,'.'); qr(Q,9,5,3,5,'.');
    qroom(Q,15,1,11,8,'#',',',[['w',1,2],['s',2,2],['s',7,2]],{e:1});
    qr(Q,11,12,7,2,'.'); qr(Q,18,10,8,5,','); qroom(Q,12,8,6,4,'%',':',[['w',1],['s',2],['e',2]]); qr(Q,10,9,2,1,'.');
    qr(Q,17,9,2,1,'.'); qr(Q,22,9,2,1,'.');
    qp(Q,19,4,'w'); qp(Q,19,6,'w'); qp(Q,23,3,'m'); qp(Q,22,6,'m'); qp(Q,25,2,'t'); qp(Q,8,2,'t'); qp(Q,12,1,'t');
    qp(Q,20,12,'w'); qp(Q,23,11,'m'); qp(Q,23,13,'m'); qp(Q,25,14,'k'); qp(Q,15,12,'m'); qp(Q,14,13,'k'); qp(Q,10,11,'t'); qp(Q,8,13,'m');
    qspawn(Q,'w');
   }}
);
function nameFlip(n,top){ return top?n:n.replace(/^A /,'B ').replace('Site A','Site B').replace('Mid Top','Mid Bas').replace(/^A$/,'B'); }
MAPDEFS.slice(6).forEach(d=>{ buildRows(d); const W=d.rows[0].length, H=d.rows.length; d.callsFull=[];
  for(const c of d.calls){ for(const x of [c[1],W-1-c[1]]) for(const y of [c[2],H-1-c[2]]) d.callsFull.push({n:nameFlip(c[0],y===c[2]),x:x+.5,y:y+.5}); } });
function callAt(e){ const L=CUR&&CUR.callsFull; if(!L) return ''; let best='',bd=64; for(const c of L){ const d=(c.x-e.x)**2+(c.y-e.y)**2; if(d<bd){ bd=d; best=c.n; } } return best; }

/* ====================== STAND DE TIR (entraînement) ====================== */
function genRange(){
  const W=72, H=44, G=Array.from({length:H},()=>Array(W).fill(':'));
  const R=(x,y,w,h,c)=>{ for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++) if(i>=0&&j>=0&&i<W&&j<H) G[j][i]=c; };
  R(0,0,W,1,'#'); R(0,H-1,W,1,'#'); R(0,0,1,H,'#'); R(W-1,0,1,H,'#');
  for(let i=2;i<W-2;i+=9){ R(i,0,4,1,'='); R(i+4,H-1,4,1,'='); } for(let j=3;j<H-3;j+=8){ R(0,j,1,3,'%'); R(W-1,j,1,3,'='); }
  R(1,1,W-2,1,'g'); /* bandeau d'écrans au nord */
  R(2,18,8,9,':');
  R(2,17,8,1,'k'); R(2,27,8,1,'k'); R(2,2,2,5,'m'); R(2,36,2,5,'m'); /* box d'armes / racks */
  /* séparation zones : murets bas (couverts) */
  R(14,15,1,1,'k'); R(14,29,1,1,'k');
  /* zone mobile (nord) : conteneur derrière lequel passent les cibles */
  R(26,13,3,3,'m'); R(44,6,2,4,'m'); R(18,10,2,1,'k'); R(34,4,1,3,'t');
  /* zone bots (sud) : obstacles de repli */
  R(36,36,2,2,'k'); R(50,32,2,3,'m');
  R(5,22,1,1,'S');
  return {name:'Stand de tir',theme:6,desc:'Hangar d\'entraînement : cibles fixes 5-50 m, cibles mobiles, bots sauteurs.',rows:G.map(r=>r.join('')),lanes:[],chestQ:[],chestAbs:[],range:true};
}
