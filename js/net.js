'use strict';
// =====================================================================
// BREACH — multiplayer, peer to peer (PeerJS / WebRTC, js/lib/peerjs.min.js).
// One player hosts: the whole match (rules, bots, hits) runs in the host's
// browser. Friends join with a 5-letter room code; bots fill the empty slots
// and take over anyone who drops. Clients send input 30×/s (their own
// movement is predicted locally) and get a snapshot of the match 20×/s.
// Signalling uses the free PeerJS cloud unless window.PEER_CFG says otherwise.
// Blocked inside the claude.ai artifact frame (no WebRTC there): play the
// itch.io / APK build to use it.
// =====================================================================
const NET={ role:null, peer:null, code:null, name:'', conns:new Map(), lobby:[], hostConn:null, myId:-1, swap:false, ev:[], sendT:0, inT:0, fireSeq:0, lastFeed:0, set:null, mute:false, lastHp:100 };
const PEER_PREFIX='albreach-', MAX_PLAYERS=12;
try{ NET.name=localStorage.getItem('breach_name')||''; }catch(e){}
if(!NET.name) NET.name=(SET.lang==='pt'?'Jogador':'Player')+Math.floor(100+Math.random()*900);
const NT={
 pt:{ name:'Seu nome', create:'Criar sala', createTxt:'Você hospeda a partida no seu navegador. Os bots completam as vagas.', joinH:'Entrar numa sala', join:'Entrar', code:'CÓDIGO',
  room:'Sala', players:'Jogadores', start:'Começar partida', wait:'Esperando o host começar…', side:'Seu time', leave:'Sair da sala', connecting:'Conectando…',
  where:'O multiplayer funciona na versão do jogo no navegador fora do Claude (itch.io) e no APK. Dentro do Claude a conexão entre jogadores é bloqueada.',
  failed:'Não foi possível conectar.', badcode:'Sala não encontrada. Confira o código.', full:'Sala cheia.', lost:'A conexão com o host caiu.', left:'saiu — um bot assumiu', joined:'entrou',
  share:'Passe o código para os amigos', host:'host', bots:'vagas vazias viram bots', back:'Voltar ao menu' },
 en:{ name:'Your name', create:'Create room', createTxt:'You host the match in your browser. Bots fill the empty slots.', joinH:'Join a room', join:'Join', code:'CODE',
  room:'Room', players:'Players', start:'Start match', wait:'Waiting for the host to start…', side:'Your team', leave:'Leave room', connecting:'Connecting…',
  where:'Multiplayer works in the browser build outside Claude (itch.io) and in the APK. Inside Claude, connections between players are blocked.',
  failed:'Could not connect.', badcode:'Room not found. Check the code.', full:'Room is full.', lost:'Lost the connection to the host.', left:'left — a bot took over', joined:'joined',
  share:'Give the code to your friends', host:'host', bots:'empty slots become bots', back:'Back to menu' } };
const nt=k=>NT[SET.lang][k]||k;
const ctfLobby=()=>(NET.role==='host'?SET.mode:(NET.set||{}).mode)==='ctf';
const tname=sd=>ctfLobby()?(sd==='ct'?ft('blu'):ft('red')):(sd==='ct'?tx('ct'):tx('tr'));

