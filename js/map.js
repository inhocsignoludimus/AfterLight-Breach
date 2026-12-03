'use strict';
// =====================================================================
// BREACH — maps. Every map is 100×80 tiles of 16 px, built by carving
// rooms and streets out of solid blocks (drawn as rooftops), then cover.
// Four original maps (no layouts or names taken from other games):
//   de_ashfall   desert town after the Light — bomb, hostages, VIP
//   de_saltmarsh harbour with container yards and a warehouse — bomb
//   cs_mercy     abandoned hospital, hostages in the wards — hostages
//   as_highcrest snowed-in mountain town, two helipads — VIP
// =====================================================================
// maps are designed on a 100×80 grid and built 1.5× larger (SC): same layouts, more room
const T=16, SC=1.5, MW=150, MH=120;
const TI={ WALL:0, SAND:1, CONC:2, DARK:3, WOOD:4, CRATE:5, TILE:6, WATER:7, PIER:8, SNOW:9, ASPH:10, CONT:11, LINO:12, GRASS:13, POOL:14, ICE:15, DECK:16, STEP:17, COURT:18 };
const tiles=new Uint8Array(MW*MH), contCol=new Uint8Array(MW*MH), DECO=new Uint8Array(MW*MH);   // DECO: 1 = prop blocks walking, 2 = also sight/bullets
const ti=(x,y)=>y*MW+x, inMap=(x,y)=>x>=0&&y>=0&&x<MW&&y<MH;
function tileAt(x,y){ return inMap(x,y)?tiles[ti(x,y)]:TI.WALL; }
// sight and bullets stop at walls, crates and containers; water only stops walking
function solidT(x,y){ const t=tileAt(x,y); return t===TI.WALL||t===TI.CRATE||t===TI.CONT||(inMap(x,y)&&DECO[ti(x,y)]===2); }
function blockT(x,y){ return solidT(x,y)||tileAt(x,y)===TI.WATER||(inMap(x,y)&&DECO[ti(x,y)]>0); }
function solidPx(x,y){ return blockT(Math.floor(x/T),Math.floor(y/T)); }
const sx0=v=>Math.round(v*SC);
function carve(x,y,w,h,t){ const X0=sx0(x), Y0=sx0(y), X1=sx0(x+w), Y1=sx0(y+h); for(let j=Y0;j<Y1;j++) for(let i=X0;i<X1;i++) if(inMap(i,j)) tiles[ti(i,j)]=t; }
const fill=(x,y,w,h)=>carve(x,y,w,h,TI.WALL);
const crate=(x,y,w=2,h=2)=>carve(x,y,w,h,TI.CRATE);
let contN=0; const cont=(x,y,w,h,c)=>{ carve(x,y,w,h,TI.CONT); const k=c===undefined?(contN++%5):c; for(let j=sx0(y);j<sx0(y+h);j++) for(let i=sx0(x);i<sx0(x+w);i++) if(inMap(i,j)) contCol[ti(i,j)]=k; };
const R=(x,y,w,h)=>({x:sx0(x),y:sx0(y),w:sx0(x+w)-sx0(x),h:sx0(y+h)-sx0(y)});
let Z={}, SPOTS={}, THEME=null, CURMAP=null, NAV=null, RADIOS=[];
function inZone(z,px,py){ if(!z) return false; const x=px/T, y=py/T; return x>=z.x&&x<z.x+z.w&&y>=z.y&&y<z.y+z.h; }
function zoneCenter(z){ return {x:(z.x+z.w/2)*T, y:(z.y+z.h/2)*T}; }
function snapTile(x,y){ if(!blockT(x,y)) return [x,y]; for(let r=1;r<8;r++) for(let j=-r;j<=r;j++) for(let i=-r;i<=r;i++){ if(Math.max(Math.abs(i),Math.abs(j))!==r) continue; if(!blockT(x+i,y+j)) return [x+i,y+j]; } return [x,y]; }
const P=(x,y)=>{ const [a,b]=snapTile(Math.floor((x+.5)*SC),Math.floor((y+.5)*SC)); return {x:a*T+8,y:b*T+10}; };
function lookP(x,y,lx,ly){ const p=P(x,y), l=P(lx,ly); return {x:p.x,y:p.y,look:Math.atan2(l.y-p.y,l.x-p.x)}; }
const row=(n,f)=>Array.from({length:n},(_,i)=>f(i));

const THEMES={
  desert:  { roof:['#4a3f33','#463c34'], rs:['#514538','#3e352b','#574a3c'], cap:'#7a6a52', face:'#8a7c66', line:'#776a56', fs:['#958670','#7e705c'], base:'#5a4e40', bg:'#1a1612' },
  harbor:  { roof:['#3c3e42','#383a3e'], rs:['#44464a','#323438','#4a4c50'], cap:'#6e6a64', face:'#7a4a3c', line:'#5e3428', fs:['#86523f','#6e3e30'], base:'#4a2a22', bg:'#0e1620' },
  hospital:{ roof:['#4c4e50','#484a4c'], rs:['#545658','#424446','#5a5c5e'], cap:'#a8aaa6', face:'#b4b4ac', line:'#9a9a92', fs:['#bcbcb4','#a8a8a0'], base:'#7a7a72', bg:'#141618' },
  resort:  { roof:['#8a4a32','#844630'], rs:['#965438','#7a3e2a','#a05e40'], cap:'#e8e0d0', face:'#d8d0c0', line:'#c4bcac', fs:['#e0d8c8','#ccc4b4'], base:'#9a9282', bg:'#10141a' },
  favela:  { roof:['#6e6256','#665a4e'], rs:['#7a6e62','#5a5046','#847868'], cap:'#e0d8c8', face:'#c8584a', faces:['#c8584a','#e0b040','#4a8ac8','#5aa868','#d88ab0','#e8e0d0','#8a6ac8','#e08a3a'], line:'rgba(0,0,0,.12)', fs:['rgba(255,255,255,.12)','rgba(0,0,0,.1)'], base:'#3a322a', bg:'#141210', tanks:true },
  ice:     { roof:['#9ab8d0','#94b2ca'], rs:['#b8d4e6','#86a6c0','#cfe4f2'], cap:'#e8f6ff', face:'#6a8aa8', line:'#58789a', fs:['#7898b4','#5e7e9c'], base:'#3e5670', bg:'#0c1218' },
  snow:    { roof:['#4a5058','#464c54'], rs:['#c8d0d8','#3e444c','#dde3ea'], cap:'#e4e9ee', face:'#6a645a', line:'#4f4a43', fs:['#746e63','#5e5950'], base:'#3e3a34', bg:'#12161c' },
};
const CONT_COLS=['#8a3a2a','#2a5a8a','#3a6a3a','#9a6a22','#5a5a62'];

