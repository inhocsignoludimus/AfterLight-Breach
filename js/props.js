'use strict';
// =====================================================================
// AFTER LIGHT engine — props (furniture, cars, trees, street clutter), extracted
// for BREACH: game.js drawObj/makeTrees, vehicles.js vehSprite, decor.js drawDecor.
// Re-extract instead of editing by hand.
// =====================================================================
const PROPV={x:-1e9,y:-1e9};   // the viewer (trees fade when you walk behind them)
function isPowered(){ return false; }
function shade(hex,f){ const n=parseInt(hex.slice(1),16); const c=v=>Math.max(0,Math.min(255,Math.round(v*f)));
  return `rgb(${c(n>>16)},${c((n>>8)&255)},${c(n&255)})`; }
let treeSprites;
function makeTrees(){
  const pal=[ ['#2b3a20','#384a27','#46592f','#56693a'], ['#3a3a1f','#4d4c27','#605e30','#77733c'], ['#26331f','#314227','#3d5230','#4b6238'] ];
  treeSprites = pal.map((cols,v)=>{
    const c=document.createElement('canvas'); c.width=36; c.height=44; const g=c.getContext('2d');
    g.fillStyle='#3e2c20'; g.fillRect(16,26,4,16); g.fillStyle='#2d2018'; g.fillRect(19,28,1,14); g.fillRect(14,40,8,2);
    for(let y=0;y<34;y+=2) for(let x=0;x<36;x+=2){
      const d=Math.hypot(x+1-18,(y+1-16)*1.1); const edge=14-th(x,y,v+40)*4;
      if(d<edge){ const light = 1-((x-18)+(y-16))/40 - d/40 + th(x,y,v+50)*.35; g.fillStyle=cols[Math.max(0,Math.min(3,Math.floor(light*2.6)))]; g.fillRect(x,y,2,2); }
    }
    return c;
  });
}

const VEH_CACHE = new Map();
const VEH_KINDS = {
  sedan:  { name:'Old Sedan',      w:26, h:52, max:150, acc:95,  turn:2.3, fuelUse:.010, seats:true, trunk:10, land:true },
  pickup: { name:'Old Pickup',     w:28, h:62, max:140, acc:90,  turn:2.1, fuelUse:.012, trunk:16, land:true, tow:true },
  van:    { name:'Van',            w:28, h:58, max:125, acc:80,  turn:1.9, fuelUse:.013, trunk:20, land:true },
  moto:   { name:'Motorcycle',     w:10, h:24, max:160, acc:120, turn:3.6, fuelUse:.006, trunk:3,  land:true, small:true },
  camper: { name:'Camper Trailer', w:30, h:58, trunk:24, trailer:true, land:true },
  boat:   { name:'Motor Boat',     w:24, h:54, max:115, acc:60,  turn:1.6, fuelUse:.011, trunk:8,  water:true },
};
function vshade(hex,f){ const n=parseInt(hex.slice(1),16); const c=v=>Math.max(0,Math.min(255,Math.round(v*f)));
  return '#'+[c(n>>16),c((n>>8)&255),c(n&255)].map(v=>v.toString(16).padStart(2,'0')).join(''); }
