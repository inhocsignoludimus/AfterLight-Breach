'use strict';
// =====================================================================
// BREACH — FORTALEZA: capture the flag with nine classes (RED vs BLU).
// Own mode, picked from the main menu. Respawn every 6 s, no buying.
// RED is side 't' (west fort), BLU is side 'ct' (east fort).
// Classes: Batedor (Scout), Soldado (Soldier), Incendiário (Pyro),
// Demolidor (Demoman), Pesado (Heavy), Engenheiro (Engineer),
// Médico (Medic), Atirador (Sniper), Espião (Spy).
// =====================================================================
const FT={
 pt:{ title:'Fortaleza', sub:'Captura de bandeira · 9 classes · RED contra BLU', team:'Time', cls:'Classe', caps:'Capturas para vencer', start:'Começar', back:'Voltar',
  red:'RED', blu:'BLU', taken:'pegou a bandeira', capped:'capturou a bandeira!', dropped:'derrubou a bandeira', returned:'bandeira devolvida',
  respawn:'Renascendo em', change:'M — trocar classe', next:'(na próxima vez que renascer)', build:'Segure E para montar a sentinela', building:'Montando…',
  disg:'E — disfarce', disgOn:'Disfarçado', heal:'Cure segurando o botão com o Médico mirando num colega', yourflag:'Sua bandeira', theirflag:'Bandeira inimiga',
  home:'na base', carried:'roubada', drop:'no chão', goal:'Roube a bandeira inimiga e traga até a sua', fortress:'Fortaleza (CTF)', draw:'Empate', menu:'Classe' },
 en:{ title:'Fortress', sub:'Capture the flag · 9 classes · RED vs BLU', team:'Team', cls:'Class', caps:'Captures to win', start:'Start', back:'Back',
  red:'RED', blu:'BLU', taken:'took the flag', capped:'captured the flag!', dropped:'dropped the flag', returned:'flag returned',
  respawn:'Respawning in', change:'M — change class', next:'(next time you respawn)', build:'Hold E to build the sentry', building:'Building…',
  disg:'E — disguise', disgOn:'Disguised', heal:'Hold fire with the Medic aimed at a teammate to heal', yourflag:'Your flag', theirflag:'Enemy flag',
  home:'at home', carried:'taken', drop:'dropped', goal:'Steal the enemy flag and bring it to yours', fortress:'Fortress (CTF)', draw:'Draw', menu:'Class' } };
const ft=k=>FT[SET.lang][k]||k;
const TEAMCOL={ t:{j:'#a8322a',d:'#7a2018',p:'#4a2a24',c:'#d84a3a'}, ct:{j:'#2e5aa0',d:'#1e3e72',p:'#24304a',c:'#4a8ae0'} };
const CLASSES={
  scout:   { n:'Batedor|Scout',        hp:125, spd:1.32, prim:'scatter',   sec:'f_pistol',   melee:'bat',      head:'helmet_bike', d:'Rápido. Escopeta de cano curto e pistola.|Fast. Scattergun and pistol.' },
  soldier: { n:'Soldado|Soldier',      hp:200, spd:.82,  prim:'rocket',    sec:'f_shotgun',  melee:'shovel',   head:'mil_helmet',  d:'Lança-foguetes com dano em área.|Rocket launcher with splash damage.' },
  pyro:    { n:'Incendiário|Pyro',     hp:175, spd:1,    prim:'flamer',    sec:'f_shotgun',  melee:'fire_axe', head:'fire_helmet', mask:'#1e1e1e', d:'Lança-chamas: de perto, queima e continua queimando.|Flamethrower: close range, sets enemies on fire.' },
  demo:    { n:'Demolidor|Demoman',    hp:175, spd:.93,  prim:'gl',        sec:'f_shotgun',  melee:'pipe',     head:null,          d:'Lança-granadas: quicam e explodem.|Grenade launcher: bouncing grenades.' },
  heavy:   { n:'Pesado|Heavy',         hp:300, spd:.77,  prim:'minigun',   sec:'f_shotgun',  melee:'fists',    head:null,          d:'Minigun: gira antes de atirar; muita vida.|Minigun: spins up first; lots of health.' },
  engineer:{ n:'Engenheiro|Engineer',  hp:125, spd:1,    prim:'f_shotgun', sec:'f_pistol',   melee:'wrench',   head:'hardhat',     d:'Monta uma sentinela automática (segure E). A chave conserta.|Builds an auto sentry (hold E). The wrench repairs it.' },
  medic:   { n:'Médico|Medic',         hp:150, spd:1.07, prim:'medigun',   sec:'syringe',    melee:'machete',  head:null, coat:true, d:'Arma de cura (sobrecura até 150%) e seringas.|Medigun (overheal up to 150%) and syringes.' },
  sniper:  { n:'Atirador|Sniper',      hp:125, spd:1,    prim:'f_sniper',  sec:'f_smg',      melee:'machete',  head:'helmet_bike', d:'Fuzil de precisão: parado e mirando, o tiro carrega até 150.|Sniper rifle: aim still to charge up to 150.' },
  spy:     { n:'Espião|Spy',           hp:125, spd:1.07, prim:'f_revolver',sec:null,         melee:'knife',    head:null, mask:'#141414', d:'Disfarce (E) e facada nas costas que mata na hora.|Disguise (E) and a backstab that kills at once.' },
};
const CLS_ORDER=['scout','soldier','pyro','demo','heavy','engineer','medic','sniper','spy'];
const cn=k=>{ const p=CLASSES[k].n.split('|'); return SET.lang==='pt'?p[0]:p[1]; };
const cd_=k=>{ const p=CLASSES[k].d.split('|'); return SET.lang==='pt'?p[0]:p[1]; };