function loadPeerLib(){ return new Promise((res,rej)=>{ if(window.Peer) return res(); const s=document.createElement('script'); s.src='js/lib/peerjs.min.js'; s.onload=()=>res(); s.onerror=()=>rej(new Error('peerjs')); document.head.appendChild(s); }); }
function peerOpts(){ return Object.assign({debug:0,config:{iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:global.stun.twilio.com:3478'}]}}, window.PEER_CFG||{}); }
const mkCode=()=>Array.from({length:5},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random()*32)]).join('');
const r1=v=>Math.round(v*10)/10, r2=v=>Math.round(v*100)/100;
const FACES=['down','up','left','right'];

// ---------------- the Multiplayer screen ----------------
function showMP(){ showScreen('s-mp'); renderMP(); }
function mpStatus(t){ $('mp-status').textContent=t||''; }
function renderMP(){
  $('mp-title').textContent='Multiplayer'; $('mp-back').textContent=mt('back'); $('mp-lname').textContent=nt('name'); $('mp-name').value=NET.name;
  $('mp-hc').textContent=nt('create'); $('mp-htxt').textContent=nt('createTxt'); $('mp-create').textContent=nt('create');
  $('mp-hj').textContent=nt('joinH'); $('mp-code').placeholder=nt('code'); $('mp-join').textContent=nt('join'); $('mp-where').textContent=nt('where');
  const inLobby=!!NET.role; $('mp-home').style.display=inLobby?'none':'block'; $('mp-lobby').style.display=inLobby?'flex':'none';
  if(inLobby) renderLobby();
}
$('mp-name').oninput=e=>{ NET.name=e.target.value.trim().slice(0,14)||NET.name; try{ localStorage.setItem('breach_name',NET.name); }catch(er){} };
$('mp-create').onclick=()=>{ SFX.init(); hostCreate(); };
$('mp-join').onclick=()=>{ SFX.init(); const c=$('mp-code').value.trim().toUpperCase(); if(c.length===5) clientJoin(c); };
$('mp-code').addEventListener('keydown',e=>{ e.stopPropagation(); if(e.key==='Enter') $('mp-join').click(); });
$('mp-name').addEventListener('keydown',e=>e.stopPropagation());
$('mp-leave').onclick=()=>location.reload();
function renderLobby(){
  $('mp-lcode').innerHTML=`${nt('room')} <b>${esc(NET.code||'')}</b> <small>${esc(nt('share'))}</small>`;
  const P=NET.lobby; $('mp-players').innerHTML=`<h4>${nt('players')} (${P.length}/${MAX_PLAYERS}) · <small>${nt('bots')}</small></h4>`+
    ['ct','t'].map(sd=>`<div class="team ${sd}"><b>${tname(sd)}</b>${P.filter(p=>p.side===sd).map(p=>`<span>${esc(p.name)}${p.pid==='host'?' ★':''}${ctfLobby()&&p.cls&&CLASSES[p.cls]?' · '+esc(cn(p.cls)):''}</span>`).join('')}</div>`).join('');
  const S=NET.role==='host'?{map:SET.map,mode:SET.mode,win:SET.win,diff:SET.diff}:(NET.set||{});
  const M=MAPS[S.map]||MAPS.ashfall;
  if(NET.role==='host'){
    $('mp-settings').innerHTML=`<div class="row"><label>${mt('map')}</label><select id="mp-map">${[...MAP_ORDER,'ravina'].map(k=>`<option value="${k}" ${k===SET.map?'selected':''}>${MAPS[k].id}</option>`).join('')}</select></div>
      <div class="row"><label>${mt('mode')}</label><div class="seg" id="mp-mode"></div></div><div class="row"><label>${tx('rounds')}</label><div class="seg" id="mp-win"></div></div>
      <div class="row"><label>${tx('diff')}</label><div class="seg" id="mp-diff"></div></div>`;
    $('mp-map').onchange=e=>{ SET.map=e.target.value; if(!MAPS[SET.map].modes.includes(SET.mode)) SET.mode=MAPS[SET.map].modes[0]; if(SET.mode==='ctf'&&SET.win>5) SET.win=3; if(SET.mode!=='ctf'&&SET.win<5) SET.win=8; saveSet(); lobbyChanged(); };
    seg2($('mp-mode'),M.modes.map(m=>[m,MODE_ICON[m]+' '+MODE_NAME(m)]),SET.mode,v=>{ SET.mode=v; saveSet(); lobbyChanged(); });
    seg2($('mp-win'),SET.mode==='ctf'?[[3,'3'],[5,'5']]:[[5,'5'],[8,'8'],[13,'13']],SET.win,v=>{ SET.win=+v; FORT.caps=+v; saveSet(); lobbyChanged(); });
    if(SET.mode==='ctf') $('mp-win').previousElementSibling.textContent=ft('caps');
    seg2($('mp-diff'),[['easy',tx('easy')],['normal',tx('normal')],['hard',tx('hard')],['expert',tx('expert')]],SET.diff,v=>{ SET.diff=v; saveSet(); lobbyChanged(); });
    $('mp-start').style.display='block'; $('mp-start').textContent=nt('start');
  } else { $('mp-settings').innerHTML=`<p class="note">${esc(M.id)} · ${MODE_ICON[S.mode]||''} ${esc(MODE_NAME(S.mode||'bomb'))} · ${S.mode==='ctf'?ft('caps'):tx('rounds')} ${S.win||8} · ${tx('diff')}: ${esc(tx(S.diff||'normal'))}</p><p class="note">${nt('wait')}</p>`; $('mp-start').style.display='none'; }
  const me=P.find(p=>NET.role==='host'?p.pid==='host':p.pid===(NET.peer&&NET.peer.id));
  let cr=$('mp-clsrow'); if(!cr){ cr=document.createElement('div'); cr.className='row'; cr.id='mp-clsrow'; cr.innerHTML='<label id="mp-lcls"></label><div class="seg" id="mp-cls"></div>'; $('mp-side').parentNode.after(cr); }
  cr.style.display=ctfLobby()?'flex':'none';
  if(ctfLobby()){ $('mp-lcls').textContent=ft('cls'); seg2($('mp-cls'),CLS_ORDER.map(k=>[k,cn(k)]),fortCls,v=>{ fortCls=v; try{ localStorage.setItem('breach_cls',v); }catch(er){}
    if(NET.role==='host'){ NET.lobby[0].cls=v; lobbyChanged(); } else { NET.hostConn.send({t:'cls',v}); renderLobby(); } }); }
  seg2($('mp-side'),[['ct',tname('ct')],['t',tname('t')]],me?me.side:'ct',v=>{ if(NET.role==='host'){ SET.side=v; saveSet(); NET.lobby[0].side=v; lobbyChanged(); } else NET.hostConn.send({t:'side',v}); });
  $('mp-lside').textContent=nt('side'); $('mp-leave').textContent=nt('leave');
}
$('mp-start').onclick=()=>{ if(NET.role==='host') startMatch(); };
function failNet(e){ const t=e&&e.type; mpStatus(t==='peer-unavailable'?nt('badcode'):nt('failed')+(t?' ('+t+')':'')); if(!G.agents.length||G.state==='title'){ try{ NET.peer&&NET.peer.destroy(); }catch(er){} NET.role=null; } }

// ---------------- host ----------------
async function hostCreate(){
  mpStatus(nt('connecting')); try{ await loadPeerLib(); }catch(e){ return failNet(e); }
  NET.code=mkCode(); const peer=new Peer(PEER_PREFIX+NET.code,peerOpts()); NET.peer=peer;
  peer.on('open',()=>{ NET.role='host'; NET.lobby=[{pid:'host',name:NET.name,side:SET.side,cls:fortCls}]; mpStatus(''); renderMP(); });
  peer.on('error',e=>{ if(e.type==='unavailable-id'){ peer.destroy(); hostCreate(); return; } if(!NET.role) failNet(e); });
  peer.on('connection',conn=>{
    conn.on('data',d=>hostData(conn,d));
    conn.on('close',()=>hostDrop(conn)); conn.on('error',()=>hostDrop(conn));
  });
}
function lobbyMsg(){ return {t:'lobby',players:NET.lobby.map(p=>({pid:p.pid,name:p.name,side:p.side,cls:p.cls})),set:{map:SET.map,mode:SET.mode,win:SET.win,diff:SET.diff},code:NET.code}; }
function broadcast(m){ for(const c of NET.conns.values()) if(c.conn.open) try{ c.conn.send(m); }catch(e){} }
function lobbyChanged(){ broadcast(lobbyMsg()); renderLobby(); }
function hostData(conn,d){
  if(!d||typeof d!=='object') return;
  let c=NET.conns.get(conn.peer); if(c) c.seen=performance.now();
  if(d.t==='hello'){
    if(NET.lobby.length>=MAX_PLAYERS){ conn.send({t:'full'}); setTimeout(()=>conn.close(),300); return; }
    const n={ct:0,t:0}; for(const p of NET.lobby) n[p.side]++;
    const entry={pid:conn.peer,name:String(d.name||'?').slice(0,14),side:n.ct<=n.t?'ct':'t',eq:(d.eq&&typeof d.eq==='object')?d.eq:{},cls:CLASSES[d.cls]?d.cls:'soldier'};
    NET.lobby.push(entry); c={conn,entry,seen:performance.now()}; NET.conns.set(conn.peer,c);
    toast(`${entry.name} ${nt('joined')}`);
    if(G.state!=='title'&&G.agents.length) joinMidMatch(c); else lobbyChanged();
    return; }
  if(!c) return;
  if(d.t==='side'&&(d.v==='ct'||d.v==='t')&&G.state==='title'){ c.entry.side=d.v; lobbyChanged(); return; }
  if(d.t==='cls'&&CLASSES[d.v]){ c.entry.cls=d.v; const ag=G.agents.find(x=>x.remote===conn.peer); if(ag&&G.state!=='title') ag.nextCls=d.v; else lobbyChanged(); return; }
  const a=G.agents.find(x=>x.remote===conn.peer); if(!a) return;
  if(d.t==='in'){ a.input=d; return; }
  if(d.t==='act') hostAct(a,d,conn);
}
function joinMidMatch(c){ // take over a bot on the side with fewer people
  const grp=s=>s===SET.side?'blue':'red'; const hum=g=>G.agents.filter(a=>a.group===g&&!a.bot).length;
  let side=c.entry.side; if(hum(grp(side))>hum(grp(side==='ct'?'t':'ct'))) side=side==='ct'?'t':'ct'; c.entry.side=side;
  const g=grp(side), b=G.agents.filter(a=>a.group===g&&a.bot).sort((x,y)=>(x.alive?1:0)-(y.alive?1:0))[0]; if(!b) return;
  b.bot=false; b.remote=c.conn.peer; b.name=c.entry.name; b.cos={eq:c.entry.eq}; b.input={}; b.ai={}; if(SET.mode==='ctf'){ b.nextCls=c.entry.cls; NET.rosterDirty=true; }
  sendStart(c);
}
function hostDrop(conn){
  const c=NET.conns.get(conn.peer); if(!c) return; NET.conns.delete(conn.peer); NET.lobby=NET.lobby.filter(p=>p.pid!==conn.peer);
  const a=G.agents.find(x=>x.remote===conn.peer);
  if(a){ a.remote=null; a.bot=true; a.ai={react:0,target:null,err:D().err,strafe:1,strafeT:0}; if(SET.mode==='ctf'&&a.alive) ctfAssign(a); toast(`${a.name} ${nt('left')}`); }
  if(G.state==='title') lobbyChanged();
}
function netHumans(){ return NET.lobby.filter(p=>p.pid!=='host').map(p=>({pid:p.pid,name:p.name,side:p.side,eq:p.eq,cls:p.cls})); }
function sendStart(c){ const a=G.agents.find(x=>x.remote===c.conn.peer); if(!a) return;
  c.conn.send({t:'start',you:a.id,set:{map:SET.map,mode:SET.mode,win:SET.win,diff:SET.diff}}); c.conn.send(rosterMsg()); }
function netAfterStart(){ for(const c of NET.conns.values()) sendStart(c); }
function rosterMsg(){ return {t:'r',A:G.agents.map(a=>({id:a.id,name:a.name,g:a.group,bot:a.bot?1:0,look:a.look,vip:a.isVip?1:0,hel:a.helId||0,eq:a.cos&&a.cos.eq?a.cos.eq:0,f:a.cos&&a.cos.f||0,cls:a.cls||0,dl:a.cls?a.dLook:0})),HL:G.hostages.map(h=>h.look)}; }
function hostAct(a,d,conn){
  const v=d.v;
  if(d.a==='reload') startReload(a);
  else if(d.a==='slot'&&typeof v==='string') selectSlot(a,v);
  else if(d.a==='drop') dropFor(a);
  else if(d.a==='buy'&&typeof v==='string'){ const r=buy(a,v); conn.send({t:'buyres',r}); }
  else if(d.a==='nade'&&v&&['he','fl','sm'].includes(v.type)&&a.alive&&G.state!=='freeze'){ a.cur=v.type; throwNade(a,v.type,+v.x||a.x,+v.y||a.y); }
  else if(d.a==='use1'&&a.alive&&SET.mode==='ctf'){ if(a.cls==='spy'&&!a.hasFlag){ a.disg=!a.disg; SFX.ui(); } }
  else if(d.a==='use1'&&a.alive){ if(!(sideOf(a)==='ct'&&takeHostages(a))){ const it=nearItem(a); if(it) pickItem(a,it,true); } }
}
// a remote player's agent on the host: position from their client (checked), aim, triggers
function remoteTick(a,dt){
  const I=a.input; if(!I||I.x===undefined) return;
  if(G.state!=='freeze'){ const d=Math.hypot(I.x-a.x,I.y-a.y); if(d<64&&boxFree(I.x,I.y)){ a.x=I.x; a.y=I.y; } }
  a.vx=+I.vx||0; a.vy=+I.vy||0; a.moving=!!I.mv&&G.state!=='freeze'; if(a.moving) a.phase+=dt*10;
  if(typeof I.aim==='number') a.aim=I.aim; a.face=faceFromAng(a.aim);
  if(a.moving&&!I.walk&&Math.hypot(a.vx,a.vy)>70){ a.stepT-=dt; if(a.stepT<=0){ a.stepT=.32; SFX.step(a.x,a.y,tileAt(Math.floor(a.x/T),Math.floor(a.y/T))!==TI.SAND,1); heard(a.x,a.y,280,a,true); } }
  if(G.state==='live'||G.state==='end'){
    const W=wep(a), nade=a.cur==='he'||a.cur==='fl'||a.cur==='sm';
    if(I.fs!==a.fsSeen){ a.fsSeen=I.fs; a.fsPend=G.t; }
    if(!nade){ if(I.fire&&(W.auto||W.melee)) fire(a,!!I.sc); else if(a.fsPend!=null&&G.t-a.fsPend<.3){ if(fire(a,!!I.sc)) a.fsPend=null; } }
  }
  if(SET.mode==='ctf'){ if(a.alive&&a.cls==='engineer') ctfUse(a,!!I.use,false); if(I.r&&a.cls==='heavy'&&a.cur==='prim') a.spinHold=G.t; }
  else if(G.state==='live'){ if(a.bomb) plantTick(a,dt,!!I.use); defuseTick(a,dt,!!I.use); }
}
// what the clients need to hear and see, recorded as it happens on the host
const NET_SFX=['gun','reload','step','swing','hit','head','ricochet','boom','bang','hiss','bounce','beep','key','radio'];
for(const f of NET_SFX){ const o=SFX[f]; SFX[f]=function(...args){ if(NET.role==='host'&&NET.conns.size) NET.ev.push({s:f,a:args}); return o.apply(SFX,args); }; }
for(const f of ['bloodFx','sparkFx','decal']){ const o=window[f]; window[f]=function(...args){ if(NET.role==='host'&&NET.conns.size) NET.ev.push({x:f,a:args}); return o(...args); }; }
{ const o=explodeNade; explodeNade=function(n){ if(NET.role==='host'&&NET.conns.size) NET.ev.push({x:'nade',a:[n.type,n.x,n.y]}); return o(n); }; }
{ const o=announce; announce=function(...a){ if(NET.role==='host'&&!NET.mute) NET.ev.push({u:'ann',a}); return o(...a); }; }
{ const o=uiRoundStart; uiRoundStart=function(){ NET.mute=true; try{ o(); } finally{ NET.mute=false; } if(NET.role==='host'){ broadcast(rosterMsg()); NET.ev.push({u:'start'}); } }; }
{ const o=uiRoundEnd; uiRoundEnd=function(w,r,g){ NET.mute=true; try{ o(w,r,g); } finally{ NET.mute=false; } if(NET.role==='host') NET.ev.push({u:'end',a:[w,r]}); }; }
{ const o=uiHalf; uiHalf=function(){ o(); if(NET.role==='host') NET.ev.push({u:'half'}); }; }
{ const o=uiMatchOver; uiMatchOver=function(w){ o(w); if(NET.role==='host'){ NET.ev.push({u:'over'}); sendSnaps(); } if(NET.role){ $('b-again').style.display=NET.role==='host'?'':'none'; } }; }
const STATE_B={carried:0,ground:1,planted:2,defused:3,exploded:4};
function sendSnaps(){
  const now=performance.now(), tr=G.tracers.filter(t=>!t.sent); tr.forEach(t=>t.sent=1);
  const B=G.bomb;
  const base={t:'s',st:G.state,rt:r1(G.roundT),pt:r1(G.phaseT),rd:G.round,sc:G.score,sd:G.sides,
    A:G.agents.map(a=>[a.id,r1(a.x),r1(a.y),r2(a.aim),FACES.indexOf(a.face),r1(a.phase),a.moving?1:0,a.alive?1:0,Math.ceil(a.hp),Math.ceil(a.armor),a.helmet?1:0,a.cur,
      a.prim?a.prim.id:0,a.sec?a.sec.id:0,a.bomb?1:0,a.isVip?1:0,Math.min(9999,Math.round(now-a.shotAt)),r2(a.swingT),r2(a.hurtT),
      (a.remote||a===PLAYER||a.alert||(a.ai&&a.ai.target))?1:0,a.k,a.d,a.money,a.kit?1:0,a.deadAng||1]),
    B:B?[STATE_B[B.state],r1(B.x),r1(B.y),B.site||0,r1(B.timer),r1(B.defT),B.defuser?B.defuser.id:-1,B.carrier?B.carrier.id:-1]:0,
    H:G.hostages.map(h=>[r1(h.x),r1(h.y),h.alive?1:0,h.rescued?1:0,h.follow?h.follow.id:-1,FACES.indexOf(h.face),r1(h.phase),h.moving?1:0]),
    I:G.items.map(i=>[i.id,r1(i.x),r1(i.y)]), N:G.nades.map(n=>[n.type,r1(n.x),r1(n.y),r2(n.age)]), S:G.smokes.map(s=>[r1(s.x),r1(s.y),r1(s.r),r1(s.t),s.seed]),
    TR:tr.map(t=>[r1(t.x1),r1(t.y1),r1(t.x2),r1(t.y2),t.w]), F:G.feed, E:NET.ev, X:SET.mode==='ctf'?ctfSnap():0 };
  NET.ev=[];
  for(const c of NET.conns.values()){ if(!c.conn.open) continue; const a=G.agents.find(x=>x.remote===c.conn.peer); if(!a) continue;
    const me={id:a.id,prim:a.prim,sec:a.sec,nades:a.nades,cur:a.cur,reloadT:r2(a.reloadT),exT:r2(a.exT||0),useT:r2(a.useT),blindT:r2(a.blindT),hitAng:a.hitAng||0,hitT:r2(a.hitT||0),recoil:r2(a.recoil)};
    try{ c.conn.send({...base,me}); }catch(e){} }
}
function netHostTick(dt){ if(NET.rosterDirty&&NET.conns.size){ NET.rosterDirty=false; broadcast(rosterMsg()); }
  NET.sendT-=dt; if(NET.sendT<=0&&NET.conns.size){ NET.sendT=.05; sendSnaps();
    const now=performance.now(); for(const c of [...NET.conns.values()]) if(now-c.seen>6000){ try{ c.conn.close(); }catch(e){} hostDrop(c.conn); } } }

// ---------------- client ----------------
async function clientJoin(code){
  mpStatus(nt('connecting')); try{ await loadPeerLib(); }catch(e){ return failNet(e); }
  const peer=new Peer(undefined,peerOpts()); NET.peer=peer; NET.code=code;
  peer.on('open',()=>{ const conn=peer.connect(PEER_PREFIX+code,{serialization:'json',reliable:true}); NET.hostConn=conn;
    conn.on('open',()=>{ NET.role='client'; conn.send({t:'hello',name:NET.name,eq:PROF.equip,cls:fortCls}); mpStatus(''); });
    conn.on('data',clientData); conn.on('close',netLost); conn.on('error',netLost);
    setInterval(()=>{ if(conn.open) try{ conn.send({t:'ping'}); }catch(e){} },2000); });
  peer.on('error',e=>{ if(NET.role==='client'&&G.state!=='title') netLost(); else failNet(e); });
}
function netLost(){ if(NET.lostShown) return; NET.lostShown=true; const el=$('net-lost'); $('net-lost-t').textContent=nt('lost'); $('net-lost-b').textContent=nt('back'); el.style.display='flex'; }
function clientData(d){
  if(!d||typeof d!=='object') return;
  if(d.t==='lobby'){ NET.lobby=d.players; NET.set=d.set; if(G.state==='title') renderMP(); return; }
  if(d.t==='full'){ mpStatus(nt('full')); return; }
  if(d.t==='start'){ clientStart(d); return; }
  if(d.t==='r'){ clientRoster(d); return; }
  if(d.t==='s'){ if(NET.ready) clientSnap(d); return; }
  if(d.t==='buyres'){ if(d.r==='ok') SFX.buy(); else if(d.r==='money') toast(tx('nomoney')); else if(d.r==='closed') toast(tx('buyclosed')); return; }
}
function clientStart(d){
  const S=d.set||{}; SET.map=MAPS[S.map]?S.map:'ashfall'; SET.mode=S.mode||'bomb'; SET.win=+S.win||8; SET.diff=S.diff||'normal';
  loadMap(SET.map); NET.myId=d.you; NET.ready=false; XP_MATCH={xp:0,levels:0,boxes:0};
  if(SET.mode==='ctf'){ FORT.caps=SET.win; G.flags={}; for(const s of ['t','ct']){ const f=SPOTS.ctf[s].flag; G.flags[s]={side:s,home:{x:f.x,y:f.y},x:f.x,y:f.y,state:'home',carrier:null}; } G.sentries=[]; G.proj=[]; G.beams=[]; G.items=[]; G.hostages=[]; G.bomb=null; }
  hideScreens(); $('over').style.display='none'; $('hud').style.display='block'; paused=false; camSX=null; G.state='freeze'; resize();
  installClientOverrides();
}
let clientOverridden=false;
function installClientOverrides(){ if(clientOverridden) return; clientOverridden=true;
  const act=(a,v)=>{ try{ NET.hostConn.send({t:'act',a,v}); }catch(e){} };
  startReload=function(a){ if(a===PLAYER) act('reload'); };
  const sel=selectSlot; selectSlot=function(a,s){ sel(a,s); if(a===PLAYER){ NET.selAt=performance.now(); act('slot',s); } };
  dropFor=function(a){ if(a===PLAYER) act('drop'); };
  buy=function(a,w){ if(a===PLAYER) act('buy',w); return 'sent'; };
  NET.act=act;
}
const other=g=>g==='blue'?'red':'blue';
function clientRoster(d){
  const mine=d.A.find(x=>x.id===NET.myId); if(!mine) return; NET.swap=mine.g==='red';
  const old=new Map(G.agents.map(a=>[a.id,a]));
  G.agents=d.A.map(x=>{ const a=old.get(x.id)||makeAgent(x.name,'blue',!!x.bot); a.id=x.id; a.name=x.name; a.group=NET.swap?other(x.g):x.g; a.bot=!!x.bot; a.look=x.look; a.isVip=!!x.vip; a.helId=x.hel||null; a.cos=x.eq?{eq:x.eq}:{f:x.f||null}; if(x.cls){ a.cls=x.cls; a.dLook=x.dl||null; a.meleeW='m_'+CLASSES[x.cls].melee; a.maxHp=CLASSES[x.cls].hp; } return a; });
  PLAYER=G.agents.find(a=>a.id===NET.myId); PLAYER.cos=null;
  G.hostLooks=d.HL||[]; const first=!NET.ready; NET.ready=true; if(first) uiRoundStart();
}
function clientSnap(d){
  const now=performance.now();
  const wasState=G.state; G.state=d.st; G.roundT=d.rt; G.phaseT=d.pt; G.round=d.rd;
  G.score=NET.swap?{blue:d.sc.red,red:d.sc.blue}:d.sc; G.sides=NET.swap?{blue:d.sd.red,red:d.sd.blue}:d.sd;
  const byId=new Map(G.agents.map(a=>[a.id,a]));
  for(const r of d.A){ const a=byId.get(r[0]); if(!a) continue;
    const [,x,y,aim,fi,ph,mv,al,hp,ar,hel,cur,pid,sid,bomb,vip,sa,sw,hu,alert,k,dd,money,kit,dang]=r;
    const wasAlive=a.alive;
    a.alive=!!al; a.hp=hp; a.armor=ar; a.helmet=!!hel; a.bomb=!!bomb; a.isVip=!!vip; a.k=k; a.d=dd; a.money=money; a.kit=!!kit; a.deadAng=dang;
    if(a===PLAYER){ const far=Math.hypot(x-a.x,y-a.y)>64; if(far||!wasAlive||G.state==='freeze'&&wasState!=='freeze'){ a.x=x; a.y=y; }
      if(sa<3000&&now-sa>(a.shotAt||0)+30) a.shotAt=now-sa; a.cur=a.cur||cur;
      if(hp<NET.lastHp&&a.alive){ SFX.hurt(); a.hurtT=.18; G.shake=Math.min(6,G.shake+2); } NET.lastHp=hp; continue; }
    a.tx=x; a.ty=y; if(a.x===0&&a.y===0||Math.hypot(x-a.x,y-a.y)>80||!wasAlive) { a.x=x; a.y=y; }
    a.aim=aim; a.face=FACES[fi]||'down'; a.phase=ph; a.moving=!!mv; a.cur=cur; a.prim=pid?{id:pid}:null; a.sec=sid?{id:sid}:null;
    if(sa<3000) a.shotAt=now-sa; a.swingT=sw; a.hurtT=hu; a.alert=!!alert; }
  const me=d.me; if(me&&PLAYER){ PLAYER.prim=me.prim; PLAYER.sec=me.sec; PLAYER.nades=me.nades; PLAYER.reloadT=me.reloadT; PLAYER.exT=me.exT; PLAYER.useT=me.useT; PLAYER.recoil=me.recoil;
    if(PLAYER.cur!==me.cur&&now-(NET.selAt||0)>400) PLAYER.cur=me.cur;
    if(me.blindT>PLAYER.blindT+.3){ G.flash=Math.max(G.flash,me.blindT); SFX.ring(Math.min(3,me.blindT)); } PLAYER.blindT=me.blindT;
    if(me.hitT>(PLAYER.hitT||0)+.05){ PLAYER.hitAng=me.hitAng; } PLAYER.hitT=me.hitT; }
  // bomb, hostages, items, grenades, smoke
  if(d.B){ const [st,x,y,site,timer,defT,du,ca]=d.B, S=Object.keys(STATE_B)[st];
    if(G.bomb&&G.bomb.state!=='exploded'&&S==='exploded') fxBomb(x,y);
    G.bomb=Object.assign(G.bomb||{},{state:S,x,y,site:site||null,timer,defT,defuser:byId.get(du)||null,carrier:byId.get(ca)||null,planted:S==='planted'||S==='exploded'||S==='defused'}); } else G.bomb=null;
  G.hostages=d.H.map((h,i)=>{ const o=G.hostages[i]||{look:G.hostLooks&&G.hostLooks[i]||randomLook()}; o.x=h[0]; o.y=h[1]; o.alive=!!h[2]; o.rescued=!!h[3]; o.follow=h[4]>=0?byId.get(h[4]):null; o.face=FACES[h[5]]||'down'; o.phase=h[6]; o.moving=!!h[7]; return o; });
  G.items=d.I.map(i=>({id:i[0],x:i[1],y:i[2]})); G.nades=d.N.map(n=>({type:n[0],x:n[1],y:n[2],age:n[3]})); G.smokes=d.S.map(s=>({x:s[0],y:s[1],r:s[2],t:s[3],seed:s[4]}));
  for(const t of d.TR) G.tracers.push({x1:t[0],y1:t[1],x2:t[2],y2:t[3],w:t[4],t:.06});
  G.feed=d.F.map(f=>NET.swap?{...f,ag:f.ag?other(f.ag):f.ag,vg:f.vg?other(f.vg):f.vg}:f);
  for(const f of d.F){ if(f.id>NET.lastFeed){ if(f.aid===NET.myId&&f.extra!=='host'&&f.ag!==f.vg) addXP(f.head?140:100); } }
  if(d.F.length) NET.lastFeed=Math.max(NET.lastFeed,...d.F.map(f=>f.id));
  if(d.X) ctfApply(d.X,byId);
  for(const e of d.E) clientEvent(e);
}
function clientEvent(e){
  if(e.s){ if(e.s==='step'&&PLAYER&&Math.hypot(e.a[0]-PLAYER.x,e.a[1]-PLAYER.y)<10) return;
    if(e.s==='gun'){ const a=G.agents.find(x=>x.alive&&Math.hypot(x.x-e.a[1],x.y-e.a[2])<6); if(a) a.shotAt=performance.now(); }
    try{ SFX[e.s](...e.a); }catch(er){} return; }
  if(e.x==='nade'){ fxNade(...e.a); return; }
  if(e.x){ try{ window[e.x](...e.a); }catch(er){} return; }
  if(e.u==='ann') announce(...e.a);
  else if(e.u==='start'){ uiRoundStart(); }
  else if(e.u==='end'){ const [w,r]=e.a, g=G.sides.blue===w?'blue':'red'; uiRoundEnd(w,r,g); addXP(g==='blue'?150:50); }
  else if(e.u==='half') uiHalf();
  else if(e.u==='over'){ const won=SET.mode==='ctf'?G.score.blue>G.score.red:G.score.blue>=SET.win; addXP(won?400:150); G.state='over'; uiMatchOver(won); }
}
function fxNade(type,x,y){
  if(type==='he'){ for(let i=0;i<26;i++){ const a=Math.random()*6.28, s=rnd(40,200); G.parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:rnd(.2,.5),c:pick(['#ffd060','#ff8a30','#fff0b0','#5a5048'])}); }
    G.parts.push({x,y,vx:0,vy:0,t:.35,ring:true,r:0}); if(Math.hypot(x-LISTENER.x,y-LISTENER.y)<300) G.shake=Math.min(10,G.shake+7); }
  else if(type==='fl') G.parts.push({x,y,vx:0,vy:0,t:.15,flash:true});
}
function fxBomb(x,y){ G.shake=14; for(let i=0;i<80;i++){ const a=Math.random()*6.28, s=rnd(60,420); G.parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:rnd(.4,1.1),c:pick(['#ffd060','#ff8a30','#fff0b0','#5a5048','#3a3430'])}); }
  G.parts.push({x,y,vx:0,vy:0,t:.7,ring:true,r:0,big:true}); decal(x,y,'rgba(16,12,10,.6)',40); }
