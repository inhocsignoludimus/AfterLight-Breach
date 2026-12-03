'use strict';
// =====================================================================
// BREACH — rules: weapons, money, rounds, damage, grenades, bomb,
// hostages, VIP. Bots live in bots.js, drawing and input in view.js.
// =====================================================================

// ---------------- text (PT / EN) ----------------
const LANG_TXT={
 pt:{ play:'Jogar', mode:'Modo', m_bomb:'Bomba', m_host:'Resgate de reféns', m_vip:'Proteger o VIP', side:'Seu time', ct:'Contra-Terror', tr:'Terror',
  diff:'Bots', easy:'Fácil', normal:'Normal', hard:'Difícil', expert:'Expert', rounds:'Vence quem fizer', roundsN:n=>n+' rodadas', lang:'Idioma', vipme:'Posso ser o VIP',
  ct_win:'Contra-Terror vence', t_win:'Terror vence', planted:'Bomba plantada!', defused:'Bomba desarmada', bombed:'Alvo destruído', rescued:'Reféns resgatados',
  vip_out:'O VIP escapou', vip_dead:'O VIP foi morto', elim:'Time eliminado', timeup:'Tempo esgotado', half:'Fim do primeiro tempo — trocando de lado',
  won:'Vitória!', lost:'Derrota', again:'Jogar de novo', menu:'Menu inicial', resume:'Continuar', vol:'Volume', quit:'Sair da partida', paused:'Pausa',
  buy:'Loja', buyhint:'B abre a loja', buyclosed:'Fora do tempo ou da área de compra', nomoney:'Dinheiro insuficiente', round:'Rodada',
  hasbomb:'Você está com a bomba — segure E dentro da área A ou B', plant:'Plantando…', defuse:'Desarmando…', holdE:'Segure E', takeH:'E — levar refém', pick:'E — pegar',
  spect:'Assistindo', freeze:'Prepare-se', vip:'VIP', youvip:'Você é o VIP — chegue a um heliponto (H) e aguente 5 s', escort:'Proteja o VIP até um heliponto',
  hostgoal:'Leve os reféns até a base CT', hostdef:'Não deixe os reféns saírem da casa', bombgoal_t:'Plante a bomba no A ou no B', bombgoal_ct:'Defenda as áreas A e B',
  vipgoal_t:'Mate o VIP antes que ele chegue ao heliponto', pistols:'Pistolas', smgs:'Submetralhadoras', shotguns:'Escopetas', rifles:'Fuzis', snipers:'Precisão', gear:'Equipamento', nades:'Granadas',
  vest:'Colete', vesthelm:'Colete + capacete', kit:'Kit de desarme', he:'Granada', fl:'Granada de luz', sm:'Fumaça', owned:'já tem', name:'Nome', k:'Abates', d:'Mortes', money:'Dinheiro',
  hostkilled:'Você matou um refém (−$500)', studio:'Um jogo de In Hoc Signo Ludimus', author:'Criado por Rodrigo Torquato Mazzoli',
  help:'WASD move · mouse mira · clique atira · Shift anda em silêncio · R recarrega · 1-5 armas · B loja · E usar · G largar · Tab placar',
  bomb:'Bomba', you:'Você', alive:'vivos', loss:'Derrota', killed:'eliminou', drop:'G — largar', switchside:'Trocar de lado', exp:'explode em',
  intro_sub:'Rodadas 6 contra 6 no motor do After Light', m_elim:'Eliminação', elimgoal:'Elimine o time inimigo — sem loja, as armas são as do mapa', heli:'Helicóptero chegando — aguente no heliponto!', extract:'Extração…', fs:'Tela cheia', touchhelp:'Analógico esquerdo move · direito mira e atira' },
 en:{ play:'Play', mode:'Mode', m_bomb:'Bomb', m_host:'Hostage rescue', m_vip:'Protect the VIP', side:'Your team', ct:'Counter-Terror', tr:'Terror',
  diff:'Bots', easy:'Easy', normal:'Normal', hard:'Hard', expert:'Expert', rounds:'First to', roundsN:n=>n+' rounds', lang:'Language', vipme:'I can be the VIP',
  ct_win:'Counter-Terror wins', t_win:'Terror wins', planted:'Bomb planted!', defused:'Bomb defused', bombed:'Target destroyed', rescued:'Hostages rescued',
  vip_out:'The VIP escaped', vip_dead:'The VIP was killed', elim:'Team eliminated', timeup:'Time is up', half:'Half time — switching sides',
  won:'Victory!', lost:'Defeat', again:'Play again', menu:'Main menu', resume:'Resume', vol:'Volume', quit:'Leave match', paused:'Paused',
  buy:'Buy menu', buyhint:'B opens the buy menu', buyclosed:'Outside buy time or buy zone', nomoney:'Not enough money', round:'Round',
  hasbomb:'You have the bomb — hold E inside site A or B', plant:'Planting…', defuse:'Defusing…', holdE:'Hold E', takeH:'E — take hostage', pick:'E — pick up',
  spect:'Spectating', freeze:'Get ready', vip:'VIP', youvip:'You are the VIP — reach a helipad (H) and hold 5 s', escort:'Escort the VIP to a helipad',
  hostgoal:'Bring the hostages to the CT base', hostdef:"Don't let the hostages leave the house", bombgoal_t:'Plant the bomb at A or B', bombgoal_ct:'Defend sites A and B',
  vipgoal_t:'Kill the VIP before they reach a helipad', pistols:'Pistols', smgs:'SMGs', shotguns:'Shotguns', rifles:'Rifles', snipers:'Precision', gear:'Gear', nades:'Grenades',
  vest:'Kevlar', vesthelm:'Kevlar + helmet', kit:'Defuse kit', he:'HE grenade', fl:'Flashbang', sm:'Smoke', owned:'owned', name:'Name', k:'Kills', d:'Deaths', money:'Money',
  hostkilled:'You killed a hostage (−$500)', studio:'A game by In Hoc Signo Ludimus', author:'Created by Rodrigo Torquato Mazzoli',
  help:'WASD move · mouse aims · click fires · Shift walks quietly · R reload · 1-5 weapons · B buy · E use · G drop · Tab scores',
  bomb:'Bomb', you:'You', alive:'alive', loss:'Loss', killed:'killed', drop:'G — drop', switchside:'Switch sides', exp:'explodes in',
  intro_sub:'6 vs 6 rounds on the After Light engine', m_elim:'Elimination', elimgoal:'Wipe out the other team — no buying, the map gives the guns', heli:'Chopper inbound — hold the helipad!', extract:'Extraction…', fs:'Fullscreen', touchhelp:'Left stick moves · right stick aims and fires' },
};
const SET=(()=>{ const d={lang:(navigator.language||'pt').startsWith('pt')?'pt':'en', map:'ashfall', mode:'bomb', side:'ct', diff:'normal', win:8, vipme:true, zoom:'normal', shake:true, fps:false, xhair:'#b8ff9a'};
  try{ return Object.assign(d, JSON.parse(localStorage.getItem('breach_set')||'{}')); }catch(e){ return d; } })();
