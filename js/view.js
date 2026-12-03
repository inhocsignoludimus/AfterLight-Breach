'use strict';
// =====================================================================
// BREACH — drawing, HUD, menus, input (keyboard + mouse, and touch with
// two sticks), main loop. Vision: you only see what your character sees
// (a ray-cast field of view; walls, crates and smoke block it).
// =====================================================================
const $=id=>document.getElementById(id);
const canvas=$('game'), ctx=canvas.getContext('2d');
const buf=document.createElement('canvas'), bctx=buf.getContext('2d');
const fog=document.createElement('canvas'), fctx=fog.getContext('2d');
let zoom=3, dpr=1, camX=0, camY=0, camSX=null, camSY=null, viewW=0, viewH=0;
const isTouch=matchMedia('(pointer: coarse)').matches||'ontouchstart' in window;
const keys={}; const mouse={x:0,y:0,l:false,r:false,lPress:false};
let buyOpen=false, scoreOpen=false, paused=false, lastHud=0, specIdx=0;
// key bindings (Options → Controls): action → KeyboardEvent.code
const BIND_DEF={ up:'KeyW', down:'KeyS', left:'KeyA', right:'KeyD', walk:'ShiftLeft', reload:'KeyR', use:'KeyE', buy:'KeyB', drop:'KeyG', score:'Tab', prim:'Digit1', sec:'Digit2', knife:'Digit3', nade:'Digit4', bomb:'Digit5', last:'KeyQ', cls:'KeyM' };
const BIND=(()=>{ try{ return Object.assign({},BIND_DEF,JSON.parse(localStorage.getItem('breach_bind')||'{}')); }catch(e){ return {...BIND_DEF}; } })();
function saveBind(){ try{ localStorage.setItem('breach_bind',JSON.stringify(BIND)); }catch(e){} }
const kd=a=>!!keys[BIND[a]];

function resize(){ dpr=Math.min(window.devicePixelRatio||1,2); canvas.width=Math.floor(innerWidth*dpr); canvas.height=Math.floor(innerHeight*dpr);
  const zk={near:.82,normal:1,far:1.28}[SET.zoom]||1; zoom=Math.max(2,Math.min(6,Math.round(Math.min(canvas.width/(560*zk),canvas.height/(320*zk)))));
  viewW=Math.ceil(canvas.width/zoom); viewH=Math.ceil(canvas.height/zoom); buf.width=viewW; buf.height=viewH; fog.width=viewW; fog.height=viewH;
  ctx.imageSmoothingEnabled=false; bctx.imageSmoothingEnabled=false; }
addEventListener('resize',resize);

function viewer(){ if(PLAYER&&PLAYER.alive) return PLAYER; const al=G.agents.filter(a=>a.alive&&a.group==='blue'); const pool=al.length?al:G.agents.filter(a=>a.alive); if(!pool.length) return PLAYER; return pool[((specIdx%pool.length)+pool.length)%pool.length]; }
function mouseWorld(){ return {x:camX+mouse.x*dpr/zoom, y:camY+mouse.y*dpr/zoom}; }
function scopedNow(){ if(!PLAYER||!PLAYER.alive) return false; const W=wep(PLAYER); return !!W.scope&&(mouse.r||touchAim.active&&touchAim.mag>.25)&&(PLAYER.cur==='prim'); }

// ---------------- toasts & announcements ----------------
function toast(t){ const el=$('toast'); el.textContent=t; el.style.opacity=1; clearTimeout(toast.h); toast.h=setTimeout(()=>el.style.opacity=0,2600); }
function announce(t,col,sub){ const el=$('center'); el.innerHTML=`<div style="color:${col||'#f0e6d0'}">${t}</div>${sub?`<small>${sub}</small>`:''}`; el.style.opacity=1; clearTimeout(announce.h); announce.h=setTimeout(()=>el.style.opacity=0,3000); }
function goalText(){ const s=sideOf(PLAYER);
  if(SET.mode==='elim') return tx('elimgoal');
  if(SET.mode==='bomb') return s==='t'?tx('bombgoal_t'):tx('bombgoal_ct');
  if(SET.mode==='host') return s==='ct'?tx('hostgoal'):tx('hostdef');
  if(PLAYER.isVip) return tx('youvip'); return s==='ct'?tx('escort'):tx('vipgoal_t'); }
function uiRoundStart(){ buyOpen=false; renderBuy(); if(SET.mode==='ctf'){ announce(ft('fortress'),'#e8d8b0',ft('goal')+' · '+ft('change')); return; } announce(`${tx('round')} ${G.round}`, '#e8d8b0', goalText()+(G.round<=2?' · '+(isTouch?'🛒':tx('buyhint')):''));
  if(PLAYER.bomb) setTimeout(()=>toast(tx('hasbomb')),1200); }
function uiLive(){ SFX.radio(); }
function uiRoundEnd(win,reason,group){ const mine=group==='blue'; SFX.jingle(mine);
  announce(win==='ct'?tx('ct_win'):tx('t_win'), win==='ct'?'#7ab8ff':'#e8a050', tx(reason)); }
function uiHalf(){ setTimeout(()=>announce(tx('half'),'#f0d070'),200); }
function uiMatchOver(won){ $('over').style.display='flex'; $('over-title').textContent=won?tx('won'):tx('lost'); $('over-title').style.color=won?'#8ad07a':'#d06a5a';
  $('over-score').textContent=`${G.score.blue} × ${G.score.red}`; renderScore($('over-table')); SFX.jingle(won);
  const L=SET.lang==='pt'; $('over-xp').innerHTML=`+${XP_MATCH.xp} XP · ${L?'Nível':'Level'} ${PROF.level}`+(XP_MATCH.boxes?` · <b>+${XP_MATCH.boxes} ${L?(XP_MATCH.boxes>1?'caixas':'caixa'):(XP_MATCH.boxes>1?'crates':'crate')}</b>`:''); }