// the client's frame: move ourselves now, tell the host, animate everyone else
function netClientTick(dt){
  const p=PLAYER; if(!NET.ready||!p) return;
  usePressedConsumed();
  if(p.alive){
    let mx=(kd('right')||keys.ArrowRight?1:0)-(kd('left')||keys.ArrowLeft?1:0), my=(kd('down')||keys.ArrowDown?1:0)-(kd('up')||keys.ArrowUp?1:0);
    if(touchMove.active){ const dx=touchMove.x-touchMove.ox, dy=touchMove.y-touchMove.oy, L=Math.hypot(dx,dy); if(L>8){ mx=dx/Math.max(L,40); my=dy/Math.max(L,40); } }
    const walk=kd('walk')||touchMove.active&&Math.hypot(touchMove.x-touchMove.ox,touchMove.y-touchMove.oy)<36;
    if(p.useT>0||(G.bomb&&G.bomb.defuser===p)){ mx=my=0; }
    moveAgent(p,mx,my,dt,walk); p.walk=walk;
    if(isTouch){ if(touchAim.active&&touchAim.mag>.15) p.aim=Math.atan2(touchAim.y-touchAim.oy,touchAim.x-touchAim.ox); else if(mx||my){ p.aim+=angDiff(Math.atan2(my,mx),p.aim)*Math.min(1,dt*8); } }
    else { const m=mouseWorld(); p.aim=Math.atan2(m.y-(p.y-9),m.x-p.x); }
    p.face=faceFromAng(p.aim);
    const nade=p.cur==='he'||p.cur==='fl'||p.cur==='sm';
    let trig=false, press=false;
    if(isTouch){ trig=touchAim.active&&touchAim.mag>.72; press=trig&&!touchAim.was; touchAim.was=trig; } else { trig=mouse.l&&!buyOpen; press=mouse.lPress&&!buyOpen; }
    mouse.lPress=false;
    if(nade){ let tgt=null; if(isTouch){ if(touchAim.wasNade&&!touchAim.active){ const dd=60+touchAim.lastMag*240; tgt={x:p.x+Math.cos(p.aim)*dd,y:p.y+Math.sin(p.aim)*dd}; } touchAim.wasNade=touchAim.active; } else if(press) tgt=mouseWorld();
      if(tgt){ NET.act('nade',{type:p.cur,x:tgt.x,y:tgt.y}); SFX.pin(); } }
    else if(press) NET.fireSeq++;
    if(usePress){ usePress=false; NET.act('use1'); }
    NET.inT-=dt; if(NET.inT<=0){ NET.inT=1/30; try{ NET.hostConn.send({t:'in',x:r1(p.x),y:r1(p.y),vx:r1(p.vx||0),vy:r1(p.vy||0),aim:r2(p.aim),mv:p.moving?1:0,walk:walk?1:0,fire:trig&&!nade?1:0,fs:NET.fireSeq,use:useHeld?1:0,sc:scopedNow()?1:0,r:mouse.r?1:0}); }catch(e){} }
  }
  for(const a of G.agents){ if(a===PLAYER||a.tx===undefined) continue; const k=Math.min(1,dt*14); a.x+=(a.tx-a.x)*k; a.y+=(a.ty-a.y)*k; }
  if(SET.mode==='ctf') ctfClientTick(dt);
  for(const pp of G.parts){ pp.t-=dt; pp.x+=pp.vx*dt; pp.y+=pp.vy*dt; pp.vx*=.9; pp.vy*=.9; if(pp.ring) pp.r+=dt*(pp.big?900:400); if(pp.blood&&pp.t<=0&&Math.random()<.5) decal(pp.x,pp.y+6,'rgba(110,18,14,.55)',rnd(1,2.4)); }
  G.parts=G.parts.filter(pp=>pp.t>0); for(const t of G.tracers) t.t-=dt; G.tracers=G.tracers.filter(t=>t.t>0);
  if(G.bomb&&G.bomb.state==='planted'){ G.bomb.blink=(G.bomb.blink||0)-dt; }
  G.shake=Math.max(0,G.shake-dt*14); G.flash=Math.max(0,G.flash-dt); if(p.hurtT>0) p.hurtT=Math.max(0,p.hurtT-dt);
  for(const a of G.agents) if(a!==PLAYER&&a.hurtT>0) a.hurtT=Math.max(0,a.hurtT-dt);
}
{ const o=SFX.beep; SFX.beep=function(x,y,hi){ if(NET.role==='client'&&G.bomb) G.bomb.blink=.08; return o.call(SFX,x,y,hi); }; }
{ const o=heard; heard=function(...a){ if(NET.role==='client') return; return o(...a); }; }
$('net-lost-b').onclick=()=>location.reload();