function saveSet(){ try{ localStorage.setItem('breach_set',JSON.stringify(SET)); }catch(e){} }
const tx=k=>{ const v=LANG_TXT[SET.lang][k]; return v===undefined?k:v; };

// ---------------- weapons ----------------
// spr = After Light sprite/sound id. pen = share of damage that goes through armour.
const GW={
  knife:{ slot:'knife', name:'Faca|Knife', melee:true, dmg:50, range:20, arc:1.2, cd:.5, spr:'knife', kill:1500, speed:1 },
  t9:   { slot:'sec', name:'Pistola 9mm|9mm Pistol', price:200, dmg:25, cd:.15, mag:20, res:120, spread:.04, move:.05, rec:.012, reload:2.2, pen:.47, kill:300, speed:1, spr:'pistol', range:600 },
  p45:  { slot:'sec', name:'Pistola .45|.45 Pistol', price:200, dmg:33, cd:.17, mag:12, res:100, spread:.035, move:.05, rec:.014, reload:2.2, pen:.5, kill:300, speed:1, spr:'pistol', range:600 },
  hawk: { slot:'sec', name:'Desert Hawk .50', price:700, dmg:56, cd:.38, mag:7, res:35, spread:.035, move:.12, rec:.05, reload:2.2, pen:.9, kill:300, speed:.98, spr:'revolver', range:700 },
  smg:  { slot:'prim', name:'SMG-9', price:1250, dmg:24, cd:.075, mag:30, res:120, spread:.06, move:.03, rec:.007, reload:2.6, pen:.6, kill:600, speed:.98, spr:'smg', auto:true, range:520, cat:'smgs' },
  dbsg: { slot:'prim', name:'Cano duplo|Double barrel', price:1100, dmg:20, pellets:8, cd:.28, mag:2, res:32, spread:.2, move:.04, rec:.02, reload:2.6, pen:.5, kill:900, speed:.95, spr:'dbshotgun', range:260, cat:'shotguns' },
  pump: { slot:'prim', name:'Escopeta|Pump shotgun', price:1700, dmg:22, pellets:8, cd:.85, mag:8, res:32, spread:.15, move:.04, rec:.02, reload:3.2, pen:.5, kill:900, speed:.92, spr:'shotgun', range:320, cat:'shotguns' },
  ak47: { slot:'prim', name:'AK-47', price:2700, only:'t', dmg:36, cd:.1, mag:30, res:90, spread:.025, move:.14, rec:.011, reload:2.5, pen:.78, kill:300, speed:.88, spr:'ak47', auto:true, range:900, cat:'rifles' },
  m4:   { slot:'prim', name:'M4', price:3100, only:'ct', dmg:33, cd:.09, mag:30, res:90, spread:.02, move:.13, rec:.009, reload:3.1, pen:.7, kill:300, speed:.9, spr:'m4', auto:true, range:900, cat:'rifles' },
  sks:  { slot:'prim', name:'SKS', price:1800, dmg:50, cd:.3, mag:10, res:50, spread:.016, move:.16, rec:.03, reload:2.8, pen:.8, kill:300, speed:.9, spr:'sks', range:900, cat:'rifles' },
  m24:  { slot:'prim', name:'M24', price:2500, dmg:88, cd:1.2, mag:5, res:30, spread:.006, move:.25, rec:0, reload:3, pen:.85, kill:300, speed:.88, spr:'sniper', scope:true, range:1100, cat:'snipers' },
  m82:  { slot:'prim', name:'.50 AMR', price:4750, dmg:140, cd:1.45, mag:5, res:20, spread:.004, move:.3, rec:0, reload:3.6, pen:.97, kill:100, speed:.8, spr:'m82', scope:true, range:1300, cat:'snipers' },
};
const wName=W=>{ const p=W.name.split('|'); return SET.lang==='pt'?p[0]:(p[1]||p[0]); };
const GEAR={ vest:650, vesthelm:1000, kit:400, he:300, fl:200, sm:300 };
const NADE_MAX={ he:1, fl:2, sm:1 };

// ---------------- state ----------------
const G={ agents:[], hostages:[], items:[], nades:[], smokes:[], tracers:[], parts:[], feed:[], msgs:[],
  state:'title', t:0, roundT:0, phaseT:0, round:0, score:{blue:0,red:0}, sides:{blue:'ct',red:'t'}, lossStreak:{ct:0,t:0},
  bomb:null, winner:null, half:false, vipIdx:0, shake:0, flash:0, now:0 };
let PLAYER=null, DECALS=null, dctx=null;
const EXTRACT_TIME=5, ROUND_TIME={ bomb:135, host:150, vip:170, elim:100 }, FREEZE=5, BUY_TIME=45, END_TIME=5, BOMB_TIME=40, PLANT_TIME=3.2;
const sideOf=a=>G.sides[a.group];
const enemies=a=>G.agents.filter(b=>b.alive&&b.group!==a.group);
const mates=a=>G.agents.filter(b=>b.alive&&b.group===a.group&&b!==a);
const rnd=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.floor(Math.random()*a.length)];
const gauss=()=>{ let s=0; for(let i=0;i<3;i++) s+=Math.random()*2-1; return s/3; };
function angDiff(a,b){ let d=a-b; while(d>Math.PI) d-=2*Math.PI; while(d<-Math.PI) d+=2*Math.PI; return d; }
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

const BOT_NAMES=['Brabo','Kiko','Lagarto','Fumaça','Bigode','Fera','Pardal','Russo','Baiano','Gringo','Coruja','Lobo','Tatu','Sombra','Pico','Tonhão','Faísca','Boina','Corvo','Xerife','Mancha','Ferrugem','Cacto','Trovão'];
const CT_LOOK=()=>{ const l=randomLook(); l.jacket=pick(['#2e3e5a','#2a3a52','#33405a']); l.jacketD=darkHex(l.jacket); l.pants='#262c38'; l.boot='#141414'; l.beard=false; return l; };
const T_LOOK=()=>{ const l=randomLook(); const top=pick(['#6a5a40','#5a4a36','#4a3b2c','#5e5040','#3b3a32','#6e5a3a']); l.jacket=top; l.jacketD=darkHex(top); l.pants=pick(['#4a3e30','#3a3a3a','#4a4a3e']); l.mask=pick(['#7a2620','#2d2d2d','#3a4a2a','#5a4a30',null,null]); return l; };