// ---------------- the maps ----------------
const MAPS={
 ashfall:{ id:'de_ashfall', name:'Ashfall', theme:'desert', modes:['bomb','host','vip'],
  desc:{pt:'Cidade no deserto depois da Luz. Dois bombsites, a casa dos reféns e dois helipontos.', en:'Desert town after the Light. Two bomb sites, the hostage house and two helipads.'},
  build(){
    carve(40,3,20,11,TI.CONC); carve(36,64,28,12,TI.SAND);
    carve(47,14,4,7,TI.CONC); carve(47,20,8,3,TI.SAND); carve(51,22,4,6,TI.SAND); carve(44,28,12,24,TI.SAND);
    carve(46,52,5,6,TI.SAND); carve(46,57,9,3,TI.SAND); carve(50,59,5,5,TI.SAND);
    carve(70,6,22,18,TI.CONC); carve(60,7,10,5,TI.CONC); carve(56,36,10,4,TI.SAND); carve(62,24,4,12,TI.CONC); carve(62,20,8,4,TI.CONC);
    carve(64,68,20,5,TI.SAND); carve(80,24,6,49,TI.SAND); fill(80,47,2,4);
    carve(8,8,24,20,TI.CONC); carve(32,6,8,6,TI.CONC); carve(14,66,22,5,TI.DARK); carve(14,28,5,43,TI.DARK); carve(19,40,25,4,TI.SAND);
    carve(62,44,14,12,TI.WOOD); carve(56,48,6,3,TI.SAND); carve(76,50,4,3,TI.SAND);
    carve(2,54,10,10,TI.TILE); carve(12,57,2,4,TI.DARK); carve(88,56,10,10,TI.TILE); carve(86,59,2,4,TI.SAND);
    crate(74,12); crate(84,9,3,2); crate(78,17); crate(88,15,2,3); crate(71,19);
    crate(12,12); crate(20,10,3,2); crate(26,16); crate(14,21); crate(22,22,3,2);
    crate(47,34); crate(52,44); crate(43,6); crate(55,9); crate(40,68); crate(57,70);
    crate(66,47); crate(70,52); crate(81,58); crate(14,55); crate(36,41); crate(64,29);
    Z={ ct:R(40,3,20,11), t:R(36,64,28,12), A:R(70,6,22,18), B:R(8,8,24,20), rescue:R(40,3,20,11), exW:R(2,54,10,10), exE:R(88,56,10,10) };
    SPOTS={
      ctSpawn:row(6,i=>P(43+i*3,11)), tSpawn:row(6,i=>P(40+i*4,72)),
      routes:{ A1:[P(60,70),P(82,70),P(83,52),P(83,33)], A2:[P(52,61),P(48,55),P(50,44),P(59,38),P(64,32)],
        B1:[P(30,68),P(16,67),P(16,46),P(16,33)], B2:[P(52,61),P(48,55),P(48,42),P(30,42),P(17,42),P(16,33)] },
      gather:{ A1:P(83,32), A2:P(64,31), B1:P(16,33), B2:P(16,35) },
      smoke:{ A:[P(66,10),P(76,8)], B:[P(30,10),P(24,9)] }, stage:{ A:P(63,9), B:P(36,9) },
      hold:{ A:[lookP(76,15,83,30),lookP(86,13,83,30),lookP(72,10,64,22),lookP(89,21,83,30),lookP(72,15,64,22)],
        B:[lookP(12,15,16,30),lookP(24,13,16,30),lookP(28,25,16,32),lookP(10,25,16,32),lookP(18,9,16,30)], mid:[lookP(52,25,50,45),lookP(48,16,52,25)] },
      tHold:{ A:[lookP(73,13,66,10),lookP(84,20,72,8),lookP(78,8,66,10)], B:[lookP(14,11,34,9),lookP(26,20,34,9),lookP(12,24,34,9)] },
      hostage:{ tHold:[lookP(64,46,58,49),lookP(73,46,78,51),lookP(64,54,58,49),lookP(73,53,78,51),lookP(50,42,50,30),lookP(83,40,83,28)],
        ctRoutes:{ mid:[P(49,18),P(53,26),P(50,44),P(58,49),P(67,50)], long:[P(62,9),P(76,15),P(83,28),P(83,45),P(78,51),P(72,50)] },
        spots:[P(64,51),P(66,53),P(72,45),P(74,49)] },
      vip:{ ctRoutes:{ W:[P(36,9),P(20,16),P(16,30),P(16,45),P(16,58),P(7,59)], E:[P(62,9),P(80,15),P(83,28),P(83,45),P(83,60),P(93,61)] },
        tHold:{ W:[lookP(15,56,16,34),lookP(17,58,16,34),lookP(15,61,16,34),lookP(17,63,16,36),lookP(10,59,16,40)], E:[lookP(81,55,83,34),lookP(84,57,83,34),lookP(82,60,83,34),lookP(85,62,83,36),lookP(90,59,83,42)] } },
    };
  } },
 saltmarsh:{ id:'de_saltmarsh', name:'Saltmarsh', theme:'harbor', modes:['bomb'],
  desc:{pt:'Porto abandonado. A: pátio de contêineres. B: dentro do armazém.', en:'Abandoned harbour. A: the container yard. B: inside the warehouse.'},
  build(){
    carve(4,4,92,60,TI.CONC); carve(0,64,100,16,TI.WATER); carve(14,64,4,9,TI.PIER); carve(50,64,4,7,TI.PIER); carve(78,64,4,9,TI.PIER);
    carve(6,48,14,12,TI.ASPH);
    fill(24,16,14,26); fill(44,8,10,22); fill(44,38,12,14); fill(62,16,12,12);
    fill(62,36,26,20); carve(63,37,24,18,TI.WOOD); carve(62,44,1,4,TI.WOOD); carve(72,36,4,1,TI.WOOD); carve(80,55,4,1,TI.WOOD);
    cont(8,26,2,6); cont(16,32,6,2); cont(10,40,2,5); cont(10,9,5,2); cont(17,13,2,5); cont(8,15,2,3); cont(30,8,6,2);
    cont(26,57,6,2); cont(40,58,2,4); cont(58,57,5,2); cont(90,58,2,4); cont(80,22,2,6); cont(88,28,5,2); cont(76,30,2,4);
    cont(39,20,2,4); cont(58,40,2,4); cont(24,46,2,5); cont(34,50,5,2); cont(66,6,5,2); cont(92,18,2,5);
    crate(67,41); crate(76,40,3,2); crate(70,48); crate(81,45,2,3); crate(66,51); crate(18,50); crate(84,9);
    Z={ ct:R(78,6,14,10), t:R(6,48,14,12), A:R(6,6,16,14), B:R(63,37,24,18) };
    SPOTS={
      ctSpawn:row(6,i=>P(80+i*2,12)), tSpawn:row(6,i=>P(8+i*2,56)),
      routes:{ A1:[P(12,46),P(13,36),P(12,24)], A2:[P(22,46),P(40,44),P(40,30),P(40,14)], B1:[P(22,60),P(50,60),P(70,60),P(81,58)], B2:[P(30,46),P(41,42),P(41,33),P(58,33),P(59,44)] },
      gather:{ A1:P(13,22), A2:P(36,12), B1:P(81,58), B2:P(59,46) },
      smoke:{ A:[P(24,8),P(22,14)], B:[P(73,34),P(70,40)] }, stage:{ A:P(42,5), B:P(80,30) },
      hold:{ A:[lookP(12,11,13,26),lookP(19,18,14,30),lookP(8,12,26,10),lookP(20,7,30,9),lookP(14,18,13,30)],
        B:[lookP(66,46,58,46),lookP(84,52,82,58),lookP(75,52,82,58),lookP(84,40,74,34),lookP(68,40,62,46)], mid:[lookP(42,6,41,30),lookP(58,30,45,34)] },
      tHold:{ A:[lookP(15,11,26,8),lookP(20,15,30,10),lookP(9,17,13,30)], B:[lookP(72,44,74,35),lookP(70,50,62,46),lookP(84,48,82,56)] },
    };
  } },
 mercy:{ id:'cs_mercy', name:'Mercy', theme:'hospital', modes:['host'],
  desc:{pt:'Hospital abandonado. Os reféns estão nas enfermarias da ala oeste.', en:'Abandoned hospital. The hostages are in the west-wing wards.'},
  build(){
    carve(12,30,76,4,TI.LINO); carve(12,12,76,3,TI.LINO); carve(24,12,3,40,TI.LINO); carve(48,12,4,44,TI.LINO); carve(74,12,3,40,TI.LINO); carve(12,48,76,3,TI.LINO);
    const room=(x,y,w,h,doors)=>{ carve(x,y,w,h,TI.TILE); for(const [dx,dy] of doors) carve(dx,dy,2,1,TI.LINO); };
    room(13,16,10,13,[[17,29],[17,15]]); room(28,16,19,13,[[36,29],[30,15]]); room(53,16,20,13,[[62,29],[68,15]]); room(78,16,10,13,[[82,29]]);
    room(28,35,19,12,[[38,34],[30,47]]); room(53,35,35,12,[[58,34],[68,47],[82,34],[82,47]]); carve(13,35,10,12,TI.GRASS); carve(17,34,2,1,TI.LINO); carve(17,47,2,1,TI.LINO);
    carve(4,56,92,20,TI.ASPH); carve(48,51,4,5,TI.LINO); carve(2,8,6,56,TI.ASPH); carve(8,30,4,4,TI.LINO); carve(8,12,4,3,TI.LINO);
    carve(92,8,6,56,TI.ASPH); fill(92,28,3,10); carve(88,30,4,4,TI.LINO); carve(88,12,4,3,TI.LINO); carve(88,20,4,2,TI.LINO); carve(30,58,8,5,TI.GRASS); carve(64,58,8,5,TI.GRASS);
    crate(30,17,3,2); crate(30,25,3,2); crate(42,17,3,2); crate(42,25,3,2); crate(30,37,3,2); crate(42,44,3,2); crate(36,40,2,2);
    crate(56,18,3,2); crate(68,25,3,2); crate(56,38); crate(66,42,3,2); crate(15,18); crate(84,20); crate(15,42); crate(82,40);
    crate(36,30); crate(62,32); crate(20,60); crate(70,64,2,3); crate(46,58); crate(56,66); crate(4,40); crate(94,40); crate(10,62); crate(88,62);
    Z={ ct:R(38,66,24,10), t:R(53,16,20,13), rescue:R(38,66,24,10) };
    SPOTS={
      ctSpawn:row(6,i=>P(41+i*4,71)), tSpawn:row(6,i=>P(56+i*3,22)),
      hostage:{ tHold:[lookP(37,24,37,31),lookP(40,38,38,33),lookP(50,36,50,52),lookP(25,24,25,45),lookP(75,24,75,45),lookP(16,31,8,31)],
        ctRoutes:{ west:[P(5,58),P(5,40),P(5,32),P(10,31),P(20,31),P(37,31)], main:[P(50,60),P(50,52),P(50,42),P(50,32),P(40,32)], east:[P(95,58),P(95,32),P(89,31),P(76,31),P(55,31)] },
        spots:[P(34,20),P(38,23),P(34,41),P(40,42)] },
    };
  } },
 highcrest:{ id:'as_highcrest', name:'Highcrest', theme:'snow', modes:['vip'],
  desc:{pt:'Cidade na serra coberta de neve. O VIP sai da praça e precisa chegar a um dos helipontos.', en:'Snowed-in mountain town. The VIP leaves the square and must reach a helipad.'},
  build(){
    carve(4,6,58,6,TI.ASPH); carve(62,8,22,4,TI.SNOW); carve(64,2,24,7,TI.SNOW); carve(4,36,92,6,TI.ASPH); carve(4,66,92,6,TI.ASPH);
    carve(10,6,6,66,TI.SNOW); carve(46,6,8,66,TI.ASPH); carve(84,6,6,66,TI.SNOW);
    carve(26,12,4,9,TI.SNOW); carve(26,20,7,3,TI.SNOW); carve(29,22,4,14,TI.SNOW); carve(66,12,4,24,TI.SNOW); carve(22,42,4,24,TI.SNOW); carve(66,42,4,24,TI.SNOW);
    carve(30,58,10,7,TI.ASPH); carve(26,60,4,3,TI.ASPH); carve(58,14,6,8,TI.GRASS); carve(54,16,4,3,TI.SNOW);
    carve(40,26,20,10,TI.SNOW); carve(38,72,24,6,TI.SNOW); carve(40,56,20,8,TI.SNOW);
    carve(18,46,8,8,TI.SNOW); carve(16,48,2,3,TI.SNOW); carve(72,44,12,10,TI.SNOW); carve(82,48,2,3,TI.SNOW);
    carve(2,50,10,10,TI.TILE); carve(88,50,10,10,TI.TILE);
    crate(20,38); crate(36,37,2,3); crate(62,38); crate(76,37,2,3); crate(12,24); crate(86,24); crate(12,46); crate(86,46);
    crate(48,50); crate(56,58); crate(30,68); crate(70,67); crate(20,8); crate(78,8); crate(42,29); crate(56,31); crate(21,49); crate(77,49);
    cont(46,44,2,3,4); cont(52,64,2,2,4); cont(24,68,4,2,4); cont(72,68,4,2,4);
    Z={ ct:R(40,26,20,10), t:R(40,56,20,8), exW:R(2,50,10,10), exE:R(88,50,10,10) };
    SPOTS={
      ctSpawn:row(6,i=>P(42+i*3,30)), tSpawn:row(6,i=>P(42+i*3,60)),
      vip:{ ctRoutes:{ W:[P(40,38),P(20,38),P(12,40),P(12,50),P(7,55)], E:[P(60,38),P(80,38),P(86,40),P(86,50),P(92,55)] },
        tHold:{ W:[lookP(12,47,12,38),lookP(6,52,12,42),lookP(14,58,12,44),lookP(22,68,13,60),lookP(12,64,12,50)],
          E:[lookP(87,47,87,38),lookP(93,52,87,42),lookP(85,58,87,44),lookP(78,68,86,60),lookP(87,64,87,50)],
          C:[lookP(47,44,47,34),lookP(52,44,52,34),lookP(44,42,36,38),lookP(55,42,64,38),lookP(49,47,40,38),lookP(50,47,60,38)] } },
    };
  } },
};
// ---- fun maps (Elimination: no buying, the map decides the guns) ----
const sym=(f)=>{ f(false); };
Object.assign(MAPS,{
 piscina:{ id:'fy_piscina', name:'Piscina', theme:'resort', modes:['elim'], loadout:{armor:false, floor:true},
  desc:{pt:'Dia de piscina: duas casas, uma piscina no meio e armas espalhadas pelo chão. Corra pegar a sua.', en:'Pool day: two houses, a pool in the middle and guns lying around. Run for one.'},
  build(){
    carve(20,14,60,52,TI.DECK);
    fill(30,14,40,10); carve(31,15,38,8,TI.WOOD); carve(40,23,4,1,TI.WOOD); carve(56,23,4,1,TI.WOOD);
    fill(30,56,40,10); carve(31,57,38,8,TI.WOOD); carve(40,56,4,1,TI.WOOD); carve(56,56,4,1,TI.WOOD);
    carve(36,32,28,16,TI.POOL); carve(20,14,10,10,TI.GRASS); carve(70,14,10,10,TI.GRASS); carve(20,56,10,10,TI.GRASS); carve(70,56,10,10,TI.GRASS);
    crate(28,38,2,4); crate(70,38,2,4); crate(24,28); crate(74,28); crate(24,50); crate(74,50); crate(48,26,4,2); crate(48,52,4,2);
    crate(35,17,2,2); crate(63,17,2,2); crate(35,61,2,2); crate(63,61,2,2);
    Z={ ct:R(31,15,38,8), t:R(31,57,38,8) };
    SPOTS={ ctSpawn:row(6,i=>P(36+i*6,19)), tSpawn:row(6,i=>P(36+i*6,61)),
      floor:[['ak47',34,30],['m4',66,30],['ak47',66,50],['m4',34,50],['smg',50,30],['pump',50,50],['m24',27,34],['sks',73,46],['dbsg',27,46],['hawk',73,34],['smg',44,49],['sks',56,30]],
      roam:[P(26,40),P(74,40),P(50,29),P(50,51),P(40,40),P(60,40)] };
  } },
 geleira:{ id:'fy_geleira', name:'Geleira', theme:'ice', modes:['elim'], loadout:{armor:true, floor:true},
  desc:{pt:'Arena de gelo quadrada com caixas no centro e nos cantos. Armas no chão.', en:'A square ice arena with crates in the middle and the corners. Guns on the floor.'},
  build(){
    carve(30,20,40,40,TI.ICE);
    crate(47,34,6,2); crate(47,44,6,2); crate(42,38,2,4); crate(56,38,2,4);
    crate(34,25,3,3); crate(63,25,3,3); crate(34,52,3,3); crate(63,52,3,3); crate(32,39,2,2); crate(66,39,2,2);
    Z={ ct:R(30,20,40,5), t:R(30,55,40,5) };
    SPOTS={ ctSpawn:row(6,i=>P(36+i*5,22)), tSpawn:row(6,i=>P(36+i*5,57)),
      floor:[['ak47',45,31],['m4',55,31],['m4',45,49],['ak47',55,49],['m24',38,40],['m24',62,40],['smg',50,40],['pump',40,30],['pump',60,50]],
      roam:[P(39,40),P(61,40),P(50,31),P(50,49),P(38,28),P(62,52)] };
  } },
 ponte:{ id:'awp_ponte', name:'Ponte', theme:'harbor', modes:['elim'], loadout:{prim:'m82', armor:true},
  desc:{pt:'Todo mundo de .50 AMR. Corredor comprido com um muro no meio e caixas para se esconder.', en:'Everyone gets the .50 AMR. A long hall with a wall in the middle and crates to hide behind.'},
  build(){
    carve(10,28,80,24,TI.CONC); fill(48,28,4,8); fill(48,44,4,8);
    crate(30,33); crate(30,45); crate(68,33); crate(68,45); crate(40,39); crate(58,39); crate(20,38,2,4); crate(78,38,2,4);
    Z={ ct:R(10,28,6,24), t:R(84,28,6,24) };
    SPOTS={ ctSpawn:row(6,i=>P(12,30+i*4)), tSpawn:row(6,i=>P(87,30+i*4)), roam:[P(36,32),P(36,48),P(64,32),P(64,48),P(50,40)] };
  } },
 patio:{ id:'scout_patio', name:'Pátio', theme:'desert', modes:['elim'], loadout:{prim:'m24', sec:null, armor:false},
  desc:{pt:'Só M24 e faca. Cada base tem duas saídas laterais para um pátio com duas caixas no meio.', en:'M24 and knife only. Each base has two side exits onto a yard with two crates in the middle.'},
  build(){
    carve(25,25,50,30,TI.SAND);
    carve(8,30,12,20,TI.CONC); carve(20,31,5,4,TI.CONC); carve(20,45,5,4,TI.CONC);
    carve(80,30,12,20,TI.CONC); carve(75,31,5,4,TI.CONC); carve(75,45,5,4,TI.CONC);
    crate(43,37,3,6); crate(54,37,3,6); crate(30,27); crate(68,27); crate(30,51); crate(68,51);
    Z={ ct:R(8,30,12,20), t:R(80,30,12,20) };
    SPOTS={ ctSpawn:row(6,i=>P(11+(i%2)*5,33+Math.floor(i/2)*6)), tSpawn:row(6,i=>P(84+(i%2)*5,33+Math.floor(i/2)*6)),
      roam:[P(35,33),P(35,47),P(65,33),P(65,47),P(50,30),P(50,50)] };
  } },
});
MAPS.rio={ id:'cs_rio', name:'Rio', theme:'favela', modes:['host'],
  desc:{pt:'Favela no morro. O CT sobe da avenida pela escadaria e pelos becos; os reféns estão nas casas ao lado da quadra, no alto.', en:'A hillside favela. CTs climb from the avenue up the stairway and the alleys; the hostages are in the houses beside the court at the top.'},
  build(){
    carve(2,66,96,10,TI.ASPH);
    carve(47,20,5,46,TI.STEP);
    carve(12,40,4,26,TI.CONC); carve(12,40,20,3,TI.CONC); carve(28,22,4,20,TI.STEP); carve(28,22,20,3,TI.CONC);
    carve(84,44,4,22,TI.CONC); carve(66,44,22,3,TI.CONC); carve(66,26,4,20,TI.STEP); carve(52,26,18,3,TI.CONC);
    carve(16,52,31,3,TI.CONC); carve(52,56,32,3,TI.CONC); carve(32,34,15,3,TI.CONC); carve(52,38,14,3,TI.CONC);
    carve(38,8,24,12,TI.COURT);
    carve(16,10,12,9,TI.WOOD); carve(28,13,10,3,TI.CONC); carve(20,19,3,4,TI.STEP); carve(20,22,8,3,TI.CONC);
    carve(72,10,12,9,TI.WOOD); carve(62,13,10,3,TI.CONC); carve(76,19,3,7,TI.STEP); carve(70,26,9,3,TI.CONC);
    carve(22,44,6,6,TI.CONC); carve(22,43,2,1,TI.CONC); carve(72,48,6,6,TI.CONC); carve(72,47,2,1,TI.CONC);
    cont(20,67,4,2,1); cont(70,70,4,2,0); cont(84,67,2,4,3); cont(30,71,4,2,2); cont(58,67,4,2,4);
    crate(13,47); crate(49,44); crate(85,52); crate(30,30); crate(67,34); crate(39,12,1,4); crate(60,12,1,4); crate(44,9,2,1); crate(54,18,2,1);
    crate(18,11); crate(25,16); crate(74,11); crate(81,16); crate(40,53); crate(60,57); crate(24,46); crate(75,51);
    Z={ ct:R(36,66,28,10), t:R(38,8,24,12), rescue:R(36,66,28,10) };
    RADIOS=[P(37,18),P(31,53),P(65,57),P(26,68),P(80,46)];   // boomboxes: court corner, alleys, the avenue bar
    SPOTS={ ctSpawn:row(6,i=>P(40+i*4,71)), tSpawn:row(6,i=>P(42+i*3,14)),
      hostage:{ tHold:[lookP(21,17,21,24),lookP(77,17,77,24),lookP(49,19,49,36),lookP(30,25,30,40),lookP(68,29,68,44),lookP(43,11,49,24)],
        ctRoutes:{ west:[P(14,64),P(14,42),P(29,41),P(30,24),P(24,23),P(21,20)], main:[P(49,64),P(49,40),P(49,22),P(45,14)], east:[P(86,64),P(86,46),P(68,45),P(67,28),P(74,27),P(77,21)] },
        spots:[P(19,12),P(24,16),P(75,12),P(80,16)] } };
  } };