// ---- weapons (only used in this mode) ----
Object.assign(GW,{
  scatter:  { slot:'prim', name:'Escopeta curta|Scattergun', dmg:9, pellets:9, cd:.62, mag:6, res:32, spread:.15, move:.02, rec:.01, reload:2.2, pen:1, kill:0, speed:1, spr:'dbshotgun', range:320 },
  f_pistol: { slot:'sec', name:'Pistola|Pistol', dmg:13, cd:.16, mag:12, res:48, spread:.045, move:.04, rec:.008, reload:1.3, pen:1, kill:0, speed:1, spr:'pistol', auto:true, range:620 },
  rocket:   { slot:'prim', name:'Lança-foguetes|Rocket launcher', kind:'rocket', dmg:92, rad:68, pspeed:380, cd:.8, mag:4, res:20, reload:3, pen:1, kill:0, speed:1, spr:'rocket', range:1000 },
  f_shotgun:{ slot:'sec', name:'Escopeta|Shotgun', dmg:7, pellets:9, cd:.62, mag:6, res:32, spread:.11, move:.02, rec:.01, reload:2.4, pen:1, kill:0, speed:1, spr:'shotgun', range:360 },
  flamer:   { slot:'prim', name:'Lança-chamas|Flamethrower', kind:'flame', dmg:6, cd:.07, mag:200, res:0, range:84, pen:1, kill:0, speed:1, spr:'flamer', auto:true },
  gl:       { slot:'prim', name:'Lança-granadas|Grenade launcher', kind:'pipe', dmg:88, rad:62, pspeed:330, fuse:2.1, cd:.6, mag:4, res:16, reload:2.8, pen:1, kill:0, speed:1, spr:'gl', range:700 },
  minigun:  { slot:'prim', name:'Minigun', kind:'mini', dmg:8, cd:.05, mag:200, res:0, spread:.085, move:.05, rec:0, pen:1, kill:0, speed:1, spr:'minigun', auto:true, range:640 },
  f_sniper: { slot:'prim', name:'Fuzil de precisão|Sniper rifle', kind:'charge', dmg:50, cd:1.4, mag:25, res:0, spread:.004, move:.3, rec:0, pen:1, kill:0, speed:1, spr:'sniper', scope:true, range:1300 },
  f_smg:    { slot:'sec', name:'Submetralhadora|SMG', dmg:8, cd:.1, mag:25, res:75, spread:.055, move:.03, rec:.004, reload:1.1, pen:1, kill:0, speed:1, spr:'smg', auto:true, range:560 },
  syringe:  { slot:'sec', name:'Seringas|Syringe gun', kind:'needle', dmg:10, pspeed:650, cd:.1, mag:40, res:150, reload:1.6, pen:1, kill:0, speed:1, spr:'syringe', auto:true, range:700 },
  medigun:  { slot:'prim', name:'Arma de cura|Medigun', kind:'heal', cd:.05, mag:1, res:0, pen:1, kill:0, speed:1, spr:'medigun', auto:true, range:150 },
  f_revolver:{ slot:'prim', name:'Revólver|Revolver', dmg:40, cd:.5, mag:6, res:24, spread:.03, move:.05, rec:.03, reload:1.6, pen:1, kill:0, speed:1, spr:'revolver', range:700 },
  m_bat:    { slot:'knife', name:'Taco|Bat', melee:true, dmg:35, range:22, arc:1.2, cd:.5, spr:'bat', kill:0, speed:1 },
  m_shovel: { slot:'knife', name:'Pá|Shovel', melee:true, dmg:65, range:22, arc:1.2, cd:.8, spr:'shovel', kill:0, speed:1 },
  m_fire_axe:{ slot:'knife', name:'Machado|Fire axe', melee:true, dmg:65, range:22, arc:1.2, cd:.8, spr:'fire_axe', kill:0, speed:1 },
  m_pipe:   { slot:'knife', name:'Cano|Pipe', melee:true, dmg:65, range:22, arc:1.2, cd:.8, spr:'pipe', kill:0, speed:1 },
  m_fists:  { slot:'knife', name:'Punhos|Fists', melee:true, dmg:65, range:18, arc:1.2, cd:.8, spr:'fists', kill:0, speed:1 },
  m_wrench: { slot:'knife', name:'Chave inglesa|Wrench', melee:true, dmg:65, range:22, arc:1.2, cd:.8, spr:'wrench', kill:0, speed:1 },
  m_machete:{ slot:'knife', name:'Facão|Machete', melee:true, dmg:65, range:22, arc:1.2, cd:.8, spr:'machete', kill:0, speed:1 },
  m_knife:  { slot:'knife', name:'Faca|Knife', melee:true, dmg:40, range:22, arc:1.2, cd:.5, spr:'knife', kill:0, speed:1, backstab:true },
});
// sprites for the new guns (same format as After Light's GUNS)
Object.assign(GUNS,{
  rocket:  { L:14, parts:[[-4,14,0,'#4a5a3a'],[-4,14,-1,'#3e4c30'],[-2,-2,1,'#2a2a2a'],[2,2,1,'#2a2a2a'],[14,14,0,'#151515'],[14,14,-1,'#151515'],[6,8,-2,'#6a6a6a']] },
  gl:      { L:10, parts:[[-3,0,0,'#5a3e28'],[0,4,0,'#2a2a2a'],[4,10,0,'#3a3a3a'],[4,10,-1,'#333'],[1,3,1,'#2a2a2a'],[5,6,1,'#6a4a30']] },
  flamer:  { L:13, parts:[[-3,2,0,'#8a3a22'],[-3,2,1,'#8a3a22'],[2,12,0,'#5a5a5a'],[12,13,0,'#222'],[0,0,2,'#2a2a2a'],[5,6,-1,'#c8a040']] },
  minigun: { L:12, parts:[[-3,3,0,'#3a3a3a'],[-3,3,1,'#3a3a3a'],[-3,3,-1,'#2e2e2e'],[3,12,0,'#1a1a1a'],[3,12,-1,'#2e2e2e'],[3,12,1,'#2e2e2e'],[0,1,2,'#5a5a5a']] },
  medigun: { L:9,  parts:[[-3,3,0,'#d8d8d0'],[-3,3,1,'#c8c8c0'],[3,9,0,'#8a8a8a'],[9,9,0,'#c83a2a'],[0,1,-1,'#c83a2a']] },
  syringe: { L:9,  parts:[[-2,3,0,'#7a7a7a'],[3,8,0,'#9ad0e0'],[3,8,-1,'#9ad0e0'],[9,9,0,'#d8d8d8'],[0,0,1,'#2a2a2a']] },
});
for(const id of ['rocket','gl','flamer','minigun','medigun','syringe']) WEAPONS[id]={len:GUNS[id].L,col:'#3a3a3a',ranged:true};
WEAPONS.wrench={len:6,col:'#9a9a9a'};