function makeAgent(name,group,bot){
  return { id:G.agents.length, name, group, bot, look:null, x:0,y:0, hp:100, armor:0, helmet:false, kit:false, alive:true, money:800, k:0, d:0,
    prim:null, sec:null, nades:{he:0,fl:0,sm:0}, cur:'sec', last:'knife', aim:0, face:'down', phase:0, moving:false, cd:0, reloadT:0, recoil:0,
    shotAt:0, swingT:0, hurtT:0, blindT:0, isVip:false, bomb:false, useT:0, stepT:0, ai:{}, aimHold:0 };
}
function giveLook(a){ a.look = a.isVip ? (()=>{ const l=randomLook('m'); l.jacket='#d8d4c8'; l.jacketD='#a8a498'; l.pants='#2a2a30'; return l; })() : sideOf(a)==='ct'?CT_LOOK():T_LOOK(); applyOutfit(a); }
function defaultPistol(a){ return sideOf(a)==='ct'?'p45':'t9'; }
function gun(id){ const W=GW[id]; return {id, mag:W.mag, res:W.res}; }
function wep(a){ if(a.cur==='knife'&&a.meleeW&&GW[a.meleeW]) return GW[a.meleeW]; if(a.cur==='prim'&&a.prim) return GW[a.prim.id]; if(a.cur==='sec'&&a.sec) return GW[a.sec.id]; return GW.knife; }
function wslot(a){ return a.cur==='prim'?a.prim : a.cur==='sec'?a.sec : null; }
function selectSlot(a,s){
  if(s==='prim'&&!a.prim) return; if(s==='sec'&&!a.sec) return; if((s==='he'||s==='fl'||s==='sm')&&!a.nades[s]) return; if(s==='c4'&&!a.bomb) return;
  if(a.cur!==s){ a.last=a.cur; a.cur=s; a.reloadT=0; a.cd=Math.max(a.cd,.25); }
}
function bestSlot(a){ return a.prim?'prim':a.sec?'sec':'knife'; }
function speedOf(a){ if(a.cls&&SET.mode==='ctf') return ctfSpeed(a); let s=98*(a.cur==='prim'||a.cur==='sec'?wep(a).speed:1); if(a.isVip) s*=.85; return s; }