const MAP_ORDER=['ashfall','saltmarsh','mercy','highcrest','rio','piscina','geleira','ponte','patio'];
const MODE_PREFIX={bomb:'de',host:'cs',vip:'as',elim:'fy'};

// ---------------- A* (8 directions, no corner cutting) ----------------
function makeNav(){ const N=MW*MH, g=new Float32Array(N), from=new Int32Array(N), seen=new Uint32Array(N), closed=new Uint32Array(N); let stamp=0;
  const heap=[]; const push=(n,f)=>{ heap.push([f,n]); let i=heap.length-1; while(i>0){ const p=(i-1)>>1; if(heap[p][0]<=heap[i][0]) break; [heap[p],heap[i]]=[heap[i],heap[p]]; i=p; } };
  const pop=()=>{ const top=heap[0], last=heap.pop(); if(heap.length){ heap[0]=last; let i=0; for(;;){ const l=i*2+1, r=l+1; let m=i; if(l<heap.length&&heap[l][0]<heap[m][0]) m=l; if(r<heap.length&&heap[r][0]<heap[m][0]) m=r; if(m===i) break; [heap[m],heap[i]]=[heap[i],heap[m]]; i=m; } } return top[1]; };
  const D=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];
  const hug=new Float32Array(N); for(let y=0;y<MH;y++) for(let x=0;x<MW;x++){ let c=0; for(const [dx,dy] of D) if(blockT(x+dx,y+dy)) c++; hug[ti(x,y)]=c?.35:0; }
  function path(sx,sy,gx,gy,avoid){
    let a=snapTile(Math.floor(sx/T),Math.floor(sy/T)), b=snapTile(Math.floor(gx/T),Math.floor(gy/T)); stamp++; heap.length=0;
    const s=ti(a[0],a[1]), goal=ti(b[0],b[1]); g[s]=0; seen[s]=stamp; from[s]=-1; push(s,0); let it=0;
    while(heap.length && it++<60000){ const n=pop(); if(closed[n]===stamp) continue; closed[n]=stamp; if(n===goal) break;
      const x=n%MW, y=(n/MW)|0;
      for(const [dx,dy,c] of D){ const nx=x+dx, ny=y+dy; if(blockT(nx,ny)) continue; if(dx&&dy&&(blockT(x+dx,y)||blockT(x,y+dy))) continue;
        const m=ti(nx,ny), ng=g[n]+c+hug[m]+(avoid&&inZone(avoid,nx*T+8,ny*T+8)?60:0); if(seen[m]===stamp && ng>=g[m]) continue; seen[m]=stamp; g[m]=ng; from[m]=n;
        push(m, ng+Math.hypot(nx-b[0],ny-b[1])); } }
    if(seen[goal]!==stamp) return null;
    const out=[]; for(let n=goal;n!==-1;n=from[n]) out.push({x:(n%MW)*T+8, y:((n/MW)|0)*T+10}); out.reverse(); out[out.length-1]={x:gx,y:gy}; return out;
  }
  return { path };
}