// ---- the map: ctf_ravina — two forts across a river canyon (mirrored) ----
const MX=x=>99-x;
MAPS.ravina={ id:'ctf_ravina', name:'Ravina', theme:'desert', modes:['ctf'], ctf:true,
  desc:{pt:'Dois fortes no deserto separados por um rio. Ponte no meio, túnel ao norte e um vau ao sul. A bandeira fica no porão de cada forte.', en:'Two desert forts across a river. A bridge in the middle, a tunnel to the north and a ford to the south. Each flag sits in the fort basement.'},
  build(){
    const mc=(x,y,w,h,t)=>{ carve(x,y,w,h,t); carve(100-x-w,y,w,h,t); }, mcr=(x,y,w=2,h=2)=>{ crate(x,y,w,h); crate(100-x-w,y,w,h); };
    carve(40,2,20,76,TI.WATER); mc(35,4,5,70,TI.SAND); carve(40,36,20,8,TI.PIER); carve(36,5,28,4,TI.DARK); carve(36,62,28,5,TI.SAND);
    mc(3,30,10,20,TI.CONC); mc(13,37,3,6,TI.CONC); mc(16,24,14,32,TI.CONC); mc(4,6,13,13,TI.TILE); mc(17,10,4,15,TI.DARK); mc(7,19,3,11,TI.DARK);
    mc(30,36,5,8,TI.CONC); mc(24,5,4,19,TI.DARK); mc(24,5,12,4,TI.DARK); mc(22,56,4,6,TI.CONC); mc(22,62,14,5,TI.SAND);
    mcr(20,30); mcr(25,44); mcr(19,48,3,2); mcr(27,27); mcr(36,20,2,3); mcr(36,52,2,3); mcr(44,38); mcr(44,41,2,1); mcr(12,14); mcr(37,30); mcr(37,47);
    Z={ t:R(3,30,10,20), ct:R(87,30,10,20) };
    const L=(x,y,lx,ly,mirror)=>mirror?lookP(MX(x),y,MX(lx),ly):lookP(x,y,lx,ly);
    const side=m=>({ flag:m?P(MX(9),11):P(9,11),
      defend:[[13,14,18,14],[9,16,8,22],[19,26,30,40],[26,30,34,40],[20,50,24,60],[25,20,26,8]].map(a=>L(...a,m)),
      sentry:[[12,9,18,12],[19,22,25,30],[22,33,33,40]].map(a=>L(...a,m)), perch:[[28,28,50,40],[28,52,50,40]].map(a=>L(...a,m)) });
    SPOTS={ tSpawn:row(6,i=>P(5+(i%2)*4,33+Math.floor(i/2)*6)), ctSpawn:row(6,i=>P(MX(5+(i%2)*4),33+Math.floor(i/2)*6)),
      ctf:{ t:side(false), ct:side(true), lanes:[P(50,6),P(50,40),P(50,64)] }, roam:[P(50,40),P(37,25),P(62,55)] };
  } };

// ---- state ----
const FORT={ caps:3, timeLimit:600 };
function ctfNewMatch(playerCls){
  G.flags={}; G.proj=[]; G.sentries=[]; G.beams=[];
  G.items=[]; G.nades=[]; G.smokes=[]; G.tracers=[]; G.parts=[]; G.bomb=null; G.hostages=[]; G.flash=0; G.winner=null; if(dctx) dctx.clearRect(0,0,DECALS.width,DECALS.height);
  for(const s of ['t','ct']){ const f=SPOTS.ctf[s].flag; G.flags[s]={side:s,home:{x:f.x,y:f.y},x:f.x,y:f.y,state:'home',carrier:null,dropT:0}; }
  G.intel={t:null,ct:null};
  G.state='live'; G.roundT=FORT.timeLimit; G.round=1; G.t=0; G.phaseT=0;
  // classes: the player picks; bots get a sensible mix per team
  for(const g of ['blue','red']){ const team=G.agents.filter(a=>a.group===g);
    const want=['soldier','medic',pick(['heavy','engineer']),pick(['scout','spy']),pick(['pyro','demo']),pick(['sniper','soldier','heavy','engineer','scout'])].sort(()=>Math.random()-.5);
    for(const a of team){ if(a.bot) continue; a.cls=a===PLAYER?playerCls:(CLASSES[a.wantCls]?a.wantCls:'soldier'); const i=want.indexOf(a.cls); if(i>=0) want.splice(i,1); else want.pop(); }
    for(const a of team) if(a.bot) a.cls=want.pop()||pick(CLS_ORDER); }
  for(const a of G.agents){ a.nextCls=a.cls; ctfSpawn(a,true); }
  uiRoundStart();
}
function sideSpawnSpot(s){ const list=s==='t'?SPOTS.tSpawn:SPOTS.ctSpawn; const p=pick(list); return {x:p.x+rnd(-6,6),y:p.y+rnd(-4,4)}; }
function ctfSpawn(a,first){
  const s=sideOf(a); a.cls=a.nextCls||a.cls; const C=CLASSES[a.cls];
  let p=sideSpawnSpot(s); for(let k=0;k<8&&!boxFree(p.x,p.y);k++) p=sideSpawnSpot(s);
  a.alive=true; a.x=p.x; a.y=p.y; a.vx=a.vy=0; a.maxHp=C.hp; a.hp=C.hp; a.armor=0; a.helmet=false; a.kit=false; a.bomb=false; a.isVip=false;
  a.prim=C.prim?gun(C.prim):null; a.sec=C.sec?gun(C.sec):null; a.meleeW='m_'+C.melee; a.nades={he:0,fl:0,sm:0};
  a.cur=a.cls==='spy'?'knife':'prim'; a.cd=.3; a.reloadT=0; a.recoil=0; a.blindT=0; a.useT=0; a.burnT=0; a.spin=0; a.disg=a.cls==='spy'&&a.bot; a.hasFlag=null; a.buildT=0; a.charge=0;
  a.respawnAt=null; a.hurtT=0; a.ai={...(a.ai||{}),target:null,react:0,path:null,heard:null,lastSeen:null,healTgt:null,role:null,lane:null,spot:null,wp:0};
  ctfLook(a);
  if(a.bot) ctfAssign(a);
}
function ctfLook(a){ const s=sideOf(a), C=CLASSES[a.cls], tc=TEAMCOL[s]; const l=a.look&&a.look.skin?{...a.look}:randomLook('m');
  l.jacket=C.coat?'#dcdcd4':tc.j; l.jacketD=C.coat?'#b4b4ac':tc.d; l.pants=tc.p; l.boot='#1a1614'; l.mask=C.mask||null; if(a.cls==='heavy'){ l.hair=null; l.style='bald'; } if(a.cls==='demo') l.beard=true;
  a.look=l; a.helId=C.head; a.armor=0;
  // what a disguised spy looks like to the other team
  const o=s==='t'?'ct':'t', ot=TEAMCOL[o]; a.dLook={...l,jacket:ot.j,jacketD:ot.d,pants:ot.p,mask:null}; }
function ctfSpeed(a){ const C=CLASSES[a.cls]; let s=98*(C?C.spd:1); if(a.cls==='heavy'&&a.spin>.05) s*=.45; return s; }