// ---------------- match / rounds ----------------
function newMatch(humans){
  G.agents=[]; G.score={blue:0,red:0}; G.round=0; G.half=false; G.lossStreak={ct:0,t:0}; G.vipIdx=0; G.feed=[];
  G.sides={ blue:SET.side, red:SET.side==='ct'?'t':'ct' };
  if(!MAPS[SET.map]) SET.map='ashfall'; if(!MAPS[SET.map].modes.includes(SET.mode)) SET.mode=MAPS[SET.map].modes[0];
  loadMap(SET.map); XP_MATCH={xp:0,levels:0,boxes:0};
  const names=[...BOT_NAMES].sort(()=>Math.random()-.5);
  PLAYER=makeAgent(humans&&typeof NET!=='undefined'&&NET.name?NET.name:tx('you'),'blue',false); G.agents.push(PLAYER);
  // other people (multiplayer): same side as the host → blue group, else red; bots fill each side up to 6
  for(const h of (humans||[])){ const a=makeAgent(h.name,h.side===SET.side?'blue':'red',false); a.remote=h.pid; a.cos={eq:h.eq||{}}; a.input={}; a.wantCls=h.cls; G.agents.push(a); }
  for(const g of ['blue','red']){ let n=G.agents.filter(a=>a.group===g).length; while(n++<6) G.agents.push(makeAgent(names.pop()||('Bot'+n),g,true)); }
  G.agents.forEach((a,i)=>{ a.id=i; if(a.bot) botCosmetics(a); });
  if(SET.mode==='ctf'){ for(const a of G.agents){ a.k=a.k||0; a.d=a.d||0; a.money=0; a.ai={}; } ctfNewMatch(typeof fortCls!=='undefined'?fortCls:'soldier'); return; }
  for(const a of G.agents) a.cls=null;
  startRound();
}
function halfTime(){
  G.half=true; for(const k of ['blue','red']) G.sides[k]=G.sides[k]==='ct'?'t':'ct';
  for(const a of G.agents){ a.money=800; a.prim=null; a.sec=null; a.nades={he:0,fl:0,sm:0}; a.armor=0; a.helmet=false; a.kit=false; a.alive=false; }
  G.lossStreak={ct:0,t:0}; G.score={blue:G.score.blue,red:G.score.red};
}
function startRound(){
  G.round++; G.state='freeze'; G.phaseT=FREEZE; G.roundT=ROUND_TIME[SET.mode]; G.t=0; G.winner=null;
  G.items=[]; G.nades=[]; G.smokes=[]; G.tracers=[]; G.parts=[]; G.bomb=null; G.hostages=[]; G.flash=0;
  if(dctx) dctx.clearRect(0,0,DECALS.width,DECALS.height);
  const sp={ct:[...SPOTS.ctSpawn].sort(()=>Math.random()-.5), t:[...SPOTS.tSpawn].sort(()=>Math.random()-.5)};
  // VIP: one CT, in turn (the player too, when allowed)
  const cts=G.agents.filter(a=>sideOf(a)==='ct'&&(a.bot||SET.vipme));
  for(const a of G.agents){ a.isVip=false; a.bomb=false; }
  if(SET.mode==='vip'){ const v=cts[G.vipIdx++%cts.length]; v.isVip=true; }
  for(const a of G.agents){
    const side=sideOf(a), p=sp[side].pop();
    if(!a.alive){ a.prim=null; a.sec=null; a.nades={he:0,fl:0,sm:0}; a.armor=0; a.helmet=false; a.kit=false; }
    if(side==='t') a.kit=false;
    if(a.prim && GW[a.prim.id].only && GW[a.prim.id].only!==side) a.prim=null;
    a.alive=true; a.hp=100; a.x=p.x+rnd(-3,3); a.y=p.y; a.aim=side==='ct'?Math.PI/2:-Math.PI/2; a.face=side==='ct'?'down':'up';
    if(!a.sec) a.sec=gun(defaultPistol(a)); else { const W=GW[a.sec.id]; a.sec.mag=W.mag; a.sec.res=W.res; }
    if(a.prim){ const W=GW[a.prim.id]; a.prim.mag=W.mag; a.prim.res=W.res; }
    if(a.isVip){ a.prim=null; a.sec=gun('p45'); a.armor=100; a.helmet=true; }
    const LO=CURMAP.loadout; if(SET.mode==='elim'&&LO){ a.prim=LO.prim?gun(LO.prim):null; a.sec=LO.sec===null?null:gun(LO.sec||defaultPistol(a)); a.nades={he:0,fl:0,sm:0}; a.armor=LO.armor?100:0; a.helmet=!!LO.armor; a.kit=false; }
    a.cur=bestSlot(a); a.cd=0; a.reloadT=0; a.recoil=0; a.blindT=0; a.useT=0; a.hurtT=0; a.ai={}; giveLook(a);
  }
  if(SET.mode==='elim'&&CURMAP.loadout&&CURMAP.loadout.floor&&SPOTS.floor) for(const [id,x,y] of SPOTS.floor){ const p=P(x,y); G.items.push({...gun(id),x:p.x,y:p.y}); }
  if(SET.mode==='bomb'){ const ts=G.agents.filter(a=>sideOf(a)==='t'); const c=pick(ts); c.bomb=true; G.bomb={state:'carried',carrier:c,x:c.x,y:c.y,timer:BOMB_TIME,site:null,beepT:0,defT:0,defuser:null}; }
  if(SET.mode==='host') for(const s of SPOTS.hostage.spots){ const h={x:s.x+rnd(-4,4),y:s.y,hp:100,alive:true,follow:null,rescued:false,look:randomLook(),face:'down',phase:0,moving:false,path:null,pathT:0}; h.look.jacket=pick(['#b8b0a0','#8a9aa8','#a88a7a']); h.look.jacketD=darkHex(h.look.jacket); G.hostages.push(h); }
  if(typeof botsRoundStart==='function') botsRoundStart();
  if(typeof uiRoundStart==='function') uiRoundStart();
}
function canBuy(a){ if(!a.alive||a.isVip||SET.mode==='elim'||SET.mode==='ctf') return false; if(!(G.state==='freeze'||(G.state==='live'&&ROUND_TIME[SET.mode]-G.roundT<BUY_TIME))) return false; return inZone(sideOf(a)==='ct'?Z.ct:Z.t,a.x,a.y); }
function buy(a,what){
  if(!canBuy(a)) return 'closed';
  const side=sideOf(a);
  if(GW[what]){ const W=GW[what]; if(W.only&&W.only!==side) return 'no'; if(a.money<W.price) return 'money';
    if(W.slot==='prim'){ if(a.prim&&a.prim.id===what) return 'owned'; if(a.prim) dropGun(a,'prim'); a.prim=gun(what); a.cur='prim'; }
    else { if(a.sec&&a.sec.id===what) return 'owned'; if(a.sec) dropGun(a,'sec'); a.sec=gun(what); if(!a.prim) a.cur='sec'; }
    a.money-=W.price; return 'ok'; }
  if(what==='vest'){ if(a.armor>=100) return 'owned'; if(a.money<GEAR.vest) return 'money'; a.money-=GEAR.vest; a.armor=100; return 'ok'; }
  if(what==='vesthelm'){ if(a.armor>=100&&a.helmet) return 'owned'; const c=a.armor>=100?350:GEAR.vesthelm; if(a.money<c) return 'money'; a.money-=c; a.armor=100; a.helmet=true; return 'ok'; }
  if(what==='kit'){ if(side!=='ct'||SET.mode!=='bomb') return 'no'; if(a.kit) return 'owned'; if(a.money<GEAR.kit) return 'money'; a.money-=GEAR.kit; a.kit=true; return 'ok'; }
  if(NADE_MAX[what]!==undefined){ if(a.nades[what]>=NADE_MAX[what]) return 'owned'; if(a.money<GEAR[what]) return 'money'; a.money-=GEAR[what]; a.nades[what]++; return 'ok'; }
  return 'no';
}
function endRound(winSide,reason){
  if(G.state==='end'||G.state==='over') return;
  G.state='end'; G.phaseT=END_TIME; G.winner=winSide; G.endReason=reason;
  const lose=winSide==='ct'?'t':'ct';
  const winGroup=G.sides.blue===winSide?'blue':'red'; G.score[winGroup]++;
  const bonus={elim:3250,timeup:3250,bombed:3500,defused:3500,rescued:3500,vip_out:3500,vip_dead:3250}[reason]||3250;
  G.lossStreak[winSide]=0; const lossPay=Math.min(3400,1400+500*G.lossStreak[lose]); G.lossStreak[lose]=Math.min(4,G.lossStreak[lose]+1);
  for(const a of G.agents){ const s=sideOf(a); let m= s===winSide?bonus:lossPay; if(s==='t'&&s!==winSide&&G.bomb&&G.bomb.planted) m+=800; a.money=Math.min(16000,a.money+m); }
  addXP(winGroup==='blue'?150:50);
  if(typeof uiRoundEnd==='function') uiRoundEnd(winSide,reason,winGroup);
}
function nextAfterEnd(){
  const N=SET.win;
  if(G.score.blue>=N||G.score.red>=N){ G.state='over'; addXP(G.score.blue>=N?400:150); if(typeof uiMatchOver==='function') uiMatchOver(G.score.blue>=N); return; }
  if(!G.half && G.score.blue+G.score.red===N-1){ halfTime(); if(typeof uiHalf==='function') uiHalf(); }
  startRound();
}
function checkRoundEnd(){
  if(G.state!=='live'||SET.mode==='ctf') return;
  const alive=s=>G.agents.some(a=>a.alive&&sideOf(a)===s);
  const planted=G.bomb&&G.bomb.state==='planted';
  if(!alive('t') && !planted) return endRound('ct','elim');
  if(!alive('ct')) return endRound('t','elim');
  if(SET.mode==='host'){ const left=G.hostages.filter(h=>h.alive&&!h.rescued).length, saved=G.hostages.filter(h=>h.rescued).length; if(!left&&saved) return endRound('ct','rescued'); }
}