// ---------------- rays ----------------
function castRay(x0,y0,dx,dy,maxD){
  let tx=Math.floor(x0/T), ty=Math.floor(y0/T); const sx=dx>0?1:-1, sy=dy>0?1:-1;
  const tdx=dx!==0?Math.abs(T/dx):1e9, tdy=dy!==0?Math.abs(T/dy):1e9;
  let mx=dx!==0?((dx>0?(tx+1)*T-x0:x0-tx*T)/Math.abs(dx)):1e9, my=dy!==0?((dy>0?(ty+1)*T-y0:y0-ty*T)/Math.abs(dy)):1e9, d=0;
  if(solidT(tx,ty)) return 0;
  while(d<maxD){ if(mx<my){ d=mx; mx+=tdx; tx+=sx; } else { d=my; my+=tdy; ty+=sy; } if(solidT(tx,ty)) return Math.min(d,maxD); }
  return maxD;
}
function losPx(x1,y1,x2,y2){ const dx=x2-x1, dy=y2-y1, d=Math.hypot(dx,dy); if(d<1) return true; return castRay(x1,y1,dx/d,dy/d,d)>=d-0.5; }

// ---------------- drawing ----------------
function th(x,y,k){ let h=(x*374761393 + y*668265263 + k*2246822519)|0; h=Math.imul(h^(h>>>13),1274126177); h^=h>>>16; return (h>>>0)/4294967296; }
function speck(g,px,py,cols,n,x,y,k=0){ for(let i=0;i<n;i++){ const a=th(x,y,k+i*3+1), b=th(x,y,k+i*3+2), c=th(x,y,k+i*3+3); g.fillStyle=cols[Math.floor(c*cols.length)]; g.fillRect(px+Math.floor(a*T), py+Math.floor(b*T), 1, c>.85?2:1); } }
const floorT=t=>t!==TI.WALL&&t!==TI.CRATE&&t!==TI.CONT;
function drawFloor(g,x,y,px,py){
  const t=tileAt(x,y);
  if(t===TI.SAND||t===TI.CRATE){ g.fillStyle='#8a7a56'; g.fillRect(px,py,T,T); speck(g,px,py,['#968660','#7c6d4c','#a0906a','#6e6248'],22,x,y);
    if(th(x,y,23)>.93){ g.fillStyle='#d8d0c0'; g.fillRect(px+Math.floor(th(x,y,24)*13),py+Math.floor(th(x,y,25)*13),2,1); }
    if(th(x,y,31)>.96){ g.fillStyle='#5e5a3a'; const bx=px+Math.floor(th(x,y,32)*12); g.fillRect(bx,py+7,1,3); g.fillRect(bx+2,py+6,1,4); } }
  else if(t===TI.CONC||t===TI.CONT&&THEME===THEMES.harbor){ g.fillStyle='#6a665c'; g.fillRect(px,py,T,T); g.fillStyle='#5c5850'; g.fillRect(px,py,T,1); g.fillRect(px,py,1,T);
    speck(g,px,py,['#726e63','#5e5a51','#4f4c45'],12,x,y); if(th(x,y,13)>.92){ g.fillStyle='rgba(20,18,16,.3)'; g.fillRect(px+3,py+5,7,4); } }
  else if(t===TI.DARK){ g.fillStyle='#45423c'; g.fillRect(px,py,T,T); g.fillStyle='#3a3833'; g.fillRect(px,py,T,1); g.fillRect(px,py,1,T); speck(g,px,py,['#4d4a43','#3c3a35','#55524a'],14,x,y); }
  else if(t===TI.WOOD){ g.fillStyle='#563f2c'; g.fillRect(px,py,T,T); g.fillStyle='#45321f'; for(let r=0;r<4;r++){ g.fillRect(px,py+r*4+3,T,1); g.fillRect(px+((r*5+x*7+y*3)%16),py+r*4,1,3); } speck(g,px,py,['#61472f','#4b3826'],6,x,y); }
  else if(t===TI.TILE){ for(let j=0;j<2;j++) for(let k=0;k<2;k++){ g.fillStyle=(j+k)%2?'#5d5c55':'#6c6b63'; g.fillRect(px+k*8,py+j*8,8,8); } g.fillStyle='#4a4943'; g.fillRect(px,py,T,1); g.fillRect(px,py,1,T); }
  else if(t===TI.LINO){ g.fillStyle='#86847b'; g.fillRect(px,py,T,T); g.fillStyle='#7c7a72'; g.fillRect(px+8,py,8,8); g.fillRect(px,py+8,8,8); g.fillStyle='#6c6a63'; g.fillRect(px,py,T,1); g.fillRect(px,py,1,T); speck(g,px,py,['#77756d','#8e8c83'],5,x,y); }
  else if(t===TI.ASPH||t===TI.CONT){ g.fillStyle='#2e3033'; g.fillRect(px,py,T,T); speck(g,px,py,['#36393d','#26282b','#3b3d40'],18,x,y);
    if(th(x,y,7)>.9){ g.fillStyle='#1d1e20'; let cx=px+Math.floor(th(x,y,8)*10), cy=py+3; for(let k=0;k<9;k++){ g.fillRect(cx,cy,1,1); cx+=th(x,y,20+k)>.5?1:0; cy++; } } }
  else if(t===TI.SNOW){ g.fillStyle='#d3d9df'; g.fillRect(px,py,T,T); speck(g,px,py,['#c4cbd3','#e6eaef','#b8c0c8','#dfe4ea'],20,x,y);
    if(th(x,y,33)>.94){ g.fillStyle='#a8b0b8'; g.fillRect(px+Math.floor(th(x,y,34)*12),py+Math.floor(th(x,y,35)*12),3,1); } }
  else if(t===TI.POOL){ g.fillStyle='#2f8fb8'; g.fillRect(px,py,T,T); speck(g,px,py,['#3aa0c8','#2a82aa','#4ab0d4'],10,x,y);
    const wv=(x*3+y*5)%8; g.fillStyle='rgba(220,250,255,.35)'; g.fillRect(px+wv,py+((x+y)%3)*5+3,5,1);
    if(y%4===0){ g.fillStyle='#1e6a90'; g.fillRect(px,py+7,T,2); }
    g.fillStyle='#e8f0f0'; if(tileAt(x,y-1)!==TI.POOL) g.fillRect(px,py,T,2); if(tileAt(x,y+1)!==TI.POOL) g.fillRect(px,py+T-2,T,2); if(tileAt(x-1,y)!==TI.POOL) g.fillRect(px,py,2,T); if(tileAt(x+1,y)!==TI.POOL) g.fillRect(px+T-2,py,2,T); }
  else if(t===TI.ICE){ g.fillStyle='#b4d4e6'; g.fillRect(px,py,T,T); speck(g,px,py,['#c4e0ee','#a4c6da','#d8eef8'],14,x,y);
    if(th(x,y,44)>.8){ g.fillStyle='#8ab0c8'; let cx=px+Math.floor(th(x,y,45)*12), cy=py+2; for(let k=0;k<8;k++){ g.fillRect(cx,cy,1,1); cx+=th(x,y,50+k)>.5?1:-1; cy++; } } }
  else if(t===TI.DECK){ for(let j=0;j<2;j++) for(let k=0;k<2;k++){ g.fillStyle=(j+k)%2?'#c8bea4':'#d4cab0'; g.fillRect(px+k*8,py+j*8,8,8); } g.fillStyle='#b4aa90'; g.fillRect(px,py,T,1); g.fillRect(px,py,1,T); }
  else if(t===TI.STEP){ g.fillStyle='#7a746a'; g.fillRect(px,py,T,T); g.fillStyle='#5e5850'; for(let r=3;r<T;r+=5) g.fillRect(px,py+r,T,2); g.fillStyle='#8e887c'; for(let r=0;r<T;r+=5) g.fillRect(px,py+r,T,1); speck(g,px,py,['#6a645a','#868074'],6,x,y); }
  else if(t===TI.COURT){ g.fillStyle='#3a7a5a'; g.fillRect(px,py,T,T); speck(g,px,py,['#428462','#347052'],8,x,y); g.fillStyle='#e8e8e0';
    const C=Z.t, cx=C.x+Math.floor(C.w/2), cy=C.y+Math.floor(C.h/2);
    if(x===C.x||x===C.x+C.w-1) g.fillRect(px+(x===C.x?1:T-2),py,1,T); if(y===C.y||y===C.y+C.h-1) g.fillRect(px,py+(y===C.y?1:T-2),T,1); if(x===cx) g.fillRect(px,py,2,T);
    if(Math.hypot(x-cx,y-cy)>2.5&&Math.hypot(x-cx,y-cy)<3.5) g.fillRect(px+7,py+7,2,2); }
  else if(t===TI.GRASS){ g.fillStyle='#38432a'; g.fillRect(px,py,T,T); speck(g,px,py,['#435032','#2e3822','#4d5b35','#55633a'],24,x,y); }
  else if(t===TI.WATER||t===TI.PIER){ g.fillStyle='#1b2e42'; g.fillRect(px,py,T,T); speck(g,px,py,['#203650','#172838','#24405a'],12,x,y);
    if(th(x,y,15)>.8){ g.fillStyle='#34587a'; g.fillRect(px+Math.floor(th(x,y,16)*9),py+Math.floor(th(x,y,17)*14),6,1); }
    if(t===TI.PIER){ g.fillStyle='#5e4630'; for(let r=0;r<4;r++) g.fillRect(px,py+r*4,T,3); g.fillStyle='#46321f'; g.fillRect(px+((x*5+y*3)%14),py,1,T); }
    else if(tileAt(x,y-1)!==TI.WATER&&tileAt(x,y-1)!==TI.PIER){ g.fillStyle='#6d8a98'; g.fillRect(px,py,T,2); } }
}
const FACE_H=11;
function drawWall(g,x,y,px,py){
  const H=THEME, below=floorT(tileAt(x,y+1)), above=floorT(tileAt(x,y-1)), left=floorT(tileAt(x-1,y)), right=floorT(tileAt(x+1,y));
  g.fillStyle=H.roof[th(Math.floor(x/7),Math.floor(y/6),5)>.5?0:1]; g.fillRect(px,py,T,T); speck(g,px,py,H.rs,10,x,y);
  if(th(x,y,40)>.985){ g.fillStyle='#2e2822'; g.fillRect(px+4,py+4,7,5); g.fillStyle='#5a5048'; g.fillRect(px+4,py+4,7,1); }
  if(above){ g.fillStyle=H.cap; g.fillRect(px,py,T,2); } if(left){ g.fillStyle=H.cap; g.fillRect(px,py,2,T); } if(right){ g.fillStyle=H.cap; g.fillRect(px+T-2,py,2,T); }
  if(H.tanks&&th(Math.floor(x/4),Math.floor(y/4),9)>.9&&x%4===1&&y%4===1&&!below&&!above){ g.fillStyle='#1e5a9a'; g.fillRect(px+2,py+2,11,9); g.fillStyle='#3a7ac0'; g.fillRect(px+2,py+2,11,2); g.fillStyle='#14406e'; g.fillRect(px+2,py+10,11,1); }
  if(below){ const fy=py+T-FACE_H; g.fillStyle=H.faces?H.faces[Math.floor(th(Math.floor(x/5),Math.floor(y/4),3)*H.faces.length)]:H.face; g.fillRect(px,fy,T,FACE_H); g.fillStyle=H.cap; g.fillRect(px,fy-2,T,2);
    g.fillStyle=H.line; for(let r=fy+3;r<py+T;r+=4) g.fillRect(px,r,T,1); if(THEME===THEMES.harbor){ for(let r=fy+1;r<py+T;r+=4) g.fillRect(px+((r>>2)%2?3:11),r,1,3); }
    speck(g,px,fy,H.fs,5,x,y,7);
    if(th(x,y,41)>.8 && !left && !right){ g.fillStyle='#2a2622'; g.fillRect(px+5,fy+2,6,4); g.fillStyle=THEME===THEMES.hospital?'#6a8a9a':'#4a4038'; g.fillRect(px+5,fy+2,6,1); }
    g.fillStyle=H.base; g.fillRect(px,py+T-1,T,1); }
}
function drawCrate(g,x,y,px,py){
  const up=tileAt(x,y-1)===TI.CRATE, dn=tileAt(x,y+1)===TI.CRATE, lf=tileAt(x-1,y)===TI.CRATE, rt=tileAt(x+1,y)===TI.CRATE;
  const hosp=THEME===THEMES.hospital, ice=THEME===THEMES.ice, top=hosp?'#c8ccd0':ice?'#a8d0e8':'#8a6a3e', ln=hosp?'#b4b8bc':ice?'#90bcd8':'#7a5c34', hi=hosp?'#e0e4e8':ice?'#e8f8ff':'#a8844e', sd=hosp?'#8a8e92':ice?'#6a98b8':'#5a4024', bt=hosp?'#6a6e72':ice?'#4e7a9a':'#4e3820';
  g.fillStyle=top; g.fillRect(px,py,T,T); g.fillStyle=ln; for(let r=0;r<T;r+=4) g.fillRect(px,py+r+3,T,1);
  g.fillStyle=hi; if(!up) g.fillRect(px,py,T,2); if(!lf) g.fillRect(px,py,2,T);
  g.fillStyle=sd; if(!rt) g.fillRect(px+T-2,py,2,T); if(!dn){ g.fillStyle=bt; g.fillRect(px,py+T-5,T,5); g.fillStyle=sd; g.fillRect(px,py+T-5,T,1); }
}
function drawCont(g,x,y,px,py){
  const c=CONT_COLS[contCol[ti(x,y)]], same=(a,b)=>tileAt(a,b)===TI.CONT&&contCol[ti(a,b)]===contCol[ti(x,y)];
  const up=same(x,y-1), dn=same(x,y+1), lf=same(x-1,y), rt=same(x+1,y);
  g.fillStyle=c; g.fillRect(px,py,T,T); g.fillStyle=shadeC(c,.82); for(let i=1;i<T;i+=3) g.fillRect(px+i,py,1,T);
  g.fillStyle=shadeC(c,1.25); if(!up) g.fillRect(px,py,T,2); if(!lf) g.fillRect(px,py,2,T);
  if(!dn){ g.fillStyle=shadeC(c,.55); g.fillRect(px,py+T-6,T,6); g.fillStyle=shadeC(c,.7); g.fillRect(px,py+T-6,T,1); }
  if(!rt){ g.fillStyle=shadeC(c,.65); g.fillRect(px+T-2,py,2,T); }
}
function shadeC(hex,f){ const n=parseInt(hex.slice(1),16), c=v=>Math.max(0,Math.min(255,Math.round(v*f))).toString(16).padStart(2,'0'); return '#'+c(n>>16)+c((n>>8)&255)+c(n&255); }
let MAPCV=null, RADARCV=null;
function radarCanvas(){ const cv=document.createElement('canvas'); cv.width=MW; cv.height=MH; const r=cv.getContext('2d'); const img=r.createImageData(MW,MH);
  const snow=THEME===THEMES.snow;
  for(let i=0;i<MW*MH;i++){ const t=tiles[i]; const c= t===TI.WALL?[24,22,20,200]: t===TI.CRATE||t===TI.CONT?[70,60,46,255]: t===TI.CONC||t===TI.TILE||t===TI.LINO?[98,96,90,255]: t===TI.DARK||t===TI.ASPH?[70,68,62,255]: t===TI.WOOD||t===TI.PIER?[92,72,52,255]: t===TI.WATER?[30,50,72,255]: t===TI.SNOW?[150,158,166,255]: t===TI.GRASS?[60,76,44,255]: t===TI.POOL?[50,140,180,255]: t===TI.ICE?[170,200,220,255]: t===TI.DECK?[190,180,150,255]: t===TI.STEP?[120,114,104,255]: t===TI.COURT?[58,122,90,255]:[128,114,84,255]; img.data.set(c,i*4); }
  r.putImageData(img,0,0); r.fillStyle='rgba(200,60,50,.55)'; for(const z of [Z.A,Z.B]) if(z) r.fillRect(z.x,z.y,z.w,z.h);
  r.fillStyle='rgba(230,200,70,.6)'; for(const z of [Z.exW,Z.exE]) if(z) r.fillRect(z.x,z.y,z.w,z.h);
  r.fillStyle='rgba(90,200,120,.45)'; if(Z.rescue) r.fillRect(Z.rescue.x,Z.rescue.y,Z.rescue.w,Z.rescue.h);
  return cv; }
