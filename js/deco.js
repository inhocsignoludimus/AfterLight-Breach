'use strict';
// =====================================================================
// BREACH — map dressing. After a map is built: break up the long straight
// walls (alcoves, pillars), furnish rooms and streets with After Light's
// props (js/props.js) by theme, and scatter dirt on the floors.
// Seeded per map, so every player in a multiplayer room gets the same map.
// Nothing is placed where it would close a route: spots, spawns, pads and
// the rescue zone stay clear, every prop keeps a 4-tile lane beside it, and a
// final flood fill takes props back out if any spot became unreachable.
// =====================================================================
const CARPETS=['#5a3434','#3a4658','#5b5440','#3f4d3f','#4e3a52'];
let PROPS=[], DECALS2=[], TOPCV=null, PILLARS=[];
function mulberry(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const INDOOR=new Set([TI.WOOD,TI.TILE,TI.LINO,TI.DARK]);
const OUTDOOR=new Set([TI.SAND,TI.CONC,TI.ASPH,TI.SNOW,TI.ICE,TI.GRASS,TI.DECK]);
const NOPROP=new Set([TI.WATER,TI.POOL,TI.PIER,TI.STEP,TI.COURT]);
// [type, w, h, blocks: 1 = walking only (shoot over it), 2 = walking, sight and bullets]
const PDEF={ shelf:[1,1,2], fridge:[1,1,2], counter:[1,1,2], cabinet:[1,1,2], bookcase:[1,1,2], wardrobe:[1,1,2], stove:[1,1,1], sink:[1,1,1], bed:[1,2,1], hbed:[1,2,1],
  desk:[2,1,1], sofa:[2,1,1], tv:[1,1,1], dresser:[1,1,2], locker:[1,1,2], filing:[1,1,2], plant:[1,1,1], flamp:[1,1,1], pallet:[1,1,1], drum:[1,1,2], cooler:[1,1,1],
  dumpster:[2,1,2], trash:[1,1,1], bin:[1,1,1], bench:[2,1,1], sandbag:[2,1,2], mailbox:[1,1,1], hedge:[1,1,2], lamp:[1,1,1], stall:[1,1,2], dryrack:[1,1,1], barrel:[1,1,1], table:[1,1,1], chair:[1,1,1], ctable:[2,1,1], armchair:[1,1,1] };
const DECO_THEME={
  desert:  { in:['shelf','fridge','counter','cabinet','bed','sofa','tv','wardrobe','plant','stove','sink','bookcase'], out:['dumpster','trash','drum','pallet','sandbag','barrel','bench','bin','drum'], cars:['#7a2a22','#b8a888','#5a5a5a','#8a6a2a','#2e4a6a','#d8d0c0'], trees:.012, tv:1, hug:.4, car:.02 },
  harbor:  { in:['shelf','pallet','drum','cooler','filing','pallet','locker','drum'], out:['drum','pallet','bin','cooler','sandbag','dumpster','lamp','pallet'], cars:['#2e4a6a','#5a5a5a','#d8d0c0','#7a2a22'], trees:0, hug:.45, car:.012 },
  hospital:{ in:['hbed','cabinet','locker','desk','plant','sink','filing','shelf','flamp','hbed'], out:['bench','bin','lamp','plant','hedge','trash'], cars:['#d8d0c0','#e8e4dc','#b8a888','#2e4a6a'], trees:.012, tv:0, hug:.45, car:.02 },
  snow:    { in:['bookcase','sofa','bed','stove','wardrobe','plant'], out:['bench','lamp','mailbox','bin','drum','hedge','pallet'], cars:['#7a2a22','#2e4a6a','#3a5a3a','#5a5a5a','#2a2a2a'], trees:.01, tv:2, hug:.35, car:.02 },
  favela:  { in:['bed','sofa','tv','fridge','stove','wardrobe','plant','cabinet'], out:['drum','bin','plant','dryrack','stall','pallet','bench','trash','drum'], cars:['#d8d0c0','#7a2a22','#e0b040','#2e4a6a','#5a5a5a'], trees:.003, tv:0, hug:.5, car:.03 },
  resort:  { in:['sofa','bed','tv','fridge','plant','flamp','bookcase','stove'], out:['plant','flamp','bench','cooler','hedge','plant'], cars:[], trees:.05, tv:0, hug:.4, car:0 },
  ice:     { in:[], out:['drum','pallet'], cars:[], trees:0, hug:.15, car:0 },
};
const isFloor=(x,y)=>{ const t=tileAt(x,y); return t!==TI.WALL&&t!==TI.CRATE&&t!==TI.CONT; };
function decorateMap(key){
  DECO.fill(0); PROPS=[]; DECALS2=[]; PILLARS=[];
  const M=MAPS[key], th0=DECO_THEME[M.theme]||DECO_THEME.desert; let seed=0; for(const c of key) seed=seed*31+c.charCodeAt(0); const rng=mulberry(seed);
  // keep clear: every spot (radius 2), spawns, pads, rescue zone
  const keep=new Uint8Array(MW*MH), mark=(x,y,r)=>{ for(let j=-r;j<=r;j++) for(let i=-r;i<=r;i++) if(inMap(x+i,y+j)) keep[ti(x+i,y+j)]=1; };
  const pts=[]; const walk=o=>{ if(!o||typeof o!=='object') return; if(Array.isArray(o)){ if(typeof o[0]==='string') return; o.forEach(walk); return; } if(o.x!==undefined&&o.y!==undefined&&o.w===undefined){ pts.push(o); return; } for(const k in o) if(k!=='floor') walk(o[k]); };
  walk(SPOTS); for(const p of pts) mark(Math.floor(p.x/T),Math.floor(p.y/T),1);
  if(SPOTS.floor) for(const [,x,y] of SPOTS.floor){ const p=P(x,y); mark(Math.floor(p.x/T),Math.floor(p.y/T),2); }
  for(const z of [Z.ct,Z.t,Z.exW,Z.exE,Z.rescue]) if(z) for(let j=z.y;j<z.y+z.h;j++) for(let i=z.x;i<z.x+z.w;i++) keep[ti(i,j)]=1;
  const free=(x,y)=>inMap(x,y)&&isFloor(x,y)&&!NOPROP.has(tileAt(x,y))&&!DECO[ti(x,y)]&&!keep[ti(x,y)];
  const clearRect=(x,y,w,h)=>{ for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++) if(!inMap(i,j)||!isFloor(i,j)||NOPROP.has(tileAt(i,j))||DECO[ti(i,j)]) return false; return true; };
  // 1. alcoves in long wall faces and a few pillars in wide spaces — breaks up the straight lines
  for(let y=4;y<MH-4;y++) for(let x=4;x<MW-6;x++){
    if(tileAt(x,y)!==TI.WALL||!isFloor(x,y+1)||rng()>.022) continue;
    const w=2+Math.floor(rng()*3), d=1+Math.floor(rng()*2); let ok=true;
    for(let i=0;i<w&&ok;i++){ if(!isFloor(x+i,y+1)) ok=false; for(let k=0;k<d+3&&ok;k++) if(tileAt(x+i,y-k)!==TI.WALL) ok=false; }
    if(tileAt(x-1,y-d+1)!==TI.WALL||tileAt(x+w,y-d+1)!==TI.WALL) ok=false;
    if(ok){ const ft=tileAt(x,y+1); for(let i=0;i<w;i++) for(let k=0;k<d;k++) tiles[ti(x+i,y-k)]=ft; }
  }
  for(let y=4;y<MH-4;y++) for(let x=4;x<MW-4;x++){
    if(rng()>.012||!free(x,y)) continue; const s=rng()<.5?1:2;
    if(!clearRect(x-5,y-5,s+10,s+10)) continue; let k=false; for(let j=y-2;j<y+s+2;j++) for(let i=x-2;i<x+s+2;i++) if(keep[ti(i,j)]) k=true; if(k) continue;
    for(let j=0;j<s;j++) for(let i=0;i<s;i++){ PILLARS.push([x+i,y+j,tiles[ti(x+i,y+j)]]); tiles[ti(x+i,y+j)]=TI.WALL; }
  }
  // 2. props against walls (north wall: anything; side walls: 1×1), with a 4-tile lane kept in front
  const inSite=(x,y)=>[Z.A,Z.B].some(z=>z&&x>=z.x-2&&x<z.x+z.w+2&&y>=z.y-2&&y<z.y+z.h+2);
  const put=(type,x,y,extra)=>{ const d=PDEF[type]||[1,1,1]; if(d[2]===2&&inSite(x,y)) return null; const o=Object.assign({type,x,y,w:d[0],h:d[1],v:Math.floor(rng()*4),kind:['food','junk','box','books','med'][Math.floor(rng()*5)]},extra||{});
    for(let j=0;j<o.h;j++) for(let i=0;i<o.w;i++) DECO[ti(x+i,y+j)]=d[2]; PROPS.push(o); return o; };
  for(let y=2;y<MH-2;y++) for(let x=2;x<MW-2;x++){
    if(!free(x,y)) continue; const t=tileAt(x,y), indoor=INDOOR.has(t), list=indoor?th0.in:th0.out; if(!list.length||rng()>th0.hug) continue;
    const type=list[Math.floor(rng()*list.length)], d=PDEF[type]||[1,1,1];
    let ok=false;
    if(tileAt(x,y-1)===TI.WALL){ ok=true; for(let i=0;i<d[0]&&ok;i++){ if(tileAt(x+i,y-1)!==TI.WALL) ok=false; for(let j=0;j<d[1]+4&&ok;j++) if(!(j<d[1]?free(x+i,y+j):isFloor(x+i,y+j)&&!DECO[ti(x+i,y+j)])) ok=false; } }
    else if(tileAt(x,y+d[1])===TI.WALL&&d[1]===1){ ok=true; for(let i=0;i<d[0]&&ok;i++){ if(tileAt(x+i,y+1)!==TI.WALL||!free(x+i,y)) ok=false; for(let j=1;j<5&&ok;j++) if(!(isFloor(x+i,y-j)&&!DECO[ti(x+i,y-j)])) ok=false; } }
    else if(d[0]===1&&d[1]===1&&(tileAt(x-1,y)===TI.WALL||tileAt(x+1,y)===TI.WALL)){ const dir=tileAt(x-1,y)===TI.WALL?1:-1; ok=true; for(let k=0;k<5&&ok;k++) if(!(k===0?free(x,y):isFloor(x+dir*k,y)&&!DECO[ti(x+dir*k,y)])) ok=false; }
    if(ok) put(type,x,y);
  }
  // 2b. cars parked along the walls on streets and yards (parallel to the wall, a 4-tile lane beside them)
  if(th0.car) for(let y=2;y<MH-6;y++) for(let x=2;x<MW-6;x++){
    const t=tileAt(x,y); if(!(t===TI.ASPH||t===TI.SAND||t===TI.SNOW||t===TI.CONC)||rng()>th0.car*3) continue;
    let o=null;
    if(tileAt(x,y-1)===TI.WALL&&tileAt(x+3,y-1)===TI.WALL&&clearRect(x,y,4,6)){ let k=false; for(let j=y;j<y+2;j++) for(let i=x;i<x+4;i++) if(keep[ti(i,j)]) k=true; if(!k) o={w:4,h:2,vert:false}; }
    else if(tileAt(x-1,y)===TI.WALL&&tileAt(x-1,y+3)===TI.WALL&&clearRect(x,y,6,4)){ let k=false; for(let j=y;j<y+4;j++) for(let i=x;i<x+2;i++) if(keep[ti(i,j)]) k=true; if(!k) o={w:2,h:4,vert:true}; }
    if(o&&!inSite(x,y)){ put('car',x,y,{...o,flip:rng()<.5,kind:rng()<.25?(rng()<.5?'pickup':'van'):'sedan',c:th0.cars[Math.floor(rng()*th0.cars.length)]}); for(let j=0;j<o.h;j++) for(let i=0;i<o.w;i++) DECO[ti(x+i,y+j)]=2; }
  }
  // 3. tables with chairs in roomy interiors, cars on open ground, trees
  for(let y=3;y<MH-3;y++) for(let x=3;x<MW-3;x++){
    if(!free(x,y)) continue; const t=tileAt(x,y);
    if(INDOOR.has(t)&&th0.in.length&&rng()<.05&&clearRect(x-3,y-3,8,7)){ const rug=rng()<.6; if(rug) DECALS2.push({t:'rug',x:x-1,y:y-1,w:4,h:3});
      if(rng()<.5){ put('table',x,y); if(free(x-1,y)) put('chair',x-1,y); if(free(x+1,y)) put('chair',x+1,y); }
      else { put('ctable',x,y); if(free(x,y+1)&&free(x+1,y+1)) put('armchair',x,y+1); } continue; }
    if(OUTDOOR.has(t)&&th0.car&&rng()<th0.car){ const vert=rng()<.5, w=vert?2:4, h=vert?4:2;
      if(clearRect(x-3,y-3,w+6,h+6)){ let k=false; for(let j=y-1;j<y+h+1;j++) for(let i=x-1;i<x+w+1;i++) if(keep[ti(i,j)]) k=true;
        if(!k&&!inSite(x,y)){ const o=put('car',x,y,{w,h,vert,flip:rng()<.5,kind:rng()<.25?(rng()<.5?'pickup':'van'):'sedan',c:th0.cars[Math.floor(rng()*th0.cars.length)]}); for(let j=0;j<h;j++) for(let i=0;i<w;i++) DECO[ti(x+i,y+j)]=2; continue; } } }
    if((t===TI.GRASS||t===TI.SAND||t===TI.SNOW||t===TI.DECK)&&th0.trees&&rng()<th0.trees*(t===TI.GRASS?4:1)&&clearRect(x-2,y-3,5,6)){
      let k=false; for(let j=y-1;j<y+2;j++) for(let i=x-1;i<x+2;i++) if(keep[ti(i,j)]) k=true; if(!k){ put('tree',x,y,{v:th0.tv!==undefined?th0.tv:Math.floor(rng()*3)}); DECO[ti(x,y)]=1; } }
  }
  // 4. make sure every spot is still reachable from the CT spawn; if not, take things back out
  const spotTiles=pts.map(p=>[Math.floor(p.x/T),Math.floor(p.y/T)]);
  const reach=()=>{ const seen=new Uint8Array(MW*MH), q=[]; const s=snapTile(spotTiles[0][0],spotTiles[0][1]); q.push(ti(s[0],s[1])); seen[q[0]]=1;
    while(q.length){ const n=q.pop(), x=n%MW, y=(n/MW)|0; for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const a=x+dx, b=y+dy; if(!inMap(a,b)||blockT(a,b)) continue; const m=ti(a,b); if(!seen[m]){ seen[m]=1; q.push(m); } } }
    return spotTiles.every(([x,y])=>{ const s=snapTile(x,y); return seen[ti(s[0],s[1])]; }); };
  let guard=0;
  while(!reach()&&guard++<400){
    if(PROPS.length){ const o=PROPS.pop(); for(let j=0;j<o.h;j++) for(let i=0;i<o.w;i++) DECO[ti(o.x+i,o.y+j)]=0; }
    else if(PILLARS.length){ const [x,y,t]=PILLARS.pop(); tiles[ti(x,y)]=t; } else break; }
  // 5. dirt: cracks, oil, paper, leaves, puddles — looks only
  for(let y=1;y<MH-1;y++) for(let x=1;x<MW-1;x++){ if(!isFloor(x,y)||DECO[ti(x,y)]) continue; const t=tileAt(x,y); const r=rng();
    if(t===TI.ASPH&&r<.025) DECALS2.push({t:'oil',x,y}); else if((t===TI.ASPH||t===TI.CONC||t===TI.SAND)&&r<.035) DECALS2.push({t:'paper',x,y});
    else if(INDOOR.has(t)&&r<.02) DECALS2.push({t:'debris',x,y}); else if(t===TI.GRASS&&r<.08) DECALS2.push({t:'leaves',x,y});
    else if((t===TI.CONC||t===TI.ASPH)&&M.theme==='harbor'&&r<.03) DECALS2.push({t:'puddle',x,y}); else if(t===TI.SNOW&&r<.02) DECALS2.push({t:'tracks',x,y}); }
}
function drawDecals(g){
  for(const d of DECALS2){ const px=d.x*T, py=d.y*T, h=(k)=>th(d.x,d.y,k);
    if(d.t==='rug') drawDecor(g,{type:'rug',x:d.x,y:d.y,w:d.w,h:d.h},px,py,0);
    else if(d.t==='oil'){ g.fillStyle='rgba(8,8,10,.45)'; g.beginPath(); g.ellipse(px+8,py+8,4+h(1)*5,3+h(2)*3,h(3)*3,0,6.28); g.fill(); g.fillStyle='rgba(90,70,120,.15)'; g.fillRect(px+5,py+6,3,1); }
    else if(d.t==='paper'){ for(let k=0;k<2;k++){ g.fillStyle=k?'#d8d2c0':'#b8b0a0'; g.fillRect(px+Math.floor(h(k+4)*12),py+Math.floor(h(k+6)*12),3,2); } }
    else if(d.t==='debris'){ g.fillStyle='rgba(60,50,40,.7)'; for(let k=0;k<5;k++) g.fillRect(px+Math.floor(h(k+8)*14),py+Math.floor(h(k+14)*14),2,1); }
    else if(d.t==='leaves'){ for(let k=0;k<4;k++){ g.fillStyle=['#6a5a2a','#7a4a22','#5a6a2a'][k%3]; g.fillRect(px+Math.floor(h(k+20)*14),py+Math.floor(h(k+24)*14),2,1); } }
    else if(d.t==='puddle'){ g.fillStyle='rgba(40,70,100,.35)'; g.beginPath(); g.ellipse(px+8,py+8,6+h(1)*4,3+h(2)*2,0,0,6.28); g.fill(); g.fillStyle='rgba(180,210,230,.25)'; g.fillRect(px+5,py+6,4,1); }
    else if(d.t==='tracks'){ g.fillStyle='rgba(150,160,170,.6)'; for(let k=0;k<4;k++) g.fillRect(px+3+(k%2)*6,py+k*4,2,3); }
  }
}
function drawProps(g){
  TOPCV=document.createElement('canvas'); TOPCV.width=MW*T; TOPCV.height=MH*T; const tg=TOPCV.getContext('2d');
  if(!treeSprites) makeTrees();
  const list=[...PROPS].sort((a,b)=>(a.y+a.h)-(b.y+b.h));
  for(const o of list){ const sx=o.x*T, sy=o.y*T;
    try{
      if(o.type==='tree'){ g.fillStyle='rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(sx+8,sy+13,12,5,0,0,6.28); g.fill(); drawObj(tg,o,sx,sy,0); continue; }
      if(o.type==='car'){ g.fillStyle='rgba(0,0,0,.3)'; g.fillRect(sx+2,sy+4,o.w*T,o.h*T-2); }
      else { g.fillStyle='rgba(0,0,0,.18)'; g.fillRect(sx+1,sy+o.h*T-3,o.w*T-2,3); }
      drawObj(g,o,sx,sy,0);
    }catch(e){} }
}