// ---------------- damage ----------------
let FEED_ID=0;
function feed(a,v,W,head,extra){ G.feed.unshift({id:++FEED_ID,aid:a?a.id:null,a:a?a.name:'',ag:a?a.group:null,v:v.name||'',vg:v.group||null,w:W?wName(W):'',head,extra,t:6}); if(G.feed.length>6) G.feed.pop(); }
function damage(v,dmg,att,W,head,ang){
  if(!v.alive||G.state==='end'&&false) return;
  let hpD=dmg;
  if(SET.mode==='ctf'&&head) hpD=dmg*.55;   // class mode: headshots are softer (no helmets)
  if(v.armor>0 && (!head||v.helmet)){ const pen=W?W.pen||.5:.5; hpD=dmg*pen; v.armor=Math.max(0,v.armor-dmg*(1-pen)*.5); }
  v.hp-=hpD; v.hurtT=.18;
  bloodFx(v.x,v.y-8,ang===undefined?Math.random()*6.28:ang,Math.min(10,3+hpD/10));
  if(head) SFX.head(v.x,v.y); else SFX.hit(v.x,v.y);
  if(v===PLAYER){ SFX.hurt(); G.shake=Math.min(6,G.shake+2); if(att&&att!==v){ v.hitAng=Math.atan2(att.y-v.y,att.x-v.x); v.hitT=1.2; } }
  if(v.bot && att && att.group!==v.group) botHurt(v,att);
  if(v.hp<=0) kill(v,att,W,head);
}
function kill(v,att,W,head){
  v.alive=false; v.hp=0; v.d++; v.deadAt=G.t; v.deadAng=Math.random()<.5?1:-1;
  if(SET.mode==='ctf'){ v.burnT=0; v.building=false; if(att&&att!==v&&att.group!==v.group){ att.k++; if(att===PLAYER) addXP(head?60:45); } feed(att,v,W,head); ctfOnDeath(v,att); return; }
  if(v.prim) dropGun(v,'prim'); else if(v.sec&&v.sec.id!==defaultPistol(v)) dropGun(v,'sec');
  if(v.bomb) dropBomb(v);
  for(const h of G.hostages) if(h.follow===v) h.follow=null;
  if(att && att!==v && att.group!==v.group){ att.k++; att.money=Math.min(16000,att.money+(W?W.kill:300)); if(att===PLAYER) addXP(head?140:100); }
  feed(att,v,W,head);
  if(v.isVip && G.state==='live') endRound('t','vip_dead');
  checkRoundEnd();
}
function bloodFx(x,y,ang,n){
  for(let i=0;i<n;i++){ const a=ang+rnd(-.7,.7), s=rnd(30,110); G.parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:rnd(.25,.6),c:pick(['#8a1a14','#6a1410','#a02a20']),blood:true}); }
}
function sparkFx(x,y,n=4){ for(let i=0;i<n;i++){ const a=Math.random()*6.28, s=rnd(30,90); G.parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:rnd(.08,.2),c:pick(['#ffd88a','#fff2c0','#c8a060'])}); } }
function decal(x,y,c,r){ if(!dctx) return; dctx.fillStyle=c; dctx.beginPath(); dctx.ellipse(x,y,r,r*.7,0,0,6.28); dctx.fill(); }

// ---------------- shooting ----------------
function moveFrac(a){ return Math.min(1,Math.hypot(a.vx||0,a.vy||0)/110); }
function fire(a,scoped){
  if(!a.alive||a.cd>0||a.reloadT>0||a.blindT>2.5&&a.bot) return false;
  if(G.state==='freeze') return false;
  if(a.cur==='c4') return false;
  if(a.cur==='he'||a.cur==='fl'||a.cur==='sm') return false;
  const W=wep(a);
  if(SET.mode==='ctf'){ if(W.melee) return ctfMelee(a,W); if(W.kind) return ctfFire(a,W,scoped); }
  if(W.melee){ a.cd=W.cd; a.swingT=.2; SFX.swing(a.x,a.y);
    let best=null,bd=1e9; for(const e of enemies(a)){ const d=dist(a,e); if(d<W.range+6 && Math.abs(angDiff(Math.atan2(e.y-a.y,e.x-a.x),a.aim))<W.arc/1.6 && d<bd){ best=e; bd=d; } }
    if(best){ const back=Math.abs(angDiff(best.aim,a.aim))<1; damage(best,back?W.dmg*1.8:W.dmg,a,W,false,a.aim); }
    heard(a.x,a.y,140,a); return true; }
  const s=wslot(a); if(!s) return false;
  if(s.mag<=0){ SFX.click(); a.cd=.25; if(s.res>0) startReload(a); return false; }
  s.mag--; a.cd=W.cd; a.shotAt=performance.now(); a.recoil=Math.min(.2,a.recoil+W.rec);
  SFX.gun(W.spr,a.x,a.y);
  let spread=W.spread+Math.pow(moveFrac(a),1.4)*W.move+a.recoil;
  if(W.scope&&!scoped) spread+=.09;
  if(a.bot) spread+=a.ai.err||0;
  const n=W.pellets||1;
  for(let i=0;i<n;i++) bullet(a,a.aim+gauss()*spread,W);
  heard(a.x,a.y,900,a);
  if(s.mag===0&&s.res>0&&a.bot) startReload(a);
  return true;
}
function startReload(a){ const s=wslot(a); if(!s||a.reloadT>0||s.res<=0||s.mag>=GW[s.id].mag) return; a.reloadT=GW[s.id].reload; SFX.reload(a.x,a.y); }
function finishReload(a){ const s=wslot(a); if(!s) return; const W=GW[s.id]; const n=Math.min(W.mag-s.mag,s.res); s.mag+=n; s.res-=n; }
function bullet(a,ang,W){
  const c=Math.cos(ang), s=Math.sin(ang), ox=a.x, oy=a.y-9;   // from the body: a muzzle point could sit inside a wall
  const wall=castRay(ox,oy,c,s,W.range);
  let hit=null, ht=wall, hperp=0;
  const test=(t,cx,cy,r)=>{ const dx=cx-ox, dy=cy-oy, tp=dx*c+dy*s; if(tp<=0||tp>=ht) return; const perp=Math.abs(-dx*s+dy*c); if(perp<r){ hit=t; ht=tp; hperp=perp; } };
  for(const e of G.agents) if(e.alive&&e.group!==a.group) test(e,e.x,e.y-8,6.5);
  for(const h of G.hostages) if(h.alive&&!h.rescued) test(h,h.x,h.y-8,5.5);
  if(G.sentries) for(const st of G.sentries) if(st.group!==a.group) test(st,st.x,st.y-6,6);
  const ex=ox+c*ht, ey=oy+s*ht;
  G.tracers.push({x1:ox+c*Math.min(8,ht),y1:oy+s*Math.min(8,ht),x2:ex,y2:ey,t:.06,w:W.pellets?1:(W.scope?2:1)});
  if(hit){
    let dmg=W.dmg*Math.pow(W.pellets?.82:.94,ht/100);
    if(hit.isSentry){ hit.hp-=dmg; sparkFx(ex-c*2,ey-s*2); }
    else if(hit.group!==undefined){ const head=!W.pellets && hperp<1.5 && Math.random()<.6; if(head) dmg*=4; damage(hit,dmg,a,W,head,ang); }
    else { hit.hp-=dmg; bloodFx(hit.x,hit.y-8,ang,4); SFX.hit(hit.x,hit.y); if(hit.hp<=0&&hit.alive){ hit.alive=false; hit.follow=null; feed(a,{name:SET.lang==='pt'?'Refém':'Hostage'},W,false,'host'); if(a) a.money=Math.max(0,a.money-500); if(a===PLAYER) toast(tx('hostkilled')); checkRoundEnd(); } }
  } else if(ht<W.range-1){ sparkFx(ex-c*2,ey-s*2); if(Math.random()<.15) SFX.ricochet(ex,ey); decal(ex-c*3,ey-s*3,'rgba(20,16,12,.45)',1); }
}

