
'use strict';
/* Configuration, agents, IA, boutique, défis, sauvegarde */
let LW=1280, LH=720, MOB=false; const WALK=2.3, ROUND_TIME=100;
let RW=640, RH=360, MW=52, MH=30;
const TEAMS=[{n:'ROUGE',c:[225,62,62],hex:'#f04848'},{n:'BLEU',c:[60,125,240],hex:'#4888f6'}];

const PAL=[[225,62,62],[60,125,240],[60,200,100],[240,200,50],[200,80,220],[60,210,220],[240,130,40],[225,225,225]];
const MODES=[];
[1,2,3,5].forEach(n=>MODES.push({id:'elim'+n,type:'elim',name:'Élimination '+n+'v'+n,size:n,rounds:1}));
[1,2,3,5].forEach(n=>MODES.push({id:'tact'+n,type:'tact',name:'Tactique Spike '+n+'v'+n,size:n,rounds:1,spike:1}));
MODES.push({id:'ranked',type:'ranked',name:'Classé 5v5 (Spike)',size:5,rounds:1,ranked:1,spike:1});
MODES.push({id:'dm',type:'dm',name:'Deathmatch',size:1,rounds:0,dm:1});
MODES.push({id:'train',type:'train',name:'Entraînement',size:1,rounds:0,train:1});
MODES.push({id:'br',type:'br',name:'Battle Royale (jusqu’à 100 joueurs)',size:1,rounds:0,br:1});
function modeIndex(type,fmt){ const i=MODES.findIndex(m=>m.type===type&&((type!=='tact'&&type!=='elim')||m.size===fmt)); return i<0?0:i; }
const TYPES=[['tact','Tactique (Spike)'],['elim','Élimination'],['dm','Deathmatch'],['ranked','Classé'],['train','Entraînement'],['br','Battle Royale']];
const DLEVELS=[['Facile',1],['Normal',2],['Difficile',3],['Expert',4]];
const TIERS=['Bronze','Argent','Or','Platine','Diamant','Élite','Champion'], TIERDIFF=[1,2,2,3,3,4,4];
const QUAL=[[480,270],[640,360],[800,450],[960,540]], QNAME=['Faible','Moyen','Élevé','Ultra'];
const GXP=[{sh:0,ao:0,bl:0,fog:1,dist:0,tex:0,lt:0,fx:0},{sh:1,ao:0,bl:0,fog:1,dist:1,tex:1,lt:1,fx:1},{sh:1,ao:1,bl:1,fog:1,dist:2,tex:1,lt:2,fx:2},{sh:1,ao:1,bl:1,fog:2,dist:3,tex:2,lt:3,fx:3}], GXDIST=[.55,.75,1,1.3], GXFOG=['Désactivé','Normal','Atmosphérique'], GXTEX=['Faible','Moyenne','Haute'];
function GX(){ const q=Math.min(3,Math.max(0,S.set.quality|0)), o=S.set.gx||{}, g=Object.assign({},GXP[q],o); if(typeof G3!=='undefined'&&G3.lowFx){ g.sh=0; g.ao=0; g.bl=0; g.fx=Math.min(g.fx,1); } return g; }
const AGENTS=[
 {id:'nova',name:'Nova',hp:100,spd:1.0,color:[80,215,245],skin:'#e0ac86',hair:'#3b2a1c',ab:{kind:'dash',name:'Dash',cd:7,desc:'Sprint explosif dans ta direction'}},
 {id:'brute',name:'Brute',hp:130,spd:.92,color:[255,155,55],skin:'#8d5a3b',hair:'#120c08',ab:{kind:'shield',name:'Bouclier',cd:18,desc:'Dégâts reçus -60% pendant 4 s'}},
 {id:'spectre',name:'Spectre',hp:90,spd:1.0,color:[185,115,255],skin:'#f0c8a4',hair:'#15101c',ab:{kind:'radar',name:'Radar',cd:20,desc:'Révèle tous les ennemis pendant 3,5 s'}},
 {id:'rush',name:'Rush',hp:90,spd:1.07,color:[110,250,130],skin:'#c68a60',hair:'#1c3a1c',ab:{kind:'boost',name:'Adrénaline',cd:16,desc:'Cadence x1,8 et vitesse +25% pendant 3 s'}},
 {id:'doc',name:'Doc',hp:100,spd:1.0,color:[255,105,185],skin:'#6f4a33',hair:'#0e0a08',ab:{kind:'heal',name:'Soin',cd:20,desc:'Rend 50 PV instantanément'}},
 {id:'vesper',name:'Vesper',hp:95,spd:1.02,color:[170,205,255],skin:'#f3d8c6',hair:'#e9edf5',ab:{kind:'shield',name:'Voile',cd:16,desc:'Dégâts reçus -60% pendant 4 s'}},
 {id:'raven',name:'Raven',hp:90,spd:1.03,color:[210,90,255],skin:'#c99a82',hair:'#3a1850',ab:{kind:'radar',name:'Écho',cd:19,desc:'Révèle tous les ennemis pendant 3,5 s'}},
 {id:'dune',name:'Dune',hp:100,spd:1.05,color:[255,170,50],skin:'#7a4a32',hair:'#1a100a',ab:{kind:'boost',name:'Turbo',cd:15,desc:'Cadence x1,8 et vitesse +25% pendant 3 s'}},
 {id:'caspian',name:'Caspian',hp:120,spd:.95,color:[210,120,60],skin:'#d9a27a',hair:'#8a4a22',ab:{kind:'heal',name:'Trousse',cd:20,desc:'Rend 50 PV instantanément'}},
 {id:'helix',name:'Helix',hp:105,spd:1.0,color:[90,140,255],skin:'#2a2f3c',hair:'#1d2230',ab:{kind:'dash',name:'Propulsion',cd:7,desc:'Sprint explosif dans ta direction'}}
];
// niveaux d'IA : nul -> impossible
const DIFFS=[
 {name:'Nul',mult:.4,desc:'Statique, lent, vise très mal.',react:[1.4,2.2],jit:.16,spread:.10,turn:1.5,dmg:.3,spd:.75,fov:.8,sight:11,move:0,cs:0,share:0,hear:0,mem:0,cover:0,abil:0,burst:[1,2],aggr:12},
 {name:'Facile',mult:.7,desc:'Réagit lentement, rate beaucoup.',react:[.9,1.4],jit:.08,spread:.06,turn:2.3,dmg:.5,spd:.9,fov:1.0,sight:15,move:.4,cs:0,share:0,hear:0,mem:2,cover:0,abil:0,burst:[2,4],aggr:30},
 {name:'Normal',mult:1,desc:'Un joueur moyen qui bouge et se couvre peu.',react:[.5,.85],jit:.035,spread:.03,turn:3.2,dmg:.65,spd:1,fov:1.1,sight:20,move:.7,cs:.4,share:1,hear:7,mem:4,cover:0,abil:1,burst:[3,6],aggr:42},
 {name:'Difficile',mult:1.7,desc:'Équipe coordonnée, entend les tirs, utilise les couverts.',react:[.28,.5],jit:.015,spread:.014,turn:5,dmg:.82,spd:1.05,fov:1.35,sight:24,move:.9,cs:1,share:1,hear:14,mem:7,cover:1,abil:1,burst:[3,6],aggr:36},
 {name:'Impossible',mult:3,desc:'Réflexes inhumains, précision laser, tactique d\'équipe parfaite.',react:[.1,.18],jit:.004,spread:.004,turn:11,dmg:1,spd:1.1,fov:1.9,sight:30,move:1,cs:1,share:1,hear:24,mem:12,cover:1,abil:2,burst:[4,8],aggr:30}
];
const XH={cyan:'#5affc8',green:'#5aff5a',pink:'#ff6fd8',yellow:'#ffe14a',white:'#ffffff',red:'#ff4a4a'};
const SHOP=[
 {id:'ws_def',kind:'wskin',name:'Standard',price:0},
 {id:'ws_carbon',kind:'wskin',name:'Carbone',r:1,price:800,c1:'#0c0d10',c2:'#2a2d34',ac:'#9a9a9a'},
 {id:'ws_camo',kind:'wskin',name:'Camouflage',r:1,price:1400,c1:'#27351b',c2:'#5a6b3a',ac:'#c2b255'},
 {id:'ws_neon',kind:'wskin',name:'Néon',r:2,price:2400,c1:'#06202a',c2:'#0f6a85',ac:'#2ef2ff'},
 {id:'ws_blood',kind:'wskin',name:'Rouge sang',r:2,price:3200,c1:'#2a0808',c2:'#8a1c1c',ac:'#ff6a6a'},
 {id:'ws_gold',kind:'wskin',name:'Or massif',r:3,price:7000,c1:'#6a4c0c',c2:'#f0c33c',ac:'#fff2b0'},
 {id:'ws_divin',kind:'wskin',name:'Or divin (mythique)',r:4,price:0,mythic:1,c1:'#8a5a00',c2:'#ffd84a',ac:'#ffffff'},
 {id:'gl_divin',kind:'glove',name:'Gants divins (mythique)',r:4,price:0,mythic:1,c:'#ffd23a'},
 {id:'as_def',kind:'askin',name:'Tenue standard',r:0,price:0},
 {id:'as_shadow',kind:'askin',name:'Ombre',r:1,price:1500},
 {id:'as_frost',kind:'askin',name:'Givre',r:1,price:1500},
 {id:'as_sand',kind:'askin',name:'Dune',r:1,price:1500},
 {id:'as_cobalt',kind:'askin',name:'Cobalt',r:1,price:1800},
 {id:'as_crimson',kind:'askin',name:'Cramoisi',r:2,price:3200},
 {id:'as_inferno',kind:'askin',name:'Inferno',r:2,price:3500},
 {id:'as_toxic',kind:'askin',name:'Toxique',r:2,price:3500},
 {id:'as_royal',kind:'askin',name:'Royal',r:3,price:6500},
 {id:'as_chrome',kind:'askin',name:'Chrome',r:3,price:7500},
 {id:'as_aurora',kind:'askin',name:'Aurore',r:3,price:9000},
 {id:'as_divin',kind:'askin',name:'Divine (mythique)',r:4,price:0,mythic:1},
 {id:'gl_def',kind:'glove',name:'Gants noirs',price:0},
 {id:'gl_brown',kind:'glove',name:'Cuir brun',r:1,price:500,c:'#6a4426'},
 {id:'gl_white',kind:'glove',name:'Blanc tactique',r:1,price:600,c:'#d8d8d8'},
 {id:'gl_red',kind:'glove',name:'Rouge',r:1,price:700,c:'#a82424'},
 {id:'gl_gold',kind:'glove',name:'Dorés',r:2,price:2200,c:'#d4a82a'},
 {id:'xh_cyan',kind:'xhair',name:'Viseur cyan',price:0,k:'cyan'},
 {id:'xh_green',kind:'xhair',name:'Viseur vert',r:1,price:200,k:'green'},
 {id:'xh_white',kind:'xhair',name:'Viseur blanc',r:1,price:200,k:'white'},
 {id:'xh_red',kind:'xhair',name:'Viseur rouge',r:1,price:200,k:'red'},
 {id:'xh_pink',kind:'xhair',name:'Viseur rose',r:1,price:300,k:'pink'},
 {id:'xh_yellow',kind:'xhair',name:'Viseur jaune',r:1,price:300,k:'yellow'}
];
const KIND={wskin:'SKINS D\'ARMES',glove:'GANTS',askin:'TENUES D\'AGENT',xhair:'VISEURS'};
const CHAL=[
 {id:'c1',name:'Baptême du feu',desc:'Gagne 1 match',f:s=>s.wins,goal:1,reward:150},
 {id:'c2',name:'Chasseur',desc:'Fais 25 éliminations',f:s=>s.kills,goal:25,reward:200},
 {id:'c3',name:'Œil de lynx',desc:'10 tirs à la tête',f:s=>s.heads,goal:10,reward:250},
 {id:'c4',name:'Invaincu',desc:'Gagne 3 matchs',f:s=>s.wins,goal:3,reward:400},
 {id:'c5',name:'Capacitaire',desc:'Utilise 15 capacités',f:s=>s.abil,goal:15,reward:150},
 {id:'c6',name:'Sniper d\'élite',desc:'10 éliminations au sniper',f:s=>s.snKills,goal:10,reward:300},
 {id:'c7',name:'Survivant',desc:'Gagne 5 manches en restant en vie',f:s=>s.clean,goal:5,reward:300},
 {id:'c8',name:'Pas de pitié',desc:'Gagne un match en Difficile ou plus',f:s=>s.hardWin,goal:1,reward:600},
 {id:'c9',name:'Mission impossible',desc:'Gagne un match en Impossible',f:s=>s.impWin,goal:1,reward:2000},
 {id:'c10',name:'Collectionneur',desc:'Achète 3 objets en boutique',f:s=>s.bought,goal:3,reward:200},
 {id:'c11',name:'Chasseur de trésors',desc:'Ouvre 8 coffres',f:s=>s.chests,goal:8,reward:300},
 {id:'c12',name:'Dernier survivant',desc:'Gagne une Battle Royale',f:s=>s.brWin,goal:1,reward:1200}
];
/* ===== sauvegarde ===== */
const SAVE_KEY='duel5v5_save_v5';
let S={credits:300,rp:0,unlimited:false,pity:0,unlimited:false,gold:false,stats:{wins:0,matches:0,kills:0,heads:0,abil:0,snKills:0,clean:0,hardWin:0,impWin:0,bought:0,chests:0,brWin:0},claimed:{},owned:{ws_def:1,gl_def:1,xh_cyan:1,as_def:1},
 eq:{wskin:'ws_def',glove:'gl_def',xhair:'xh_cyan'},set:{master:.8,sfx:.9,music:.4,ui:.7,sens:2,fov:90,minimap:1,shake:1,aim:1,quality:2,invY:0,engine:'webgl',fps:0,full:0,keys:{}},cfg:{team:0,bo:3,agent:0,weapon:0,diff:2,map:-1,mode:4,type:'tact',fmt:5,np:10,vis:0,dl:1},hist:[],daily:{day:'',prog:{}},xp:0};