// ---------------- vision polygon ----------------
const RAYS=300;
function visionPoly(ex,ey,range){
  const pts=[];
  for(let i=0;i<RAYS;i++){ const a=i/RAYS*Math.PI*2, c=Math.cos(a), s=Math.sin(a); let d=castRay(ex,ey,c,s,range);
    for(const sm of G.smokes){ if(sm.r<14) continue; const fx=ex-sm.x, fy=ey-sm.y, R2=(sm.r*.8)**2, b=fx*c+fy*s, cc=fx*fx+fy*fy-R2; if(cc<0){ d=Math.min(d,sm.r*.25); continue; }
      const disc=b*b-cc; if(disc>0){ const t0=-b-Math.sqrt(disc); if(t0>0&&t0<d) d=Math.min(d,t0+sm.r*.35); } }
    pts.push(ex+c*(d+ (d<range?7:0)), ey+s*(d+(d<range?7:0))); }
  return pts;
}
function visibleTo(v,e){ if(!v) return true; if(e.group===v.group) return true; return canSee(v,e,scopedNow()&&v===PLAYER?1000:620); }

// ---------------- drawing ----------------
function spriteFor(a){ if(a.cur==='prim'&&a.prim) return GW[a.prim.id].spr; if(a.cur==='sec'&&a.sec) return GW[a.sec.id].spr; if(a.cur==='knife') return a.meleeW&&GW[a.meleeW]?GW[a.meleeW].spr:'knife'; return 'fists'; }
function humanFor(a,now){
  const W=wep(a), spr=spriteFor(a), ranged=!W.melee&&spr!=='fists'&&spr!=='knife';
  const aiming=(a===PLAYER)||a.alert||(now-a.shotAt<1500)||a.ai&&a.ai.target;
  const face=aiming?faceFromAng(a.aim):a.face;
  const wAng=a.swingT>0? a.aim-1.1+2.2*(1-a.swingT/.2) : aiming? a.aim : FACE_ANG[face]+(ranged?.5:.9);
  const t=now-a.shotAt;
  const h={ face, phase:a.phase, moving:a.moving, look:a.look, flash:a.hurtT>.08, act:a, weapon:spr, wAng,
    finish:finishFor(a,a.cur==='prim'&&a.prim?a.prim.id:a.cur==='sec'&&a.sec?a.sec.id:'knife'), head:a.helmet&&!a.isVip?(a.helId||'mil_helmet'):null, body:a.isVip?null:a.armor>0?(sideOf(a)==='ct'?'tac_vest':'vest_light'):null,
    back:a.bomb?'pack_tac':null, aim:aiming&&ranged, kick:ranged&&t<140?1-t/140:0, muzzle:ranged&&t<70, smear:a.swingT>0 };
  if(a.cls&&SET.mode==='ctf') ctfHuman(a,h,viewer());
  return h;
}
function drawCorpse(g,a,x,y){ g.save(); g.translate(x,y-3); g.rotate(a.deadAng*Math.PI/2); g.globalAlpha=.92;
  CUR_H=null; drawHuman(g,0,7,{face:'down',phase:0,moving:false,look:a.look,head:a.helmet?'mil_helmet':null,body:a.armor>0?(sideOf(a)==='ct'?'tac_vest':'vest_light'):null,weapon:'fists',wAng:0}); g.restore();
  g.fillStyle='rgba(100,16,12,.5)'; g.beginPath(); g.ellipse(x+2,y+1,7,3,0,0,6.28); g.fill(); }
function drawItem(g,it,x,y){ CUR_H=null; drawShadow(g,x,y+1,5,1.5,.25); g.save(); g.translate(0,8); drawWeapon(g,x-6,y,GW[it.id].spr,0); g.restore(); }
function drawBombObj(g,B,x,y){ g.fillStyle='#2a2a26'; g.fillRect(x-4,y-4,8,5); g.fillStyle='#4a4a3e'; g.fillRect(x-4,y-4,8,1); g.fillStyle='#7a6a3a'; g.fillRect(x-3,y-3,2,3); g.fillRect(x+1,y-3,2,3);
  g.fillStyle=B.state==='planted'&&B.blink>0?'#ff3a2a':'#5a1a14'; g.fillRect(x-1,y-6,2,2); }
function drawHostage(g,h,x,y){ drawShadow(g,x,y,5,2); CUR_H=null; drawHuman(g,x,y,{face:h.face,phase:h.phase,moving:h.moving,look:h.look,weapon:'fists',wAng:0});
  if(!h.follow&&sideOf(viewer()||PLAYER)==='ct'){ g.fillStyle='#8ad07a'; g.fillRect(x,y-31,1,4); g.fillRect(x,y-26,1,1); } }