// ---------------- grenades ----------------
function throwNade(a,type,tx_,ty_){
  if(!a.nades[type]||a.cd>0) return false; a.nades[type]--; a.cd=.8;
  const d=Math.min(300,Math.max(40,Math.hypot(tx_-a.x,ty_-a.y))), ang=Math.atan2(ty_-a.y,tx_-a.x), k=2.4;
  G.nades.push({type,x:a.x+Math.cos(ang)*6,y:a.y-6,vx:Math.cos(ang)*d*k,vy:Math.sin(ang)*d*k,k,t:type==='he'?1.6:type==='fl'?1.4:1.8,age:0,owner:a});
  SFX.pin(); SFX.swing(a.x,a.y);
  if(!a.nades[type]) a.cur=bestSlot(a);
  return true;
}
function stepNades(dt){
  for(const n of G.nades){ n.age+=dt; n.t-=dt; const f=Math.exp(-n.k*dt);
    const nx=n.x+n.vx*dt; if(solidPx(nx,n.y)){ n.vx*=-.45; if(Math.abs(n.vx)>40) SFX.bounce(n.x,n.y); } else n.x=nx;
    const ny=n.y+n.vy*dt; if(solidPx(n.x,ny)){ n.vy*=-.45; if(Math.abs(n.vy)>40) SFX.bounce(n.x,n.y); } else n.y=ny;
    n.vx*=f; n.vy*=f;
    if(n.t<=0){ n.done=true; explodeNade(n); } }
  G.nades=G.nades.filter(n=>!n.done);
  for(const s of G.smokes){ s.t-=dt; s.r=Math.min(64,s.r+dt*70); } G.smokes=G.smokes.filter(s=>s.t>0);
}
function explodeNade(n){
  if(n.type==='he'){ SFX.boom(n.x,n.y); G.shake=Math.min(10,G.shake+ (Math.hypot(n.x-LISTENER.x,n.y-LISTENER.y)<300?7:2));
    for(let i=0;i<26;i++){ const a=Math.random()*6.28, s=rnd(40,200); G.parts.push({x:n.x,y:n.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:rnd(.2,.5),c:pick(['#ffd060','#ff8a30','#fff0b0','#5a5048'])}); }
    G.parts.push({x:n.x,y:n.y,vx:0,vy:0,t:.35,ring:true,r:0});
    decal(n.x,n.y,'rgba(20,16,12,.5)',14);
    for(const a of G.agents){ if(!a.alive) continue; const d=Math.hypot(a.x-n.x,a.y-8-n.y); if(d<120&&losPx(n.x,n.y,a.x,a.y-8)) damage(a,98*(1-d/120)**1.2,n.owner,{pen:.55,kill:300,name:'Granada|HE grenade'},false,Math.atan2(a.y-n.y,a.x-n.x)); }
    for(const h of G.hostages){ if(!h.alive||h.rescued) continue; const d=Math.hypot(h.x-n.x,h.y-n.y); if(d<120&&losPx(n.x,n.y,h.x,h.y-8)){ h.hp-=80*(1-d/120); if(h.hp<=0){ h.alive=false; h.follow=null; checkRoundEnd(); } } }
    heard(n.x,n.y,700,n.owner); }
  else if(n.type==='fl'){ SFX.bang(n.x,n.y); G.parts.push({x:n.x,y:n.y,vx:0,vy:0,t:.15,flash:true});
    for(const a of G.agents){ if(!a.alive) continue; const ex=a.x, ey=a.y-12, d=Math.hypot(ex-n.x,ey-n.y); if(d>360||!losPx(n.x,n.y,ex,ey)||smokeBlocks(n.x,n.y,ex,ey)) continue;
      const facing=Math.abs(angDiff(Math.atan2(n.y-ey,n.x-ex),a.aim))<1.3; let s=(facing?4.2:1.6)*(1-d/420); if(s<.3) continue;
      a.blindT=Math.max(a.blindT,s); if(a===viewer()){ G.flash=Math.max(G.flash,s); SFX.ring(Math.min(3,s)); } } }
  else { SFX.hiss(n.x,n.y); G.smokes.push({x:n.x,y:n.y,r:8,t:17,seed:Math.random()*100}); }
}
function smokeBlocks(x1,y1,x2,y2){
  for(const s of G.smokes){ if(s.r<18) continue; const dx=x2-x1, dy=y2-y1, L2=dx*dx+dy*dy||1; let t=((s.x-x1)*dx+(s.y-y1)*dy)/L2; t=Math.max(0,Math.min(1,t));
    const px=x1+dx*t-s.x, py=y1+dy*t-s.y; if(px*px+py*py<(s.r*.82)**2) return true; }
  return false;
}
function canSee(a,b,range=620){ const ex=a.x, ey=a.y-9, bx=b.x, by=b.y-9; const d=Math.hypot(bx-ex,by-ey); if(d>range) return false; return losPx(ex,ey,bx,by)&&!smokeBlocks(ex,ey,bx,by); }