// ---------------- Fortaleza (CTF) over the network ----------------
const KINDS=['rocket','pipe','needle'];
function ctfSnap(){ const now=performance.now(), F=s=>{ const f=G.flags[s]; return [f.state==='home'?0:f.state==='carried'?1:2,r1(f.x),r1(f.y),f.carrier?f.carrier.id:-1]; };
  return { A:G.agents.map(a=>[a.id,CLS_ORDER.indexOf(a.cls),a.hasFlag||0,a.disg?1:0,a.maxHp||100,r2(a.spin||0),r2(a.charge||0),a.burnT>0?1:0,a.alive?0:r1(Math.max(0,(a.respawnAt||G.t)-G.t)),CLS_ORDER.indexOf(a.nextCls||a.cls),a.building?1:0,r2(a.buildT||0)]),
    F:{t:F('t'),ct:F('ct')},
    S:G.sentries.map(s=>[r1(s.x),r1(s.y),Math.ceil(s.hp),s.max,r2(s.aim),s.building>0?1:0,s.group,Math.min(9999,Math.round(now-(s.shotAt||0))),s.owner?s.owner.id:-1]),
    P:G.proj.map(p=>[KINDS.indexOf(p.kind),r1(p.x),r1(p.y),r1(p.vx),r1(p.vy),r2(p.age),p.owner?p.owner.id:-1]),
    B:G.beams.map(b=>[b.a.id,b.b.id]) }; }