function loadSave(){ try{ const j=JSON.parse(localStorage.getItem(SAVE_KEY)||'null'); if(j) for(const k in S) if(j[k]!==undefined) S[k]=(typeof S[k]==='object'&&!Array.isArray(S[k]))?Object.assign(S[k],j[k]):j[k]; }catch(e){} }
function save(){ try{ localStorage.setItem(SAVE_KEY,JSON.stringify(S)); }catch(e){} }
loadSave();
const cfg=S.cfg; if(!(cfg.mode>=0&&cfg.mode<MODES.length)) cfg.mode=4; if(!TYPES.some(t=>t[0]===cfg.type)) cfg.type='tact'; if(![1,2,3,5].includes(cfg.fmt)) cfg.fmt=5; cfg.mode=modeIndex(cfg.type,cfg.fmt); if(typeof cfg.map!=='number') cfg.map=-1; if(!(cfg.dl>=0&&cfg.dl<4)) cfg.dl=1; if(!(S.set.quality>=0&&S.set.quality<4)) S.set.quality=2; if(!S.set.keys) S.set.keys={}; if(!S.set.engine) S.set.engine='webgl'; if(S.set.fov<60) S.set.fov=90; if(S.set.ui==null) S.set.ui=.7; if(!S.hist) S.hist=[]; if(!S.daily) S.daily={day:'',prog:{}};
