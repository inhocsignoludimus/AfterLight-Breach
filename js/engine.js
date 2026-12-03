'use strict';
// =====================================================================
// AFTER LIGHT engine — character & weapon drawing, extracted for BREACH.
// Same code as After Light v1.14 (game.js drawHuman, attach.js/arms.js gun
// sprites, anim.js hands-on-weapon). Re-extract instead of editing by hand.
// =====================================================================
const WEAPONS = {
  hatchet: { name:'Hatchet',       dmg:19, range:22, arc:1.2, cd:.55, st:9,  knock:6, len:8,  col:'#8a8e92' },
  fists:   { name:'Fists',         dmg:6,  range:15, arc:1.1, cd:.40, st:4,  knock:3, len:0 },
  knife:   { name:'Kitchen Knife', dmg:14, range:19, arc:1.0, cd:.38, st:6,  knock:3, len:5,  col:'#c8ccd0' },
  bat:     { name:'Baseball Bat',  dmg:22, range:25, arc:1.7, cd:.70, st:12, knock:9, len:10, col:'#9a7448' },
  crowbar: { name:'Crowbar',       dmg:20, range:23, arc:1.4, cd:.60, st:10, knock:7, len:9,  col:'#8a3b30' },
  pipe:    { name:'Lead Pipe',     dmg:18, range:23, arc:1.4, cd:.60, st:10, knock:7, len:9,  col:'#71777c' },
  spiked_bat:{ name:'Spiked Bat',  dmg:30, range:25, arc:1.7, cd:.72, st:12, knock:9, len:10, col:'#8a6a44' },
  fire_axe:{ name:'Fire Axe',      dmg:30, range:24, arc:1.3, cd:.80, st:14, knock:8, len:10, col:'#7a4a2a' },
  shovel:  { name:'Shovel',        dmg:16, range:26, arc:1.3, cd:.75, st:12, knock:8, len:11, col:'#7a7e82' },
  spear:   { name:'Spear',         dmg:20, range:32, arc:.6,  cd:.55, st:8,  knock:5, len:13, col:'#7a5a38' },
  pistol:  { name:'Pistol',        dmg:34, range:280, cd:.38, spread:.13, noise:20, ranged:true, ammo:'ammo', len:4, col:'#2b2d2f' },
  shotgun: { name:'Shotgun',       dmg:13, pellets:6, range:150, cd:.95, spread:.30, noise:28, ranged:true, ammo:'shells', len:7, col:'#3a2e24' },
  ak47:    { name:'AK-47',         dmg:32, range:330, cd:.13, spread:.10, noise:36, ranged:true, ammo:'ammo_762', len:9, col:'#3a2a1e', auto:true },
  m4:      { name:'M4 Carbine',    dmg:27, range:360, cd:.10, spread:.06, noise:34, ranged:true, ammo:'ammo_556', len:9, col:'#2a2c2e', auto:true },
  sniper:  { name:'M24 Sniper Rifle', dmg:100, range:740, cd:1.5, spread:.025, noise:40, ranged:true, ammo:'rifle_ammo', len:15, col:'#2e3228' },
  rifle:   { name:'Hunting Rifle', dmg:75, range:420, cd:1.3, spread:.03, noise:36, ranged:true, ammo:'rifle_ammo', len:9, col:'#4a3a2a' },
};
const NEW_W = {
  machete:   { item:{name:'Machete', desc:'Long blade. Quick, and it cuts deep.'}, w:{ name:'Machete', dmg:24, range:23, arc:1.3, cd:.5, st:9, knock:6, len:9, col:'#b8bcc0' } },
  sledge:    { item:{name:'Sledgehammer', desc:'Slow and heavy. Whatever it hits stays down.'}, w:{ name:'Sledgehammer', dmg:40, range:25, arc:1.5, cd:1.05, st:18, knock:14, len:11, col:'#5a5e62' } },
  golf_club: { item:{name:'Golf Club', desc:'Long reach, light swing.'}, w:{ name:'Golf Club', dmg:15, range:27, arc:1.6, cd:.55, st:9, knock:7, len:11, col:'#c8ccd0' } },
  revolver:  { item:{name:'Revolver .357', desc:'Six heavy rounds. Hits hard, slow to fire.'}, w:{ name:'Revolver .357', dmg:52, range:290, cd:.7, spread:.1, noise:24, ranged:true, ammo:'ammo_357', len:5, col:'#6a6a6e' } },
  smg:       { item:{name:'SMG-9', desc:'Compact 9mm submachine gun. Hold to fire full-auto. Eats ammo.'}, w:{ name:'SMG-9', dmg:19, range:230, cd:.075, spread:.14, noise:26, ranged:true, ammo:'ammo', len:7, col:'#26282a', auto:true } },
  dbshotgun: { item:{name:'Double-Barrel Shotgun', desc:'Two barrels, wide spread. Devastating up close.'}, w:{ name:'Double-Barrel Shotgun', dmg:15, pellets:7, range:140, cd:.55, spread:.32, noise:30, ranged:true, ammo:'shells', len:10, col:'#4a3626' } },
  sks:       { item:{name:'SKS Carbine', desc:'Old semi-auto carbine. Takes 7.62mm.'}, w:{ name:'SKS Carbine', dmg:48, range:400, cd:.42, spread:.045, noise:34, ranged:true, ammo:'ammo_762', len:11, col:'#5a3e28' } },
  mosin:     { item:{name:'Mosin Rifle', desc:'A century-old bolt-action. Still kills at long range. Takes .308.'}, w:{ name:'Mosin Rifle', dmg:88, range:520, cd:1.6, spread:.025, noise:38, ranged:true, ammo:'rifle_ammo', len:13, col:'#5a4030' } },
  svd:       { item:{name:'SVD Marksman Rifle', desc:'Semi-automatic marksman rifle. Takes 7.62mm.'}, w:{ name:'SVD Marksman Rifle', dmg:72, range:620, cd:.55, spread:.03, noise:38, ranged:true, ammo:'ammo_762', len:14, col:'#3a3020' } },
  battle:    { item:{name:'Battle Rifle .308', desc:'Heavy automatic rifle. Hold to fire full-auto. Takes .308.'}, w:{ name:'Battle Rifle .308', dmg:44, range:420, cd:.11, spread:.07, noise:38, ranged:true, ammo:'rifle_ammo', len:11, col:'#2e2c26', auto:true } },
  m82:       { item:{name:'.50 Anti-Materiel Rifle', desc:'Enormous. Deafening. Nothing walks away from it. Takes .50 rounds.'}, w:{ name:'.50 Anti-Materiel Rifle', dmg:240, range:900, cd:2.2, spread:.02, noise:60, ranged:true, ammo:'ammo_50', len:16, col:'#2a2c2a' } },
  crossbow:  { item:{name:'Crossbow', desc:'Almost silent. Slow to reload. Shoots bolts.'}, w:{ name:'Crossbow', dmg:65, range:260, cd:1.8, spread:.04, noise:3, ranged:true, ammo:'bolts', len:7, col:'#6a4a2a' } },
};
for(const [id,d] of Object.entries(NEW_W)) WEAPONS[id]=d.w;
const FACE_ANG={down:Math.PI/2, up:-Math.PI/2, left:Math.PI, right:0};
function faceFromAng(a){ const c=Math.cos(a), s=Math.sin(a); return Math.abs(c)>Math.abs(s) ? (c>0?'right':'left') : (s>0?'down':'up'); }
function nvgActive(){ return false; } function gunLightOn(){ return false; }
const SKINS=['#f2cfb0','#e0b48e','#c8956a','#a8754c','#86583a','#5e3c26','#432a1a'];
const HAIRS=['#17110e','#2e1e14','#4a2e1a','#6a4424','#a8803a','#d8b860','#e8d090','#8a3a1e','#8a8680'];
const TOPS_M=['#5a4a36','#3e4a5a','#4a5a3a','#5a3a3a','#3a3a3a','#6a5a40','#2e3e4e','#5a5a52'];
const TOPS_F=['#7a3a4a','#3a6a6a','#5a3a6a','#8a5a3a','#3a4a6a','#6a6a3a','#8a3a3a','#4a6a4a'];
const PANTS=['#2f3744','#3a3a3a','#4a3e30','#2a3a4a','#4a4a52','#3a2e2a','#2e3a2e'];
const darkHex=(h,f=.75)=>{ const n=parseInt(h.slice(1),16), c=v=>Math.round(v*f).toString(16).padStart(2,'0'); return '#'+c(n>>16)+c((n>>8)&255)+c(n&255); };
const rpick=a=>a[Math.floor(Math.random()*a.length)];
function randomLook(sex){
  sex = sex || (Math.random()<.5?'m':'f');
  const skin=rpick(SKINS); let hair=rpick(HAIRS);
  let style, beard=false;
  if(sex==='m'){ style=rpick(['short','short','short','buzz','buzz','bald','long']); beard=Math.random()<.35; }
  else style=rpick(['long','long','ponytail','braid']);      // women always have long hair
  if(style==='bald') beard = beard || Math.random()<.3;
  const top=rpick(sex==='m'?TOPS_M:TOPS_F);
  return { sex, skin, hair, style, beard, jacket:top, jacketD:darkHex(top), pants:rpick(PANTS), boot:'#1c1714' };
}
function raiderLook(){ const l=randomLook(); const top=rpick(['#3b3a32','#4a3b2c','#38433a','#2e2e2e','#4a2e2e']); l.jacket=top; l.jacketD=darkHex(top); l.mask=rpick(['#7a2620','#2d2d2d','#3a4a2a']); return l; }
const FLASH_LOOK={sex:'m',skin:'#fff',hair:'#f4f4f4',style:'short',jacket:'#fff',jacketD:'#e8e8e8',pants:'#fff',boot:'#ddd'};
// wearable gear: armour = share of incoming damage it stops
const WEAR = {
  helmet_bike: { slot:'head', armor:.08, col:'#3a6a9a', name:'Bike Helmet' },
  hardhat:     { slot:'head', armor:.10, col:'#d8b030', name:'Hard Hat' },
  fire_helmet: { slot:'head', armor:.15, col:'#b02a20', name:'Firefighter Helmet' },
  mil_helmet:  { slot:'head', armor:.22, col:'#4a5a3a', name:'Military Helmet' },
  vest_light:  { slot:'body', armor:.22, col:'#36404c', name:'Ballistic Vest' },
  vest_heavy:  { slot:'body', armor:.38, col:'#3a3e2e', name:'Plate Carrier' },
  tac_vest:    { slot:'body', armor:.32, col:'#4a5236', name:'Tactical Vest' },
  pack_tac:    { slot:'back', armor:0, col:'#4e4a36', name:'Tactical Backpack', big:2 },
  pack_small:  { slot:'back', armor:0, col:'#2e5a8a', name:'Daypack', big:0 },
  pack_hiking: { slot:'back', armor:0, col:'#a8542a', name:'Hiking Backpack', big:1 },
  pack_mil:    { slot:'back', armor:0, col:'#5a6a3a', name:'Military Rucksack', big:2 },
};
function drawPack(g,x,y,id,f){
  if(!id||!WEAR[id]) return; const c=WEAR[id].col, d=darkHex(c,.7), b=WEAR[id].big, P=(a,bb,w,h,col)=>{g.fillStyle=col;g.fillRect(x+a,y+bb,w,h);};
  if(f==='up'){ P(-4,-15-b,8,8+b*2,c); P(-4,-15-b,8,1,d); P(-3,-11,6,3,d); P(-2,-10,4,1,c); if(b===2) P(-5,-9,1,4,d),P(4,-9,1,4,d); }
  else if(f==='left'||f==='right'){ const bx=f==='left'?3:-6-b; P(bx,-15-b,3+b,8+b*2,c); P(bx,-15-b,3+b,1,d); P(bx,-10,3+b,1,d); }
  else { P(-4,-14,1,5,d); P(3,-14,1,5,d); if(b) P(-5,-16,10,2,c); }
}
function armorOf(e){ return Math.min(.65,(e&&e.head?WEAR[e.head].armor:0)+(e&&e.body?WEAR[e.body].armor:0)); }