let lastFrame=0, fpsAvg=60;
function render(now){
  const v=viewer(); if(!v){ return; }
  LISTENER.x=v.x; LISTENER.y=v.y;
  // camera: on the viewer, pushed toward the mouse (much further with a scope)
  let cx=v.x, cy=v.y-8;
  if(v===PLAYER&&PLAYER.alive){ const m=mouseWorld(); let k=scopedNow()?.62:.22; if(isTouch) k=0;
    const ox=(m.x-cx)*k, oy=(m.y-cy)*k, L=Math.hypot(ox,oy), mx=scopedNow()?320:70; const f=L>mx?mx/L:1; cx+=ox*f; cy+=oy*f;
    if(isTouch&&touchAim.active&&scopedNow()){ cx+=Math.cos(PLAYER.aim)*160; cy+=Math.sin(PLAYER.aim)*160; } }
  if(camSX===null){ camSX=cx; camSY=cy; } camSX+=(cx-camSX)*.22; camSY+=(cy-camSY)*.22;
  const sh=G.shake>0&&SET.shake?(Math.random()-.5)*G.shake:0;
  camX=Math.round(camSX-viewW/2+sh); camY=Math.round(camSY-viewH/2+sh);
  const g=bctx; g.setTransform(1,0,0,1,0,0); g.fillStyle='#1a1612'; g.fillRect(0,0,viewW,viewH);
  g.drawImage(MAPCV,-camX,-camY); g.drawImage(DECALS,-camX,-camY);
  g.setTransform(1,0,0,1,-camX,-camY);
  const inView=(x,y)=>x>camX-40&&x<camX+viewW+40&&y>camY-40&&y<camY+viewH+50;
  // y-sorted world
  const list=[];
  for(const a of G.agents){ if(!inView(a.x,a.y)) continue; if(!a.alive){ list.push({y:a.y-6,f:()=>drawCorpse(g,a,a.x,a.y)}); continue; }
    if(!visibleTo(v,a)) continue; list.push({y:a.y,f:()=>{ drawShadow(g,a.x,a.y,5,2); drawHuman(g,Math.round(a.x),Math.round(a.y),humanFor(a,now)); }}); }
  for(const h of G.hostages){ if(!h.alive){ list.push({y:h.y-6,f:()=>{ g.save(); g.translate(h.x,h.y-3); g.rotate(Math.PI/2); CUR_H=null; drawHuman(g,0,7,{face:'down',look:h.look,weapon:'fists',wAng:0}); g.restore(); }}); continue; }
    if(h.rescued||!inView(h.x,h.y)) continue; if(!losPx(v.x,v.y-9,h.x,h.y-8)) continue; list.push({y:h.y,f:()=>drawHostage(g,h,Math.round(h.x),Math.round(h.y))}); }
  for(const it of G.items) if(inView(it.x,it.y)&&losPx(v.x,v.y-9,it.x,it.y)) list.push({y:it.y-8,f:()=>drawItem(g,it,Math.round(it.x),Math.round(it.y))});
  const B=G.bomb; if(B&&(B.state==='ground'||B.state==='planted')&&inView(B.x,B.y)&&losPx(v.x,v.y-9,B.x,B.y-2)) list.push({y:B.y-6,f:()=>drawBombObj(g,B,Math.round(B.x),Math.round(B.y))});
  for(const n of G.nades) if(losPx(v.x,v.y-9,n.x,n.y)) list.push({y:n.y,f:()=>{ const h=n.age<.8?Math.sin(n.age/.8*Math.PI)*10:0; drawShadow(g,n.x,n.y,2,1,.3);
    g.fillStyle=n.type==='he'?'#3a4a2a':n.type==='fl'?'#8a8a8a':'#4a5a6a'; g.fillRect(Math.round(n.x-1),Math.round(n.y-2-h),3,3); g.fillStyle='#c8c0a0'; g.fillRect(Math.round(n.x),Math.round(n.y-3-h),1,1); }});
  if(SET.mode==='ctf') ctfDraw(list,g,v,now);
  list.sort((a,b)=>a.y-b.y); for(const e of list) e.f();
  if(SET.mode==='ctf') ctfBeams(g);
  // tracers, particles
  for(const t of G.tracers){ g.strokeStyle=`rgba(255,230,150,${Math.min(.85,t.t*14)})`; g.lineWidth=t.w; g.beginPath(); g.moveTo(t.x1,t.y1); g.lineTo(t.x2,t.y2); g.stroke(); }
  for(const p of G.parts){ if(p.ring){ g.strokeStyle=`rgba(255,220,160,${Math.max(0,p.t*2)})`; g.lineWidth=2; g.beginPath(); g.arc(p.x,p.y,p.r,0,6.28); g.stroke(); continue; }
    if(p.flash){ g.fillStyle=`rgba(255,255,255,${p.t*6})`; g.beginPath(); g.arc(p.x,p.y,40,0,6.28); g.fill(); continue; }
    g.fillStyle=p.c; g.fillRect(Math.round(p.x),Math.round(p.y),p.blood?1:2,p.blood?1:2); }
  // treetops over everyone
  if(TOPCV){ g.globalAlpha=.88; g.drawImage(TOPCV,0,0); g.globalAlpha=1; }
  // smoke clouds
  for(const s of G.smokes){ const fade=Math.min(1,s.t/2); for(let k=0;k<14;k++){ const a=k*2.4+s.seed, rr=s.r*(.35+.5*((k*37)%10)/10), wob=Math.sin(now/1300+k)*3;
      g.fillStyle=`rgba(${168+k%3*8},${168+k%3*8},${164+k%3*8},${.55*fade})`; g.beginPath(); g.arc(s.x+Math.cos(a)*rr*.6+wob,s.y+Math.sin(a)*rr*.45,s.r*.55,0,6.28); g.fill(); } }
  // fog of war: dark outside what the viewer can see
  const range=scopedNow()&&v===PLAYER?1000:620;
  const P=visionPoly(v.x,v.y-9,range);
  fctx.setTransform(1,0,0,1,0,0); fctx.globalCompositeOperation='source-over'; fctx.clearRect(0,0,viewW,viewH);
  fctx.fillStyle='rgba(6,7,12,.7)'; fctx.fillRect(0,0,viewW,viewH);
  fctx.globalCompositeOperation='destination-out'; fctx.setTransform(1,0,0,1,-camX,-camY); fctx.beginPath(); fctx.moveTo(P[0],P[1]); for(let i=2;i<P.length;i+=2) fctx.lineTo(P[i],P[i+1]); fctx.closePath(); fctx.fill();
  g.setTransform(1,0,0,1,0,0); g.drawImage(fog,0,0);
  // upscale
  ctx.setTransform(1,0,0,1,0,0); ctx.imageSmoothingEnabled=false; ctx.drawImage(buf,0,0,viewW*zoom,viewH*zoom);
  const S=(x,y)=>[(x-camX)*zoom,(y-camY)*zoom];
  // names over teammates, VIP / bomb tags
  ctx.font=`${Math.round(10*dpr)}px "Pixelify Sans", monospace`; ctx.textAlign='center';
  for(const a of G.agents){ if(!a.alive||a===v&&a===PLAYER) continue; if(a.group!==v.group&&!a.isVip) continue; if(!visibleTo(v,a)) continue; const [sx,sy]=S(a.x,a.y-30);
    ctx.fillStyle='rgba(0,0,0,.6)'; ctx.fillText(a.name+(a.isVip?' ★':''),sx+dpr,sy+dpr); ctx.fillStyle=a.isVip?'#f0d070':SET.mode==='ctf'?(sideOf(a)==='t'?'#ff9a8a':'#9ad0ff'):a.group==='blue'?'#9ad0ff':'#ff9a8a'; ctx.fillText(a.name+(a.isVip?' ★':''),sx,sy); }
  if(PLAYER.alive&&PLAYER.isVip){ const [sx,sy]=S(PLAYER.x,PLAYER.y-30); ctx.fillStyle='#f0d070'; ctx.fillText('★ VIP',sx,sy); }
  // planted bomb marker for everyone
  if(B&&B.state==='planted'){ const [sx,sy]=S(B.x,B.y-12); if(B.blink>0||!losPx(v.x,v.y-9,B.x,B.y)){ ctx.fillStyle=B.blink>0?'#ff4a3a':'rgba(255,90,60,.5)'; ctx.fillText('▼',Math.max(20,Math.min(canvas.width-20,sx)),Math.max(30,Math.min(canvas.height-20,sy))); } }
  // scope vignette, crosshair
  if(scopedNow()&&!isTouch){ const m=mouse, R=Math.min(canvas.width,canvas.height)*.42; const gr=ctx.createRadialGradient(m.x*dpr,m.y*dpr,R*.8,m.x*dpr,m.y*dpr,R); gr.addColorStop(0,'rgba(0,0,0,0)'); gr.addColorStop(1,'rgba(0,0,0,.85)');
    ctx.fillStyle=gr; ctx.fillRect(0,0,canvas.width,canvas.height); ctx.strokeStyle='rgba(0,0,0,.8)'; ctx.lineWidth=dpr; ctx.beginPath(); ctx.moveTo(m.x*dpr-R,m.y*dpr); ctx.lineTo(m.x*dpr+R,m.y*dpr); ctx.moveTo(m.x*dpr,m.y*dpr-R); ctx.lineTo(m.x*dpr,m.y*dpr+R); ctx.stroke(); }
  if(PLAYER.alive&&!isTouch&&!buyOpen){ const W=wep(PLAYER); const sp=(W.spread||0)+Math.pow(moveFrac(PLAYER),1.4)*(W.move||0)+PLAYER.recoil+(W.scope&&!scopedNow()?.09:0);
    const m=mouseWorld(), d=Math.max(30,Math.hypot(m.x-PLAYER.x,m.y-PLAYER.y)), gap=Math.max(3*dpr,Math.min(60*dpr,sp*d*zoom))+2*dpr, x=mouse.x*dpr, y=mouse.y*dpr, l=6*dpr;
    ctx.fillStyle='rgba(0,0,0,.6)'; for(const [a,b,w,h] of [[x-gap-l,y-1,l,3],[x+gap,y-1,l,3],[x-1,y-gap-l,3,l],[x-1,y+gap,3,l]]) ctx.fillRect(a-dpr*.5,b-dpr*.5,w+dpr,h+dpr);
    ctx.fillStyle=PLAYER.reloadT>0?'#f0c060':SET.xhair; for(const [a,b,w,h] of [[x-gap-l,y,l,dpr],[x+gap,y,l,dpr],[x,y-gap-l,dpr,l],[x,y+gap,dpr,l]]) ctx.fillRect(a,b,w,h); }
  if(PLAYER.alive&&PLAYER.hitT>0){ const [px,py]=S(PLAYER.x,PLAYER.y-9), R=Math.min(canvas.width,canvas.height)*.2, a=PLAYER.hitAng;   // where the shot came from
    ctx.strokeStyle=`rgba(255,60,40,${Math.min(.9,PLAYER.hitT)})`; ctx.lineWidth=6*dpr; ctx.beginPath(); ctx.arc(px,py,R,a-.32,a+.32); ctx.stroke(); }
  if(PLAYER.alive&&PLAYER.hurtT>0){ ctx.fillStyle=`rgba(160,20,10,${PLAYER.hurtT*1.2})`; ctx.fillRect(0,0,canvas.width,canvas.height); }
  if(G.flash>0){ ctx.fillStyle=`rgba(255,255,255,${Math.min(1,G.flash/1.3)})`; ctx.fillRect(0,0,canvas.width,canvas.height); }
}

