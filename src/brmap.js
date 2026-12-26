'use strict';
/* ====================== BATTLE ROYALE : ÎLE « PORT-ROYAL » ======================
   Génération par RÉGIONS (pas de bruit de biomes ni de semis uniforme) :
   île à côte irrégulière + baie du port, rivière (3 ponts), montagne au nord-est avec fort,
   grande ville quadrillée, quartier pavillonnaire, 3 villages, fermes, zone industrielle, port, base militaire,
   forêts denses, plages. Les bâtiments sont posés par « lots » le long des rues, orientés vers la route ;
   les objets (arbres, rochers, voitures, conteneurs, statues) ne sont placés que là où ils ont une raison d'être.
   Données rendues au moteur : rows (caractères), flo (sol sous chaque case), sea, houses[], heights, tall/stair/cbase, ups. */
function genBR(){
  const W=136, H=92, N=W*H, rnd=()=>Math.random(), R_=(a,b)=>a+Math.floor(rnd()*(b-a+1)), pick=a=>a[Math.floor(rnd()*a.length)];
  const I=(x,y)=>y*W+x, inb=(x,y)=>x>=1&&y>=1&&x<W-1&&y<H-1;
  /* sols : 0 asphalte 1/2 marquage 3 passage 4 pavé 5 sous-bois 6 intérieur 9 terre 10 sable 12 neige 13 herbe 14 roche 16 eau 17 champ 18 planches 19 béton */
  const FCH={0:'.',1:'-',2:'|',3:'z',4:',',5:'"',6:':',9:'a',10:'b',12:'s',13:'q',14:'r',16:'e',17:'F',18:'P',19:'B'};
  const FLO=new Uint8Array(N).fill(13), OBJ=Array(N).fill(''), BI=new Uint8Array(N).fill(3), SEA=new Uint8Array(N), RIV=new Uint8Array(N), BRG=new Uint8Array(N), RD=new Uint8Array(N), RDN=new Uint8Array(N), occ=new Uint8Array(N), ZONE=new Uint8Array(N);
  const TALL=new Uint8Array(N), STAIR=new Uint8Array(N), VEH=new Uint8Array(N), UPS=new Float32Array(N), HCOL=Array(N).fill(null), HKIND=Array(N).fill(null);
  const chestAbs=[], pads=[], lairs=[], houses=[], tallList=[], poi=[], flats=[], cranes=[];
  const ph=Array.from({length:10},()=>rnd()*6.283);
  const nz=(x,y,s,k)=>Math.sin(x*s+ph[k])*Math.cos(y*s*.9+ph[(k+1)%10])+.5*Math.sin((x+y)*s*1.9+ph[(k+2)%10]);
  const ss=(a,b,x)=>{ const t=Math.max(0,Math.min(1,(x-a)/(b-a))); return t*t*(3-2*t); };
  const gau=(x,y,cx,cy,sx,sy)=>Math.exp(-(((x-cx)*(x-cx))/(2*sx*sx)+((y-cy)*(y-cy))/(2*(sy||sx)*(sy||sx))));

  /* ---------- 1. île, côte, baie du port ---------- */
  const CD=new Float32Array(N); // distance relative à la côte (>0 terre)
  const cx0=W*.5, cy0=H*.5, rx=W*.455, ry=H*.45;
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){ let e=Math.hypot((x-cx0)/rx,(y-cy0)/ry); e+=nz(x,y,.055,0)*.05+nz(x,y,.13,3)*.022;
    e+=.55*Math.exp(-(((x-68)**2)/130+((y-(H-8))**2)/50));        // baie du port (sud)
    e+=.22*Math.exp(-(((x-112)**2)/60+((y-84)**2)/40));            // petite crique sud-est
    e-=.62*Math.exp(-(((x-108)**2)/170+((y-11)**2)/80));            // péninsule montagneuse NE
    e-=.40*Math.exp(-(((x-30)**2)/150+((y-9)**2)/60));             // cap NO
    e-=.30*Math.exp(-(((x-18)**2)/90+((y-76)**2)/50));             // cap SO
    CD[I(x,y)]=1-e; const i=I(x,y);
    if(e>=1||x<2||y<2||x>W-3||y>H-3){ SEA[i]=1; OBJ[i]='='; FLO[i]=16; } else if(1-e<.055) FLO[i]=10; }
  const land=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&!SEA[I(x,y)];
  const dil=(m,r)=>{ const o=new Uint8Array(N); for(let y=0;y<H;y++) for(let x=0;x<W;x++) if(m[I(x,y)]) for(let j=-r;j<=r;j++) for(let i=-r;i<=r;i++){ const a=x+i,b=y+j; if(a>=0&&b>=0&&a<W&&b<H) o[I(a,b)]=1; } return o; };
  const disc=(cx,cy,r,fn)=>{ const x0=Math.floor(cx-r), x1=Math.ceil(cx+r), y0=Math.floor(cy-r), y1=Math.ceil(cy+r); for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++){ if(x<1||y<1||x>=W-1||y>=H-1) continue; if(Math.hypot(x+.5-cx,y+.5-cy)<=r) fn(x,y,I(x,y)); } };
  const spline=(P,step)=>{ step=step||.5; const o=[]; for(let i=0;i<P.length-1;i++){ const p0=P[Math.max(0,i-1)], p1=P[i], p2=P[i+1], p3=P[Math.min(P.length-1,i+2)], n=Math.max(2,Math.ceil(Math.hypot(p2[0]-p1[0],p2[1]-p1[1])/step));
      for(let k=0;k<n;k++){ const t=k/n, t2=t*t, t3=t2*t, f=(a,b,c,d)=>.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3); o.push([f(p0[0],p1[0],p2[0],p3[0]),f(p0[1],p1[1],p2[1],p3[1])]); } } o.push(P[P.length-1]); return o; };
  const wob=(P,a)=>P.map((p,i)=>i===0||i===P.length-1?p:[p[0]+(rnd()-.5)*2*a,p[1]+(rnd()-.5)*2*a]);

  /* ---------- 2. rivière (source dans la montagne, embouchure dans le port) ---------- */
  const river=spline(wob([[97,22],[91,25],[84,26],[74,27],[66,30],[60,37],[57,46],[57,55],[60,63],[63,70],[66,78]],1.2),.4);
  for(const [x,y] of river) disc(x,y,1.8+.35*Math.sin(x*.7+y*.5),(a,b,i)=>{ if(SEA[i]) return; RIV[i]=1; FLO[i]=16; });

  /* ---------- 3. routes ---------- */
  const markReq=[];
  const road=(P,w,cls,dirt)=>{ const pts=spline(wob(P,.7),.4); let px=null,py=null;
    for(const [x,y] of pts){ const seen=new Set(); disc(x,y,w/2,(a,b,i)=>{ if(SEA[i]) return; if(RIV[i]){ BRG[i]=1; FLO[i]=18; } else FLO[i]=dirt?9:0; RD[i]=Math.max(RD[i],cls); seen.add(i); }); for(const i of seen) RDN[i]++;
      if(px!==null&&cls>=3&&!dirt){ const dx=x-px, dy=y-py; if(Math.abs(dy)<.25*Math.abs(dx)) markReq.push([Math.round(x-.5),Math.round(y-.5),1]); else if(Math.abs(dx)<.25*Math.abs(dy)) markReq.push([Math.round(x-.5),Math.round(y-.5),2]); } px=x; py=y; }
    return pts; };
  /* grandes artères : 3 de large ; secondaires/villages : 2 ; terre : 2 */
  const rPortCity=road([[73,71],[73,65],[77,60],[82,58]],3,3);
  const rCityW=road([[67,44],[57,45],[48,45],[40,44],[34,44]],3,3);
  const rCityE=road([[112,44],[116,50],[112,57],[109,60]],3,3);
  const rCityN=road([[82,31],[80,27],[79,20],[77,14]],3,3);
  const rCityNE=road([[108,31],[109,26],[107,21],[106,16]],3,2);
  const rSubV1=road([[34,40],[30,35],[26,31]],2,2);
  const rSubInd=road([[40,56],[38,60],[37,65]],2,2);
  const rIndPort=road([[44,70],[53,71],[62,71],[70,71]],3,3);
  const rBaseS=road([[110,73],[104,76],[96,76],[90,74]],2,2);
  const rCityFarm=road([[90,57],[93,63],[94,70]],2,2);
  const rV3=road([[113,45],[117,41],[119,37]],2,2);
  const rV3Mtn=road([[119,33],[116,27],[111,22]],2,2,true);
  const rV2Farm=road([[70,14],[60,16],[50,16],[40,16]],2,1,true);
  const rFarmV1=road([[34,18],[30,24],[26,28]],2,1,true);
  const rForest=road([[33,46],[24,46],[16,48],[12,50]],2,1,true);
  const rForest2=road([[26,31],[18,38],[14,44]],2,1,true);
  const rCoast=road([[90,74],[84,78],[76,76]],2,2);
  const rMtn=road([[106,16],[112,18],[103,20],[113,22],[104,24],[112,27],[106,29],[109,31]],2,2);
  const roadAll=[rPortCity,rCityW,rCityE,rCityN,rCityNE,rSubV1,rSubInd,rIndPort,rBaseS,rCityFarm,rV3,rV3Mtn,rV2Farm,rFarmV1,rForest,rForest2,rCoast,rMtn];
  /* rues de la ville (quadrillage) et du quartier pavillonnaire */
  const CITY={x0:64,y0:30,x1:115,y1:60}, VS=[65,81,97,113], HS=[31,45,59];
  const stRect=(x,y,w,h)=>{ for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++){ const k=I(i,j); if(!inb(i,j)||SEA[k]) continue; if(RIV[k]){ BRG[k]=1; FLO[k]=18; } else FLO[k]=0; RD[k]=Math.max(RD[k],2); RDN[k]++; } };
  for(let y=CITY.y0;y<CITY.y1;y++) for(let x=CITY.x0;x<CITY.x1;x++){ const k=I(x,y); if(SEA[k]||RIV[k]) continue; if(!RD[k]&&FLO[k]!==10){ FLO[k]=4; } BI[k]=0; ZONE[k]=1; }
  for(const y of HS) stRect(CITY.x0,y-1,CITY.x1-CITY.x0,3); for(const x of VS) stRect(x-1,CITY.y0,3,CITY.y1-CITY.y0);
  for(const y of HS) for(let x=CITY.x0;x<CITY.x1;x++){ const k=I(x,y); if(FLO[k]===0&&RDN[k]<=2&&x%12>1&&x%12<9&&!BRG[k]) FLO[k]=1; }
  for(const x of VS) for(let y=CITY.y0;y<CITY.y1;y++){ const k=I(x,y); if(FLO[k]===0&&RDN[k]<=2&&y%12>1&&y%12<9&&!BRG[k]) FLO[k]=2; }
  const SUB={x0:14,y0:33,x1:56,y1:58}, SVX=[16,24,33,43,53], SHY=[35,45,55];
  for(let y=SUB.y0;y<SUB.y1;y++) for(let x=SUB.x0;x<SUB.x1;x++){ const k=I(x,y); if(!SEA[k]&&!RIV[k]) ZONE[k]=2; }
  for(const y of SHY) for(let x=SUB.x0;x<SUB.x1;x++){ const k=I(x,y); if(!SEA[k]&&!RIV[k]&&!BRG[k]){ FLO[k]=0; RD[k]=Math.max(RD[k],2); RDN[k]++; } if(!SEA[I(x,y+1)]&&!RIV[I(x,y+1)]){ FLO[I(x,y+1)]=0; RD[I(x,y+1)]=Math.max(RD[I(x,y+1)],2); } }
  for(const x of SVX) for(let y=SUB.y0;y<SUB.y1;y++){ const k=I(x,y); if(!SEA[k]&&!RIV[k]){ FLO[k]=0; RD[k]=Math.max(RD[k],2); RDN[k]++; } if(!SEA[I(x+1,y)]&&!RIV[I(x+1,y)]){ FLO[I(x+1,y)]=0; RD[I(x+1,y)]=Math.max(RD[I(x+1,y)],2); } }
  /* marquages : seulement hors intersections */
  { const isec=dil(RDN.map(v=>v>1?1:0),2); for(const [x,y,t] of markReq){ const k=I(x,y); if(k>=0&&k<N&&FLO[k]===0&&!isec[k]&&!BRG[k]&&!RIV[k]) FLO[k]=t; } }
  const roadNear=dil(RD,1), roadNear2=dil(RD,3);

  /* ---------- 4. relief : montagne NE, collines NO, falaises de roche ---------- */
  const PEAK=[108,17], MT=new Float32Array(N);
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){ MT[I(x,y)]=4.8*gau(x,y,106,11,7.5,7)+3.7*gau(x,y,121,14,6,8)+3.0*gau(x,y,110,4,11,4)+3.4*gau(x,y,26,11,10,8)+1.5*gau(x,y,122,52,6,10)+1.0*gau(x,y,16,64,7,6)+1.3*gau(x,y,48,70,6,4); }
  const setBI=(x0,y0,x1,y1,b)=>{ for(let y=y0;y<y1;y++) for(let x=x0;x<x1;x++) if(inb(x,y)&&!SEA[I(x,y)]) BI[I(x,y)]=b; };
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){ const i=I(x,y); if(SEA[i]||ZONE[i]===1) continue; const m=MT[i];
    if(m>3.1){ BI[i]=2; if(!RD[i]&&!RIV[i]) FLO[i]=12; } else if(m>1.15){ BI[i]=4; if(!RD[i]&&!RIV[i]&&FLO[i]!==10) FLO[i]=14; } }
  /* forêts denses (taches gaussiennes) */
  const FOR=(x,y)=>Math.max(1.0*gau(x,y,22,47,13,12),.9*gau(x,y,90,9,10,6),.75*gau(x,y,122,70,6,8),.55*gau(x,y,16,22,7,7));
  /* ---------- 5. outils bâtiments ---------- */
  const OPEN=(x,y)=>inb(x,y)&&!SEA[I(x,y)]&&!RIV[I(x,y)]&&!RD[I(x,y)]&&!occ[I(x,y)];
  const free=(x,y,w,h,m)=>{ m=m==null?1:m; for(let j=y-m;j<y+h+m;j++) for(let i=x-m;i<x+w+m;i++){ if(i<3||j<3||i>W-4||j>H-4) return false; const k=I(i,j), ins=i>=x&&i<x+w&&j>=y&&j<y+h; if(SEA[k]||RIV[k]||occ[k]||OBJ[k]||BRG[k]){ if(globalThis.DBGR) DBGR(i,j,SEA[k],RIV[k],occ[k],OBJ[k],BRG[k]); return false; } if(ins&&(RD[k]||FLO[k]===10)){ if(globalThis.DBGR) DBGR(i,j,'RD',RD[k],FLO[k]); return false; } } return true; };
  const WALLS={brick:'#',conc:'=',plaster:'%'};
  const PAL={ cottage:['#e8dcc2','#dccba6','#cfd9cd','#ecd5c4','#e2dfd6','#c3d0dc','#ead9a2'], house:['#efe6d2','#e0cfae','#d4dccf','#efdccb','#e6e1d6','#c8d4df','#e6d6a8'], rural:['#c9b08a','#b89a74','#d6c4a0','#a98a66'], barn:['#9c3a2e','#8a3228','#7a4a2e'], ind:['#aab0b6','#9aa3aa','#b9bcb4','#8d959c'], mil:['#7d8570','#8a8f78','#9a9a8c','#6f7765'], port:['#6f8aa0','#8aa0b0','#a9b4bd'], city:['#c9c4b8','#d3c7b0','#b9bec4','#cdb9a8','#d9d3c5'], stone:['#bfb7a8','#aaa392'] };
  const ROOFS=['tile','tile','tile2','slate'];
  /* bâtiment : murs, intérieur, portes dirigées vers la route, étage (mezzanine + escalier) pour o.tall */
  const bld=(x,y,w,h,o)=>{ o=o||{}; const wall=o.wall||'%', tall=!!o.tall; let door=o.door||'s'; if(tall&&door==='n') door='s';
    for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++){ const k=I(i,j); occ[k]=1; OBJ[k]=wall; FLO[k]=13; }
    for(let j=y+1;j<y+h-1;j++) for(let i=x+1;i<x+w-1;i++){ const k=I(i,j); OBJ[k]=':'; FLO[k]=6; }
    const dc=(side,off)=>{ const l=(side==='n'||side==='s')?w:h, a=Math.max(1,Math.min(l-2,off==null?(l>>1)+R_(-1,1):off)); if(side==='n') OBJ[I(x+a,y)]=':'; else if(side==='s') OBJ[I(x+a,y+h-1)]=':'; else if(side==='w') OBJ[I(x,y+a)]=':'; else OBJ[I(x+w-1,y+a)]=':'; if(o.wide&&l>=8){ const a2=Math.min(l-2,a+1); if(side==='n') OBJ[I(x+a2,y)]=':'; else if(side==='s') OBJ[I(x+a2,y+h-1)]=':'; else if(side==='w') OBJ[I(x,y+a2)]=':'; else OBJ[I(x+w-1,y+a2)]=':'; } };
    dc(door); const opp={n:'s',s:'n',e:'w',w:'e'}[door]; if(w>=7||h>=7||o.back){ if(!(tall&&opp==='n')) dc(opp); }
    if(!tall&&(w>=9)&&!o.open){ const px=x+(w>>1)-1+(rnd()<.5?0:1); for(let j=y+1;j<y+h-1;j++){ const k=I(px,j); if(OBJ[k]===':') OBJ[k]=wall; } const gap=y+1+R_(0,h-3); OBJ[I(px,gap)]=':'; OBJ[I(px,Math.min(y+h-2,gap+1))]=':'; }
    if(tall){ for(let i=1;i<w-1;i++) OBJ[I(x+i,y)]=wall; for(let j=1;j<=2;j++){ OBJ[I(x,y+j)]=wall; OBJ[I(x+w-1,y+j)]=wall; }
      for(const wc of [2,w-4]) if(wc>0&&wc<w-1){ OBJ[I(x+wc,y)]=''; FLO[I(x+wc,y)]=4; }
      for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++) TALL[I(i,j)]=1; tallList.push({x,y,w,h}); chestAbs.push([x+w/2+.5,y+1.5,'power']); }
    const n=w*h; const nc=o.chests==null?(n>=40?2:1):o.chests; for(let c=0;c<nc;c++) if(rnd()<(o.cp==null?.8:o.cp)) chestAbs.push([x+R_(1,w-2)+.5,y+R_(1,h-2)+.5,rnd()<.55?'loot':(rnd()<.55?'heal':'power')]);
    if(o.crate&&w>=7) { const k=I(x+(w>>1),y+h-3); if(OBJ[k]===':') OBJ[k]='k'; }
    const up=o.up==null?1:o.up; for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++){ UPS[I(i,j)]=up; HCOL[I(i,j)]=o.col||null; HKIND[I(i,j)]=o.kind||null; if(o.bi!=null) BI[I(i,j)]=o.bi; }
    houses.push({x,y,w,h,tall,b:o.bi!=null?o.bi:BI[I(x+(w>>1),y+(h>>1))],kind:o.kind||'house',roof:o.roof||'tile',col:o.col||null,up});
    pads.push([x-1,y-1,w+2,h+2]); return true; };
  /* sorte de lot : maison dont le côté « porte » regarde la route la plus proche (dx,dy = direction vers la route) */
  const doorSide=(dx,dy)=>Math.abs(dx)>Math.abs(dy)?(dx>0?'e':'w'):(dy>0?'s':'n');
  const nearestRoad=(cx,cy)=>{ let b=null,bd=99; for(let r=1;r<=9&&!b;r++) for(let j=-r;j<=r;j++) for(let i=-r;i<=r;i++){ if(Math.max(Math.abs(i),Math.abs(j))!==r) continue; const x=cx+i,y=cy+j; if(x<1||y<1||x>=W-1||y>=H-1) continue; const k=I(x,y); if(RD[k]&&!BRG[k]){ const d=Math.hypot(i,j); if(d<bd){ bd=d; b=[i,j]; } } } return b||[0,1]; };
  const house=(cx,cy,kind,bi,extra)=>{ const chain={villa:['villa','house2','house','cottage'],house2:['house2','house','cottage'],house:['house','cottage'],cottage:['cottage'],farm:['farm','cottage'],shop:['shop','cottage'],row:['row','house','cottage'],apart:['apart','house'],bung:['bung','cottage'],barn:['barn'],cabin:['cabin']}[kind]||[kind]; for(const k of chain){ if(house1(cx,cy,k,bi,extra)) return true; } return false; };
  const house1=(cx,cy,kind,bi,extra)=>{ const K={ cottage:{w:[4,5],h:[4,4],up:.55,roof:['tile','tile2'],wall:['%','%','#'],pal:'cottage'}, house:{w:[5,6],h:[4,5],up:.95,roof:ROOFS,wall:['%','#','%'],pal:'house'}, house2:{w:[6,7],h:[5,6],up:1.0,roof:['tile','tile2','slate'],wall:['%','#'],pal:'house',tall:true}, villa:{w:[8,9],h:[6,7],up:1.25,roof:['tile','slate'],wall:['%','='],pal:'house',tall:true}, farm:{w:[5,6],h:[4,5],up:.8,roof:['tile2','tile'],wall:['%','#'],pal:'rural'}, barn:{w:[8,10],h:[6,7],up:1.6,roof:['metal','tile2'],wall:['='],pal:'barn'}, cabin:{w:[4,5],h:[4,4],up:.55,roof:['tile2','slate'],wall:['#'],pal:'rural'}, shop:{w:[6,8],h:[5,5],up:1.35,roof:['flat'],wall:['%','='],pal:'house'}, row:{w:[9,11],h:[5,5],up:1.5,roof:['tile','slate'],wall:['#'],pal:'house'}, apart:{w:[6,7],h:[6,7],up:2.2,roof:['flat'],wall:['#','='],pal:'house'}, bung:{w:[6,7],h:[4,4],up:.5,roof:['tile','tile2'],wall:['%'],pal:'cottage'} }[kind];
    const w=R_(K.w[0],K.w[1]), h=R_(K.h[0],K.h[1]), x=Math.round(cx-w/2), y=Math.round(cy-h/2); if(!free(x,y,w,h,(extra&&extra.m!=null)?extra.m:(['villa','farm','barn','house2'].includes(kind)?1:0))){ if(globalThis.DBGF) DBGF(kind,x,y,w,h); return false; }
    const rd=nearestRoad(Math.round(cx),Math.round(cy)); const o={wall:K.wall[R_(0,K.wall.length-1)],tall:!!K.tall,door:doorSide(rd[0],rd[1]),up:K.up+(rnd()-.5)*.2,roof:pick(K.roof),col:pick(PAL[K.pal]),kind,bi:bi==null?3:bi,cp:kind==='cottage'?.5:.8,chests:kind==='cottage'?1:undefined};
    if(extra) Object.assign(o,extra); return bld(x,y,w,h,o); };
  /* lots le long d'un tracé : maisons des deux côtés */
  const lineLots=(pts,sp,setback,mix,bi,skip0)=>{ let acc=0,lx=pts[0][0],ly=pts[0][1],n=0; for(let q=1;q<pts.length;q++){ const [x,y]=pts[q]; acc+=Math.hypot(x-lx,y-ly); lx=x; ly=y; if(acc<sp) continue; acc=0; n++; if(skip0&&n<=skip0) continue;
      const a=pts[Math.max(0,q-3)], b=pts[Math.min(pts.length-1,q+3)], tx=b[0]-a[0], ty=b[1]-a[1], tl=Math.hypot(tx,ty)||1, nx=-ty/tl, ny=tx/tl;
      for(const sd of [-1,1]){ const kind=pick(mix), off=setback+(kind==='cottage'?2:kind==='villa'?4:kind==='barn'?4.5:3); for(const d of [0,1,-1,2,3]){ if(house(x+nx*sd*(off+d)+(rnd()-.5),y+ny*sd*(off+d)+(rnd()-.5),kind,bi)) break; } } } };
  /* ---------- 6. VILLE ---------- */
  const blocks=[]; for(let a=0;a<VS.length-1;a++) for(let b=0;b<HS.length-1;b++) blocks.push({x0:VS[a]+3,x1:VS[a+1]-2,y0:HS[b]+3,y1:HS[b+1]-2,a,b});
  const park=(b)=>{ for(let j=b.y0-1;j<b.y1+1;j++) for(let i=b.x0-1;i<b.x1+1;i++){ const k=I(i,j); if(!RD[k]&&!RIV[k]&&!SEA[k]){ FLO[k]=13; occ[k]=1; } } poi.push(['park',(b.x0+b.x1)/2,(b.y0+b.y1)/2]); };
  const cityBlock=(b,kind)=>{ const bw=b.x1-b.x0, bh=b.y1-b.y0;
    if(kind==='plaza'){ for(let j=b.y0-1;j<b.y1+1;j++) for(let i=b.x0-1;i<b.x1+1;i++){ const k=I(i,j); if(!RD[k]&&!RIV[k]){ FLO[k]=4; occ[k]=1; } } const mx=Math.floor((b.x0+b.x1)/2), my=Math.floor((b.y0+b.y1)/2); OBJ[I(mx,my)]='u'; poi.push(['plaza',mx+.5,my+.5]);
      for(const [dx,dy] of [[-2,-2],[2,-2],[-2,2],[2,2]]) if(OBJ[I(mx+dx,my+dy)]==='') OBJ[I(mx+dx,my+dy)]='t'; return; }
    if(kind==='park'){ park(b); const mx=Math.floor((b.x0+b.x1)/2), my=Math.floor((b.y0+b.y1)/2); for(let t=0;t<7;t++){ const x=R_(b.x0+1,b.x1-2), y=R_(b.y0+1,b.y1-2); if(Math.abs(x-mx)+Math.abs(y-my)>2&&OBJ[I(x,y)]==='') OBJ[I(x,y)]='t'; } for(let j=b.y0;j<b.y1;j++) for(let i=b.x0;i<b.x1;i++){ if((i===mx||j===my)&&OBJ[I(i,j)]==='') FLO[I(i,j)]=4; } return; }
    if(kind==='parking'){ for(let j=b.y0-1;j<b.y1+1;j++) for(let i=b.x0-1;i<b.x1+1;i++){ const k=I(i,j); if(!RD[k]&&!RIV[k]){ FLO[k]=0; occ[k]=1; } } for(let j=b.y0+1;j<b.y1-1;j+=3) for(let i=b.x0+1;i<b.x1-1;i+=2) if(rnd()<.72&&OBJ[I(i,j)]===''){ OBJ[I(i,j)]='m'; } poi.push(['parking',(b.x0+b.x1)/2,(b.y0+b.y1)/2]); return; }
    const up=()=>pick([1.75,2.1,2.5,3.0,3.5]);
    const w=Math.min(bw,R_(Math.max(5,bw-1),bw)), h=Math.min(bh,R_(Math.max(5,bh-1),bh)), x=b.x0+((bw-w)>>1), y=b.y0+((bh-h)>>1), tw=kind==='tower';
    if(free(x,y,w,h,0)) bld(x,y,w,h,{wall:pick(['#','=','%']),tall:tw||(w>=6&&h>=5&&rnd()<.5),door:b.b===0?'s':'n',up:tw?5.2:up(),roof:'flat',col:pick(PAL.city),kind:kind==='shop'?'shop':'apart',bi:0,back:true}); };
  { const order=blocks.slice(); const sp=(a,b)=>order.find(q=>q.a===a&&q.b===b);
    cityBlock(sp(1,0),'plaza'); cityBlock(sp(2,1),'park');
    for(const b of order) if(![sp(1,0),sp(2,1)].includes(b)){ if(b.x1-b.x0>=11){ const mid=(b.x0+b.x1)>>1; cityBlock({...b,x1:mid-1},b.a===0&&b.b===1?'tower':rnd()<.35?'shop':'apart'); cityBlock({...b,x0:mid+1},rnd()<.4?'shop':'apart'); } else cityBlock(b,rnd()<.35?'shop':'apart'); } }
  { const seg2=(x0,y0,x1,y1)=>{ const n=Math.max(1,Math.round(Math.hypot(x1-x0,y1-y0))), o=[]; for(let i=0;i<=n;i++) o.push([x0+(x1-x0)*i/n,y0+(y1-y0)*i/n]); return o; };
    for(const x of VS) lineLots(seg2(x+.5,CITY.y0,x+.5,CITY.y1),8.2,.5,['shop','apart','shop','row'],0,0);
    for(const y of HS) lineLots(seg2(CITY.x0,y+.5,CITY.x1,y+.5),8.2,.5,['shop','apart','row','shop'],0,0); }
  /* ---------- 7. QUARTIER PAVILLONNAIRE : lots alignés, 2 rangées par îlot ---------- */
  { const xsB=[SUB.x0+1,...SVX.map(v=>v+2)].map((v,i,arr)=>[v,(i<SVX.length?(i===0?SVX[0]-1:SVX[i])-1+ (i===0?0:0):SUB.x1-1)]);
    const cols=[]; for(let a=-1;a<SVX.length;a++){ const xa=a<0?SUB.x0+1:SVX[a]+2, xb=a<SVX.length-1?SVX[a+1]-1:SUB.x1-1; if(xb-xa>=5) cols.push([xa,xb]); }
    const bands=[]; for(let b=-1;b<SHY.length;b++){ const ya=b<0?SUB.y0+1:SHY[b]+2, yb=b<SHY.length-1?SHY[b+1]-1:SUB.y1-2; if(yb-ya>=4) bands.push([ya,yb]); }
    const MIXS=['cottage','bung','house','cottage','house','row','cottage','house'];
    for(const [xa,xb] of cols) for(const [ya,yb] of bands){ const dep=yb-ya+1; let big=false;
      if(dep>=7&&xb-xa>=7&&rnd()<.22){ big=house((xa+xb)/2+.5,(ya+yb)/2+.5,rnd()<.4?'villa':'house2',3,{m:1,cp:1}); }
      if(big) continue;
      const rows=dep>=8?[ya+2,yb-1.5]:[(ya+yb)/2+.5];
      for(const cy of rows) for(let cx=xa+2.5;cx<xb-1;cx+=5){ house(cx+(rnd()-.5)*.8,cy,pick(MIXS),3,{m:0}); } } }
  /* jardins : herbe + arbres de jardin */
  for(let y=SUB.y0;y<SUB.y1;y++) for(let x=SUB.x0;x<SUB.x1;x++){ const k=I(x,y); if(!OBJ[k]&&!RD[k]&&!RIV[k]&&!SEA[k]){ FLO[k]=13; if(rnd()<.03&&!roadNear[k]&&!occ[k]) OBJ[k]='t'; } }
  poi.push(['suburb',43,45]);
  /* ---------- 8. VILLAGES ---------- */
  const village=(name,cx,cy,dir,len,mix)=>{ const main=dir==='h'?[[cx-len,cy+R_(-2,2)],[cx-len/2,cy+R_(-1,1)],[cx,cy],[cx+len/2,cy+R_(-1,1)],[cx+len,cy+R_(-2,2)]]:[[cx+R_(-2,2),cy-len],[cx+R_(-1,1),cy-len/2],[cx,cy],[cx+R_(-1,1),cy+len/2],[cx+R_(-2,2),cy+len]];
    const side=dir==='h'?[[cx,cy-len*.45],[cx+1,cy-len*.2],[cx,cy],[cx-1,cy+len*.25],[cx,cy+len*.5]]:[[cx-len*.45,cy],[cx-len*.2,cy+1],[cx,cy],[cx+len*.25,cy-1],[cx+len*.5,cy]];
    const r1=road(main,2,2), r2=road(side,2,2);
    for(let j=-3;j<=3;j++) for(let i=-3;i<=3;i++){ const k=I(cx+i,cy+j); if(!SEA[k]&&!RIV[k]){ FLO[k]=4; occ[k]=1; RD[k]=0; } } OBJ[I(cx,cy)]='u'; for(const [dx,dy] of [[-2,-2],[2,2]]) OBJ[I(cx+dx,cy+dy)]='t'; poi.push([name,cx,cy]);
    lineLots(r1,5.0,2.5,mix,3,1); lineLots(r2,5.0,2.5,mix,3,1); let n=0; for(let t=0;t<900&&n<(len>12?26:22);t++){ const a=rnd()*6.283, r=4+rnd()*(len+5), x=cx+Math.cos(a)*r*(dir==='h'?1:.55), y=cy+Math.sin(a)*r*(dir==='h'?.55:1); const rd=nearestRoad(Math.round(x),Math.round(y)); if(Math.hypot(rd[0],rd[1])>7) continue; if(house(x,y,pick(mix),3)) n++; } };
  village('v1',24,30,'h',15,['cottage','cottage','bung','house','row','shop']);
  village('v2',77,14,'h',18,['cottage','house','bung','house2','row','shop','cottage']);
  village('v3',119,37,'v',14,['cottage','bung','house','cottage','row']);
  village('v4',47,24,'v',11,['cottage','house','bung','cottage','shop']);
  village('v5',22,70,'h',9,['cottage','bung','house','cottage']);
  village('v6',118,57,'v',8,['cottage','bung','cottage','house']);
  /* église du village nord */
  house(70,10,'house2',3,{wall:'=',roof:'slate',col:'#cdbfa8',kind:'church'});
  /* ---------- 9. FERMES ---------- */
  const farm=(x0,y0,x1,y1,roadPts)=>{ for(let j=y0;j<y1;j+=9) for(let i=x0;i<x1;i+=13){ const w=R_(9,12), h=R_(6,8); let ok=true; for(let b=j-1;b<j+h+1&&ok;b++) for(let a=i-1;a<i+w+1;a++){ const k=I(a,b); if(!inb(a,b)||SEA[k]||RIV[k]||RD[k]||OBJ[k]||CD[k]<.1||BI[k]===0||BI[k]===4||BI[k]===2){ ok=false; break; } } if(!ok) continue;
        for(let b=j;b<j+h;b++) for(let a=i;a<i+w;a++){ FLO[I(a,b)]=(a===i||b===j||a===i+w-1||b===j+h-1)?9:17; occ[I(a,b)]=1; } } };
  farm(34,8,60,24); farm(84,64,98,78);
  const farmstead=(cx,cy,toward)=>{ for(const [ox,oy] of [[0,0],[3,3],[-3,3],[4,-3],[-4,-3],[6,5],[-6,5]]){ const before=houses.length; const a=house(cx+ox,cy+oy,'farm',3,{kind:'farm',col:pick(PAL.rural)}); if(!a) continue; for(const [bx,by] of [[toward||9,2],[toward||9,-6],[0,-7],[0,7]]){ if(house(cx+ox+bx,cy+oy+by,'barn',3,{kind:'barn',roof:'metal'})) break; } for(const [dx,dy] of [[-1,5],[3,6]]){ const k=I(cx+ox+dx,cy+oy+dy); if(OPEN(cx+ox+dx,cy+oy+dy)&&!OBJ[k]) OBJ[k]='k'; } poi.push(['farm',cx+ox,cy+oy]); return true; } return false; };
  for(const [cx,cy,t] of [[62,18,-9],[42,13,9],[92,70,-9],[94,76,9]]) farmstead(cx,cy,t);
  /* ---------- 10. ZONE INDUSTRIELLE ---------- */
  const yardFill=(x0,y0,w,h,fl,bi)=>{ for(let j=y0;j<y0+h;j++) for(let i=x0;i<x0+w;i++){ const k=I(i,j); if(SEA[k]||RIV[k]||BRG[k]) continue; if(!RD[k]||fl!==0) { if(!RD[k]) FLO[k]=fl; } BI[k]=bi; ZONE[k]=3; } };
  const fence=(x0,y0,w,h,gates)=>{ const sets=(x,y)=>{ const k=I(x,y); if(!inb(x,y)||SEA[k]||RIV[k]||RD[k]) return; if(OBJ[k]===''){ OBJ[k]='='; occ[k]=1; } }; for(let i=0;i<w;i++){ sets(x0+i,y0); sets(x0+i,y0+h-1); } for(let j=0;j<h;j++){ sets(x0,y0+j); sets(x0+w-1,y0+j); }
    for(const g of gates||[]){ for(let k=-1;k<=1;k++){ const x=g.s==='n'||g.s==='s'?g.o+k:(g.s==='w'?0:w-1), y=g.s==='w'||g.s==='e'?g.o+k:(g.s==='n'?0:h-1); const kk=I(x0+x,y0+y); if(inb(x0+x,y0+y)&&OBJ[kk]==='='){ OBJ[kk]=''; occ[kk]=0; } } } };
  { const x0=25,y0=58,w=26,h=18; yardFill(x0,y0,w,h,19,1); fence(x0,y0,w,h,[{s:'n',o:12},{s:'e',o:12},{s:'s',o:12}]);
    for(const [dx,dy,bw,bh] of [[2,3,11,7],[15,3,9,7],[2,12,14,5],[17,12,8,3]]) bld(x0+dx,y0+dy,bw,bh,{wall:'=',door:dy>10?'n':'s',up:1.4,roof:'metal',col:pick(PAL.ind),kind:'warehouse',bi:1,wide:true,crate:true,chests:3,cp:.9,tall:false,open:false});
    for(const [cx,cy] of [[18,15],[20,15],[22,15],[19,16],[21,16],[24,16]]) { const k=I(x0+cx,y0+cy); if(!OBJ[k]&&!RD[k]){ OBJ[k]='m'; occ[k]=1; } }
    for(const [cx,cy] of [[25,14],[25,13],[14,10]]){ const k=I(x0+cx,y0+cy); if(!OBJ[k]&&!RD[k]){ OBJ[k]='k'; occ[k]=1; } } chestAbs.push([x0+17.5,y0+11.5,'power'],[x0+10.5,y0+11.5,'loot']); poi.push(['industrial',x0+13,y0+9]); }
  /* ---------- 11. PORT ---------- */
  { const x0=52,y0=63,w=32,h=13; for(let j=y0;j<y0+h;j++) for(let i=x0;i<x0+w;i++){ const k=I(i,j); if(SEA[k]||RIV[k]||BRG[k]||RD[k]) continue; FLO[k]=19; BI[k]=1; ZONE[k]=4; }
    for(const [bx,by,bw,bh,dr] of [[54,64,10,6,'e'],[74,64,10,6,'w']]) bld(bx,by,bw,bh,{wall:'=',door:dr,up:1.5,roof:'metal',col:pick(PAL.port),kind:'warehouse',bi:1,wide:true,chests:2,cp:.9,crate:true});
    for(let r=0;r<3;r++) for(let c=0;c<4;c++){ const x=66+c*2+(c>1?1:0), y=70+r*2; const k=I(x,y); if(rnd()<.8&&!OBJ[k]&&!RD[k]&&!RIV[k]&&!SEA[k]&&FLO[k]===19){ OBJ[k]='m'; occ[k]=1; } }
    /* jetées de planches dans la baie */
    for(const px of [58,76,80]){ for(let j=0;j<9;j++) for(let i=0;i<3;i++){ const x=px+i, y=y0+h-2+j, k=I(x,y); if(!inb(x,y)||RIV[k]) continue; if(SEA[k]&&j>6) continue; if(SEA[k]||FLO[k]===10||FLO[k]===19){ SEA[k]=0; if(OBJ[k]==='=') OBJ[k]=''; FLO[k]=18; BRG[k]=1; BI[k]=1; } } const ex=px+1, ey=y0+h+5; if(inb(ex,ey)&&!SEA[I(ex,ey)]&&!OBJ[I(ex,ey)]) OBJ[I(ex,ey)]='k'; }
    const CRC=[]; for(const cy of [73,72,74,71,70]) for(let cx=55;cx<=82;cx+=1){ if(CRC.length>=3) break; if(CRC.some(c=>Math.abs(c[0]-cx)<9)) continue; if([[cx-1,cy-1],[cx+1,cy-1],[cx-1,cy+1],[cx+1,cy+1],[cx,cy]].every(([a,b])=>{ const k=I(a,b); return inb(a,b)&&!SEA[k]&&!RIV[k]&&!OBJ[k]&&!RD[k]&&!BRG[k]&&FLO[k]===19; })) CRC.push([cx,cy]); } for(const [cx,cy] of CRC){ const L=[[cx-1,cy-1],[cx+1,cy-1],[cx-1,cy+1],[cx+1,cy+1]]; if(L.every(([a,b])=>{ const k=I(a,b); return inb(a,b)&&!SEA[k]&&!RIV[k]&&!OBJ[k]&&!RD[k]&&!BRG[k]; })){ for(const [a,b] of L){ OBJ[I(a,b)]='='; occ[I(a,b)]=1; } cranes.push([cx+.5,cy+.5]); } }
    chestAbs.push([60.5,71.5,'power'],[79.5,68.5,'loot'],[70.5,67.5,'loot']); poi.push(['port',68,69]); }
  /* ---------- 12. BASE MILITAIRE ---------- */
  let BASER=null;
  { const w=24,h=14, y0=60; let X0=98; for(let t=0;t<14;t++){ let ok=true; for(let j=y0;j<y0+h&&ok;j++) for(let i=X0;i<X0+w;i++){ const k=I(i,j); if(SEA[k]||CD[k]<.06||RIV[k]){ ok=false; break; } } if(ok) break; X0-=1; }
    BASER=[X0,y0,w,h];
    yardFill(X0,y0,w,h,19,1); fence(X0,y0,w,h,[{s:'n',o:10},{s:'n',o:20},{s:'s',o:10},{s:'w',o:6}]);
    bld(X0+2,y0+2,11,5,{wall:'=',door:'s',up:1.8,roof:'metal',col:pick(PAL.mil),kind:'hangar',bi:1,wide:true,chests:3,cp:.95,crate:true,back:true});
    bld(X0+14,y0+2,7,5,{wall:'=',door:'s',up:1.5,roof:'metal',col:pick(PAL.mil),kind:'hangar',bi:1,wide:true,chests:2,cp:.9,crate:true,back:true});
    bld(X0+2,y0+9,8,4,{wall:'=',door:'n',up:.9,roof:'metal',col:pick(PAL.mil),kind:'barracks',bi:1,chests:2,cp:.9});
    bld(X0+11,y0+9,6,4,{wall:'=',door:'n',up:1.0,roof:'flat',col:'#7a7f70',kind:'bunker',bi:1,chests:2,cp:1});
    bld(X0+19,y0+9,3,3,{wall:'=',door:'n',up:2.6,roof:'flat',col:'#6f7566',kind:'tower',bi:1,chests:1,cp:1});
    for(let i=0;i<6;i++){ const k=I(X0+13+i,y0+7); if(!OBJ[k]&&!RD[k]){ OBJ[k]='m'; VEH[k]=1; occ[k]=1; } }
    for(const [dx,dy] of [[1,1],[w-2,1],[1,h-2],[w-2,h-2],[w-2,7],[1,7]]){ const k=I(X0+dx,y0+dy); if(!OBJ[k]&&!RD[k]){ OBJ[k]='k'; occ[k]=1; } } chestAbs.push([X0+16.5,y0+8,'power'],[X0+11.5,y0+8,'loot']); poi.push(['base',X0+w/2,y0+h/2]); }
  /* ---------- 13. FORT DE MONTAGNE ---------- */
  let FORTR=null;
  { const fy=9, fw=15, fh=11; let fx=101; for(let t=0;t<14;t++){ let ok=true; for(let j=fy-1;j<fy+fh+1&&ok;j++) for(let i=fx-1;i<fx+fw+1;i++){ const k=I(i,j); if(SEA[k]||CD[k]<.025||RIV[k]){ ok=false; break; } } if(ok) break; fx-=1; } FORTR=[fx,fy,fw,fh]; yardFill(fx,fy,fw,fh,14,4); for(let j=fy;j<fy+fh;j++) for(let i=fx;i<fx+fw;i++){ const k=I(i,j); if(j===fy||j===fy+fh-1||i===fx||i===fx+fw-1){ OBJ[k]='='; occ[k]=1; } else { OBJ[k]=''; FLO[k]=4; occ[k]=1; } }
    for(const [x,y] of [[fx+6,fy],[fx+7,fy],[fx+6,fy+fh-1],[fx+7,fy+fh-1],[fx,fy+4],[fx,fy+5],[fx+fw-1,fy+4],[fx+fw-1,fy+5]]){ const k=I(x,y); OBJ[k]=''; occ[k]=1; FLO[k]=4; }
    for(const [a,b] of [[0,0],[fw-3,0],[0,fh-3],[fw-3,fh-3]]) for(let j=0;j<3;j++) for(let i=0;i<3;i++){ OBJ[I(fx+a+i,fy+b+j)]='='; } pads.push([fx-2,fy-2,fw+4,fh+4]);
    bld(fx+5,fy+3,5,5,{wall:'#',door:'s',up:1.2,roof:'slate',col:'#bfb7a8',kind:'keep',bi:4,chests:2,cp:1}); chestAbs.push([fx+3.5,fy+5.5,'power'],[fx+12,fy+5.5,'loot'],[fx+7.5,fy+8.5,'power']); poi.push(['fort',fx+fw/2,fy+fh/2]); }
  /* cabanes dans la forêt */
  for(let t=0;t<40;t++){ const x=R_(10,30), y=R_(38,60); if(FOR(x,y)>.6&&!roadNear2[I(x,y)]) { const b=houses.length; house(x,y,'cabin',3,{kind:'cabin',roof:'tile2',col:pick(PAL.rural),cp:.9}); if(houses.length>b){ poi.push(['cabin',x,y]); if(houses.filter(h=>h.kind==='cabin').length>=3) break; } } }
  for(const hs of houses) if(hs.kind==='cabin'){ const dx=(hs.x+hs.w/2),dy=(hs.y+hs.h/2); disc(dx,hs.y+hs.h+2.5,1.2,(a,b,i)=>{ if(!RD[i]&&!occ[i]&&!OBJ[i]&&!RIV[i]) FLO[i]=9; }); }
  /* ---------- 14. ÉLÉMENTS NATURELS PLACÉS PAR RÈGLES ---------- */
  const OKP=(x,y)=>{ const k=I(x,y); return inb(x,y)&&!SEA[k]&&!RIV[k]&&!RD[k]&&!occ[k]&&!OBJ[k]&&!BRG[k]&&FLO[k]!==18&&FLO[k]!==6&&FLO[k]!==16; };
  const bldNear=dil(occ,1);
  /* bordure de route : arbres d'alignement le long des avenues de la ville et des routes de campagne */
  for(let y=CITY.y0;y<CITY.y1;y++) for(let x=CITY.x0;x<CITY.x1;x++){ if(!OKP(x,y)||bldNear[I(x,y)]) continue; if(FLO[I(x,y)]===4&&roadNear[I(x,y)]&&(x*7+y*13)%11===0) OBJ[I(x,y)]='t'; }
  /* forêts, bois et sous-bois */
  for(let y=2;y<H-2;y++) for(let x=2;x<W-2;x++){ const k=I(x,y); if(!OKP(x,y)||bldNear[k]||roadNear[k]||ZONE[k]) continue; const f=FOR(x,y), bi=BI[k], c=CD[k];
    if(FLO[k]===10){ if(c>.02&&rnd()<.022) OBJ[k]='t'; continue; }                 // palmiers de plage
    if(bi===2){ if(rnd()<.05) OBJ[k]='n'; continue; }
    if(bi===4){ if(rnd()<.018) OBJ[k]='n'; continue; }
    const base=.014+f*.40; const r=rnd();
    if(r<base){ OBJ[k]=(f>.55&&rnd()<.35)?'n':'t'; if(f>.45&&FLO[k]===13) FLO[k]=5; } }
  for(let y=2;y<H-2;y++) for(let x=2;x<W-2;x++){ const k=I(x,y); if(FOR(x,y)>.5&&FLO[k]===13&&!RD[k]&&!occ[k]&&!OBJ[k]) FLO[k]=5; }
  /* rochers : montagne (regroupés), falaises (bande de contour), crique rocheuse, bord de rivière */
  const ROCK=(x,y)=>{ if(OKP(x,y)&&!bldNear[I(x,y)]&&!roadNear[I(x,y)]) OBJ[I(x,y)]='o'; };
  for(let y=2;y<H-2;y++) for(let x=2;x<W-2;x++){ const k=I(x,y), m=MT[k]; if(SEA[k]||ZONE[k]===1||ZONE[k]>=3) continue;
    const band=Math.abs(m-1.9)<.22||Math.abs(m-2.9)<.2||Math.abs(m-3.7)<.18; const n1=nz(x,y,.31,5), n2=nz(x,y,.77,6);
    if(m>1.1&&band&&n1>.55) ROCK(x,y); else if(m>1.1&&n2>1.0&&rnd()<.6) ROCK(x,y); else if(m<=1.1&&m>.5&&n2>1.25&&rnd()<.45) ROCK(x,y); }
  /* rochers côtiers : petits amas sur quelques caps */
  for(let t=0;t<9;t++){ let cx,cy,n=0; do{ cx=R_(6,W-7); cy=R_(6,H-7); n++; }while(n<400&&!(land(cx,cy)&&CD[I(cx,cy)]>.02&&CD[I(cx,cy)]<.07&&!ZONE[I(cx,cy)])); if(n>=400) continue; for(let j=-2;j<=2;j++) for(let i=-2;i<=2;i++) if(Math.hypot(i,j)<=2.2&&rnd()<.55) ROCK(cx+i,cy+j); }
  /* bords de rivière : galets et quelques rochers */
  for(let y=2;y<H-2;y++) for(let x=2;x<W-2;x++){ const k=I(x,y); if(RIV[k]||!OKP(x,y)||ZONE[k]||bldNear[k]||roadNear[k]) continue; let nr=false; for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) if(RIV[I(x+a,y+b)]) nr=true; if(nr&&rnd()<.06) ROCK(x,y); }
  /* statues : uniquement plazas et places de village (déjà posées) ; arbres épars dans les villages */
  for(let y=2;y<H-2;y++) for(let x=2;x<W-2;x++){ const k=I(x,y); if(!OKP(x,y)||ZONE[k]===1||ZONE[k]===2) continue; if(bldNear[k]||roadNear[k]) continue; if(BI[k]===3&&FLO[k]===13&&rnd()<.006) OBJ[k]='t'; }
  /* voitures : le long des rues (en bordure), places de village */
  { let cars=0; for(let t=0;t<900&&cars<26;t++){ const x=R_(CITY.x0+1,CITY.x1-2), y=R_(CITY.y0+1,CITY.y1-2), k=I(x,y); if(!RD[k]||RDN[k]>1||BRG[k]||OBJ[k]) continue; const edge=!RD[I(x+1,y)]||!RD[I(x-1,y)]||!RD[I(x,y+1)]||!RD[I(x,y-1)]; if(!edge) continue; OBJ[k]='m'; cars++; } }
  /* ---------- 15. SPAWNS ET BUTINS HORS BÂTIMENTS ---------- */
  for(const [n,x,y] of poi){ if(['village','v1','v2','v3','v4','v5','v6'].includes(n)){ chestAbs.push([x+2.5,y+2.5,'loot'],[x-2.5,y-2.5,'heal']); } if(n==='plaza'){ chestAbs.push([x+3.5,y+.5,'loot'],[x-3.5,y+.5,'heal']); } if(n==='farm'){ chestAbs.push([x+.5,y+7.5,'loot']); } if(n==='cabin') chestAbs.push([x+.5,y+4.5,'power']); }
  for(let i=0;i<22;i++){ const x=R_(6,W-7), y=R_(6,H-7), k=I(x,y); if(OKP(x,y)&&!roadNear[k]&&CD[k]>.08&&BI[k]!==2) chestAbs.push([x+.5,y+.5,rnd()<.7?'loot':'heal']); }
  /* ---------- 17. RELIEF ---------- */
  const HB=new Float32Array(N), pin=new Uint8Array(N);
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){ const i=I(x,y), c=CD[i]; if(SEA[i]){ HB[i]=-.5; continue; }
    const flat=Math.max(ZONE[i]===1?1:0,ZONE[i]===3||ZONE[i]===4?1:0,ZONE[i]===2?.6:0);
    let h=((nz(x,y,.05,0)*.35+.5)*(.8+MT[i]*.25)*1.1+nz(x,y,.12,4)*.18)*(1-flat*.85)+MT[i]*1.8;
    const sh=ss(0,.13,c); h=h*sh+(-.28)*(1-sh)+Math.max(0,.1-(.12-Math.min(.12,c))*.4);
    if(RIV[i]&&!BRG[i]) h-=.34; HB[i]=h; }
  /* terre plein de la ville et zones d'activité : hauteur constante */
  const pinRect=(x0,y0,x1,y1,hv)=>{ for(let y=y0;y<y1;y++) for(let x=x0;x<x1;x++){ const i=I(x,y); if(SEA[i]||RIV[i]&&!BRG[i]) continue; HB[i]=hv; pin[i]=1; } };
  const meanH=(x0,y0,x1,y1)=>{ let s=0,n=0; for(let y=y0;y<y1;y++) for(let x=x0;x<x1;x++){ const i=I(x,y); if(!SEA[i]&&!RIV[i]){ s+=HB[i]; n++; } } return n?Math.max(.25,s/n):.3; };
  { const hc=Math.round(meanH(CITY.x0,CITY.y0,CITY.x1,CITY.y1)*10)/10; pinRect(CITY.x0,CITY.y0,CITY.x1,CITY.y1,Math.max(.4,hc));
    const hp=.22; pinRect(52,63,84,76,hp); pinRect(25,58,51,76,Math.round(meanH(25,58,51,76)*10)/10+.1);
    const mb=Math.max(.3,meanH(BASER[0]-1,BASER[1]-1,BASER[0]+BASER[2]+1,BASER[1]+BASER[3]+1)); pinRect(BASER[0]-1,BASER[1]-1,BASER[0]+BASER[2]+1,BASER[1]+BASER[3]+1,Math.round(mb*10)/10); pinRect(FORTR[0],FORTR[1],FORTR[0]+FORTR[2],FORTR[1]+FORTR[3]+1,Math.min(6.4,Math.round(meanH(FORTR[0],FORTR[1],FORTR[0]+FORTR[2],FORTR[1]+FORTR[3])*10)/10)); }
  for(const p of pads){ if(p[0]>=FORTR[0]-1&&p[0]<=FORTR[0]+FORTR[2]+1&&p[1]>=8&&p[1]<=21) continue; let s=0,n=0; for(let y=p[1];y<p[1]+p[3];y++) for(let x=p[0];x<p[0]+p[2];x++){ if(inb(x,y)&&!SEA[I(x,y)]&&!RIV[I(x,y)]){ s+=HB[I(x,y)]; n++; } } if(!n) continue; const v=Math.round(s/n*10)/10;
    for(let y=p[1];y<p[1]+p[3];y++) for(let x=p[0];x<p[0]+p[2];x++) if(inb(x,y)&&!SEA[I(x,y)]&&!RIV[I(x,y)]&&!pin[I(x,y)]){ HB[I(x,y)]=v; pin[I(x,y)]=1; } }
  /* ponts : tablier à hauteur des berges */
  for(let i=0;i<N;i++) if(BRG[i]&&!SEA[i]&&!pin[i]){ let s=0,n=0; const x=i%W, y=(i/W)|0; for(let j=-4;j<=4;j++) for(let a=-4;a<=4;a++){ if(!inb(x+a,y+j)) continue; const k=I(x+a,y+j); if(!RIV[k]&&!SEA[k]&&land(x+a,y+j)){ s+=HB[k]; n++; } } if(n){ HB[i]=s/n; } }
  /* routes : on lisse légèrement le profil (pas de bosses) */
  for(let it=0;it<3;it++){ const cp=HB.slice(); for(let y=1;y<H-1;y++) for(let x=1;x<W-1;x++){ const i=I(x,y); if(!RD[i]||pin[i]||BRG[i]||SEA[i]) continue; HB[i]=(cp[i]*2+cp[i-1]+cp[i+1]+cp[i-W]+cp[i+W])/6; } }
  const SL=.17, LIM=(i,j)=>(RD[i]||RD[j])?(Math.max(MT[i],MT[j])>.8?.19:SL):(ZONE[i]||ZONE[j])?SL:SL+.55*ss(.5,1.7,Math.max(MT[i],MT[j])); for(let it=0;it<140;it++){ let ch=0; const fw=it%2===0; for(let yy=1;yy<H-1;yy++) for(let xx=1;xx<W-1;xx++){ const y=fw?yy:H-1-yy, x=fw?xx:W-1-xx, i=I(x,y); if(pin[i]||SEA[i]) continue; let h=HB[i]; for(const j of [i-1,i+1,i-W,i+W]){ const L=LIM(i,j); if(h>HB[j]+L) h=HB[j]+L; else if(h<HB[j]-L) h=HB[j]-L; } if(h!==HB[i]){ HB[i]=h; ch++; } } if(!ch) break; }
  for(let it=0;it<60;it++){ let ch=0; for(let y=1;y<H-1;y++) for(let x=1;x<W-1;x++){ const i=I(x,y); for(const j of [i+1,i+W]){ const d=HB[i]-HB[j]; if(Math.abs(d)>LIM(i,j)+.02){ const t=pin[i]&&!pin[j]?j:(!pin[i]&&pin[j]?i:(HB[i]>HB[j]?j:i)); if(HB[i]>HB[j]){ const L2=LIM(i,j)+.01; if(t===j) HB[j]=HB[i]-L2; else HB[i]=HB[j]+L2; } else { const L2=LIM(i,j)+.01; if(t===i) HB[i]=HB[j]-L2; else HB[j]=HB[i]-L2; } ch++; } } } if(!ch) break; }
  /* maisons à étage : mezzanine au nord + escalier le long de la rangée suivante */
  const CB=new Float32Array(N), STAIRH=[];
  for(const t of tallList){ const {x,y,w,h}=t, base=HB[I(x+(w>>1),y+(h>>1))], Wi=w-2, n=Math.min(7,Wi);
    for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++) CB[I(i,j)]=base;
    for(let j=y+1;j<=y+2;j++) for(let i=x+1;i<x+w-1;i++) HB[I(i,j)]=base+1.3;
    for(let c=0;c<n;c++){ HB[I(x+1+c,y+3)]=base+1.3*(c+1)/n; STAIR[I(x+1+c,y+3)]=1; }
    for(const wc of [2,w-4]) HB[I(x+wc,y)]=base+1.3; }
  for(let i=0;i<N;i++) HB[i]=Math.round(HB[i]*50)/50;
  /* falaises : terrasses étagées sur la montagne, rampes près des routes ; les ressauts deviennent des parois rocheuses */
  { const rn2=dil(RD,2), rn5=dil(RD,5), TH=[1.9,2.9,3.9,4.9,5.9];
    const add=new Float32Array(N); for(let y=2;y<H-2;y++) for(let x=2;x<W-2;x++){ const i=I(x,y); if(SEA[i]||RIV[i]||pin[i]||ZONE[i]||MT[i]<1.2||BRG[i]) continue; if(rn2[i]) continue; const wgt=rn5[i]?.35:1; let t=0; const m=MT[i]+nz(x,y,.2,9)*.22; for(const th of TH) t+=ss(th-.05,th+.05,m)*.85; add[i]=t*wgt; }
    for(let y=1;y<H-1;y++) for(let x=1;x<W-1;x++){ const i=I(x,y); if(add[i]) HB[i]+=add[i]; }
    for(let y=1;y<H-1;y++) for(let x=1;x<W-1;x++){ const i=I(x,y); if(SEA[i]||RIV[i]||RD[i]||occ[i]||OBJ[i]||pin[i]||ZONE[i]||BRG[i]) continue; let md=0; for(const j of [i+1,i-1,i+W,i-W]) md=Math.max(md,Math.abs(HB[i]-HB[j])); if(md>.3){ OBJ[i]='o'; FLO[i]=14; } } }
  /* ---------- 16. ACCESSIBILITÉ : tout ce qui n'est pas relié au centre-ville devient roche ---------- */
  const WALLC=c=>c&&c!==':'&&WALLCH[c]; const solid=i=>!!WALLC(OBJ[i]);
  const start=(()=>{ for(let r=0;r<20;r++) for(let j=-r;j<=r;j++) for(let i=-r;i<=r;i++){ const x=82+i,y=44+j; if(inb(x,y)&&!solid(I(x,y))&&RD[I(x,y)]) return [x,y]; } return [82,44]; })();
  const seen=new Uint8Array(N); { const st=[start]; seen[I(start[0],start[1])]=1; while(st.length){ const [x,y]=st.pop(); for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nx=x+a, ny=y+b; if(nx<0||ny<0||nx>=W||ny>=H) continue; const k=I(nx,ny); if(seen[k]||solid(k)) continue; seen[k]=1; st.push([nx,ny]); } } }
  for(let i=0;i<N;i++) if(!solid(i)&&!seen[i]){ OBJ[i]='='; SEA[i]=SEA[i]; FLO[i]=SEA[i]?16:FLO[i]; }
  for(let i=chestAbs.length-1;i>=0;i--){ const c=chestAbs[i], k=I(Math.floor(c[0]),Math.floor(c[1])); if(!seen[k]||solid(k)) chestAbs.splice(i,1); }
  const spawnPts=[]; for(let y=3;y<H-3;y++) for(let x=3;x<W-3;x++){ const k=I(x,y); if(seen[k]&&!solid(k)&&!RIV[k]&&(x+y*3)%5===0) spawnPts.push([x+.5,y+.5]); }
  const fin=poi.filter(p=>['plaza','port','base','industrial','v1','v2','v3','v4','v5','v6','farm','fort','suburb'].includes(p[0])).map(p=>[p[1],p[2]]);
  /* ---------- 18. ASSEMBLAGE ---------- */
  const rows=[]; for(let y=0;y<H;y++){ let s=''; for(let x=0;x<W;x++){ const i=I(x,y); s+=OBJ[i]||FCH[FLO[i]]||'q'; } rows.push(s); }
  return {hk:HKIND,cranes,fort:FORTR,name:'Port-Royal',theme:0,desc:'Grande île : ville, port, base militaire, zone industrielle, villages, fermes, forêts, montagne et rivière. Zone qui se referme.',rows,lanes:[],chestQ:[],chestAbs,br:true,biome:BI,bw:W,lairs,heights:(arr)=>{ arr.set(HB); },tall:TALL,stair:STAIR,cbase:CB,houses,flo:FLO,sea:SEA,ups:UPS,hcol:HCOL,veh:VEH,spawnPts,fin,riv:RIV,brg:BRG,poi};
}