function drawWeapon(g,x,y,id,ang){
  const Wp=WEAPONS[id]; if(!Wp || !Wp.len) return;
  const c=Math.cos(ang), s=Math.sin(ang);
  const hx=x+Math.round(c*4), hy=y-9+Math.round(s*3);
  for(let i=0;i<=Wp.len;i++){
    const px=Math.round(hx+c*i), py=Math.round(hy+s*i);
    g.fillStyle = (i<2 && !Wp.ranged && id!=='knife') ? '#3b2a1c' : (Wp.ranged && i<Wp.len-3 && id!=='pistol') ? '#5a3e28' : Wp.col;
    const thick = ((id==='bat'||id==='spiked_bat') && i>Wp.len-4) || Wp.ranged;
    g.fillRect(px,py,thick?2:1,thick?2:1);
  }
  if(id==='fire_axe'){ const ex=Math.round(hx+c*Wp.len), ey=Math.round(hy+s*Wp.len); g.fillStyle='#b8bcc0'; g.fillRect(ex-1+Math.round(-s*2),ey-1+Math.round(c*2),3,3); g.fillStyle='#c8302a'; g.fillRect(ex-1,ey-1,2,2); }
}
function drawHelmet(g,x,y,id,f){
  if(!id) return; const W_=WEAR[id], c=W_.col, d=darkHex(c,.7), P=(a,b,w,h,col)=>{g.fillStyle=col;g.fillRect(x+a,y+b,w,h);};
  P(-4,-23,8,3,c); P(-3,-24,6,1,c); P(-3,-23,6,1,darkHex(c,1.2>1?1:1));
  if(id==='hardhat'){ P(-5,-20,10,1,d); P(-1,-24,2,4,darkHex(c,.85)); }
  if(id==='fire_helmet'){ P(-5,-20,10,1,d); if(f==='down'){ P(-2,-23,4,3,'#e0c060'); } else if(f==='up') P(-5,-20,10,2,d); }
  if(id==='mil_helmet'){ P(-4,-20,8,1,d); P(-2,-23,1,1,d); P(1,-22,1,1,d); }
  if(id==='helmet_bike'){ P(-2,-24,1,2,'#2a4a6a'); P(1,-24,1,2,'#2a4a6a'); }
}
function drawVest(g,x,y,id,f,side){
  if(!id) return; const c=WEAR[id].col, d=darkHex(c,.75), P=(a,b,w,h,col)=>{g.fillStyle=col;g.fillRect(x+a,y+b,w,h);};
  if(side){ P(-3,-14,7,7,c); P(-3,-14,7,1,d); if(id==='vest_heavy'){ P(-3,-11,7,2,d); P(f==='left'?-4:3,-13,1,5,d); } return; }
  if(id==='vest_heavy'){ P(-5,-14,10,7,c); P(-6,-14,1,3,c); P(5,-14,1,3,c); P(-4,-10,2,2,d); P(-1,-10,2,2,d); P(2,-10,2,2,d); P(-5,-14,10,1,d); }
  else { P(-4,-14,8,7,c); P(-4,-14,1,7,d); P(3,-14,1,7,d); if(f==='down') P(-1,-12,2,1,'#c8c8c0'); }
}
// h: {face, phase, moving, look, flash, weapon, wAng, lantern, head, body}
let CUR_H=null, ARMS2=true;
function armsOnWeapon(h){ return ARMS2 && h.weapon && h.weapon!=='fists' && WEAPONS[h.weapon] && WEAPONS[h.weapon].len; }
function drawHuman(g,x,y,h){
  const L = h.flash ? FLASH_LOOK : h.look, f=h.face, st = h.moving ? Math.round(Math.sin(h.phase)*1.6) : 0;
  const {skin,hair,jacket,jacketD,pants,boot,mask}=L, fem=L.sex==='f', style=L.style||'short';
  const longH = style==='long'||style==='braid', P=(a,b,w,hh,c)=>{g.fillStyle=c;g.fillRect(x+a,y+b,w,hh);};
  CUR_H=h; if(f==='up') drawWeapon(g,x,y,h.weapon,h.wAng,h.att);
  if(f==='left'||f==='right'){
    const m = f==='left'?-1:1;
    P(-2,-6+Math.max(0,st),3,6-Math.max(0,st),pants); P(0,-6+Math.max(0,-st),3,6-Math.max(0,-st),darkHex(pants,.8));
    P(-2+st,-1,4,1,boot); P(-st,-1,4,1,boot);
    if(fem){ P(-3,-14,6,8,jacket); P(-3,-7,6,1,jacketD); P(m<0?2:-3,-9,1,2,jacket); } else { P(-3,-14,7,8,jacket); P(-3,-7,7,1,jacketD); }
    drawVest(g,x,y,h.body,f,true); drawPack(g,x,y,h.back,f);
    if(!armsOnWeapon(h)){ P(-1+st*m*0.5,-13,2,6,jacketD); P(-1+st*m*0.5,-7,2,1,skin); }
    P(-3,-20,6,6,skin);
    const back = m<0 ? 1 : -3;
    if(style==='buzz') P(-3,-21,6,1,hair);
    else if(style!=='bald'){ P(-3,-21,6,2,hair); P(back,-20,2,3,hair);
      if(longH) P(m<0?1:-4,-19,3,7,hair);
      if(style==='ponytail') P(m<0?3:-5,-19,2,6,hair); }
    P(m<0?-3:2,-18,1,1,'#1a1412');
    if(L.beard) P(m<0?-3:-1,-16,4,2,hair);
    if(mask) P(m<0?-3:0,-16,3,2,mask);
    drawHelmet(g,x,y,h.head,f);
    if(h.lantern){ P(m*4-1,-10,3,4,'#7a5a24'); P(m*4,-9,1,2,'#ffe08a'); }
  } else {
    P(-4,-6+(st>0?st:0),3,6-(st>0?st:0),pants); P(1,-6+(st<0?-st:0),3,6-(st<0?-st:0),pants);
    P(-4,-1,3,1,boot); P(1,-1,3,1,boot);
    const ax = fem ? 4 : 5;
    if(fem){ P(-4,-14,8,8,jacket); P(-3,-10,6,1,jacketD); P(-4,-7,8,1,jacketD); } else { P(-5,-14,10,8,jacket); P(-5,-7,10,1,jacketD); }
    drawVest(g,x,y,h.body,f,false); if(f==='down') drawPack(g,x,y,h.back,f);
    if(!armsOnWeapon(h)){ P(-ax-2,-13+(st>0?1:0),2,6,jacketD); P(ax,-13+(st<0?1:0),2,6,jacketD);
    P(-ax-2,-7+(st>0?1:0),2,1,skin); P(ax,-7+(st<0?1:0),2,1,skin); }
    P(-3,-20,6,6,skin);
    if(f==='down'){
      if(style==='buzz') P(-3,-21,6,1,hair);
      else if(style==='bald') P(-1,-21,2,1,darkHex(skin,1.12>1?1:1));
      else { P(-3,-21,6,2,hair); P(-3,-20,1,1,hair); P(2,-20,1,1,hair); if(longH||style==='ponytail'){ P(-4,-20,1,longH?8:4,hair); P(3,-20,1,longH?8:4,hair); } }
      P(-2,-17,1,1,'#1a1412'); P(1,-17,1,1,'#1a1412');
      if(fem) P(-1,-15,2,1,'#9a4a4a'); else P(-1,-15,2,1,darkHex(skin,.8));
      if(L.beard){ P(-3,-16,6,2,hair); P(-2,-15,4,1,hair); }
      if(mask) P(-3,-16,6,2,mask);
    } else {
      if(style==='bald') P(-3,-21,6,5,darkHex(skin,.9));
      else if(style==='buzz') P(-3,-21,6,5,darkHex(hair,1));
      else { P(-3,-21,6,5,hair); if(longH) P(-3,-16,6,4,hair); if(style==='ponytail') P(-1,-16,2,5,hair); }
      P(-1,-14,2,1,jacketD);
    }
    if(f==='up' && armsOnWeapon(h) && typeof drawBackArms==='function') drawBackArms(g,x,y,h,st);
    if(f==='up') drawPack(g,x,y,h.back,f);
    drawHelmet(g,x,y,h.head,f);
    if(h.lantern){ P(5,-8,3,4,'#7a5a24'); P(6,-7,1,2,'#ffe08a'); }
  }
  if(h.eyes && f!=='up'){ const on=nvgActive(); if(f==='down'){ P(-3,-18,6,2,'#2a2e2a'); P(-2,-18,1,1,on?'#6aff7a':'#3a4a3a'); P(1,-18,1,1,on?'#6aff7a':'#3a4a3a'); } else { P(f==='left'?-4:1,-18,3,2,'#2a2e2a'); P(f==='left'?-4:3,-18,1,1,on?'#6aff7a':'#3a4a3a'); } }
  if(f!=='up') drawWeapon(g,x,y,h.weapon,h.wAng,h.att);
}
function drawShadow(g,x,y,rx,ry,a=.3){ g.fillStyle=`rgba(0,0,0,${a})`; g.beginPath(); g.ellipse(x,y,rx,ry,0,0,Math.PI*2); g.fill(); }
const GUNS = {
  pistol:  { L:5,  parts:[[0,5,0,'#2b2d2f'],[1,4,-1,'#3a3c3e'],[0,1,1,'#1e1e1e'],[0,0,2,'#1e1e1e']] },
  shotgun: { L:11, parts:[[-3,0,0,'#5a3e28'],[-3,-2,1,'#5a3e28'],[0,3,0,'#3a2e24'],[3,11,0,'#2a2a2a'],[4,7,1,'#6a4a30'],[0,0,1,'#3a2e24']] },
  rifle:   { L:13, parts:[[-4,0,0,'#6a4a2a'],[-4,-2,1,'#6a4a2a'],[0,5,0,'#7a5430'],[5,13,0,'#3a3a3a'],[2,2,-1,'#8a8a8a'],[0,0,1,'#6a4a2a']] },
  ak47:    { L:11, parts:[[-3,0,0,'#6a4424'],[-3,-2,1,'#6a4424'],[0,5,0,'#2a2a2a'],[1,4,-1,'#3a3a3a'],[5,8,0,'#7a5030'],[8,11,0,'#1e1e1e'],[8,8,-1,'#2a2a2a'],[1,1,1,'#5a3a20'],[1,1,2,'#5a3a20'],[3,3,1,'#242424'],[3,3,2,'#242424'],[4,4,3,'#242424']] },
  m4:      { L:11, parts:[[-3,0,0,'#1e1f20'],[-3,-3,-1,'#1e1f20'],[-3,-1,1,'#2a2c2e'],[0,5,0,'#2a2c2e'],[1,4,-1,'#3a3c3e'],[5,8,0,'#33363a'],[5,8,1,'#2a2c2e'],[8,11,0,'#161616'],[1,1,1,'#1e1f20'],[1,1,2,'#1e1f20'],[3,3,1,'#3a3a3a'],[3,3,2,'#3a3a3a'],[3,3,3,'#3a3a3a']] },
  sniper:  { L:15, parts:[[-4,0,0,'#3a4030'],[-4,-1,1,'#3a4030'],[-4,-4,-1,'#3a4030'],[0,6,0,'#2e3228'],[6,15,0,'#1e1e1e'],[3,3,1,'#242424'],[0,0,1,'#2e3228'],[11,11,1,'#2a2a2a'],[12,12,2,'#2a2a2a']] },
};
const _drawWeaponOld=drawWeapon;
drawWeapon=function(g,x,y,id,ang,att){
  const G=GUNS[id]; if(!G){ _drawWeaponOld(g,x,y,id,ang); return; }
  att=att||{};
  const c=Math.cos(ang), s=Math.sin(ang); let nx=-s, ny=c; if(ny<0||(Math.abs(ny)<.2&&nx<0)){ nx=-nx; ny=-ny; }
  const hx=x+Math.round(c*4), hy=y-9+Math.round(s*3);
  const P=(i,off,col)=>{ g.fillStyle=col; g.fillRect(Math.round(hx+c*i+nx*off),Math.round(hy+s*i+ny*off),1,1); };
  const run=(a,b,off,col)=>{ for(let i=a;i<=b;i++) P(i,off,col); };
  for(const [a,b,off,col] of G.parts) run(a,b,off,col);
  const L=G.L;
  if(att.optic){ const o=att.optic;
    if(o==='red_dot'){ run(2,3,-1,'#1e1e1e'); P(3,-2,'#1e1e1e'); P(3,-1,'#e0302a'); }
    else { const len=o==='scope_4x'?4:o==='scope_8x'?6:8, st=o==='scope_12x'?0:1; run(st,st+len,-2,'#141414'); P(st,-3,'#141414'); P(st+len,-3,'#141414'); P(st+len,-2,'#3a5a7a'); run(st+1,st+len-1,-1,'#2a2a2a'); } }
  if(att.muzzle){ const len=id==='pistol'?3:5; run(L+1,L+len,0,'#3a3a3a'); run(L+1,L+len,1,'#2a2a2a'); }
  if(att.light){ P(L-2,1,'#4a4a4a'); P(L-1,1,'#4a4a4a'); P(L-1,2,gunLightOn()?'#fff2b0':'#c8b878'); }
};
Object.assign(GUNS,{
  revolver: { L:6,  parts:[[0,6,0,'#6a6a6e'],[1,3,-1,'#5a5a5e'],[1,2,1,'#3a3a3e'],[0,0,1,'#4a3020'],[0,0,2,'#4a3020']] },
  smg:      { L:8,  parts:[[-2,0,0,'#1e1e1e'],[0,5,0,'#26282a'],[5,8,0,'#1a1a1a'],[1,4,-1,'#333'],[3,3,1,'#1e1e1e'],[3,3,2,'#1e1e1e'],[3,3,3,'#1e1e1e']] },
  dbshotgun:{ L:12, parts:[[-3,0,0,'#5a3e28'],[-3,-2,1,'#5a3e28'],[0,3,0,'#3a2e24'],[3,12,0,'#2a2a2a'],[3,12,-1,'#333'],[0,0,1,'#3a2e24']] },
  sks:      { L:12, parts:[[-4,0,0,'#6a4424'],[-4,-2,1,'#6a4424'],[0,7,0,'#6a4424'],[5,12,0,'#2a2a2a'],[1,4,-1,'#3a3a3a'],[2,2,1,'#2a2a2a']] },
  mosin:    { L:14, parts:[[-4,0,0,'#5a4030'],[-4,-2,1,'#5a4030'],[0,8,0,'#6a4a30'],[6,14,0,'#2e2e2e'],[2,2,-1,'#8a8a8a'],[2,3,-2,'#6a6a6a']] },
  svd:      { L:15, parts:[[-4,0,0,'#5a4020'],[-4,-3,1,'#5a4020'],[0,6,0,'#3a3020'],[6,15,0,'#1e1e1e'],[1,4,-1,'#2a2a2a'],[2,2,1,'#2a2a2a'],[2,2,2,'#2a2a2a']] },
  battle:   { L:12, parts:[[-4,0,0,'#2e2c26'],[-4,-2,1,'#2e2c26'],[0,6,0,'#2e2c26'],[6,12,0,'#1a1a1a'],[1,5,-1,'#3a3a36'],[3,3,1,'#1e1e1e'],[3,3,2,'#1e1e1e'],[3,3,3,'#1e1e1e']] },
  m82:      { L:17, parts:[[-5,0,0,'#2a2c2a'],[-5,-3,1,'#2a2c2a'],[0,8,0,'#2a2c2a'],[0,8,-1,'#353735'],[8,17,0,'#1a1a1a'],[16,17,-1,'#1a1a1a'],[16,17,1,'#1a1a1a'],[4,4,1,'#222'],[4,4,2,'#222']] },
  crossbow: { L:7,  parts:[[-3,0,0,'#6a4a2a'],[0,7,0,'#6a4a2a'],[6,6,-3,'#3a3a3a'],[6,6,-2,'#3a3a3a'],[6,6,-1,'#3a3a3a'],[6,6,1,'#3a3a3a'],[6,6,2,'#3a3a3a'],[6,6,3,'#3a3a3a'],[1,6,-1,'#c8c0a0']] },
});
const _drawWeaponN=drawWeapon;
const TWO_HAND_MELEE=new Set(['bat','spiked_bat','fire_axe','sledge','golf_club','pipe','crowbar','shovel','pickaxe','axe']);
function line2(g,x0,y0,x1,y1,col,w){ x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);
  const dx=Math.abs(x1-x0), dy=-Math.abs(y1-y0), sx=x0<x1?1:-1, sy=y0<y1?1:-1; let e=dx+dy; g.fillStyle=col;
  for(let k=0;k<64;k++){ g.fillRect(x0,y0,w,w); if(x0===x1&&y0===y1) break; const e2=2*e; if(e2>=dy){ e+=dy; x0+=sx; } if(e2<=dx){ e+=dx; y0+=sy; } } }