// ---- firing for the class weapons ----
function ctfFire(a,W,scoped){
  if(!a.alive||a.cd>0||a.reloadT>0) return false;
  if(W.kind==='heal') return medHeal(a);
  const s=wslot(a); if(!s) return false;
  if(W.kind==='mini'){ a.spinHold=G.t; if(a.spin<1) return false; }
  if(s.mag<=0){ if(W.kind==='flame'||W.kind==='mini'||W.kind==='charge'){ a.cd=.3; SFX.click(); return false; } SFX.click(); a.cd=.25; if(s.res>0) startReload(a); return false; }
  s.mag--; a.cd=W.cd; a.shotAt=performance.now(); if(a.disg){ a.disg=false; } a.lastAtk=G.t;
  const ang=a.aim, c=Math.cos(ang), sn=Math.sin(ang);
  if(W.kind==='rocket'||W.kind==='needle'||W.kind==='pipe'){
    const sp=W.pspeed, e=W.kind==='needle'?rnd(-.03,.03):0;
    G.proj.push({kind:W.kind,x:a.x+c*8,y:a.y-9+sn*3,vx:Math.cos(ang+e)*sp,vy:Math.sin(ang+e)*sp,owner:a,group:a.group,t:W.kind==='pipe'?W.fuse:3,dmg:W.dmg,rad:W.rad||0,age:0});
    SFX.gun(W.kind==='rocket'?'m82':W.kind==='pipe'?'shotgun':'pistol',a.x,a.y); heard(a.x,a.y,800,a); return true; }
  if(W.kind==='flame'){ const R=W.range;
    for(let k=0;k<2;k++){ const e=rnd(-.3,.3), v=rnd(160,260); G.parts.push({x:a.x+c*10,y:a.y-9+sn*4,vx:Math.cos(ang+e)*v,vy:Math.sin(ang+e)*v,t:rnd(.18,.32),c:pick(['#ffb040','#ff7a20','#ffe080','#e04a1a']),fire:true}); }
    if(Math.random()<.25) SFX.hiss(a.x,a.y);
    for(const e of ctfTargets(a)){ const dx=e.x-a.x, dy=(e.y-8)-(a.y-9), d=Math.hypot(dx,dy); if(d>R) continue; if(Math.abs(angDiff(Math.atan2(dy,dx),ang))>.36) continue; if(!losPx(a.x,a.y-9,e.x,e.y-8)) continue;
      if(e.isSentry){ e.hp-=W.dmg*.7; continue; } damage(e,W.dmg,a,W,false,ang); if(e.cls!=='pyro'){ e.burnT=3; e.burnBy=a; } if(e.disg){ e.disg=false; } }
    heard(a.x,a.y,400,a); return true; }
  if(W.kind==='charge'){ const ch=Math.min(1,a.charge||0); const dmg=W.dmg+100*ch; a.charge=0; SFX.gun('sniper',a.x,a.y); bullet(a,ang+gauss()*(W.spread+(scoped?0:.07)+(a.bot?a.ai.err||0:0)),{...W,dmg}); heard(a.x,a.y,900,a); return true; }
  // minigun and anything else hitscan
  SFX.gun(W.kind==='mini'?'smg':W.spr,a.x,a.y); a.recoil=Math.min(.2,a.recoil+(W.rec||0));
  let spread=W.spread+Math.pow(moveFrac(a),1.4)*(W.move||0)+a.recoil+(a.bot?a.ai.err||0:0);
  bullet(a,ang+gauss()*spread,W); heard(a.x,a.y,900,a); return true;
}
function ctfTargets(a){ const out=G.agents.filter(e=>e.alive&&e.group!==a.group); for(const s of G.sentries) if(s.group!==a.group) out.push(s); return out; }
function medHeal(a){
  const mates=G.agents.filter(m=>m.alive&&m.group===a.group&&m!==a);
  let t=a.healTgt&&a.healTgt.alive&&dist(a,a.healTgt)<160&&losPx(a.x,a.y-9,a.healTgt.x,a.healTgt.y-9)?a.healTgt:null;
  if(!t){ let bd=1e9; for(const m of mates){ const d=dist(a,m); if(d>150) continue; if(Math.abs(angDiff(Math.atan2(m.y-a.y,m.x-a.x),a.aim))>.6) continue; if(!losPx(a.x,a.y-9,m.x,m.y-9)) continue; if(d<bd){ bd=d; t=m; } } }
  a.healTgt=t; if(!t) return false;
  a.cd=W_HEAL_CD; const cap=t.maxHp*1.5; t.hp=Math.min(cap,t.hp+(t.hp<t.maxHp?2.2:1.1)); if(t.burnT) t.burnT=0;
  G.beams.push({a,b:t,t:.08}); return true;
}
const W_HEAL_CD=.05;
function ctfMelee(a,W){
  a.cd=W.cd; a.swingT=.2; SFX.swing(a.x,a.y); a.lastAtk=G.t; if(a.disg) a.disg=false;
  // wrench on your own sentry repairs it
  if(W.spr==='wrench'){ for(const s of G.sentries) if(s.group===a.group&&Math.hypot(s.x-a.x,s.y-a.y)<26){ s.hp=Math.min(s.max,s.hp+45); SFX.key(s.x,s.y); return true; } }
  let best=null,bd=1e9; for(const e of ctfTargets(a)){ const d=Math.hypot(e.x-a.x,e.y-a.y); if(d<W.range+8&&Math.abs(angDiff(Math.atan2(e.y-a.y,e.x-a.x),a.aim))<W.arc/1.6&&d<bd){ best=e; bd=d; } }
  if(!best) return true;
  if(best.isSentry){ best.hp-=W.dmg; sparkFx(best.x,best.y-6); return true; }
  // backstab: the victim is facing away from you
  if(W.backstab&&Math.abs(angDiff(best.aim,Math.atan2(best.y-a.y,best.x-a.x)))<1.1){ damage(best,999,a,W,false,a.aim); return true; }
  damage(best,W.dmg,a,W,false,a.aim); return true;
}