// ---------------- radar ----------------
const radar=$('radar'), rctx=radar.getContext('2d'); let radarSeen=[], radarT=0;
function drawRadar(dt){
  const w=radar.width, h=radar.height, sx=w/MW, sy=h/MH, v=viewer(); rctx.imageSmoothingEnabled=false; rctx.clearRect(0,0,w,h); rctx.globalAlpha=.9; rctx.drawImage(RADARCV,0,0,w,h); rctx.globalAlpha=1;
  radarT-=dt; if(radarT<=0){ radarT=.2; const mine=G.agents.filter(a=>a.alive&&a.group==='blue'); radarSeen=G.agents.filter(e=>e.alive&&e.group==='red'&&mine.some(m=>canSee(m,e,620))); }
  const dot=(x,y,c,r=2.2)=>{ rctx.fillStyle=c; rctx.beginPath(); rctx.arc(x/T*sx,y/T*sy,r*devicePixelRatio,0,6.28); rctx.fill(); };
  if(Z.A){ rctx.font=`bold ${9*devicePixelRatio}px monospace`; rctx.fillStyle='rgba(255,220,200,.8)'; rctx.fillText('A',(Z.A.x+Z.A.w/2)*sx-3,(Z.A.y+Z.A.h/2)*sy+3); rctx.fillText('B',(Z.B.x+Z.B.w/2)*sx-3,(Z.B.y+Z.B.h/2)*sy+3); }
  for(const hgt of G.hostages) if(hgt.alive&&!hgt.rescued) dot(hgt.x,hgt.y,'#8ad07a',1.6);
  for(const a of G.agents) if(a.alive&&a.group==='blue'&&a!==PLAYER) dot(a.x,a.y,a.isVip?'#f0d070':'#6ab0ff');
  for(const e of radarSeen) dot(e.x,e.y,e.isVip?'#f0d070':'#ff5a4a');
  const B=G.bomb; if(B&&(B.state==='planted'||sideOf(PLAYER)==='t'&&B.state!=='exploded'&&B.state!=='defused')&&(B.state!=='planted'||Math.floor(G.t*3)%2)) dot(B.x,B.y,'#ff9a30',2.6);
  if(PLAYER.alive){ const x=PLAYER.x/T*sx, y=PLAYER.y/T*sy; rctx.save(); rctx.translate(x,y); rctx.rotate(PLAYER.aim); rctx.fillStyle='#fff'; rctx.beginPath(); rctx.moveTo(5*devicePixelRatio,0); rctx.lineTo(-3*devicePixelRatio,3*devicePixelRatio); rctx.lineTo(-3*devicePixelRatio,-3*devicePixelRatio); rctx.fill(); rctx.restore(); }
  else if(v) dot(v.x,v.y,'#fff',1.4);
}