// ---------------- bomb ----------------
function siteAt(x,y){ return Z.A&&inZone(Z.A,x,y)?'A':Z.B&&inZone(Z.B,x,y)?'B':null; }
function dropBomb(a){ a.bomb=false; if(a.cur==='c4') a.cur=bestSlot(a); if(G.bomb&&G.bomb.state==='carried'){ G.bomb.state='ground'; G.bomb.carrier=null; G.bomb.x=a.x; G.bomb.y=a.y; G.bomb.pickT=G.t+ (a.alive?1.2:0); } }
function plantTick(a,dt,holding){
  const B=G.bomb; if(!B||!a.bomb||B.state!=='carried'||G.state!=='live') { a.useT=0; return; }
  const site=siteAt(a.x,a.y); if(!holding||!site||moveFrac(a)>.15){ if(a.useT>0) a.useT=0; return; }
  a.useT+=dt; if(Math.floor(a.useT*5)!==Math.floor((a.useT-dt)*5)) SFX.key(a.x,a.y);
  if(a.useT>=PLANT_TIME){ a.useT=0; a.bomb=false; if(a.cur==='c4') a.cur=bestSlot(a); B.state='planted'; B.planted=true; B.carrier=null; B.x=a.x; B.y=a.y; B.site=site; B.timer=BOMB_TIME; B.beepT=0;
    a.money=Math.min(16000,a.money+300); if(a===PLAYER) addXP(80); announce(tx('planted'),'#ff6a4a'); SFX.radio(); }
}
function defuseTick(a,dt,holding){
  const B=G.bomb; if(!B||B.state!=='planted'||sideOf(a)!=='ct'||!a.alive) return false;
  if(!holding||Math.hypot(a.x-B.x,a.y-B.y)>24||moveFrac(a)>.15){ if(B.defuser===a){ B.defuser=null; B.defT=0; } return false; }
  if(B.defuser&&B.defuser!==a&&B.defuser.alive) return false;
  B.defuser=a; B.defT+=dt; const need=a.kit?5:10;
  if(Math.floor(B.defT*3)!==Math.floor((B.defT-dt)*3)) SFX.key(B.x,B.y);
  if(B.defT>=need){ B.state='defused'; a.money=Math.min(16000,a.money+300); if(a===PLAYER) addXP(80); announce(tx('defused'),'#6ab8ff'); endRound('ct','defused'); }
  return true;
}
function bombTick(dt){
  const B=G.bomb; if(!B) return;
  if(B.state==='carried'&&B.carrier){ B.x=B.carrier.x; B.y=B.carrier.y; }
  if(B.state==='ground'){ for(const a of G.agents) if(a.alive&&sideOf(a)==='t'&&!a.isVip&&G.t>=(B.pickT||0)&&Math.hypot(a.x-B.x,a.y-B.y)<12){ a.bomb=true; B.state='carried'; B.carrier=a; if(a===PLAYER) toast(tx('hasbomb')); break; } }
  if(B.state==='planted'&&G.state!=='over'){
    B.timer-=dt; B.beepT-=dt; const iv=Math.max(.12,B.timer/BOMB_TIME*1.1);
    if(B.beepT<=0){ B.beepT=iv; SFX.beep(B.x,B.y,B.timer<10); B.blink=.08; }
    if(B.blink>0) B.blink-=dt;
    if(B.defuser&&(!B.defuser.alive)){ B.defuser=null; B.defT=0; }
    if(B.timer<=0){ B.state='exploded'; SFX.boom(B.x,B.y); SFX.boom(B.x,B.y); G.shake=14;
      for(let i=0;i<80;i++){ const a=Math.random()*6.28, s=rnd(60,420); G.parts.push({x:B.x,y:B.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:rnd(.4,1.1),c:pick(['#ffd060','#ff8a30','#fff0b0','#5a5048','#3a3430'])}); }
      G.parts.push({x:B.x,y:B.y,vx:0,vy:0,t:.7,ring:true,r:0,big:true}); decal(B.x,B.y,'rgba(16,12,10,.6)',40);
      for(const a of G.agents){ if(!a.alive) continue; const d=Math.hypot(a.x-B.x,a.y-B.y); if(d<420) damage(a,500*(1-d/420),null,{pen:1,kill:0,name:'Bomba|Bomb'},false); }
      if(G.state==='live') endRound('t','bombed'); }
  }
}

// ---------------- hostages ----------------
function takeHostages(a){ let n=0; for(const h of G.hostages){ if(!h.alive||h.rescued||h.follow===a) continue; if(Math.hypot(h.x-a.x,h.y-a.y)<30){ h.follow=a; n++; } } if(n){ SFX.radio(); } return n; }
function hostageTick(dt){
  for(const h of G.hostages){ if(!h.alive||h.rescued){ h.moving=false; continue; }
    if(h.follow&&!h.follow.alive) h.follow=null;
    if(!h.follow){ h.moving=false; continue; }
    const L=h.follow, d=Math.hypot(L.x-h.x,L.y-h.y);
    h.pathT-=dt; if(h.pathT<=0||!h.path){ h.pathT=.6; h.path=d>40?NAV.path(h.x,h.y,L.x,L.y):null; h.pi=1; }
    let tx_=L.x, ty_=L.y; if(h.path&&h.path[h.pi]){ tx_=h.path[h.pi].x; ty_=h.path[h.pi].y; if(Math.hypot(tx_-h.x,ty_-h.y)<6) h.pi++; }
    if(d>22){ const ang=Math.atan2(ty_-h.y,tx_-h.x), sp=112*dt; slideMove(h,Math.cos(ang)*sp,Math.sin(ang)*sp); h.moving=true; h.phase+=dt*10; h.face=faceFromAng(ang); } else h.moving=false;
    if(inZone(Z.rescue,h.x,h.y)){ h.rescued=true; h.follow=null; L.money=Math.min(16000,L.money+1000); if(L===PLAYER) addXP(80); SFX.radio(); checkRoundEnd(); }
  }
}

// ---------------- movement ----------------
function boxFree(x,y){ return !solidPx(x-4,y-4)&&!solidPx(x+4,y-4)&&!solidPx(x-4,y)&&!solidPx(x+4,y); }
function slideMove(e,dx,dy){ const nx=e.x+dx; if(boxFree(nx,e.y)) e.x=nx; const ny=e.y+dy; if(boxFree(e.x,ny)) e.y=ny; }
function moveAgent(a,mx,my,dt,walk){
  const L=Math.hypot(mx,my); let sp=speedOf(a)*(walk?.55:1); if(a.useT>0||(G.bomb&&G.bomb.defuser===a)) sp=0; if(G.state==='freeze') sp=0;
  const tvx=L>0?mx/L*sp:0, tvy=L>0?my/L*sp:0, acc=Math.min(1,dt*12);
  a.vx=(a.vx||0)+(tvx-(a.vx||0))*acc; a.vy=(a.vy||0)+(tvy-(a.vy||0))*acc;
  const ox=a.x, oy=a.y; slideMove(a,a.vx*dt,a.vy*dt);
  const moved=Math.hypot(a.x-ox,a.y-oy); a.moving=moved>.2; if(a.moving) a.phase+=dt*Math.min(12,moved/dt/9);
  // footsteps: running is loud, walking silent
  if(a.moving && !walk && moved/dt>70){ a.stepT-=dt; if(a.stepT<=0){ a.stepT=.32; const hard=tileAt(Math.floor(a.x/T),Math.floor(a.y/T))!==TI.SAND;
      const vd=Math.hypot(a.x-LISTENER.x,a.y-LISTENER.y); if(a!==viewer() ? vd<360 : true) SFX.step(a.x,a.y,hard,a===viewer()?.6:1); heard(a.x,a.y,280,a,true); } }
}
function separate(dt){ const A=G.agents; for(let i=0;i<A.length;i++){ const a=A[i]; if(!a.alive) continue; for(let j=i+1;j<A.length;j++){ const b=A[j]; if(!b.alive) continue;
  const dx=b.x-a.x, dy=b.y-a.y, d=Math.hypot(dx,dy);
  if(d<26&&d>=9&&a.bot&&b.bot&&a.group===b.group&&a.moving&&b.moving){ const p=dt*14*(26-d)/26, ux=dx/d, uy=dy/d; slideMove(a,-ux*p,-uy*p); slideMove(b,ux*p,uy*p); }   // teammates keep a little apart
  if(d<9&&d>0.01){ const p=(9-d)*.5; const ux=dx/d, uy=dy/d; if(a.bot) slideMove(a,-ux*p,-uy*p); if(b.bot) slideMove(b,ux*p,uy*p); } } } }

