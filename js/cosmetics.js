'use strict';
// =====================================================================
// BREACH — progression and cosmetics. XP from playing → levels → a crate
// per level. Crates hold weapon finishes, knife finishes and outfits.
// Everything is visual only: no item changes damage, speed or armour.
// Saved in this browser (localStorage 'breach_prof'). No real money.
// =====================================================================
const RARITY={ c:{pt:'Comum',en:'Common',col:'#b8b4a8',w:58}, u:{pt:'Incomum',en:'Uncommon',col:'#5aa0e0',w:26}, r:{pt:'Raro',en:'Rare',col:'#a070f0',w:11}, e:{pt:'Épico',en:'Epic',col:'#ec5ab8',w:4}, l:{pt:'Lendário',en:'Legendary',col:'#f2c440',w:1} };
const RAR_ORDER=['c','u','r','e','l'];
// [dark, main, accent]
const FINISH={
  areia:{n:'Areia|Sand',r:'c',c:['#3a2e1e','#a08a5e','#c8b080']}, oliva:{n:'Oliva|Olive',r:'c',c:['#262a1a','#5e6438','#8a9058']},
  urbano:{n:'Urbano|Urban',r:'c',c:['#202226','#62666c','#9aa0a6']}, floresta:{n:'Floresta|Forest',r:'c',c:['#1e2818','#405434','#6e7a44']},
  artico:{n:'Ártico|Arctic',r:'u',c:['#7a8088','#d8dde2','#ffffff']}, oceano:{n:'Oceano|Ocean',r:'u',c:['#142640','#2e6aa8','#7ab8e8']}, ferrugem:{n:'Ferrugem|Rust',r:'u',c:['#3a1e14','#8a4a2a','#c8743a']},
  carmesim:{n:'Carmesim|Crimson',r:'r',c:['#1a1012','#a01e26','#e8484a']}, noite:{n:'Meia-noite|Midnight',r:'r',c:['#141018','#3e305e','#8a6ac8']}, menta:{n:'Menta|Mint',r:'r',c:['#1e3a34','#46b096','#aef0da']},
  neon:{n:'Neon',r:'e',c:['#16141e','#e040c0','#40e8f0']}, tigre:{n:'Tigre|Tiger',r:'e',c:['#1a1410','#e0801e','#f8c060']},
  ouro:{n:'Ouro|Gold',r:'l',c:['#6a4a10','#d8a830','#fff0a0']}, cromo:{n:'Cromo|Chrome',r:'l',c:['#3a4048','#b8c4d0','#ffffff']},
};
const OUTFIT={
  ct:{ urbano:{n:'Patrulha urbana|Urban patrol',r:'c',j:'#4a4e54',p:'#2e3034',h:'#3a3e44'}, selva:{n:'Selva|Jungle',r:'u',j:'#3e4a2e',p:'#2e3424',h:'#4a5a3a'},
       artico:{n:'Ártico|Arctic',r:'r',j:'#d8dce0',p:'#a8aeb4',h:'#eef1f4'}, noite:{n:'Operação noturna|Night ops',r:'e',j:'#1a1a20',p:'#101014',h:'#24242c'},
       elite:{n:'Elite dourada|Gold elite',r:'l',j:'#1e2a4a',p:'#141c30',h:'#d8a830'} },
  t:{ deserto:{n:'Nômade|Nomad',r:'c',j:'#a08a5e',p:'#6a5a3a',m:'#c8b080'}, guerrilha:{n:'Guerrilha|Guerrilla',r:'u',j:'#3e4a2e',p:'#2e3424',m:'#2a3a22'},
      motoqueiro:{n:'Motoqueiro|Biker',r:'r',j:'#1e1a18',p:'#2a2622',m:'#b02a22'}, fantasma:{n:'Fantasma|Ghost',r:'e',j:'#e4e4e0',p:'#c4c4c0',m:'#ffffff'},
      rei:{n:'Rei do Cais|Dock king',r:'l',j:'#5a1e2a',p:'#2a1018',m:'#d8a830'} },
};
const SKIN_WEAPONS=['t9','p45','hawk','smg','dbsg','pump','ak47','m4','sks','m24','m82','knife'];
const nm=s=>{ const p=s.split('|'); return SET.lang==='pt'?p[0]:(p[1]||p[0]); };
for(const s of ['ct','t']) for(const [k,o] of Object.entries(OUTFIT[s])) WEAR['hel_'+k]={slot:'head',armor:0,col:o.h||'#4a5a3a',name:''};