// ---- projectiles, sentries, flags, respawn: the mode's tick ----
function ctfExplode(x,y,owner,dmg,rad,group){
  SFX.boom(x,y); fxNadeLocal(x,y); decal(x,y,'rgba(20,16,12,.5)',10);
  for(const e of G.agents){ if(!e.alive) continue; const d=Math.hypot(e.x-x,e.y-8-y); if(d>rad) continue; if(!losPx(x,y,e.x,e.y-8)) continue;
    const self=e===owner; if(e.group===group&&!self) continue; damage(e,dmg*(1-d/rad*.6)*(self?.35:1),self?null:owner,{pen:1,kill:0,name:'Explosão|Blast'},false,Math.atan2(e.y-y,e.x-x)); }
  for(const s of G.sentries){ if(s.group===group) continue; const d=Math.hypot(s.x-x,s.y-y); if(d<rad) s.hp-=dmg*(1-d/rad*.6); }
  heard(x,y,700,owner);
}
function fxNadeLocal(x,y){ for(let i=0;i<20;i++){ const a=Math.random()*6.28, s=rnd(40,180); G.parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:rnd(.2,.45),c:pick(['#ffd060','#ff8a30','#fff0b0','#5a5048'])}); } G.parts.push({x,y,vx:0,vy:0,t:.3,ring:true,r:0}); if(Math.hypot(x-LISTENER.x,y-LISTENER.y)<300) G.shake=Math.min(8,G.shake+4); }
function ctfRules(dt){
  G.roundT-=dt;
  // projectiles
  for(const p of G.proj){ p.age+=dt; p.t-=dt;
    if(p.kind==='pipe'){ const f=Math.exp(-1.6*dt); const nx=p.x+p.vx*dt; if(solidPx(nx,p.y)){ p.vx*=-.5; SFX.bounce(p.x,p.y); p.bounced=true; } else p.x=nx; const ny=p.y+p.vy*dt; if(solidPx(p.x,ny)){ p.vy*=-.5; SFX.bounce(p.x,p.y); p.bounced=true; } else p.y=ny; p.vx*=f; p.vy*=f; }
    else { const L=Math.hypot(p.vx,p.vy)*dt, d=castRay(p.x,p.y,p.vx/Math.hypot(p.vx,p.vy),p.vy/Math.hypot(p.vx,p.vy),L); p.x+=p.vx*dt*Math.min(1,d/L); p.y+=p.vy*dt*Math.min(1,d/L); if(d<L-.5){ p.hitWall=true; } }
    if(p.kind==='rocket'&&Math.random()<.6) G.parts.push({x:p.x,y:p.y,vx:rnd(-10,10),vy:rnd(-10,10),t:.35,c:pick(['#8a8478','#a8a090','#ffb040'])});
    let hit=null; for(const e of ctfTargets(p.owner)){ const d=Math.hypot(e.x-p.x,(e.isSentry?e.y-6:e.y-8)-p.y); if(d<(p.kind==='needle'?7:9)){ hit=e; break; } }
    if(p.kind==='needle'){ if(hit){ if(hit.isSentry) hit.hp-=p.dmg; else damage(hit,p.dmg,p.owner,GW.syringe,false); p.done=true; } else if(p.hitWall||p.t<=0) p.done=true; continue; }
    if(hit&&!(p.kind==='pipe'&&p.bounced)||p.kind==='rocket'&&(p.hitWall||p.t<=0)||p.kind==='pipe'&&p.t<=0){ p.done=true; ctfExplode(p.x,p.y,p.owner,p.dmg,p.rad,p.group); }
  }
  G.proj=G.proj.filter(p=>!p.done);
  for(const b of G.beams) b.t-=dt; G.beams=G.beams.filter(b=>b.t>0);
  // sentries
  for(const s of G.sentries){
    if(s.building>0){ s.building-=dt; continue; }
    s.cd-=dt; let best=null,bd=300;
    for(const e of G.agents){ if(!e.alive||e.group===s.group) continue; if(e.disg&&G.t-(e.lastAtk||-9)>2) continue; const d=Math.hypot(e.x-s.x,e.y-s.y); if(d<bd&&losPx(s.x,s.y-8,e.x,e.y-8)){ bd=d; best=e; } }
    if(best){ const want=Math.atan2((best.y-8)-(s.y-8),best.x-s.x); const df=angDiff(want,s.aim); s.aim+=Math.sign(df)*Math.min(Math.abs(df),dt*6);
      if(Math.abs(df)<.15&&s.cd<=0){ s.cd=.13; SFX.gun('smg',s.x,s.y); s.shotAt=performance.now();
        bullet({x:s.x,y:s.y+1,group:s.group,id:-1,name:'Sentinela',bot:true,ai:{}},s.aim+gauss()*.05,{dmg:11,range:340,pen:1,kill:0,name:s.owner?(SET.lang==='pt'?'Sentinela':'Sentry'):'Sentinela',spr:'smg'}); } }
    else s.aim+=dt*.6*Math.sin(G.t*.4+s.x);
  }
  for(const s of G.sentries) if(s.hp<=0&&!s.dead){ s.dead=true; s.alive=false; ctfExplode(s.x,s.y,null,40,40,s.group==='blue'?'red':'blue'); }
  G.sentries=G.sentries.filter(s=>!s.dead&&s.owner&&s.owner.cls==='engineer');
  // agents: burning, spin, sniper charge, overheal decay, spawn rooms, respawn
  for(const a of G.agents){
    if(!a.alive){ if(a.respawnAt==null) a.respawnAt=G.t+6; if(G.t>=a.respawnAt) ctfSpawn(a); continue; }
    if(a.burnT>0){ a.burnT-=dt; a.burnTick=(a.burnTick||0)-dt; if(a.burnTick<=0){ a.burnTick=.5; damage(a,3,a.burnBy||null,{pen:1,kill:0,name:'Fogo|Fire'},false); G.parts.push({x:a.x+rnd(-4,4),y:a.y-12,vx:0,vy:-30,t:.3,c:'#ff8a30'}); } }
    if(a.cls==='heavy'){ const want=G.t-(a.spinHold||-9)<.2?1:0; a.spin=Math.max(0,Math.min(1,a.spin+(want?dt/.8:-dt/.6))); }
    if(a.cls==='sniper'){ const still=moveFrac(a)<.1&&a.cur==='prim'; a.charge=still?Math.min(1,(a.charge||0)+dt/2.2):0; }
    if(a.hp>a.maxHp) a.hp=Math.max(a.maxHp,a.hp-dt*3);
    const own=inZone(sideOf(a)==='t'?Z.t:Z.ct,a.x,a.y), foe=inZone(sideOf(a)==='t'?Z.ct:Z.t,a.x,a.y);
    if(own){ if(a.hp<a.maxHp) a.hp=Math.min(a.maxHp,a.hp+dt*40); for(const sl of [a.prim,a.sec]) if(sl){ const W=GW[sl.id]; sl.res=W.res; if(W.res===0) sl.mag=W.mag; } }
    if(foe){ a.zoneT=(a.zoneT||0)+dt; if(a.zoneT>.5){ a.zoneT=0; damage(a,25,null,{pen:1,kill:0,name:'Base inimiga|Enemy base'},false); } }
    // engineer: hold E (use) to build a sentry in front of you
    if(a.cls==='engineer'&&a.building){ a.buildT+=dt; a.useT=a.buildT; if(a.buildT>=2.2){ a.building=false; a.buildT=0; a.useT=0; buildSentry(a); } }
    if(a.cls==='engineer'&&!a.building) a.useT=0;
  }
  // flags
  for(const s of ['t','ct']){ const F=G.flags[s];
    if(F.state==='carried'){ const c=F.carrier; if(!c||!c.alive){ ctfDropFlag(F); continue; } F.x=c.x; F.y=c.y;
      const home=G.flags[sideOf(c)]; if(home.state==='home'&&Math.hypot(c.x-home.home.x,c.y-home.home.y)<22){ // capture
        const g=c.group; G.score[g]++; c.hasFlag=null; F.state='home'; F.carrier=null; F.x=F.home.x; F.y=F.home.y;
        announce(`${c.name} ${ft('capped')}`, sideOf(c)==='t'?'#e8604a':'#6aa8f0', `${ft('red')} ${G.score[G.sides.blue==='t'?'blue':'red']} × ${G.score[G.sides.blue==='ct'?'blue':'red']} ${ft('blu')}`);
        SFX.jingle(g==='blue'); if(c===PLAYER) addXP(300); else if(g==='blue') addXP(60);
        if(G.score[g]>=FORT.caps) ctfOver(); } continue; }
    if(F.state==='dropped'){ F.dropT-=dt; if(F.dropT<=0){ F.state='home'; F.x=F.home.x; F.y=F.home.y; announce(`${s==='t'?ft('red'):ft('blu')}: ${ft('returned')}`,'#e8dcc4'); } }
    for(const a of G.agents){ if(!a.alive) continue; const d=Math.hypot(a.x-F.x,a.y-F.y); if(d>14) continue;
      if(sideOf(a)!==s&&F.state!=='carried'&&!a.hasFlag){ F.state='carried'; F.carrier=a; a.hasFlag=s; a.disg=false; SFX.radio(); announce(`${a.name} ${ft('taken')}`, sideOf(a)==='t'?'#e8604a':'#6aa8f0'); if(a===PLAYER) addXP(50); break; }
      if(sideOf(a)===s&&F.state==='dropped'){ F.state='home'; F.x=F.home.x; F.y=F.home.y; SFX.radio(); announce(`${s==='t'?ft('red'):ft('blu')}: ${ft('returned')}`,'#e8dcc4'); if(a===PLAYER) addXP(40); break; } } }
  if(G.roundT<=0&&G.state==='live') ctfOver();
}
function ctfDropFlag(F){ const c=F.carrier; if(c){ c.hasFlag=null; F.x=c.x; F.y=c.y; } F.carrier=null; F.state='dropped'; F.dropT=25; }
function ctfOnDeath(v){ if(v.remote) v.input={}; if(v.hasFlag){ const F=G.flags[v.hasFlag]; ctfDropFlag(F); announce(`${v.name} ${ft('dropped')}`,'#e8dcc4'); } v.respawnAt=G.t+6; }
function buildSentry(a){
  for(const s of G.sentries) if(s.owner===a) s.dead=true;
  const x=a.x+Math.cos(a.aim)*14, y=a.y+Math.sin(a.aim)*10, ok=boxFree(x,y)&&!inZone(Z.t,x,y)&&!inZone(Z.ct,x,y);
  if(!ok){ if(a===PLAYER) toast(SET.lang==='pt'?'Não dá para montar aqui':'Can\'t build here'); return; }
  const px=x, py=y;
  G.sentries.push({isSentry:true,group:a.group,owner:a,x:px,y:py,hp:150,max:150,aim:a.aim,cd:0,building:1.2,alive:true,name:SET.lang==='pt'?'Sentinela':'Sentry'}); SFX.key(px,py);
}
function ctfOver(){ if(G.state==='over') return; G.state='over'; const b=G.score.blue, r=G.score.red; addXP(b>r?400:150); uiMatchOver(b>r); if(b===r) $('over-title').textContent=ft('draw'); }