// ---------------- HUD ----------------
const fmt=t=>{ t=Math.max(0,Math.ceil(t)); return Math.floor(t/60)+':'+String(t%60).padStart(2,'0'); };
function hud(){
  const s=G.sides, bs=s.blue, rs=s.red;
  const badge=sd=>`<b class="side ${sd}">${sd==='ct'?'CT':'TR'}</b>`;
  const aliveN=gr=>G.agents.filter(a=>a.alive&&a.group===gr).length;
  let timer=G.state==='freeze'?fmt(G.phaseT):fmt(G.roundT);
  if(G.bomb&&G.bomb.state==='planted') timer=`<span class="bombt">💣 ${tx('bomb')}</span>`;
  $('top').innerHTML=`<span class="sc">${badge(bs)} <i>${G.score.blue}</i></span><span class="alive">${'●'.repeat(aliveN('blue'))}</span><span class="timer">${timer}</span><span class="alive red">${'●'.repeat(aliveN('red'))}</span><span class="sc"><i>${G.score.red}</i> ${badge(rs)}</span>`;
  const p=PLAYER, v=viewer();
  const who=p.alive?p:v;
  $('hp').innerHTML=`<span class="hpv ${who.hp<(who.maxHp||100)*.3?'low':''}">✚ ${Math.ceil(who.hp)}</span>${SET.mode==='ctf'?'':`<span class="arv">⛨ ${Math.ceil(who.armor)}${who.helmet?' ⛑':''}</span>`}${who.kit?'<span class="kit">✂</span>':''}${who.isVip?'<span class="kit">★</span>':''}`;
  const W=wep(who), sl=wslot(who);
  let am=''; if(who.cur==='he'||who.cur==='fl'||who.cur==='sm') am=`<b>${tx(who.cur)}</b> ×${who.nades[who.cur]}`;
  else if(who.cur==='c4') am=`<b>${tx('bomb')}</b>`;
  else if(sl) am=`<span class="wn">${wName(W)}</span><b>${sl.mag}</b><small>/ ${sl.res}</small>${who.reloadT>0?' ⟳':''}`; else am=`<span class="wn">${wName(W)}</span>`;
  const nd=['he','fl','sm'].map(k=>who.nades[k]?`<span class="nd ${k}">${k==='he'?'●':k==='fl'?'◆':'■'}${who.nades[k]>1?who.nades[k]:''}</span>`:'').join('');
  $('ammo').innerHTML=am+`<div class="nds">${nd}${who.bomb?'<span class="nd c4">💣</span>':''}</div>`;
  $('money').innerHTML=SET.mode==='elim'?'':`$ ${p.money}`+(canBuy(p)?` <span class="cb">🛒</span>`:'');
  $('feed').innerHTML=G.feed.map(f=>`<div style="opacity:${Math.min(1,f.t)}"><span class="${f.ag||''}">${f.a}</span> <em>${f.w}${f.head?' ⌖':''}</em> <span class="${f.vg||''}">${f.v}</span></div>`).join('');
  $('spec').style.display=p.alive?'none':'block'; if(!p.alive&&v) $('spec').textContent=`${tx('spect')}: ${v.name}`;
  if(SET.mode==='ctf'){ ctfHud(); if(who.cls==='sniper'&&who.cur==='prim'&&who.charge>0) $('ammo').innerHTML+=`<div class="nds"><span class="nd">⚡${Math.round(50+100*who.charge)}</span></div>`; if(who.cls==='heavy'&&who.spin>0&&who.spin<1) $('ammo').innerHTML+=`<div class="nds"><span class="nd">⟳ ${Math.round(who.spin*100)}%</span></div>`; }
  if(scoreOpen) renderScore($('score-table'));
}
function hintTick(){
  const p=PLAYER; let h='', prog=0;
  if(SET.mode==='ctf'){ h=ctfHint(p); if(p.alive&&p.building) prog=p.buildT/2.2; }
  else if(p.alive&&G.state==='live'){
    const B=G.bomb;
    if(p.isVip&&p.exT>0){ h=tx('extract'); prog=p.exT/EXTRACT_TIME; }
    else if(p.useT>0){ h=tx('plant'); prog=p.useT/PLANT_TIME; }
    else if(B&&B.defuser===p){ h=tx('defuse'); prog=B.defT/(p.kit?5:10); }
    else if(p.bomb&&siteAt(p.x,p.y)) h=`${tx('holdE')} — ${tx('plant')}`;
    else if(B&&B.state==='planted'&&sideOf(p)==='ct'&&Math.hypot(p.x-B.x,p.y-B.y)<24) h=`${tx('holdE')} — ${tx('defuse')}`;
    else if(sideOf(p)==='ct'&&G.hostages.some(x=>x.alive&&!x.rescued&&x.follow!==p&&Math.hypot(x.x-p.x,x.y-p.y)<30)) h=tx('takeH');
    else { const it=nearItem(p); if(it&&!(p.isVip&&GW[it.id].slot==='prim')) h=`${tx('pick')} ${wName(GW[it.id])}`; } }
  $('hint').textContent=h; $('hint').style.opacity=h?1:0;
  $('prog').style.display=prog>0?'block':'none'; $('prog-bar').style.width=Math.min(100,prog*100)+'%';
}
function renderScore(el){
  const row=a=>`<tr class="${a.alive?'':'dead'} ${a===PLAYER?'me':''}"><td>${a.isVip?'★ ':''}${a.bomb?'💣 ':''}${a.name}</td><td>${a.k}</td><td>${a.d}</td><td>${SET.mode==='ctf'?(a.cls?cn(a.cls):''):a.group==='blue'?'$'+a.money:''}</td></tr>`;
  const sec=gr=>{ const sd=G.sides[gr]; return `<tr class="hdr ${sd}"><th>${SET.mode==='ctf'?(sd==='ct'?ft('blu'):ft('red')):sd==='ct'?tx('ct'):tx('tr')} — ${G.score[gr]}</th><th>${tx('k')}</th><th>${tx('d')}</th><th>${SET.mode==='ctf'?ft('cls'):gr==='blue'?tx('money'):''}</th></tr>`+G.agents.filter(a=>a.group===gr).sort((a,b)=>b.k-a.k).map(row).join(''); };
  el.innerHTML=`<table>${sec('blue')}${sec('red')}</table>`;
}