// ---------------- profile ----------------
const PROF=(()=>{ const d={xp:0,level:1,boxes:1,owned:{},equip:{},opened:0}; try{ return Object.assign(d,JSON.parse(localStorage.getItem('breach_prof')||'{}')); }catch(e){ return d; } })();
function saveProf(){ try{ localStorage.setItem('breach_prof',JSON.stringify(PROF)); }catch(e){} }
const xpNeed=l=>600+200*l;
let XP_MATCH={xp:0,levels:0,boxes:0};
function addXP(n,why){
  if(!n) return; PROF.xp+=n; XP_MATCH.xp+=n; let up=false;
  while(PROF.xp>=xpNeed(PROF.level)){ PROF.xp-=xpNeed(PROF.level); PROF.level++; PROF.boxes++; XP_MATCH.levels++; XP_MATCH.boxes++; up=true; }
  saveProf();
  if(up&&typeof toast==='function'){ toast((SET.lang==='pt'?'Nível ':'Level ')+PROF.level+'! +1 '+(SET.lang==='pt'?'caixa':'crate')); try{ SFX.jingle(true); }catch(e){} }
}

// ---------------- items ----------------
const itemKey=it=>it.t==='w'?`w:${it.w}:${it.f}`:`o:${it.s}:${it.o}`;
function itemFromKey(k){ const p=k.split(':'); return p[0]==='w'?{t:'w',w:p[1],f:p[2]}:{t:'o',s:p[1],o:p[2]}; }
const itemRar=it=>it.t==='w'?FINISH[it.f].r:OUTFIT[it.s][it.o].r;
function itemName(it){ if(it.t==='w'){ const W=GW[it.w]; return `${wName(W)} | ${nm(FINISH[it.f].n)}`; } return `${it.s==='ct'?'CT':'TR'} | ${nm(OUTFIT[it.s][it.o].n)}`; }
const POOL={}; for(const r of RAR_ORDER) POOL[r]=[];
for(const w of SKIN_WEAPONS) for(const [f,F] of Object.entries(FINISH)) POOL[F.r].push({t:'w',w,f});
for(const s of ['ct','t']) for(const [o,O] of Object.entries(OUTFIT[s])) for(let k=0;k<8;k++) POOL[O.r].push({t:'o',s,o});   // outfits come up about as often as a weapon finish of the same grade
function rollRarity(){ let x=Math.random()*100; for(const r of RAR_ORDER){ x-=RARITY[r].w; if(x<0) return r; } return 'c'; }
function rollItem(){ const r=rollRarity(); return {...pick(POOL[r])}; }
function openCrate(){ if(PROF.boxes<=0) return null; PROF.boxes--; PROF.opened++; const it=rollItem(), k=itemKey(it), dup=!!PROF.owned[k];
  PROF.owned[k]=(PROF.owned[k]||0)+1; if(dup) addXP(150,'dup'); saveProf(); return {it,dup}; }
function equipItem(it){ if(it.t==='w') PROF.equip['w:'+it.w]=it.f; else PROF.equip['o:'+it.s]=it.o; saveProf(); }
function unequip(slot){ delete PROF.equip[slot]; saveProf(); }