// ---- the player's extra keys in this mode (E: build / disguise) ----
function ctfUse(a,held,press){
  if(a.cls==='engineer'){ if(held&&!a.building&&a.alive) { a.building=true; a.buildT=0; } if(!held) { a.building=false; a.buildT=0; } }
  if(a.cls==='spy'&&press&&!a.hasFlag){ a.disg=!a.disg; SFX.ui(); }
}

// ---- bots in this mode ----
function ctfAssign(a){ const ai=a.ai, c=a.cls; const r=Math.random();
  // keep about half of each team on offence: the rest guard the flag, build or perch
  const att=G.agents.filter(m=>m!==a&&m.group===a.group&&m.ai&&m.ai.role==='attack').length;
  ai.role= c==='medic'?'heal' : c==='sniper'?'perch' : c==='engineer'?'build' : c==='scout'||c==='spy'||c==='pyro'?'attack'
    : c==='heavy'?(att<2?'attack':'defend') : (att<3||r<.3?'attack':'defend');
  ai.laneDone=false;
  ai.avoid=sideOf(a)==='t'?Z.ct:Z.t;
  ai.lane=pick(SPOTS.ctf.lanes); ai.err=D().err; ai.strafe=Math.random()<.5?1:-1; ai.strafeT=0; ai.delay=rnd(0,2); ai.off={x:rnd(-14,14),y:rnd(-10,10)};
  const S=SPOTS.ctf[sideOf(a)]; ai.spot=ai.role==='perch'?pick(S.perch):ai.role==='build'?pick(S.sentry):pick(S.defend);
}
function ctfPlan(a,dt){
  const ai=a.ai, s=sideOf(a), o=s==='t'?'ct':'t', mine=G.flags[s], theirs=G.flags[o];
  if(a.cls==='spy'&&!a.disg&&G.t-(a.lastAtk||-9)>3&&!a.hasFlag) a.disg=true;
  if(a.cls==='spy') a.cur='knife'; else if(a.cls==='medic'&&ai.role==='heal') a.cur='prim'; else if(a.cur!=='prim'&&a.prim&&a.prim.mag>0) a.cur='prim';
  // carrying their flag: run home
  if(a.hasFlag){ const h=mine.home; goTo(a,h.x,h.y,dt); return true; }
  // our flag is out: chase the carrier / pick it up
  if(mine.state==='carried'&&ai.role!=='perch'&&ai.role!=='heal'&&(ai.role!=='build'||G.sentries.some(x=>x.owner===a))){ const c=mine.carrier; goTo(a,c.x,c.y,dt); return true; }
  if(mine.state==='dropped'&&Math.hypot(a.x-mine.x,a.y-mine.y)<500){ goTo(a,mine.x,mine.y,dt); return true; }
  if(ai.role==='heal'){ // follow the nearest teammate who's going somewhere, keep the beam on them
    const mates=G.agents.filter(m=>m.alive&&m.group===a.group&&m!==a&&m.cls!=='medic');
    let t=ai.healTgt&&ai.healTgt.alive?ai.healTgt:null; const hurt=mates.filter(m=>m.hp<m.maxHp*.7&&dist(m,a)<300).sort((x,y)=>x.hp/x.maxHp-y.hp/y.maxHp)[0];
    if(hurt) t=hurt; if(!t) t=mates.filter(m=>m.ai&&m.ai.role==='attack'||m===PLAYER).sort((x,y)=>dist(x,a)-dist(y,a))[0]||mates[0];
    if(!t) return hunt(a,dt); ai.healTgt=t; a.healTgt=t;
    const d=dist(a,t); if(d>70) goTo(a,t.x-Math.cos(t.aim)*30,t.y-Math.sin(t.aim)*30,dt); else moveAgent(a,0,0,dt);
    if(d<145&&losPx(a.x,a.y-9,t.x,t.y-9)){ lookToward(a,Math.atan2(t.y-a.y,t.x-a.x),dt,10); fire(a,false); }
    return true; }
  if(ai.role==='build'){ const sp=ai.spot; const has=G.sentries.some(x=>x.owner===a);
    if(goTo(a,sp.x,sp.y,dt)){ a.aim=sp.look; if(!has){ ctfUse(a,true,false); } else { const mine2=G.sentries.find(x=>x.owner===a); if(mine2&&mine2.hp<mine2.max*.6&&dist(a,mine2)<30){ a.cur='knife'; a.aim=Math.atan2(mine2.y-a.y,mine2.x-a.x); fire(a,false); } } return 'hold'; }
    ctfUse(a,false,false); return true; }
  if(ai.role==='perch'||ai.role==='defend'){ const sp=ai.spot; if(goTo(a,sp.x,sp.y,dt)) return 'hold'; return true; }
  // attack: lane, then their flag (or escort our carrier)
  const ours=G.agents.find(m=>m.alive&&m.group===a.group&&m.hasFlag);
  if(ours&&ours!==a){ goTo(a,ours.x+(ai.off?ai.off.x:0),ours.y+(ai.off?ai.off.y:0),dt); return true; }
  const fx=theirs.x, fy=theirs.y;
  if(!ai.laneDone){ if(goTo(a,ai.lane.x,ai.lane.y,dt)||Math.hypot(a.x-fx,a.y-fy)<Math.hypot(ai.lane.x-fx,ai.lane.y-fy)) ai.laneDone=true; return true; }
  goTo(a,fx,fy,dt); return true;
}