function ctfApply(X,byId){ const now=performance.now(), sw=g=>NET.swap?other(g):g;
  for(const r of X.A){ const a=byId.get(r[0]); if(!a) continue; const [,ci,hf,dg,mh,sp,ch,bu,ri,nc,bd,bt]=r;
    const cls=CLS_ORDER[ci]; if(cls&&cls!==a.cls){ a.cls=cls; a.meleeW='m_'+CLASSES[cls].melee; }
    a.hasFlag=hf||null; a.disg=!!dg; a.maxHp=mh; a.spin=sp; a.charge=ch; a.burnT=bu?1:0; a.respawnAt=(G.t||0)+ri; a.building=!!bd; a.buildT=bt;
    if(a!==PLAYER||!a.nextCls||a.nextCls===CLS_ORDER[nc]) a.nextCls=CLS_ORDER[nc]||a.cls; }
  for(const s of ['t','ct']){ const [st,x,y,c]=X.F[s], f=G.flags[s]; f.state=['home','carried','dropped'][st]; f.x=x; f.y=y; f.carrier=c>=0?byId.get(c)||null:null; }
  G.sentries=X.S.map(r=>({isSentry:true,x:r[0],y:r[1],hp:r[2],max:r[3],aim:r[4],building:r[5],group:sw(r[6]),shotAt:now-r[7],owner:byId.get(r[8])||null,alive:true}));
  G.proj=X.P.map(r=>({kind:KINDS[r[0]],x:r[1],y:r[2],vx:r[3],vy:r[4],age:r[5],owner:byId.get(r[6])||PLAYER}));
  G.beams=X.B.map(([i,j])=>({a:byId.get(i),b:byId.get(j),t:.08})).filter(b=>b.a&&b.b); }