function buildMapData(key){ tiles.fill(TI.WALL); contCol.fill(0); DECO.fill(0); contN=0; RADIOS=[]; CURMAP=MAPS[key]; THEME=THEMES[CURMAP.theme]; CURMAP.build(); if(typeof decorateMap==='function') decorateMap(key); }
function loadMap(key){ buildMapData(key); NAV=makeNav(); renderMap(); }
const THUMBS={};
function mapThumbs(){ for(const k of MAP_ORDER){ buildMapData(k); THUMBS[k]=radarCanvas().toDataURL(); } }
function renderMap(){
  MAPCV=document.createElement('canvas'); MAPCV.width=MW*T; MAPCV.height=MH*T; const g=MAPCV.getContext('2d');
  for(let y=0;y<MH;y++) for(let x=0;x<MW;x++){ const t=tileAt(x,y), px=x*T, py=y*T;
    if(t===TI.WALL) drawWall(g,x,y,px,py); else { drawFloor(g,x,y,px,py); if(t===TI.CRATE) drawCrate(g,x,y,px,py); if(t===TI.CONT) drawCont(g,x,y,px,py); } }
  for(let y=0;y<MH;y++) for(let x=0;x<MW;x++){ const t0=tileAt(x,y); if(!floorT(t0)||t0===TI.WATER) continue; const px=x*T, py=y*T;
    if(tileAt(x,y-1)===TI.WALL){ g.fillStyle='rgba(0,0,0,.28)'; g.fillRect(px,py,T,4); g.fillStyle='rgba(0,0,0,.12)'; g.fillRect(px,py+4,T,3); }
    if(tileAt(x-1,y)===TI.WALL){ g.fillStyle='rgba(0,0,0,.18)'; g.fillRect(px,py,3,T); }
    if(tileAt(x,y-1)===TI.CRATE||tileAt(x,y-1)===TI.CONT){ g.fillStyle='rgba(0,0,0,.22)'; g.fillRect(px,py,T,3); } }
  if(typeof drawDecals==='function') drawDecals(g);
  const letter=(z,s)=>{ const c=zoneCenter(z); g.save(); g.globalAlpha=.55; g.fillStyle='#b0302a'; g.font=`bold ${Math.round(54*SC)}px "Pixelify Sans", monospace`; g.textAlign='center'; g.textBaseline='middle';
    g.fillText(s,c.x-24,c.y+10); g.globalAlpha=.25; g.fillText(s,c.x-22,c.y+12); g.restore(); };
  if(Z.A) letter(Z.A,'A'); if(Z.B) letter(Z.B,'B');
  if(Z.rescue&&CURMAP.modes.includes('host')){ const z=Z.rescue; g.save(); g.strokeStyle='rgba(90,200,120,.4)'; g.lineWidth=2; g.setLineDash([6,4]); g.strokeRect(z.x*T+3,z.y*T+3,z.w*T-6,z.h*T-6); g.restore(); }
  for(const z of [Z.exW,Z.exE]){ if(!z) continue; const c=zoneCenter(z); g.save(); g.strokeStyle='rgba(230,200,70,.8)'; g.lineWidth=3; g.beginPath(); g.arc(c.x,c.y,52*SC,0,Math.PI*2); g.stroke();
    g.fillStyle='rgba(230,200,70,.85)'; g.font=`bold ${Math.round(48*SC)}px "Pixelify Sans", monospace`; g.textAlign='center'; g.textBaseline='middle'; g.fillText('H',c.x,c.y+3); g.restore(); }
  if(typeof drawProps==='function') drawProps(g);
  for(const r of RADIOS){ const x=Math.round(r.x)-6, y=Math.round(r.y)-6; g.fillStyle='rgba(0,0,0,.3)'; g.fillRect(x+1,y+8,12,2);
    g.fillStyle='#2a2a2e'; g.fillRect(x,y,12,8); g.fillStyle='#4a4a52'; g.fillRect(x,y,12,1); g.fillRect(x+3,y-2,6,1); g.fillRect(x+3,y-2,1,2); g.fillRect(x+8,y-2,1,2);
    g.fillStyle='#8a8a92'; g.fillRect(x+1,y+2,4,4); g.fillRect(x+7,y+2,4,4); g.fillStyle='#1a1a1e'; g.fillRect(x+2,y+3,2,2); g.fillRect(x+8,y+3,2,2); g.fillStyle='#e04a3a'; g.fillRect(x+5,y+1,2,1); }
  RADARCV=radarCanvas();
}