// ---------------- buy menu ----------------
function renderBuy(){
  const el=$('buy'); el.style.display=buyOpen?'flex':'none'; if(!buyOpen) return;
  const p=PLAYER, side=sideOf(p);
  const cats=[['pistols',['t9','p45','hawk'].filter(id=>!(side==='ct'&&id==='t9')&&!(side==='t'&&id==='p45'))],['smgs',['smg']],['shotguns',['dbsg','pump']],['rifles',[side==='t'?'ak47':'m4','sks']],['snipers',['m24','m82']],
    ['gear',['vest','vesthelm'].concat(side==='ct'&&SET.mode==='bomb'?['kit']:[])],['nades',['he','fl','sm']]];
  let n=0; const ok=canBuy(p);
  el.innerHTML=`<div class="buy-h"><span>${tx('buy')}</span><span class="m">$ ${p.money}</span><button class="x" data-close>✕</button></div>`+(ok?'':`<div class="buy-warn">${tx('buyclosed')}</div>`)+
    `<div class="buy-grid">`+cats.map(([c,ids])=>`<div class="cat"><h4>${tx(c)}</h4>`+ids.map(id=>{ n++; const W=GW[id], price=W?W.price:id==='vesthelm'&&p.armor>=100?350:GEAR[id];
      const owned= W ? (W.slot==='prim'?p.prim&&p.prim.id===id:p.sec&&p.sec.id===id) : id==='vest'?p.armor>=100:id==='vesthelm'?p.armor>=100&&p.helmet:id==='kit'?p.kit:p.nades[id]>=NADE_MAX[id];
      const name=W?wName(W):tx(id);
      return `<button class="bi ${owned?'own':''} ${p.money<price?'poor':''}" data-buy="${id}" ${ok?'':'disabled'}><span>${name}</span><em>${owned?tx('owned'):'$'+price}</em></button>`; }).join('')+`</div>`).join('')+`</div>`;
}
$('buy').addEventListener('click',e=>{ const b=e.target.closest('[data-buy]'); if(b){ const r=buy(PLAYER,b.dataset.buy); if(r==='ok') SFX.buy(); else if(r==='money') toast(tx('nomoney')); else if(r==='closed') toast(tx('buyclosed')); renderBuy(); }
  if(e.target.closest('[data-close]')){ buyOpen=false; renderBuy(); } });