function vehSprite(kind, col, wreck, seed=1){
  const key=kind+col+(wreck?'w'+(seed%7):'');
  if(VEH_CACHE.has(key)) return VEH_CACHE.get(key);
  const K=VEH_KINDS[kind]||VEH_KINDS.sedan, c=document.createElement('canvas'); c.width=K.w; c.height=K.h;
  const g=c.getContext('2d'), R=(x,y,w,h,cc)=>{ g.fillStyle=cc; g.fillRect(x,y,w,h); };
  let s=seed*9301+49297; const rnd=()=>((s=(s*9301+49297)%233280)/233280);
  const body=wreck?vshade(col,.8):col, lt=vshade(body,1.18), dk=vshade(body,.68), glass=wreck?'#0e1318':'#1c2a36', gl='#4a6478', OUT='#100d0c';
  const W=K.w, H=K.h;
  if(kind==='sedan'||kind==='pickup'||kind==='van'){
    // wheels
    for(const y of [8, H-17]){ R(0,y,2,9,'#121212'); R(W-2,y,2,9,'#121212'); }
    R(2,1,W-4,H-2,OUT); R(1,3,W-2,H-6,OUT);
    R(3,2,W-6,H-4,body); R(2,4,W-4,H-8,body);
    R(2,4,1,H-8,lt); R(W-3,4,1,H-8,dk);                // light from the left
    if(kind==='sedan'){
      R(4,14,W-8,7,glass); R(5,15,6,1,gl);              // windscreen
      R(4,21,W-8,16,lt); R(4,21,W-8,1,vshade(body,1.3)); // roof
      R(3,15,1,22,glass); R(W-4,15,1,22,glass);          // side windows
      R(4,37,W-8,5,glass); R(Math.floor(W/2)-1,4,2,9,dk); // rear window + hood crease
    } else if(kind==='pickup'){
      R(4,15,W-8,6,glass); R(5,16,6,1,gl);
      R(4,21,W-8,10,lt); R(3,16,1,14,glass); R(W-4,16,1,14,glass); R(4,31,W-8,2,glass);
      R(3,34,W-6,H-37,vshade(body,.9)); R(5,35,W-10,H-40,'#2a2420');  // load bed
      for(let y=37;y<H-6;y+=4) R(5,y,W-10,1,'#3a322a');
      R(3,H-5,W-6,2,dk); R(Math.floor(W/2)-1,4,2,10,dk);
    } else {
      R(4,8,W-8,6,glass); R(5,9,6,1,gl);
      R(4,14,W-8,H-18,lt); for(let y=18;y<H-8;y+=6) R(6,y,W-12,1,dk);
      R(3,9,1,12,glass); R(W-4,9,1,12,glass);
    }
    R(1,16,2,2,body); R(W-3,16,2,2,body);               // mirrors
    R(4,2,4,2,wreck?'#5a5a50':'#e8e0b0'); R(W-8,2,4,2,wreck?'#5a5a50':'#e8e0b0');
    R(4,H-3,4,1,'#8a1c18'); R(W-8,H-3,4,1,'#8a1c18');
  } else if(kind==='moto'){
    R(3,0,4,7,'#141414'); R(4,1,2,5,'#2a2a2a');         // front wheel
    R(0,7,10,1,'#3a3a3a'); R(0,7,1,2,'#222'); R(9,7,1,2,'#222'); // handlebar
    R(4,6,2,3,'#555');
    R(2,9,6,6,body); R(2,9,6,1,lt); R(7,10,1,5,dk);      // tank
    R(3,15,4,5,'#2a2220'); R(3,15,4,1,'#3e3430');        // seat
    R(3,18,4,6,'#141414'); R(4,19,2,4,'#2a2a2a');        // rear wheel
    R(7,17,2,4,'#7a7a70');                               // exhaust
  } else if(kind==='camper'){
    R(13,0,4,7,'#3a3a3a'); R(14,0,2,2,'#555');           // tow hitch
    for(const y of [H-22]) { R(0,y,2,10,'#121212'); R(W-2,y,2,10,'#121212'); }
    R(2,6,W-4,H-7,OUT); R(3,7,W-6,H-9,'#d8d0bc'); R(3,7,1,H-9,'#ece6d6'); R(W-4,7,1,H-9,'#a8a090');
    R(3,20,W-6,3,body); R(3,24,W-6,1,dk);                 // stripe
    R(8,12,6,4,'#8a8a80'); R(17,34,6,4,'#8a8a80');       // roof vents
    R(3,30,1,8,'#1c2a36'); R(W-4,30,1,8,'#1c2a36');
    R(9,H-4,12,2,'#8a1c18');
  } else if(kind==='boat'){
    for(let y=0;y<14;y++){ const hw=Math.round(2+y*(W/2-2)/14); R(W/2-hw,y,hw*2,1,y<2?OUT:'#d8d4c8'); R(W/2-hw,y,1,1,OUT); R(W/2+hw-1,y,1,1,OUT); }
    R(0,14,W,H-18,OUT); R(1,14,W-2,H-19,'#d8d4c8'); R(1,14,1,H-19,'#f0ece4'); R(W-2,14,1,H-19,'#a8a49a');
    R(3,10,W-6,H-16,'#8a6a44'); for(let y=12;y<H-8;y+=3) R(3,y,W-6,1,'#6e5232');
    R(1,22,W-2,2,body);                                    // stripe
    R(5,18,W-10,3,'#3a2e24'); R(5,32,W-10,3,'#3a2e24');   // benches
    R(W/2-3,H-6,6,6,'#2a2c2e'); R(W/2-2,H-6,4,2,'#4a4c4e'); // outboard motor
    R(5,6,W-10,4,'#1c2a36');                               // windscreen
  }
  if(wreck){
    for(let k=0;k<26;k++){ const x=2+Math.floor(rnd()*(W-4)), y=3+Math.floor(rnd()*(H-6)); const p=g.getImageData(x,y,1,1).data; if(p[3]<200) continue;
      R(x,y,1+(rnd()>.7?1:0),1, rnd()>.5?'#5a3018':'#3e2210'); }
    for(let k=0;k<5;k++){ const x=4+Math.floor(rnd()*(W-8)), y=14+Math.floor(rnd()*14); R(x,y,1,1,'#6a8494'); }
    g.globalCompositeOperation='source-atop'; g.fillStyle='rgba(30,24,16,.18)'; g.fillRect(0,0,W,H); g.globalCompositeOperation='source-over';
  }
  VEH_CACHE.set(key,c); return c;
}