drawWeapon=function(g,x,y,id,ang,att){
  const h=CUR_H, Wp=WEAPONS[id];
  if(!ARMS2 || !h || !Wp || !Wp.len || id==='fists' || h.face==='up'){ if(h&&h.face==='up'&&ARMS2&&Wp&&Wp.len){ const kk=(h.kick||0)*2.2, rr=WEAPONS[id].ranged&&h.aim?2:0; _drawWeaponN(g,x-Math.cos(ang)*kk,y-Math.sin(ang)*kk-rr,id,ang,att); shadeGun(g,x,y-rr,id,ang); return; } _drawWeaponN(g,x,y,id,ang,att); return; }
  const L=h.flash?FLASH_LOOK:h.look, f=h.face, c=Math.cos(ang), s=Math.sin(ang);
  const kick=(h.kick||0)*2.2, bob=h.moving?Math.round(Math.sin(h.phase*2)*.6):0;
  // aiming a gun: raised to the shoulder, at eye line (stock in the shoulder, cheek on the stock)
  const side=f==='left'||f==='right', pist=id==='pistol'||id==='revolver';
  const raise = Wp.ranged && h.aim ? (side ? (pist?4:5) : 3) : 0, tuck = raise && side && !pist ? 1 : 0;
  const ox=x-c*(kick+tuck), oy=y-s*kick+bob-raise;
  const hx=ox+Math.round(c*4), hy=oy-9+Math.round(s*3);
  const GL=(typeof GUNS!=='undefined'&&GUNS[id])?GUNS[id].L:Wp.len;
  const grip=[hx+c*1, hy+s*1+1];
  let fore=null;
  if(Wp.ranged && id!=='pistol' && id!=='revolver' && GL>=6) fore=[hx+c*GL*.55, hy+s*GL*.55+1];
  else if(Wp.ranged) fore=[hx+c*2, hy+s*2+1];
  else if(TWO_HAND_MELEE.has(id)) fore=[hx+c*3.5, hy+s*3.5+1];
  // shoulders
  let sh;
  const shY=y-13+bob-(raise?1:0);
  if(f==='left'||f==='right'){ const m=f==='left'?-1:1; sh=[[x+m*1,shY],[x-m*1,shY]]; }
  else sh=[[x-4,shY],[x+3,shY]];
  const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  let sG=sh[0], sF=sh[1]; if(d(sh[1],grip)<d(sh[0],grip)){ sG=sh[1]; sF=sh[0]; }
  const sleeve=L.jacketD||'#333', skin=L.skin;
  const backArm = fore && (f==='up' ? true : false);
  // far arm first (behind the gun)
  const farIsFore = (f==='left'||f==='right');
  const sleeveArm=(S,H)=>line2(g,S[0],S[1],H[0]-0.5,H[1]-0.5,sleeve,2);
  const hand=H=>{ g.fillStyle=skin; g.fillRect(Math.round(H[0]-1),Math.round(H[1]-1),2,2); };
  // sleeves go behind the weapon, hands on top of it — keeps the gun's silhouette readable
  if(f==='down'){ // elbows out: shoulder → elbow → hand
    const el=(S,H,dir)=>[S[0]+(dir<0?0:0),(S[1]+H[1])/2+1];
    const eG=el(sG,grip,sG[0]<x?-1:1); sleeveArm(sG,eG); sleeveArm(eG,grip);
    if(fore){ const eF=el(sF,fore,sF[0]<x?-1:1); sleeveArm(sF,eF); sleeveArm(eF,fore); }
    else sleeveArm(sF,[sF[0],sF[1]+6]);
  } else { sleeveArm(sG,grip); if(fore) sleeveArm(sF,fore); else sleeveArm(sF,[sF[0]+(f==='left'?-1:1),sF[1]+6]); }
  _drawWeaponN(g,ox,oy,id,ang,att); shadeGun(g,ox,oy,id,ang);
  hand(grip); if(fore) hand(fore); else if(f==='down'){ hand([sF[0]+1,sF[1]+6]); }
  // muzzle flash
  if(h.muzzle){ const mx=hx+c*(GL+2), my=hy+s*(GL+2); g.fillStyle='rgba(255,220,120,.95)'; g.fillRect(Math.round(mx-1),Math.round(my-1),3,3);
    g.fillStyle='rgba(255,250,220,1)'; g.fillRect(Math.round(mx),Math.round(my),1,1);
    g.fillStyle='rgba(255,170,60,.8)'; g.fillRect(Math.round(mx+c*3),Math.round(my+s*3),2,2); g.fillRect(Math.round(mx-s*2),Math.round(my+c*2),1,1); g.fillRect(Math.round(mx+s*2),Math.round(my-c*2),1,1); }
  // swing smear
  if(h.smear){ g.fillStyle='rgba(255,255,255,.28)'; for(let t=-.9;t<=0;t+=.09){ const a2=ang+t, r=Wp.len+4; g.fillRect(Math.round(hx+Math.cos(a2)*r),Math.round(hy+Math.sin(a2)*r),2,2); } }
};