['pointerdown','mousedown','touchstart'].forEach(ev=>$('buy').addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
function toggleBuy(f){ buyOpen=f===undefined?!buyOpen:f; if(buyOpen&&!canBuy(PLAYER)){ toast(tx('buyclosed')); buyOpen=false; } renderBuy(); }

// ---------------- player control ----------------
const touchMove={active:false,id:null,ox:0,oy:0,x:0,y:0}, touchAim={active:false,id:null,ox:0,oy:0,x:0,y:0,mag:0,wasNade:false};
let useHeld=false, usePress=false;
function playerTick(dt){
  const p=PLAYER; usePressedConsumed();
  if(!p.alive){ return; }
  let mx=(kd('right')||keys.ArrowRight?1:0)-(kd('left')||keys.ArrowLeft?1:0), my=(kd('down')||keys.ArrowDown?1:0)-(kd('up')||keys.ArrowUp?1:0);
  if(touchMove.active){ const dx=touchMove.x-touchMove.ox, dy=touchMove.y-touchMove.oy, L=Math.hypot(dx,dy); if(L>8){ mx=dx/Math.max(L,40); my=dy/Math.max(L,40); } }
  const walk=kd('walk')||(BIND.walk==='ShiftLeft'&&keys.ShiftRight)||touchMove.active&&Math.hypot(touchMove.x-touchMove.ox,touchMove.y-touchMove.oy)<36;
  moveAgent(p,mx,my,dt,walk);
  // aim
  if(isTouch){ if(touchAim.active&&touchAim.mag>.15) p.aim=Math.atan2(touchAim.y-touchAim.oy,touchAim.x-touchAim.ox);
    else if(mx||my){ const want=Math.atan2(my,mx); p.aim+=angDiff(want,p.aim)*Math.min(1,dt*8); } }
  else { const m=mouseWorld(); p.aim=Math.atan2(m.y-(p.y-9),m.x-p.x); }
  p.face=faceFromAng(p.aim);
  // fire / throw
  const W=wep(p), nade=p.cur==='he'||p.cur==='fl'||p.cur==='sm';
  let trig=false, press=false;
  if(isTouch){ trig=touchAim.active&&touchAim.mag>.72; press=trig&&!touchAim.was; touchAim.was=trig; }
  else { trig=mouse.l&&!buyOpen; press=mouse.lPress&&!buyOpen; }
  mouse.lPress=false;
  if(nade){ if(isTouch){ if(touchAim.wasNade&&!touchAim.active){ const d=60+touchAim.lastMag*240; throwNade(p,p.cur,p.x+Math.cos(p.aim)*d,p.y+Math.sin(p.aim)*d); } touchAim.wasNade=touchAim.active; }
    else if(press){ const m=mouseWorld(); throwNade(p,p.cur,m.x,m.y); } }
  else if(trig&&(W.auto||W.melee||press||isTouch&&p.cd<=0&&!W.scope||isTouch&&W.scope&&press)) fire(p,scopedNow());
  // use: plant / defuse (hold), hostages and weapons (press)
  if(SET.mode==='ctf'){ ctfUse(p,useHeld,usePress); usePress=false; }
  if(G.state==='live'&&SET.mode!=='ctf'){ if(p.bomb) plantTick(p,dt,useHeld); defuseTick(p,dt,useHeld); }
  if(usePress){ usePress=false; if(sideOf(p)==='ct'&&takeHostages(p)) toast('✓'); else { const it=nearItem(p); if(it) pickItem(p,it,true); } }
  if(!buyOpen&&p.prim===null&&p.cur==='prim') p.cur=bestSlot(p);
  if(SET.mode==='ctf'&&p.cls==='heavy'&&p.cur==='prim'&&mouse.r) p.spinHold=G.t;   // right button: keep the minigun spinning
}
function usePressedConsumed(){}
function cycleWeapon(dir){ const p=PLAYER; const order=['prim','sec','knife','he','fl','sm','c4'].filter(s=>s==='knife'||s==='prim'&&p.prim||s==='sec'&&p.sec||(s==='he'||s==='fl'||s==='sm')&&p.nades[s]||s==='c4'&&p.bomb);
  let i=order.indexOf(p.cur); i=(i+dir+order.length)%order.length; selectSlot(p,order[i]); }
function cycleNade(){ const p=PLAYER; const o=['he','fl','sm'].filter(k=>p.nades[k]); if(!o.length) return; const i=o.indexOf(p.cur); selectSlot(p,o[(i+1)%o.length]); }
function dropCurrent(){ dropFor(PLAYER); }

// keyboard
addEventListener('keydown',e=>{
  if(G.state==='title'||G.state==='over') return;
  keys[e.code]=true; const c=e.code, is=a=>BIND[a]===c;
  if(c==='Escape'){ if(buyOpen) toggleBuy(false); else togglePause(); e.preventDefault(); return; }
  if(paused) return;
  const p=PLAYER;
  if(is('score')){ scoreOpen=true; $('score').style.display='flex'; renderScore($('score-table')); e.preventDefault(); }
  if(is('buy')&&SET.mode!=='ctf') toggleBuy();
  if(is('cls')&&SET.mode==='ctf'){ const el=$('clsmenu'); if(el.style.display==='flex') el.style.display='none'; else showClassPicker(); }
  if(buyOpen && /^Digit[0-9]$/.test(c)) return;
  if(is('prim')) selectSlot(p,'prim'); if(is('sec')) selectSlot(p,'sec'); if(is('knife')) selectSlot(p,'knife');
  if(is('nade')) cycleNade(); if(is('bomb')) selectSlot(p,'c4');
  if(is('last')){ const l=p.last; selectSlot(p,l); }
  if(is('reload')) startReload(p);
  if(is('use')&&!e.repeat){ useHeld=true; usePress=true; }
  if(is('drop')&&SET.mode!=='ctf') dropCurrent();
  if(c==='Space'&&!p.alive) specIdx++;
});
addEventListener('keyup',e=>{ keys[e.code]=false; if(e.code===BIND.score){ scoreOpen=false; $('score').style.display='none'; } if(e.code===BIND.use) useHeld=false; });
addEventListener('blur',()=>{ for(const k in keys) keys[k]=false; mouse.l=mouse.r=false; useHeld=false; });
canvas.addEventListener('mousemove',e=>{ mouse.x=e.clientX; mouse.y=e.clientY; });
canvas.addEventListener('mousedown',e=>{ if(isTouch) return; if(e.button===0){ mouse.l=true; mouse.lPress=true; if(!PLAYER.alive) specIdx++; } if(e.button===2) mouse.r=true; });
addEventListener('mouseup',e=>{ if(e.button===0) mouse.l=false; if(e.button===2) mouse.r=false; });
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('wheel',e=>{ if(G.state!=='title') cycleWeapon(e.deltaY>0?1:-1); },{passive:true});

// touch: left half moves, right half aims (push far to fire)
function touchSetup(){
  if(!isTouch) return; document.body.classList.add('touch');
  const st=(o,t)=>{ o.active=true; o.id=t.identifier; o.ox=o.x=t.clientX; o.oy=o.y=t.clientY; };
  canvas.addEventListener('touchstart',e=>{ e.preventDefault(); for(const t of e.changedTouches){ if(!PLAYER.alive){ specIdx++; continue; }
      if(t.clientX<innerWidth*.45){ if(!touchMove.active) st(touchMove,t); } else if(!touchAim.active){ st(touchAim,t); touchAim.mag=0; } } },{passive:false});
  canvas.addEventListener('touchmove',e=>{ e.preventDefault(); for(const t of e.changedTouches){ if(t.identifier===touchMove.id){ touchMove.x=t.clientX; touchMove.y=t.clientY; }
      if(t.identifier===touchAim.id){ touchAim.x=t.clientX; touchAim.y=t.clientY; touchAim.mag=Math.min(1,Math.hypot(touchAim.x-touchAim.ox,touchAim.y-touchAim.oy)/60); touchAim.lastMag=touchAim.mag; } } },{passive:false});
  const end=e=>{ for(const t of e.changedTouches){ if(t.identifier===touchMove.id){ touchMove.active=false; touchMove.id=null; } if(t.identifier===touchAim.id){ touchAim.active=false; touchAim.id=null; touchAim.mag=0; } } };
  canvas.addEventListener('touchend',end); canvas.addEventListener('touchcancel',end);
  const tap=(id,f,up)=>{ const el=$(id); el.addEventListener('touchstart',e=>{ e.preventDefault(); e.stopPropagation(); f(); },{passive:false}); if(up) el.addEventListener('touchend',e=>{ e.preventDefault(); up(); },{passive:false}); };
  tap('t-reload',()=>startReload(PLAYER)); tap('t-swap',()=>cycleWeapon(1)); tap('t-nade',()=>cycleNade()); tap('t-buy',()=>SET.mode==='ctf'?showClassPicker():toggleBuy());
  tap('t-use',()=>{ useHeld=true; usePress=true; },()=>{ useHeld=false; }); tap('t-score',()=>{ scoreOpen=!scoreOpen; $('score').style.display=scoreOpen?'flex':'none'; renderScore($('score-table')); });
  tap('t-pause',()=>togglePause()); tap('t-drop',()=>dropCurrent());
}
function drawSticks(){ if(!isTouch) return; const s=(o,el,kn)=>{ const E=$(el), K=$(kn); if(!o.active){ E.style.display='none'; return; } E.style.display='block'; E.style.left=(o.ox-50)+'px'; E.style.top=(o.oy-50)+'px';
  let dx=o.x-o.ox, dy=o.y-o.oy; const L=Math.hypot(dx,dy); if(L>50){ dx*=50/L; dy*=50/L; } K.style.transform=`translate(${dx}px,${dy}px)`; };
  s(touchMove,'stick-l','knob-l'); s(touchAim,'stick-r','knob-r'); $('stick-r').classList.toggle('fire',touchAim.mag>.72); }

// ---------------- pause / match over ----------------
function togglePause(f){ if(G.state==='title'||G.state==='over') return; paused=f===undefined?!paused:f; $('pause').style.display=paused?'flex':'none'; $('vol').value=SFX.vol; }
$('b-resume').onclick=()=>togglePause(false);
$('b-quit').onclick=()=>{ togglePause(false); toMenu(); };
$('b-again').onclick=()=>startMatch();
$('b-menu').onclick=()=>toMenu();
$('vol').oninput=e=>SFX.setVol(+e.target.value);
function startMatch(){ hideScreens(); $('over').style.display='none'; $('hud').style.display='block'; paused=false; camSX=null;
  const mp=typeof NET!=='undefined'&&NET.role==='host'; newMatch(mp?netHumans():undefined); if(mp) netAfterStart(); resize(); }
function toMenu(){ try{ SFX.radioUpdate(null,false); }catch(e){} if(typeof NET!=='undefined'&&NET.role){ location.reload(); return; } if(SET.mode==='ctf'){ SET.map=SET.prevMap&&MAPS[SET.prevMap]&&SET.prevMap!=='ravina'?SET.prevMap:'ashfall'; SET.mode=SET.prevMode&&SET.prevMode!=='ctf'?SET.prevMode:MAPS[SET.map].modes[0]; SET.win=SET.prevWin||8; saveSet(); } $('clsmenu').style.display='none'; G.state='title'; $('over').style.display='none'; $('pause').style.display='none'; $('hud').style.display='none'; paused=false; showMenu(); }

// ---------------- loop ----------------
let prev=performance.now();
function loop(now){
  const dt=Math.min(.05,(now-prev)/1000); prev=now;
  if(G.state==='title'){ if(typeof menuFrame==='function') menuFrame(dt,now); requestAnimationFrame(loop); return; }
  const NR=typeof NET!=='undefined'?NET.role:null;
  if(NR==='client'&&(!NET.ready||!PLAYER)){ requestAnimationFrame(loop); return; }
  if(NR==='client') netClientTick(dt);
  else if((!paused||NR==='host')&&G.state!=='over'){ playerTick(dt); stepGame(dt); if(NR==='host') netHostTick(dt); }
  render(now); drawRadar(dt); drawSticks(); hintTick();
  try{ SFX.radioUpdate(RADIOS,SET.radio!==false&&G.state!=='over'&&!(paused&&!NR)); }catch(e){}
  if(now-lastHud>100){ lastHud=now; hud(); if(buyOpen&&!canBuy(PLAYER)) toggleBuy(false); }
  fpsAvg=fpsAvg*.95+(1/Math.max(dt,.001))*.05;
  if(SET.fps){ ctx.setTransform(1,0,0,1,0,0); ctx.font=`${11*dpr}px monospace`; ctx.fillStyle='#8ad07a'; ctx.textAlign='left'; ctx.fillText(Math.round(fpsAvg)+' fps',8*dpr,canvas.height-70*dpr); }
  requestAnimationFrame(loop);
}
function boot(){
  resize(); mapThumbs(); loadMap(MAPS[SET.map]?SET.map:'ashfall'); DECALS=document.createElement('canvas'); DECALS.width=MW*T; DECALS.height=MH*T; dctx=DECALS.getContext('2d');
  radar.width=Math.round(radar.clientWidth*(devicePixelRatio||1))||200; radar.height=Math.round(radar.width*MH/MW);
  touchSetup(); showSplash(); requestAnimationFrame(loop);
}