// ---------------- applying them ----------------
function finishFor(a,wid){ if(a===PLAYER){ const f=PROF.equip['w:'+wid]; return f&&FINISH[f]?FINISH[f]:null; } if(a.cos&&a.cos.eq){ const f=a.cos.eq['w:'+wid]; return f&&FINISH[f]?FINISH[f]:null; } return a.cos&&a.cos.f?FINISH[a.cos.f]:null; }
function outfitFor(a,side){ const k=a===PLAYER?PROF.equip['o:'+side]:a.cos&&a.cos.eq?a.cos.eq['o:'+side]:a.cos&&a.cos.o&&a.cos.o[side]; return k&&OUTFIT[side][k]?{k,...OUTFIT[side][k]}:null; }
function botCosmetics(a){ a.cos={ f:Math.random()<.35?pick(Object.keys(FINISH).filter(k=>FINISH[k].r!=='l'||Math.random()<.2)):null,
  o:{ ct:Math.random()<.3?pick(Object.keys(OUTFIT.ct)):null, t:Math.random()<.3?pick(Object.keys(OUTFIT.t)):null } }; }
function applyOutfit(a){ const o=outfitFor(a,sideOf(a)); a.helId=null; if(!o||a.isVip) return; const l=a.look; l.jacket=o.j; l.jacketD=darkHex(o.j); l.pants=o.p; if(o.m) l.mask=o.m; if(o.h) a.helId='hel_'+o.k; }
// recolour a gun sprite: very dark parts → dark, the body → main, light bits and wood → accent
const SK_CACHE=new Map();
function lum(hex){ const n=parseInt(hex.slice(1),16); return ((n>>16)*.3+((n>>8)&255)*.59+(n&255)*.11)/255; }
function warm(hex){ const n=parseInt(hex.slice(1),16); return (n>>16)-(n&255); }
function skinnedGun(id,F){ const key=id+F.c.join(); if(SK_CACHE.has(key)) return SK_CACHE.get(key); const G=GUNS[id];
  const g={L:G.L,parts:G.parts.map(([a,b,off,col])=>{ const L=lum(col); const c= L<.09?F.c[0] : (warm(col)>25||L>.4)?F.c[2] : F.c[1]; return [a,b,off,c]; })};
  SK_CACHE.set(key,g); return g; }
let PREVIEW_FINISH=null;
{ const base=drawWeapon;
  drawWeapon=function(g,x,y,id,ang,att){ const F=(CUR_H&&CUR_H.finish)||PREVIEW_FINISH; if(!F) return base(g,x,y,id,ang,att);
    if(GUNS[id]){ const o=GUNS[id]; GUNS[id]=skinnedGun(id,F); try{ base(g,x,y,id,ang,att); } finally{ GUNS[id]=o; } return; }
    if(WEAPONS[id]){ const o=WEAPONS[id].col; WEAPONS[id].col=F.c[1]; try{ base(g,x,y,id,ang,att); } finally{ WEAPONS[id].col=o; } return; }
    base(g,x,y,id,ang,att); }; }

// ---------------- little pictures for menus ----------------
function previewItem(it,big){
  const cv=document.createElement('canvas'), g=cv.getContext('2d');
  let k=big?5:3.4;
  if(it.t==='w'){ const spr=GW[it.w].spr, L=GUNS[spr]?GUNS[spr].L:(WEAPONS[spr]&&WEAPONS[spr].len)||6, back=GUNS[spr]?5:0; cv.width=L+back+6; cv.height=9;
    PREVIEW_FINISH=FINISH[it.f]; CUR_H=null; drawWeapon(g,back-2,13,spr,0); PREVIEW_FINISH=null; k*=L<8?1.6:1; }
  else { cv.width=22; cv.height=30; const O=OUTFIT[it.s][it.o], l=it.s==='ct'?{sex:'m',skin:'#c8956a',hair:'#2e1e14',style:'short',jacket:O.j,jacketD:darkHex(O.j),pants:O.p,boot:'#141414'}:{sex:'m',skin:'#a8754c',hair:'#17110e',style:'short',jacket:O.j,jacketD:darkHex(O.j),pants:O.p,boot:'#1c1714',mask:O.m};
    CUR_H=null; k=big?3:2; drawHuman(g,11,28,{face:'down',phase:0,moving:false,look:l,head:it.s==='ct'?'hel_'+it.o:null,body:it.s==='ct'?'tac_vest':null,weapon:'fists',wAng:0}); }
  cv.className='px'; cv.style.width=Math.round(cv.width*k)+'px'; cv.style.height=Math.round(cv.height*k)+'px'; return cv;
}