// ---- drawing ----
function ctfDraw(list,g,v,now){
  for(const s of ['t','ct']){ const F=G.flags[s]; if(!F) continue; const hx=F.home.x, hy=F.home.y;
    list.push({y:hy-20,f:()=>{ g.fillStyle='rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(hx,hy+1,9,3,0,0,6.28); g.fill(); g.fillStyle='#6a6a6a'; g.fillRect(hx-6,hy-1,12,2); }});
    if(F.state!=='carried') list.push({y:F.y,f:()=>drawFlag(g,F.x,F.y,s,now)}); }
  for(const s of G.sentries) list.push({y:s.y,f:()=>drawSentry(g,s,now)});
  for(const p of G.proj) list.push({y:p.y+10,f:()=>{ if(p.kind==='rocket'){ g.fillStyle='#4a5a3a'; g.fillRect(Math.round(p.x-2),Math.round(p.y-1),4,3); g.fillStyle='#ffb040'; g.fillRect(Math.round(p.x-Math.sign(p.vx)*3),Math.round(p.y),2,1); }
    else if(p.kind==='pipe'){ const h=p.age<.6?Math.sin(p.age/.6*Math.PI)*8:0; g.fillStyle='#2a3a2a'; g.fillRect(Math.round(p.x-1),Math.round(p.y-2-h),3,3); g.fillStyle=TEAMCOL[sideOf(p.owner)].c; g.fillRect(Math.round(p.x),Math.round(p.y-2-h),1,1); }
    else { g.fillStyle='#bfe8f4'; g.fillRect(Math.round(p.x),Math.round(p.y),2,1); } }});
  for(const a of G.agents) if(a.alive&&a.hasFlag) list.push({y:a.y+.5,f:()=>{ if(!visibleTo(v,a)) return; drawFlag(g,a.x+5,a.y-6,a.hasFlag,now,true); }});
}
function drawFlag(g,x,y,s,now,small){ x=Math.round(x); y=Math.round(y); const col=TEAMCOL[s].c, dk=TEAMCOL[s].d, h=small?14:20, w=small?7:10, wv=Math.round(Math.sin(now/180)*1);
  g.fillStyle='#d8d0c0'; g.fillRect(x,y-h,1,h); g.fillStyle=col; g.fillRect(x+1,y-h+wv,w,small?5:7); g.fillStyle=dk; g.fillRect(x+1,y-h+(small?4:6)+wv,w,1); g.fillStyle='#f0e8d8'; g.fillRect(x+3,y-h+2+wv,small?2:3,small?1:2); }
function drawSentry(g,s,now){ const x=Math.round(s.x), y=Math.round(s.y), col=TEAMCOL[s.group===PLAYER.group?sideOf(PLAYER):(sideOf(PLAYER)==='t'?'ct':'t')]?TEAMCOL[G.sides[s.group]].c:'#888';
  drawShadow(g,x,y,7,2); g.fillStyle='#3a3a3a'; g.fillRect(x-6,y-1,2,2); g.fillRect(x+4,y-1,2,2); g.fillRect(x-1,y-2,2,3); g.fillStyle='#5a5a5a'; g.fillRect(x-4,y-9,8,7); g.fillStyle=col; g.fillRect(x-4,y-9,8,2);
  if(s.building>0){ g.globalAlpha=.6; }
  const c=Math.cos(s.aim), sn=Math.sin(s.aim); line2(g,x,y-6,x+c*9,y-6+sn*5,'#2a2a2a',2); if(now-(s.shotAt||0)<60){ g.fillStyle='#ffe080'; g.fillRect(Math.round(x+c*10),Math.round(y-6+sn*6),2,2); } g.globalAlpha=1;
  if(s.hp<s.max){ g.fillStyle='#200'; g.fillRect(x-6,y-13,12,2); g.fillStyle='#7ad06a'; g.fillRect(x-6,y-13,Math.round(12*s.hp/s.max),2); } }
function ctfBeams(g){ for(const b of G.beams){ const col=TEAMCOL[sideOf(b.a)].c; g.strokeStyle=col; g.globalAlpha=.75; g.lineWidth=2; g.beginPath(); g.moveTo(b.a.x+Math.cos(b.a.aim)*8,b.a.y-10); g.quadraticCurveTo((b.a.x+b.b.x)/2,(b.a.y+b.b.y)/2-14,b.b.x,b.b.y-9); g.stroke(); g.globalAlpha=1; } }
function ctfHuman(a,h,v){ h.head=a.helId||null; h.body=null; if(a.disg&&v&&v.group!==a.group) h.look=a.dLook; if(a.disg&&v&&v.group===a.group) h.flash=false; return h; }
function ctfHud(){
  const sc=s=>G.score[G.sides.blue===s?'blue':'red'], st=s=>{ const F=G.flags[s]; return F.state==='home'?'⚑':F.state==='carried'?'⚠':'⚐'; };
  const t=Math.max(0,Math.ceil(G.roundT)), clock=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
  $('top').innerHTML=`<span class="sc"><b class="side t">${ft('red')}</b> <i>${sc('t')}</i> <span class="fl red">${st('t')}</span></span><span class="timer">${clock}</span><span class="sc"><span class="fl blu">${st('ct')}</span> <i>${sc('ct')}</i> <b class="side ct">${ft('blu')}</b></span>`;
  $('money').innerHTML=PLAYER.cls?`${cn(PLAYER.cls)}${PLAYER.nextCls&&PLAYER.nextCls!==PLAYER.cls?' → '+cn(PLAYER.nextCls):''}`:'';
}
function ctfHint(p){
  if(!p.alive){ return `${ft('respawn')} ${Math.max(0,Math.ceil((p.respawnAt||G.t)-G.t))} · ${ft('change')}`; }
  if(p.cls==='engineer'){ if(p.building) return ft('building'); if(!G.sentries.some(s=>s.owner===p)) return ft('build'); }
  if(p.cls==='spy') return p.disg?ft('disgOn')+' · '+ft('disg'):ft('disg');
  if(p.hasFlag) return ft('goal');
  return '';
}

// ---- menu screen and class picker ----
let fortCls=(()=>{ try{ return localStorage.getItem('breach_cls')||'soldier'; }catch(e){ return 'soldier'; } })(), fortSide='t';
function showFortress(){ showScreen('s-fort'); renderFort(); }
function clsCard(k,on){ const C=CLASSES[k], d=document.createElement('button'); d.className='clsc'+(on?' on':''); d.dataset.cls=k;
  const cv=document.createElement('canvas'); cv.width=22; cv.height=30; const g=cv.getContext('2d'); const tc=TEAMCOL[fortSide];
  const l={sex:'m',skin:'#c8956a',hair:k==='heavy'?null:'#2e1e14',style:k==='heavy'?'bald':'short',jacket:C.coat?'#dcdcd4':tc.j,jacketD:C.coat?'#b4b4ac':tc.d,pants:tc.p,boot:'#141414',mask:C.mask||null,beard:k==='demo'};
  CUR_H=null; drawHuman(g,11,28,{face:'right',phase:0,moving:false,look:l,head:C.head,body:null,weapon:GW[C.prim||'m_knife'].spr,wAng:0,aim:true}); cv.className='px'; cv.style.width='66px'; cv.style.height='90px';
  d.appendChild(cv); const b=document.createElement('b'); b.textContent=cn(k); d.appendChild(b); const sm=document.createElement('small'); sm.textContent=`${C.hp} HP · ${cd_(k)}`; d.appendChild(sm); return d; }
function renderFort(){
  $('f-title').textContent=ft('fortress'); $('f-sub').textContent=ft('sub'); $('f-back').textContent=ft('back'); $('f-start').textContent=ft('start');
  $('fl-team').textContent=ft('team'); $('fl-diff').textContent=tx('diff'); $('fl-caps').textContent=ft('caps'); $('f-desc').textContent=MAPS.ravina.desc[SET.lang];
  seg2($('f-team'),[['t',ft('red')],['ct',ft('blu')]],fortSide,v=>{ fortSide=v; renderFort(); });
  seg2($('f-diff'),[['easy',tx('easy')],['normal',tx('normal')],['hard',tx('hard')],['expert',tx('expert')]],SET.diff,v=>{ SET.diff=v; saveSet(); renderFort(); });
  seg2($('f-caps'),[[3,'3'],[5,'5']],FORT.caps,v=>{ FORT.caps=+v; renderFort(); });
  const box=$('f-cls'); box.innerHTML=''; for(const k of CLS_ORDER) box.appendChild(clsCard(k,k===fortCls));
}
$('f-cls').onclick=e=>{ const b=e.target.closest('[data-cls]'); if(!b) return; fortCls=b.dataset.cls; try{ localStorage.setItem('breach_cls',fortCls); }catch(er){} SFX.ui(); renderFort(); };
$('f-start').onclick=()=>{ SFX.init(); SFX.ui(); SET.prevMap=SET.map; SET.prevMode=SET.mode; SET.prevWin=SET.win; SET.map='ravina'; SET.mode='ctf'; SET.side=fortSide; SET.win=FORT.caps; startMatch(); };
function showClassPicker(){ const el=$('clsmenu'); el.style.display='flex'; const box=$('cm-list'); box.innerHTML=''; fortSide=sideOf(PLAYER); for(const k of CLS_ORDER) box.appendChild(clsCard(k,k===(PLAYER.nextCls||PLAYER.cls))); $('cm-title').textContent=ft('menu')+' '+ft('next'); }
$('cm-list').onclick=e=>{ const b=e.target.closest('[data-cls]'); if(!b) return; PLAYER.nextCls=b.dataset.cls; fortCls=PLAYER.nextCls; if(typeof NET!=='undefined'&&NET.role==='client') try{ NET.hostConn.send({t:'cls',v:fortCls}); }catch(er){} try{ localStorage.setItem('breach_cls',fortCls); }catch(er){} $('clsmenu').style.display='none'; SFX.ui(); };
$('cm-close').onclick=()=>$('clsmenu').style.display='none';