// ---------------- dropped weapons ----------------
function dropGun(a,slot){ const s=slot==='prim'?a.prim:a.sec; if(!s) return; const ang=a.aim+rnd(-.4,.4); G.items.push({...s,x:a.x+Math.cos(ang)*8,y:a.y+Math.sin(ang)*6}); if(slot==='prim') a.prim=null; else a.sec=null; if(a.cur===slot) a.cur=bestSlot(a); }
function nearItem(a,r=16){ let best=null,bd=r; for(const it of G.items){ const d=Math.hypot(it.x-a.x,it.y-a.y); if(d<bd){ bd=d; best=it; } } return best; }
function pickItem(a,it,swap){ const W=GW[it.id], slot=W.slot; if(a.isVip&&slot==='prim') return false; if(slot==='prim'&&a.prim&&!swap) return false; if(slot==='sec'&&a.sec&&!swap) return false;
  if(slot==='prim'&&a.prim) dropGun(a,'prim'); if(slot==='sec'&&a.sec) dropGun(a,'sec');
  if(slot==='prim') a.prim={id:it.id,mag:it.mag,res:it.res}; else a.sec={id:it.id,mag:it.mag,res:it.res};
  G.items.splice(G.items.indexOf(it),1); if(slot==='prim'||a.cur==='knife') a.cur=slot; SFX.reload(a.x,a.y); return true; }

// ---------------- sounds bots can hear ----------------
function heard(x,y,r,src,step){ for(const b of G.agents){ if(!b.bot||!b.alive||!src||b.group===src.group) continue; if(Math.hypot(b.x-x,b.y-y)<r) botHeard(b,x,y,step); } }

// ---------------- main tick ----------------
function stepGame(dt){
  G.t+=dt;
  if(SET.mode==='ctf'){ if(G.state==='live') ctfRules(dt); }
  else if(G.state==='freeze'){ G.phaseT-=dt; if(G.phaseT<=0){ G.state='live'; G.liveT=G.t; if(typeof uiLive==='function') uiLive(); } }
  else if(G.state==='live'){ if(!(G.bomb&&G.bomb.state==='planted')){ G.roundT-=dt; if(G.roundT<=0){ G.roundT=0;
      if(SET.mode==='bomb') endRound('ct','timeup'); else if(SET.mode==='elim'){ const n=s=>G.agents.filter(a=>a.alive&&sideOf(a)===s).length; endRound(n('t')>n('ct')?'t':'ct','timeup'); } else endRound('t','timeup'); } } }
  else if(G.state==='end'){ G.phaseT-=dt; if(G.phaseT<=0) nextAfterEnd(); }
  for(const a of G.agents){ if(!a.alive) continue;
    a.cd=Math.max(0,a.cd-dt); a.hurtT=Math.max(0,a.hurtT-dt); if(a.hitT) a.hitT=Math.max(0,a.hitT-dt); a.blindT=Math.max(0,a.blindT-dt); a.swingT=Math.max(0,a.swingT-dt);
    a.recoil=Math.max(0,a.recoil-dt*(a.cd>0?.05:.35));
    if(a.reloadT>0){ a.reloadT-=dt; if(a.reloadT<=0){ a.reloadT=0; finishReload(a); } }
    if(a.bot) botTick(a,dt); else if(a.remote&&typeof remoteTick==='function') remoteTick(a,dt);
    if(G.state==='live' && a.isVip){ if(inZone(Z.exW,a.x,a.y)||inZone(Z.exE,a.x,a.y)){ const was=a.exT||0; a.exT=was+dt;
        if(was===0&&(a===PLAYER||sideOf(PLAYER)==='ct')) announce(tx('heli'),'#f0d070'); if(a.exT>=EXTRACT_TIME){ if(a===PLAYER) addXP(150); endRound('ct','vip_out'); } } else a.exT=0; }
    if(a.alive&&sideOf(a)==='ct'&&!a.isVip){ for(const it of [...G.items]) if(!(a.prim&&GW[it.id].slot==='prim')&&!(a.sec&&GW[it.id].slot==='sec')&&Math.hypot(it.x-a.x,it.y-a.y)<10) pickItem(a,it,false); }
    else if(a.alive&&!a.isVip){ for(const it of [...G.items]) if(!(a.prim&&GW[it.id].slot==='prim')&&!(a.sec&&GW[it.id].slot==='sec')&&Math.hypot(it.x-a.x,it.y-a.y)<10) pickItem(a,it,false); }
  }
  separate(dt); stepNades(dt); bombTick(dt); hostageTick(dt);
  for(const p of G.parts){ p.t-=dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.vx*=.9; p.vy*=.9; if(p.ring) p.r+=dt*(p.big?900:400);
    if(p.blood&&p.t<=0&&Math.random()<.5) decal(p.x,p.y+6,'rgba(110,18,14,.55)',rnd(1,2.4)); }
  G.parts=G.parts.filter(p=>p.t>0);
  for(const tr of G.tracers) tr.t-=dt; G.tracers=G.tracers.filter(t=>t.t>0);
  for(const f of G.feed) f.t-=dt; G.feed=G.feed.filter(f=>f.t>0);
  G.shake=Math.max(0,G.shake-dt*14); G.flash=Math.max(0,G.flash-dt);
  checkRoundEnd();
}

function dropFor(a){ if(!a.alive) return; if(a.cur==='c4'||a.bomb&&a.cur==='knife'){ dropBomb(a); return; } if(a.cur==='prim'||a.cur==='sec'){ if(a.cur==='sec'&&!a.prim) return; dropGun(a,a.cur); } }