// client-side only: flames and burning, projectiles glide between snapshots
function ctfClientTick(dt){ const now=performance.now();
  for(const p of G.proj){ if(p.kind==='pipe'){ p.x+=p.vx*dt*.6; p.y+=p.vy*dt*.6; } else { p.x+=p.vx*dt; p.y+=p.vy*dt; } p.age+=dt; }
  for(const a of G.agents){ if(!a.alive) continue;
    if(a.cls==='pyro'&&a.cur==='prim'&&now-(a.shotAt||0)<110){ const c=Math.cos(a.aim), s=Math.sin(a.aim); for(let k=0;k<2;k++){ const e=rnd(-.3,.3), v=rnd(160,260); G.parts.push({x:a.x+c*10,y:a.y-9+s*4,vx:Math.cos(a.aim+e)*v,vy:Math.sin(a.aim+e)*v,t:rnd(.18,.32),c:pick(['#ffb040','#ff7a20','#ffe080','#e04a1a'])}); } }
    if(a.burnT>0&&Math.random()<dt*4) G.parts.push({x:a.x+rnd(-4,4),y:a.y-12,vx:0,vy:-30,t:.3,c:'#ff8a30'}); } }
{ const o=fxNadeLocal; fxNadeLocal=function(x,y){ if(NET.role==='host'&&NET.conns.size) NET.ev.push({x:'fxNadeLocal',a:[r1(x),r1(y)]}); return o(x,y); }; }
{ const o=ctfSpawn; ctfSpawn=function(a,first){ o(a,first); if(NET.role==='host') NET.rosterDirty=true; }; }

// go
document.fonts&&document.fonts.load?Promise.race([document.fonts.load('20px "Pixelify Sans"'),new Promise(r=>setTimeout(r,1500))]).then(boot):boot();
$('mp-back').addEventListener('click',e=>{ if(NET.role){ e.stopPropagation(); location.reload(); } },true);