// ------------------------------------------------------------------
// Drivable vehicles
// ------------------------------------------------------------------
const DECOR_SOLID = new Set(['chair','armchair','ctable','bookcase','nightstand','wardrobe','stove','sink','bathtub','plant','flamp','filing','cooler','pallet','drum','mailbox','bin','hedge','bush_b','washer']);
function drawObj(g,o,sx,sy,now){
  const P=(a,b,w,h,c)=>{g.fillStyle=c;g.fillRect(sx+a,sy+b,w,h);};
  switch(o.type){
    case 'tree': {
      let a=1;
      if(PROPV.y<o.sortY && Math.abs(PROPV.x-(o.x*T+8))<17 && PROPV.y>o.y*T-30) a=0.45;
      g.globalAlpha=a; g.drawImage(treeSprites[o.v], sx+8-18, sy+14-44); g.globalAlpha=1; break; }
    case 'pcorpse':
    case 'body': {
      const pl=o.pal, Q=(a,b,w,h,c)=>P(o.dir>0?a:16-a-w,b,w,h,c);
      Q(2,10,13,4,'rgba(70,10,8,.55)');
      Q(1,7,4,4,pl.skin); if(pl.style!=='bald') Q(1,7,2,4,pl.hair); if(pl.style==='long'||pl.style==='braid'||pl.style==='ponytail') Q(0,6,2,7,pl.hair); if(pl.mask) Q(3,9,2,2,pl.mask);
      Q(5,6,6,6,pl.jacket); Q(6,11,4,1,pl.jacketD); Q(11,7,4,4,pl.pants); Q(15,7,1,4,pl.boot);
      break; }
    case 'firetruck': {
      P(0,-4,32,82,'#a8221a'); P(0,-4,32,3,'#c83a2a'); P(2,58,28,18,'#8a1a14'); P(4,62,24,8,'#1c242c'); P(5,63,6,2,'#3a4a58');
      for(let k=0;k<6;k++) P(6,2+k*9,20,1,'#b8bcc0'); P(6,2,1,50,'#b8bcc0'); P(25,2,1,50,'#b8bcc0');
      P(3,76,6,4,'#e8d070'); P(23,76,6,4,'#e8d070'); P(12,57,8,2,(Math.floor(now/400)%2&&isPowered(o))?'#ff4a3a':'#5a1a14');
      P(-1,10,2,8,'#151515'); P(31,10,2,8,'#151515'); P(-1,50,2,8,'#151515'); P(31,50,2,8,'#151515');
      if(o.searched) P(26,64,4,10,'#1a1410');
      break; }
    case 'fountain':
      P(0,0,32,30,'#6a6a64'); P(0,0,32,2,'#8a8a84'); P(3,3,26,24,'#2e4e66'); P(5,5,22,4,'#3e6a88'); P(13,8,6,14,'#7a7a74'); P(14,5,4,4,'#9a9a94');
      if(Math.floor(now/300)%2) P(10,12,2,1,'#8ab0c8'); else P(20,16,2,1,'#8ab0c8');
      break;
    case 'shipping': {
      const c=o.c||'#8a3a2a';
      P(0,-6,32,20,c); P(0,-6,32,2,shade(c,1.25)); for(let k=2;k<32;k+=3) P(k,-3,1,16,shade(c,.75)); P(0,13,32,1,shade(c,.55));
      P(28,-2,2,12,shade(c,.6)); if(o.searched) P(29,-2,3,12,'#111');
      break; }
    case 'boat': {
      const c=o.c; P(2,0,12,44,c); P(3,-2,10,3,c); P(5,-4,6,2,c); P(2,0,1,44,shade(c,.7)); P(13,0,1,44,shade(c,.7));
      P(4,6,8,14,'#5a4630'); P(5,8,6,8,'#2a3a4a'); P(4,26,8,14,'#6a5238'); P(2,44,12,2,'#2a2a2a');
      if(o.searched) P(6,28,4,6,'#1a1410');
      break; }
    case 'storage':
      P(1,0,14,14,'#7a5a34'); P(1,0,14,3,'#8f6b40'); P(1,6,14,1,'#5a4224'); P(6,4,4,3,'#a8a8a0'); P(7,5,2,1,'#3a3a3a'); P(1,13,14,1,'#4e381f'); if(o.code){ P(6,3,4,2,'#9aa0a6'); P(5,5,6,5,'#c8a040'); P(7,7,2,2,'#2a2a2a'); }
      break;
    case 'stash':
      P(1,-2,30,16,'#6a4a2a'); P(1,-2,30,4,'#8a6438'); P(1,2,30,1,'#4a321c'); P(1,8,30,1,'#5a3e22');
      P(3,-2,2,16,'#3a3a36'); P(27,-2,2,16,'#3a3a36'); P(14,1,4,4,'#a8a8a0'); P(15,3,2,1,'#3a3a3a'); P(1,13,30,1,'#3a2614'); if(o.code){ P(14,0,4,2,'#9aa0a6'); P(13,2,6,5,'#c8a040'); P(15,4,2,2,'#2a2a2a'); }
      break;
    case 'cache': {
      const near=Math.hypot(PROPV.x-(o.x*T+8),PROPV.y-(o.y*T+8))<5*T;
      g.globalAlpha=near?.95:.55; P(2,6,12,6,'#4a3a26'); P(4,5,8,1,'#5a4830'); P(3,8,2,1,'#6a5838'); P(10,9,2,1,'#3a2c1c'); P(7,7,1,1,'#7a6a48'); g.globalAlpha=1;
      break; }
    case 'pile':
      P(3,8,10,6,'#4a4034'); P(4,7,8,2,'#5e5242'); P(2,11,5,3,'#6a5a3a'); P(9,10,5,4,'#3a4a5a'); P(10,10,3,1,'#5a6a7a'); P(5,9,2,1,'#8a7a5a');
      break;
    case 'milcrate':
      P(1,1,14,12,'#4a5236'); P(1,1,14,2,'#5e6844'); P(1,6,14,1,'#363c26'); P(2,1,1,12,'#363c26'); P(13,1,1,12,'#363c26'); P(5,8,6,3,'#2e3420'); P(6,9,4,1,'#c8c0a0'); P(1,13,14,1,'#2a2e1e');
      if(o.searched) P(2,1,12,2,'#1e2214'); break;
    case 'ammobox':
      P(3,5,10,8,'#4a5236'); P(3,5,10,2,'#5e6844'); P(6,3,4,2,'#2a2a22'); P(5,9,6,2,'#c8a040'); P(3,13,10,1,'#2a2e1e'); if(o.searched) P(4,5,8,1,'#1e2214'); break;
    case 'gunrack':
      P(1,-6,14,19,'#3a3a34'); P(1,-6,14,2,'#4a4a44'); for(let k=0;k<(o.searched?1:4);k++){ P(3+k*3,-3,1,12,'#2a2a2a'); P(3+k*3,5,2,3,'#4a3a2a'); } P(1,12,14,1,'#2a2a24'); break;
    case 'sandbag':
      for(let r=0;r<2;r++) for(let k=0;k<4;k++) P((r?4:0)+k*7,4+r*4,7,5,(k+r)%2?'#8a7a56':'#7a6a4a'); P(0,12,32,1,'#4a3e2a'); break;
    case 'miltent':
      P(0,2,32,12,'#4a5236'); P(2,0,28,3,'#5e6844'); P(0,13,32,1,'#2a2e1e'); P(13,5,6,9,'#1e2214'); P(15,0,2,2,'#363c26'); break;
    case 'lamp': { const on=isPowered(o);
      P(7,2,2,11,'#3a3a3a'); P(5,12,6,2,'#2a2a2a'); P(3,-4,10,6,on?'#f0d890':'#8a7a5a'); P(4,-5,8,1,on?'#fff2c0':'#a08e6a'); if(on) P(6,2,4,1,'#ffe8a0');
      break; }
    case 'generator': {
      const j = o.on ? Math.round(Math.sin(now*0.08)) : 0;
      P(1,1+j,14,12,'#c8a030'); P(1,1+j,14,2,'#e0b840'); P(3,4+j,7,6,'#3a3a3a'); P(4,5+j,5,1,'#5a5a5a'); P(4,7+j,5,1,'#5a5a5a');
      P(11,-3+j,2,5,'#2a2a2a'); P(12,4+j,2,2,o.on?'#5aff5a':'#5a2a2a'); P(1,13,14,1,'#7a6020');
      if(o.on && Math.floor(now/120)%3===0){ g.fillStyle='rgba(120,120,120,.5)'; g.fillRect(sx+11,sy-7,3,3); }
      break; }
    case 'solar':
      P(0,6,16,6,'#2a2e33'); P(1,0,14,8,'#1e3a5a'); for(let k=0;k<4;k++) P(1+k*4,0,1,8,'#4a6a8a'); P(1,3,14,1,'#4a6a8a'); P(2,1,3,1,'#8ab0d0');
      P(3,12,2,2,'#3a3a3a'); P(11,12,2,2,'#3a3a3a');
      break;
    case 'battery': {
      P(2,1,12,13,'#3a4048'); P(2,1,12,2,'#5a6068'); P(4,-1,2,2,'#c8302a'); P(10,-1,2,2,'#2a2a2a');
      const c=Math.round(8*(o.charge||0)/100); P(4,5,8,6,'#1a1e22'); P(4,11-Math.min(6,Math.round(6*(o.charge||0)/100)),8,Math.min(6,Math.round(6*(o.charge||0)/100)),(o.charge||0)>25?'#5ad05a':'#d0a03a');
      break; }
    case 'cabinet':
      P(1,-3,14,4,'#43301f'); P(1,1,14,13,'#5f432b'); P(1,1,14,1,'#76553a');
      P(2,5,12,1,'#3a281a'); P(2,9,12,1,'#3a281a'); P(7,3,2,1,'#b0904f'); P(7,7,2,1,'#b0904f'); P(7,11,2,1,'#b0904f');
      if(o.searched){ P(2,10,12,4,'#2a1d13'); P(2,13,12,2,'#6b4c30'); }
      break;
    case 'dresser':
      P(1,-2,14,3,'#4a2f22'); P(1,1,14,13,'#6a4030'); P(2,4,5,4,'#5a3424'); P(9,4,5,4,'#5a3424'); P(2,9,12,4,'#5a3424');
      P(4,6,1,1,'#c8a050'); P(11,6,1,1,'#c8a050'); P(7,11,2,1,'#c8a050'); P(10,-4,4,2,'#8a6a4a');
      if(o.searched){ P(2,9,12,4,'#2a1a12'); }
      break;
    case 'fridge':
      P(2,-8,12,3,'#8f8e86'); P(2,-5,12,19,'#b4b2a7'); P(2,1,12,1,'#7f7e77'); P(11,-3,1,3,'#5d5c57'); P(11,3,1,6,'#5d5c57');
      P(3,9,2,2,'#8a5a3a'); if(o.searched) P(2,2,3,12,'#1f1d1b'); if(isPowered(o)) P(4,-3,1,1,'#5aff5a');
      break;
    case 'crate':
      P(1,-2,14,3,'#8a663c'); P(1,1,14,13,'#735331'); P(1,1,14,1,'#8f6b40'); P(1,13,14,1,'#4e381f');
      for(let i=0;i<11;i++){ P(2+i,2+i,1,1,'#55401f'); P(13-i,2+i,1,1,'#55401f'); }
      if(o.searched) P(1,-2,14,3,'#2b2014');
      break;
    case 'trash':
      P(4,1,8,12,'#4c5256'); P(6,2,1,11,'#3b4043'); P(9,2,1,11,'#3b4043'); P(4,12,8,1,'#2c3033');
      if(o.searched){ P(10,11,6,2,'#5f666a'); P(4,0,8,2,'#1d1f20'); } else { P(3,-1,10,3,'#636a6e'); P(7,-2,2,1,'#636a6e'); }
      break;
    case 'dumpster':
      P(1,-2,30,4,'#2f4a36'); P(1,2,30,12,'#3a5a42'); P(1,2,30,1,'#4a6e52'); P(3,13,3,2,'#151515'); P(26,13,3,2,'#151515');
      P(6,5,8,1,'#2a3e30'); P(18,5,8,1,'#2a3e30'); if(o.searched) P(2,-2,13,3,'#1a2a1e');
      break;
    case 'bed':
      P(1,-2,14,31,'#4a3423'); P(2,4,12,23,'#6f6a5e'); P(2,4,12,1,'#8a8476'); P(3,0,10,4,'#aaa391'); P(2,16,12,2,'#5c5850'); P(5,9,4,2,'#5a5248');
      break;
    case 'hbed':
      P(1,-1,14,30,'#8a9096'); P(2,3,12,24,'#d8d6ce'); P(3,0,10,4,'#f0eee6'); P(2,14,12,1,'#b8b6ae'); P(1,28,2,2,'#333'); P(13,28,2,2,'#333');
      break;
    case 'sofa':
      P(1,-2,30,6,'#5a4232'); P(1,4,30,9,'#6b503c'); P(1,4,4,9,'#5a4232'); P(27,4,4,9,'#5a4232'); P(6,6,9,6,'#7a5c46'); P(16,6,10,6,'#7a5c46');
      break;
    case 'tv':
      P(2,6,12,8,'#3a2a1e'); P(3,-2,10,8,'#111');
      if(isPowered(o)){ const f=Math.floor(now/180)%4; P(4,-1,8,6,['#5a8ab0','#6a9ac0','#4a7aa0','#7aaad0'][f]); P(5,0,3,2,'#c8e0f0'); }
      else { P(4,-1,8,6,'#1d2228'); P(5,0,2,1,'#3a4450'); }
      break;
    case 'table':
      P(1,1,14,9,'#5c4230'); P(1,1,14,1,'#6f523b'); P(2,10,2,4,'#3b291b'); P(12,10,2,4,'#3b291b'); P(6,3,2,2,'#c9c2b4'); P(9,4,3,2,'#5a6a74');
      break;
    case 'desk':
      P(1,0,30,10,'#5a3e2a'); P(1,0,30,1,'#6e4e36'); P(2,10,3,4,'#3b291b'); P(27,10,3,4,'#3b291b'); P(20,2,7,5,'#d8d2c4'); P(5,2,6,4,'#2a2e33'); P(6,-2,5,4,'#222'); P(7,-1,3,2,isPowered(o)?'#7ac0e8':'#2a3038');
      if(o.searched) P(12,7,8,4,'#2a1d13');
      break;
    case 'counter':
      P(0,-2,16,4,'#7a6a58'); P(0,2,16,12,'#5d5040'); P(0,2,16,1,'#6e604e');
      if(o.container){ P(4,-6,8,5,'#3a3d40'); P(5,-5,6,2,isPowered(o)?'#6ad06a':'#1e2a1e'); if(o.searched) P(5,-2,6,1,'#c8a050'); }
      break;
    case 'shelf': {
      P(1,-6,14,3,'#5a5e62'); P(1,-3,14,17,'#44484c'); P(1,3,14,1,'#5a5e62'); P(1,9,14,1,'#5a5e62');
      const kc = {food:['#b04a3a','#d8a630','#4a7ab0','#5aa060','#e0d0a0'], med:['#e8e6e0','#c33','#7aa0c4'], junk:['#555','#777','#3a3a3a'],
        sports:['#9a7448','#c8c8c8','#b03a3a'], guns:['#2b2d2f','#4a3a2a'], box:['#8a663c','#735331'], books:['#7a3a3a','#3a5a7a','#5a7a3a','#7a6a3a','#5a3a6a']}[o.kind] || ['#8a663c','#735331'];
      const n = o.searched ? 2 : 7;
      for(let k=0;k<n;k++){ g.fillStyle=kc[Math.floor(th(o.x,o.y,k)*kc.length)]; g.fillRect(sx+2+Math.floor(th(o.x,o.y,k+9)*11), sy+(k%3===0?-2:k%3===1?4:10)-1, 2, 3); }
      break; }
    case 'rack':
      if(o.kind==='guns'){ P(1,-4,14,18,'#3a2e24'); P(1,-4,14,1,'#4a3a2e'); for(let k=0;k<4;k++){ P(3+k*3,-2,1,13,o.searched&&k>0?'#3a2e24':'#1e1f20'); P(3+k*3,8,2,3,o.searched&&k>0?'#3a2e24':'#5a3e28'); } }
      else if(o.kind==='sports'){ P(1,-2,14,16,'#3e4246'); for(let k=0;k<3;k++) P(3+k*4,0,2,12,o.searched?'#3e4246':'#9a7448'); }
      else { P(1,-4,14,1,'#8a8e92'); P(1,-4,1,18,'#8a8e92'); P(14,-4,1,18,'#8a8e92'); const cs=['#7a3a3a','#3a5a7a','#5a7a3a','#7a6a3a','#4a3a5a'];
        for(let k=0;k<5;k++) P(2+k*2+ (k>2?1:0),-3,2,11,cs[(o.x+k)%cs.length]); }
      break;
    case 'display':
      P(1,0,14,13,'#5a5e62'); P(2,1,12,7,'#8fb0c0'); P(2,1,12,1,'#c8dce6');
      if(!o.searched){ P(4,5,2,2,'#e8c050'); P(8,4,2,2,'#e8c050'); P(11,5,1,2,'#8ad8f0'); }
      P(1,8,14,5,'#44484c');
      break;
    case 'locker':
      P(2,-7,12,21,'#4a5866'); P(2,-7,12,1,'#5a6a7a'); P(7,-7,1,21,'#34404c'); for(let k=0;k<3;k++){ P(3,-5+k*2,3,1,'#34404c'); P(9,-5+k*2,3,1,'#34404c'); }
      P(5,3,1,2,'#b0b4b8'); P(9,3,1,2,'#b0b4b8'); if(o.searched) P(8,-6,5,19,'#1a1e22');
      break;
    case 'safe':
      P(2,0,12,14,'#3a3c3e'); P(2,0,12,1,'#5a5c5e'); P(6,4,4,4,'#6a6c6e'); P(7,5,2,2,'#2a2a2a'); P(11,6,1,3,'#8a8c8e');
      if(o.searched) P(3,1,10,12,'#151617');
      break;
    case 'gunsafe':
      P(2,-8,12,22,'#2f3a2f'); P(2,-8,12,1,'#45524a'); P(6,0,4,4,'#6a6c6e'); P(11,-2,1,6,'#8a8c8e'); if(o.searched) P(3,-7,10,20,'#121612');
      break;
    case 'toilet':
      P(4,0,8,5,'#d8d6ce'); P(5,5,6,7,'#e8e6de'); P(6,6,4,4,'#b8c8d0');
      break;
    case 'pew':
      P(0,2,32,8,'#5a3f28'); P(0,0,32,3,'#4a3220'); P(2,10,2,4,'#3a2818'); P(28,10,2,4,'#3a2818');
      break;
    case 'altar':
      P(1,0,30,13,'#d8d2c4'); P(1,0,30,2,'#f0ece0'); P(14,-8,4,9,'#c8a050'); P(12,-6,8,2,'#c8a050'); P(4,3,24,1,'#a8302a');
      break;
    case 'bench':
      P(1,4,30,4,'#6a4a30'); P(1,0,30,3,'#5a3e28'); P(3,8,2,5,'#2a2a2a'); P(27,8,2,5,'#2a2a2a');
      break;
    case 'pump':
      P(3,-8,10,22,'#8a2a22'); P(3,-8,10,2,'#a83a30'); P(5,-5,6,4,'#1a1e22'); P(6,-4,2,1,'#5a8a5a'); P(13,-2,2,10,'#222'); P(4,10,8,4,'#5a1a14');
      break;
    case 'barrel': {
      P(3,2,10,12,'#6a3b24'); P(3,1,10,2,'#2a1a12'); P(3,5,10,1,'#4a281a'); P(3,10,10,1,'#4a281a'); P(4,3,1,10,'#7d4a2e');
      const cols=['#ffe08a','#ffa340','#e0552a','#b8361f'];
      for(let i=0;i<9;i++){ const fx=4+((i*3+Math.floor(now/70))%8), fh=Math.floor(th(i,Math.floor(now/90),3)*7);
        P(fx,1-fh,2,fh+1,cols[Math.min(3,Math.floor(fh/2))]); }
      break; }
    case 'carcass': drawCarcass(g,o,sx,sy); break;
    case 'tower': drawTower(g,o,sx,sy,now); break;
    case 'stall': P(0,-2,16,14,'#6a4a2c'); P(0,-2,16,2,'#8a6a44'); P(-1,-12,18,4,'#b8302a'); P(-1,-12,18,1,'#d8504a'); for(let k=0;k<18;k+=4) P(-1+k,-8,2,2,'#e8dcc8'); P(1,-8,1,7,'#4a3420'); P(14,-8,1,7,'#4a3420'); P(3,0,3,3,'#c8a030'); P(8,1,4,2,'#5a8ab0'); break;
    case 'car': {
      const spr=vehSprite(o.kind||'sedan', o.c, true, o.x*7+o.y);
      g.save(); g.translate(sx+o.w*8, sy+o.h*8);
      if(!o.vert) g.rotate(o.flip?Math.PI/2:-Math.PI/2); else if(o.flip) g.rotate(Math.PI);
      g.drawImage(spr,-spr.width/2,-spr.height/2); g.restore();
      if(o.searched){ g.fillStyle='rgba(0,0,0,.35)'; g.fillRect(sx+o.w*8-2,sy+o.h*8-2,4,4); }
      break; }
    default: drawDecor(g,o,sx,sy,now);
  }
}
function drawDecor(g,o,sx,sy,now){
  const P=(a,b,w,h,c)=>{g.fillStyle=c;g.fillRect(sx+a,sy+b,w,h);};
  const fab=['#5a4a6a','#6a4a3a','#3e5a4e','#7a6a4a'][o.v||0];
  switch(o.type){
    case 'chair': P(4,-3,8,5,'#4a3424'); P(4,-3,8,1,'#5e432e'); P(3,2,10,6,'#6a4a30'); P(3,2,10,1,'#7e5a3c'); P(4,8,1,5,'#3a281a'); P(11,8,1,5,'#3a281a'); break;
    case 'armchair': P(1,-3,14,6,shade(fab,.8)); P(1,3,14,10,fab); P(1,3,3,10,shade(fab,.8)); P(12,3,3,10,shade(fab,.8)); P(4,5,8,6,shade(fab,1.15)); break;
    case 'ctable': P(2,3,28,8,'#5c4230'); P(2,3,28,1,'#76563c'); P(3,11,2,3,'#3b291b'); P(27,11,2,3,'#3b291b'); P(8,5,6,3,'#c8c0b0'); P(18,5,3,2,'#7a3a2a'); break;
    case 'bookcase': { P(1,-10,14,24,'#4a3020'); P(1,-10,14,1,'#5e3e2a'); for(let r=0;r<3;r++){ P(2,-8+r*7,12,6,'#2a1c12');
        const n=o.searched?2:6; for(let k=0;k<n;k++) P(2+k*2,-8+r*7+Math.floor(th(o.x+k,o.y+r,5)*2),2,6-Math.floor(th(o.x+k,o.y+r,5)*2),['#7a3a3a','#3a5a7a','#5a7a3a','#7a6a3a','#5a3a6a'][Math.floor(th(o.x,o.y+r,k)*5)]); } break; }
    case 'nightstand': P(2,3,12,11,'#5a3a26'); P(2,3,12,1,'#6e4a32'); P(3,7,10,1,'#3a2618'); P(7,9,2,1,'#c8a050'); P(5,-3,6,3,'#e0d0a0'); P(7,0,2,3,'#3a3a3a'); if(o.searched) P(3,8,10,5,'#2a1a10'); break;
    case 'wardrobe': P(1,-12,14,26,'#5a3a26'); P(1,-12,14,2,'#6e4a32'); P(7,-10,1,23,'#3a2618'); P(5,0,1,2,'#c8a050'); P(9,0,1,2,'#c8a050'); if(o.searched) P(8,-10,6,23,'#1e130b'); break;
    case 'stove': P(1,-3,14,17,'#c8c6bc'); P(1,-3,14,1,'#e0ded4'); for(const [a,b] of [[3,-1],[9,-1],[3,3],[9,3]]){ P(a,b,4,3,'#2a2a2a'); P(a+1,b+1,2,1,'#4a4a4a'); } P(2,8,12,5,'#3a3a3a'); P(3,9,10,1,'#5a5a5a'); break;
    case 'sink': P(0,-2,16,16,'#8a8478'); P(0,-2,16,1,'#a8a294'); P(3,0,10,6,'#b8c4c8'); P(4,1,8,4,'#7a8a90'); P(7,-2,2,2,'#c8c8c8'); P(1,7,14,6,'#6a6458'); break;
    case 'bathtub': P(1,0,14,30,'#e0ddd4'); P(1,0,14,1,'#f4f2ea'); P(3,3,10,24,'#a8c0c8'); P(4,4,3,6,'#c8dce0'); P(7,1,2,2,'#9a9a9a'); break;
    case 'washer': P(1,-3,14,17,'#d8d6ce'); P(1,-3,14,1,'#f0eee6'); P(4,2,8,8,'#3a3e42'); P(5,3,6,6,'#5a6a74'); P(3,-1,4,1,'#5a5a5a'); break;
    case 'plant': { P(4,8,8,6,'#7a4a2a'); P(4,8,8,1,'#9a6a40'); const lc=o.v===3?['#6a5a2a','#5a4a24']:['#3e5a2e','#2e4622'];
      for(const [a,b,w,h] of [[6,-4,4,12],[2,0,5,5],[9,-1,5,5],[4,-7,3,5],[9,-6,3,5]]) P(a,b,w,h,lc[(a+b)&1]); P(7,-6,1,3,'#5a7a3a'); break; }
    case 'flamp': P(7,-4,2,17,'#3a3a3a'); P(5,12,6,2,'#2a2a2a'); P(3,-10,10,6,'#d8c8a0'); P(4,-11,8,1,'#e8dcc0'); break;
    case 'filing': P(2,-6,12,20,'#6a7078'); P(2,-6,12,1,'#8a9098'); for(let k=0;k<3;k++){ P(3,-4+k*6,10,5,'#5a6068'); P(7,-2+k*6,2,1,'#c8c8c8'); } if(o.searched) P(3,2,10,5,'#1a1e22'); break;
    case 'cooler': P(4,4,8,10,'#d8d6ce'); P(5,-6,6,10,'#6aa0c8'); P(5,-6,6,1,'#9ac8e8'); P(6,6,4,2,'#3a6a9a'); break;
    case 'pallet': P(1,4,14,10,'#8a6a40'); for(let k=0;k<4;k++) P(1,5+k*3,14,1,'#5a4226'); P(3,-2,10,7,'#7a6a5a'); P(3,-2,10,1,'#9a8a7a'); break;
    case 'drum': P(3,-1,10,15,'#3a5a7a'); P(3,-1,10,2,'#2a3a4a'); P(3,4,10,1,'#2a4058'); P(3,9,10,1,'#2a4058'); P(4,0,1,13,'#5a7a9a'); break;
    case 'bin': P(4,2,8,12,'#3a4a3a'); P(3,0,10,3,'#4a5a4a'); P(5,4,1,9,'#2a3a2a'); P(10,4,1,9,'#2a3a2a'); break;
    case 'mailbox': P(7,4,2,10,'#4a3424'); P(3,-1,10,6,'#3a4048'); P(3,-1,10,1,'#5a6068'); P(12,-3,1,4,o.searched?'#4a4a4a':'#b8302a'); break;
    case 'hedge': { const c=['#2e4a26','#34522a','#283f22'][o.v||0]; P(0,-2,16,15,c); P(1,-3,14,2,shade(c,1.2)); P(2,-1,4,3,shade(c,1.3)); P(9,2,4,3,shade(c,1.25)); P(0,11,16,2,shade(c,.7)); break; }
    case 'rug': { const c=CARPETS[(o.x+o.y)%CARPETS.length], w=o.w*T, h=o.h*T; P(2,2,w-4,h-4,shade(c,.85)); P(4,4,w-8,h-8,c); P(7,7,w-14,h-14,shade(c,1.15));
      for(let k=4;k<w-4;k+=2){ P(k,1,1,1,'#c8bca8'); P(k,h-2,1,1,'#c8bca8'); } break; }
    case 'brush': { const c=['#3a4a26','#45532c','#334322'][o.v||0]; for(const [a,b,w,h] of [[2,6,4,6],[6,3,4,9],[10,7,4,5],[4,9,8,4]]) P(a,b,w,h,c); P(7,3,2,2,shade(c,1.3)); P(3,7,1,1,shade(c,1.3)); break; }
    case 'berry': { P(1,0,14,13,'#2e4a26'); P(2,-2,12,3,'#3a5a2e'); P(0,11,16,2,'#22361c'); if(!o.searched) for(const [a,b] of [[3,2],[8,1],[11,5],[5,7],[9,9],[2,9]]) P(a,b,2,2,'#7a1a3a'); break; }
    case 'log': P(0,5,32,9,'#5a4028'); P(0,5,32,2,'#6e5232'); P(0,12,32,2,'#3e2c1a'); P(29,5,3,9,'#8a6a44'); P(30,7,1,4,'#6a4a2a'); P(8,6,1,1,'#3a5a2a'); P(17,6,2,1,'#3a5a2a'); break;
    case 'campfire': { P(2,9,12,5,'#4a4440'); P(3,8,10,1,'#5a544e'); P(4,10,8,3,'#2a1c14');
      if(o.lit){ const cols=['#ffe08a','#ffa340','#e0552a','#b8361f']; for(let i=0;i<7;i++){ const fx=4+((i*3+Math.floor(now/70))%8), fh=Math.floor(th(i,Math.floor(now/90),3)*8);
          P(fx,9-fh,2,fh+1,cols[Math.min(3,Math.floor(fh/2))]); } } else { P(5,9,6,2,'#6a4a2a'); P(6,8,1,3,'#3a2a1a'); }
      break; }
    case 'tent': { P(0,-6,32,26,'#3a4a2e'); P(1,-6,30,1,'#4e6040'); for(let k=0;k<16;k++){ P(16-k,-6+k,1,1,'#2a361f'); P(15+k,-6+k,1,1,'#4e6040'); }
      P(12,8,8,12,'#1a1a14'); P(15,8,2,12,'#2a2a20'); P(0,19,32,1,'#22301a'); break; }
    case 'bedroll': P(1,1,14,28,'#5a2a2a'); P(1,1,14,1,'#7a3a3a'); P(2,2,12,6,'#c8b898'); P(1,14,14,1,'#3a1a1a'); break;
    case 'collector': { P(2,2,12,12,'#3a4a5a'); P(2,2,12,2,'#5a6a7a'); P(3,4,10,8,'#22303a'); const f=Math.min(1,(o.water||0)/3); P(3,12-Math.round(8*f),10,Math.round(8*f),'#4a7a9a'); P(0,0,16,2,'#8a8a80'); break; }
    case 'dryrack': P(1,-6,2,20,'#5a4028'); P(13,-6,2,20,'#5a4028'); P(1,-6,14,2,'#6e5232'); if(o.meat) for(let k=0;k<3;k++) P(3+k*4,-4,3,6,'#8a2a22'); break;
  }
}