// light from above: lighter top edge, darker underside, a glint on metal
function shadeGun(g,x,y,id,ang){ const G=(typeof GUNS!=='undefined')&&GUNS[id]; const c=Math.cos(ang), s=Math.sin(ang); let nx=-s, ny=c; if(ny<0||(Math.abs(ny)<.2&&nx<0)){ nx=-nx; ny=-ny; }
  const hx=x+Math.round(c*4), hy=y-9+Math.round(s*3);
  if(!G){ const Wp=WEAPONS[id]; g.fillStyle='rgba(255,255,255,.35)'; for(let i=Math.max(2,Wp.len-4);i<=Wp.len;i+=2) g.fillRect(Math.round(hx+c*i),Math.round(hy+s*i),1,1); return; }
  const top=new Map(), bot=new Map();
  for(const [a,b,off] of G.parts) for(let i=a;i<=b;i++){ if(!top.has(i)||off<top.get(i)) top.set(i,off); if(!bot.has(i)||off>bot.get(i)) bot.set(i,off); }
  g.fillStyle='rgba(255,255,255,.22)'; for(const [i,off] of top) g.fillRect(Math.round(hx+c*i+nx*off),Math.round(hy+s*i+ny*off),1,1);
  g.fillStyle='rgba(0,0,0,.28)'; for(const [i,off] of bot) if(off!==top.get(i)) g.fillRect(Math.round(hx+c*i+nx*off),Math.round(hy+s*i+ny*off),1,1);
  g.fillStyle='rgba(255,255,255,.55)'; const gi=Math.round(G.L*.7); if(top.has(gi)) g.fillRect(Math.round(hx+c*gi+nx*top.get(gi)),Math.round(hy+s*gi+ny*top.get(gi)),1,1); }

// seen from behind: both elbows out, forearms angled up and in toward the weapon held in front
function drawBackArms(g,x,y,h,st){ const L=h.flash?FLASH_LOOK:h.look, sl=L.jacketD||'#333', Wp=WEAPONS[h.weapon]||{}, aim=Wp.ranged&&h.aim;
  const bob=h.moving?Math.round(Math.sin(h.phase*2)*.6):0, up=aim?2:0;
  // shoulder → elbow (out) → forearm reaching forward/in toward the weapon, hands hidden in front of the body
  for(const d of [-1,1]){ const sx=x+(d<0?-5:4), sy=y-13+bob, ex=sx, ey=sy+3-up, hx=x+(d<0?-4:3), hy=sy-1-up;
    line2(g,sx,sy,ex,ey,sl,2); line2(g,ex,ey,hx,hy,sl,2); g.fillStyle=darkHex(sl,.75); g.fillRect(ex,ey+1,2,1); }
}
