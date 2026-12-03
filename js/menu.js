'use strict';
// =====================================================================
// BREACH — front end: studio splash, main menu (New game / Multiplayer /
// Arsenal / Crates / Options), map select, options with key rebinding,
// arsenal (equip finishes and outfits) and the crate-opening reel.
// =====================================================================
const MT={
 pt:{ newgame:'Novo jogo', mp:'Multiplayer', ars:'Arsenal', crates:'Caixas', opt:'Opções', back:'Voltar', start:'Começar', vsbots:'Contra bots',
  map:'Mapa', mode:'Modo', level:'Nível', servers:'Servidores', sname:'Servidor', smap:'Mapa', smode:'Modo', splayers:'Jogadores', sping:'Ping',
  noserv:'Nenhum servidor online.', mpnote:'O multiplayer com jogadores reais está em construção. Por enquanto jogue contra bots em Novo jogo.',
  refresh:'Atualizar', create:'Criar servidor', join:'Entrar com código',
  controls:'Controles', audio:'Áudio', video:'Vídeo', game:'Jogo', presskey:'Aperte uma tecla…', reset:'Restaurar padrão', zoom:'Câmera', near:'Perto', normalz:'Normal', far:'Longe',
  shake:'Tremor da tela', fps:'Mostrar FPS', on:'Ligado', off:'Desligado', xhair:'Cor da mira', mouse:'Mouse: botão esquerdo atira · direito usa a mira das snipers · roda troca de arma',
  weapons:'Armas', chars:'Personagens', default:'Padrão', equipped:'Equipado', equip:'Equipar', open:'Abrir caixa', nocrates:'Sem caixas. Jogue partidas para subir de nível — cada nível dá uma caixa.',
  odds:'Chances', got:'Você ganhou', dup:'Repetido: +150 XP', again:'Abrir outra', owned:'itens', cosmetic:'Tudo é só visual: nenhum item muda dano, velocidade ou colete.',
  a_up:'Andar para frente', a_down:'Andar para trás', a_left:'Esquerda', a_right:'Direita', a_walk:'Andar em silêncio', a_reload:'Recarregar', a_use:'Usar / plantar / desarmar',
  a_buy:'Loja', a_drop:'Largar arma', a_score:'Placar', a_prim:'Arma principal', a_sec:'Pistola', a_knife:'Faca', a_nade:'Granadas', a_bomb:'Bomba', a_last:'Última arma', a_cls:'Trocar classe (Fortaleza)',
  splash:'apresenta', tap:'toque para continuar', radio:'Rádios nos mapas', radioTxt:'Os rádios do cs_rio tocam um funk original feito pelo próprio jogo.', crateOf:'Caixa', yourLevel:'Seu nível' },
 en:{ newgame:'New game', mp:'Multiplayer', ars:'Arsenal', crates:'Crates', opt:'Options', back:'Back', start:'Start', vsbots:'Against bots',
  map:'Map', mode:'Mode', level:'Level', servers:'Servers', sname:'Server', smap:'Map', smode:'Mode', splayers:'Players', sping:'Ping',
  noserv:'No servers online.', mpnote:'Multiplayer with real players is being built. For now, play against bots in New game.',
  refresh:'Refresh', create:'Create server', join:'Join with code',
  controls:'Controls', audio:'Audio', video:'Video', game:'Game', presskey:'Press a key…', reset:'Reset to default', zoom:'Camera', near:'Close', normalz:'Normal', far:'Far',
  shake:'Screen shake', fps:'Show FPS', on:'On', off:'Off', xhair:'Crosshair colour', mouse:'Mouse: left button fires · right button scopes snipers · wheel switches weapons',
  weapons:'Weapons', chars:'Characters', default:'Default', equipped:'Equipped', equip:'Equip', open:'Open crate', nocrates:'No crates. Play matches to level up — every level gives a crate.',
  odds:'Odds', got:'You got', dup:'Duplicate: +150 XP', again:'Open another', owned:'items', cosmetic:'Everything is visual only: no item changes damage, speed or armour.',
  a_up:'Move forward', a_down:'Move back', a_left:'Left', a_right:'Right', a_walk:'Walk quietly', a_reload:'Reload', a_use:'Use / plant / defuse',
  a_buy:'Buy menu', a_drop:'Drop weapon', a_score:'Scoreboard', a_prim:'Primary weapon', a_sec:'Pistol', a_knife:'Knife', a_nade:'Grenades', a_bomb:'Bomb', a_last:'Last weapon', a_cls:'Change class (Fortress)',
  splash:'presents', tap:'tap to continue', radio:'Map radios', radioTxt:'The radios on cs_rio play an original funk beat made by the game itself.', crateOf:'Crate', yourLevel:'Your level' },
};
const mt=k=>MT[SET.lang][k]||k;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SCREENS=['menu','s-new','s-fort','s-mp','s-opt','s-ars','s-crate'];
function hideScreens(){ for(const s of SCREENS) $(s).style.display='none'; $('splash').style.display='none'; }
function showScreen(id){ hideScreens(); $(id).style.display='flex'; SFX.ui(); }

// ---------------- splash ----------------
function showSplash(){ const el=$('splash'); el.style.display='flex'; $('sp-sub').textContent=mt('splash'); $('sp-tap').textContent=mt('tap');
  let done=false; const go=()=>{ if(done) return; done=true; el.classList.add('out'); setTimeout(()=>{ el.style.display='none'; showMenu(); },450); };
  el.onclick=go; setTimeout(go,3000); }

// ---------------- main menu ----------------
function profileBadge(){ const L=PROF.level, f=PROF.xp/xpNeed(L);
  return `<div class="lvl"><b>${mt('level')} ${L}</b><i><s style="width:${Math.round(f*100)}%"></s></i><small>${PROF.xp} / ${xpNeed(L)} XP</small></div>`; }
function showMenu(){
  document.documentElement.lang=SET.lang; G.state='title';
  $('m-items').innerHTML=[['new',mt('newgame')],['fort',ft('fortress')],['mp',mt('mp')],['ars',mt('ars')],['crate',mt('crates')+(PROF.boxes?` <em>${PROF.boxes}</em>`:'')],['opt',mt('opt')]]
    .map(([k,l])=>`<button data-m="${k}">${l}</button>`).join('');
  $('m-prof').innerHTML=profileBadge(); $('m-foot').innerHTML=`${esc(tx('studio'))}<br>${esc(tx('author'))}`;
  showScreen('menu');
}
$('m-items').onclick=e=>{ const b=e.target.closest('[data-m]'); if(!b) return; SFX.init();
  ({new:showNew, fort:showFortress, mp:showMP, ars:()=>showArsenal('w'), crate:showCrate, opt:()=>showOptions('controls')})[b.dataset.m](); };
for(const id of SCREENS) $(id).addEventListener('click',e=>{ if(e.target.closest('[data-back]')) showMenu(); });

// menu backdrop: an original scene in the engine's own sprites — a CT and a TR squaring off under a stormy sky
let mT=0; const mbuf=document.createElement('canvas'), mg=mbuf.getContext('2d'); const motes=Array.from({length:40},()=>({x:Math.random(),y:Math.random(),s:Math.random()*.6+.2}));
const MENU_CT={sex:'m',skin:'#c8956a',hair:'#2e1e14',style:'short',jacket:'#2e3e5a',jacketD:'#22304a',pants:'#262c38',boot:'#141414'};
const MENU_T={sex:'m',skin:'#a8754c',hair:'#17110e',style:'buzz',jacket:'#5a4a36',jacketD:'#44382a',pants:'#3a3a3a',boot:'#1c1714',mask:'#2d2d2d'};
function menuFrame(dt,now){
  mT+=dt; const W=320, H=180; if(mbuf.width!==W){ mbuf.width=W; mbuf.height=H; }
  const g=mg; g.setTransform(1,0,0,1,0,0);
  const gr=g.createLinearGradient(0,0,W,H); gr.addColorStop(0,'#0a1228'); gr.addColorStop(.55,'#123844'); gr.addColorStop(1,'#08101a'); g.fillStyle=gr; g.fillRect(0,0,W,H);
  // swirling light bands
  for(let k=0;k<7;k++){ const y=((k*37+mT*(6+k*2))%(H+60))-30; g.strokeStyle=`rgba(${120+k*10},${200},${210},${.05+.02*(k%3)})`; g.lineWidth=1+k%3;
    g.beginPath(); for(let x=0;x<=W;x+=8){ const yy=y+Math.sin(x/40+mT*.6+k)*10+x*.25; x?g.lineTo(x,yy):g.moveTo(x,yy); } g.stroke(); }
  // a hot streak of light, like the After Light in the sky
  const sx=(mT*40)%(W+200)-100; const lg=g.createLinearGradient(sx-60,0,sx+60,0); lg.addColorStop(0,'rgba(255,220,120,0)'); lg.addColorStop(.5,'rgba(255,220,120,.18)'); lg.addColorStop(1,'rgba(255,220,120,0)');
  g.fillStyle=lg; g.fillRect(0,58,W,6);
  for(const m of motes){ m.y-=dt*.02*m.s; m.x+=Math.sin(mT+m.s*9)*dt*.004; if(m.y<0){ m.y=1; m.x=Math.random(); } g.fillStyle=`rgba(255,210,150,${.25*m.s})`; g.fillRect(Math.round(m.x*W),Math.round(m.y*H),1,1); }
  // the two figures
  const bob=Math.round(Math.sin(mT*1.6));
  g.save(); g.translate(W*.6,H*.86+bob); g.scale(3.4,3.4); CUR_H=null;
  const ct={face:'right',phase:0,moving:false,look:MENU_CT,head:'mil_helmet',body:'tac_vest',weapon:'m4',wAng:-.08,aim:true,kick:0,muzzle:false};
  drawHuman(g,0,0,ct); g.restore();
  g.save(); g.translate(W*.86,H*.9-bob); g.scale(3.8,3.8);
  const tr={face:'left',phase:0,moving:false,look:MENU_T,head:null,body:'vest_light',weapon:'ak47',wAng:Math.PI+.1,aim:true,kick:0,muzzle:Math.sin(mT*3)>.97};
  drawHuman(g,0,0,tr); g.restore();
  const vg=g.createRadialGradient(W*.7,H*.6,20,W*.5,H*.5,W*.75); vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(0,0,0,.65)'); g.fillStyle=vg; g.fillRect(0,0,W,H);
  // cover-fit onto the screen
  ctx.setTransform(1,0,0,1,0,0); ctx.imageSmoothingEnabled=false; const s=Math.max(canvas.width/W,canvas.height/H);
  ctx.fillStyle='#08101a'; ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(mbuf,(canvas.width-W*s)/2,(canvas.height-H*s)/2,W*s,H*s);
}

// ---------------- new game / map select ----------------
const MODE_ICON={bomb:'💣',host:'⛓',vip:'★',elim:'⚔',ctf:'⚑'}, MODE_NAME=m=>m==='ctf'?ft('fortress'):tx(m==='bomb'?'m_bomb':m==='host'?'m_host':m==='vip'?'m_vip':'m_elim');
function seg2(el,opts,cur,fn){ el.innerHTML=opts.map(([v,l])=>`<button data-v="${v}" class="${String(cur)===String(v)?'on':''}">${l}</button>`).join(''); el.onclick=e=>{ const b=e.target.closest('button'); if(!b) return; fn(b.dataset.v); SFX.ui(); }; }
function showNew(){ if(!MAP_ORDER.includes(SET.map)||SET.mode==='ctf'){ SET.map='ashfall'; SET.mode='bomb'; if(SET.win<5) SET.win=8; saveSet(); } showScreen('s-new'); renderNew(); }
function renderNew(){
  const M=MAPS[SET.map]||MAPS.ashfall; if(!M.modes.includes(SET.mode)) SET.mode=M.modes[0];
  $('n-title').textContent=mt('newgame')+' — '+mt('vsbots');
  $('n-maps').innerHTML=MAP_ORDER.map(k=>{ const m=MAPS[k]; return `<button class="mapc ${k===SET.map?'on':''}" data-map="${k}"><img src="${THUMBS[k]}" alt=""><b>${m.id}</b><span>${m.modes.map(x=>MODE_ICON[x]+' '+MODE_NAME(x)).join(' · ')}</span></button>`; }).join('');
  $('n-desc').textContent=M.desc[SET.lang];
  $('nl-mode').textContent=mt('mode'); $('nl-side').textContent=tx('side'); $('nl-diff').textContent=tx('diff'); $('nl-win').textContent=tx('rounds'); $('nl-vip').textContent=tx('vipme');
  seg2($('n-mode'),M.modes.map(m=>[m,MODE_ICON[m]+' '+MODE_NAME(m)]),SET.mode,v=>{ SET.mode=v; saveSet(); renderNew(); });
  seg2($('n-side'),[['ct',tx('ct')],['t',tx('tr')]],SET.side,v=>{ SET.side=v; saveSet(); renderNew(); });
  seg2($('n-diff'),[['easy',tx('easy')],['normal',tx('normal')],['hard',tx('hard')],['expert',tx('expert')]],SET.diff,v=>{ SET.diff=v; saveSet(); renderNew(); });
  seg2($('n-win'),[[5,tx('roundsN')(5)],[8,tx('roundsN')(8)],[13,tx('roundsN')(13)]],SET.win,v=>{ SET.win=+v; saveSet(); renderNew(); });
  seg2($('n-vip'),[['true','✓'],['false','✕']],SET.vipme,v=>{ SET.vipme=v==='true'; saveSet(); renderNew(); });
  $('nr-vip').style.display=SET.mode==='vip'&&SET.side==='ct'?'flex':'none';
  $('n-start').textContent=mt('start'); $('n-back').textContent=mt('back'); $('n-help').textContent=isTouch?tx('touchhelp'):tx('help');
}
$('n-maps').onclick=e=>{ const b=e.target.closest('[data-map]'); if(!b) return; SET.map=b.dataset.map; saveSet(); SFX.ui(); renderNew(); };
$('n-start').onclick=()=>{ SFX.init(); SFX.ui(); startMatch(); };

// ---------------- options ----------------
let optTab='controls', rebinding=null;
const KEYNAME=c=>c.replace(/^Key/,'').replace(/^Digit/,'').replace('ShiftLeft','Shift').replace('ShiftRight','Shift ⇨').replace('ControlLeft','Ctrl').replace('AltLeft','Alt').replace('Space','Espaço').replace('Arrow','↑').replace('Backquote','`');
function showOptions(tab){ optTab=tab||optTab; showScreen('s-opt'); renderOpt(); }
function renderOpt(){
  $('o-title').textContent=mt('opt'); $('o-back').textContent=mt('back');
  $('o-tabs').innerHTML=['controls','audio','video','game'].map(t=>`<button data-t="${t}" class="${t===optTab?'on':''}">${mt(t)}</button>`).join('');
  const B=$('o-body');
  if(optTab==='controls'){
    B.innerHTML=`<table class="binds">${Object.keys(BIND_DEF).map(a=>`<tr><td>${mt('a_'+a)}</td><td><button class="key ${rebinding===a?'wait':''}" data-bind="${a}">${rebinding===a?mt('presskey'):KEYNAME(BIND[a])}</button></td></tr>`).join('')}</table>
      <p class="note">${mt('mouse')}</p><p class="note">${tx('touchhelp')}</p><button class="wide" data-reset>${mt('reset')}</button>`;
  } else if(optTab==='audio'){
    B.innerHTML=`<div class="row"><label>${tx('vol')}</label><input type="range" min="0" max="100" value="${SFX.vol}" id="o-vol" style="flex:1"><span id="o-volv">${SFX.vol}%</span></div>
      <div class="row"><label>${mt('radio')}</label><div class="seg" id="o-radio"></div></div><p class="note">${mt('radioTxt')}</p>`;
    seg2($('o-radio'),[['true',mt('on')],['false',mt('off')]],SET.radio!==false,v=>{ SET.radio=v==='true'; saveSet(); renderOpt(); });
    $('o-vol').oninput=e=>{ SFX.setVol(+e.target.value); $('o-volv').textContent=e.target.value+'%'; };
  } else if(optTab==='video'){
    B.innerHTML=`<div class="row"><label>${mt('zoom')}</label><div class="seg" id="o-zoom"></div></div><div class="row"><label>${mt('shake')}</label><div class="seg" id="o-shake"></div></div>
      <div class="row"><label>${mt('fps')}</label><div class="seg" id="o-fps"></div></div><button class="wide" id="o-fs">⛶ ${tx('fs')}</button>`;
    seg2($('o-zoom'),[['near',mt('near')],['normal',mt('normalz')],['far',mt('far')]],SET.zoom,v=>{ SET.zoom=v; saveSet(); resize(); renderOpt(); });
    seg2($('o-shake'),[['true',mt('on')],['false',mt('off')]],SET.shake,v=>{ SET.shake=v==='true'; saveSet(); renderOpt(); });
    seg2($('o-fps'),[['true',mt('on')],['false',mt('off')]],SET.fps,v=>{ SET.fps=v==='true'; saveSet(); renderOpt(); });
    $('o-fs').onclick=()=>{ const d=document.documentElement; if(!document.fullscreenElement) (d.requestFullscreen||d.webkitRequestFullscreen||(()=>{})).call(d); else document.exitFullscreen&&document.exitFullscreen(); };
  } else {
    B.innerHTML=`<div class="row"><label>${tx('lang')}</label><div class="seg" id="o-lang"></div></div><div class="row"><label>${mt('xhair')}</label><div class="seg" id="o-xh"></div></div>`;
    seg2($('o-lang'),[['pt','Português'],['en','English']],SET.lang,v=>{ SET.lang=v; saveSet(); renderOpt(); });
    $('o-xh').innerHTML=['#b8ff9a','#f8e060','#60e8f0','#ffffff','#ff6a5a','#e070f0'].map(c=>`<button data-xh="${c}" class="${SET.xhair===c?'on':''}" style="color:${c}">✚</button>`).join('');
    $('o-xh').onclick=e=>{ const b=e.target.closest('[data-xh]'); if(!b) return; SET.xhair=b.dataset.xh; saveSet(); renderOpt(); };
  }
}
$('o-tabs').onclick=e=>{ const b=e.target.closest('[data-t]'); if(!b) return; optTab=b.dataset.t; rebinding=null; SFX.ui(); renderOpt(); };
$('o-body').addEventListener('click',e=>{ const b=e.target.closest('[data-bind]'); if(b){ rebinding=b.dataset.bind; renderOpt(); return; }
  if(e.target.closest('[data-reset]')){ Object.assign(BIND,BIND_DEF); saveBind(); renderOpt(); } });
addEventListener('keydown',e=>{ if(!rebinding) return; e.preventDefault(); e.stopPropagation(); if(e.code!=='Escape'){ for(const k in BIND) if(BIND[k]===e.code&&k!==rebinding) BIND[k]=BIND[rebinding]; BIND[rebinding]=e.code; saveBind(); } rebinding=null; renderOpt(); },true);

// ---------------- arsenal ----------------
let arsTab='w';
function showArsenal(tab){ arsTab=tab||arsTab; showScreen('s-ars'); renderArs(); }
function chip(it,on,label){ const r=label?null:itemRar(it); const d=document.createElement('button'); d.className='chip'+(on?' on':''); d.dataset.k=label?'':itemKey(it); d.dataset.slot=it.t==='w'?'w:'+it.w:'o:'+it.s;
  if(r) d.style.borderColor=RARITY[r].col; if(!label) d.appendChild(previewItem(it)); const s=document.createElement('span'); s.textContent=label||nm(it.t==='w'?FINISH[it.f].n:OUTFIT[it.s][it.o].n); d.appendChild(s); return d; }
function renderArs(){
  $('a-title').textContent=mt('ars'); $('a-back').textContent=mt('back'); $('a-note').textContent=mt('cosmetic');
  const n=Object.keys(PROF.owned).length; $('a-count').textContent=`${n} ${mt('owned')}`;
  $('a-tabs').innerHTML=[['w',mt('weapons')],['o',mt('chars')]].map(([t,l])=>`<button data-t="${t}" class="${t===arsTab?'on':''}">${l}</button>`).join('');
  const B=$('a-body'); B.innerHTML='';
  const groups= arsTab==='w' ? SKIN_WEAPONS.map(w=>({label:wName(GW[w]),slot:'w:'+w,items:Object.keys(FINISH).filter(f=>PROF.owned[`w:${w}:${f}`]).map(f=>({t:'w',w,f})),base:{t:'w',w,f:null}}))
                             : ['ct','t'].map(s=>({label:s==='ct'?tx('ct'):tx('tr'),slot:'o:'+s,items:Object.keys(OUTFIT[s]).filter(o=>PROF.owned[`o:${s}:${o}`]).map(o=>({t:'o',s,o})),base:{t:'o',s,o:null}}));
  for(const gp of groups){ const row=document.createElement('div'); row.className='arow'; const h=document.createElement('h4'); h.textContent=gp.label; row.appendChild(h);
    const cur=PROF.equip[gp.slot]; row.appendChild(chip(gp.base,!cur,mt('default')));
    for(const it of gp.items){ const c=chip(it,cur===(it.t==='w'?it.f:it.o)); row.appendChild(c); }
    B.appendChild(row); }
}
$('a-tabs').onclick=e=>{ const b=e.target.closest('[data-t]'); if(!b) return; arsTab=b.dataset.t; SFX.ui(); renderArs(); };
$('a-body').onclick=e=>{ const b=e.target.closest('.chip'); if(!b) return; if(b.dataset.k) equipItem(itemFromKey(b.dataset.k)); else unequip(b.dataset.slot); SFX.buy(); renderArs(); };

// ---------------- crates ----------------
let spinning=false;
function showCrate(){ showScreen('s-crate'); renderCrate(); }
function renderCrate(){
  $('c-title').textContent=`${mt('crates')} — ${PROF.boxes}`; $('c-back').textContent=mt('back'); $('c-prof').innerHTML=profileBadge();
  $('c-open').textContent=mt('open'); $('c-open').disabled=PROF.boxes<=0||spinning; $('c-none').textContent=PROF.boxes>0?'':mt('nocrates');
  $('c-odds').innerHTML=`<b>${mt('odds')}</b> `+RAR_ORDER.map(r=>`<span style="color:${RARITY[r].col}">${RARITY[r][SET.lang]} ${RARITY[r].w}%</span>`).join(' · ')+`<br><small>${mt('cosmetic')}</small>`;
  if(!spinning&&!$('c-reel').children.length){ const strip=document.createElement('div'); strip.className='strip'; for(let i=0;i<9;i++) strip.appendChild(card(rollItem())); $('c-reel').appendChild(strip); }
}
function card(it){ const d=document.createElement('div'); d.className='card r-'+itemRar(it); d.style.setProperty('--rc',RARITY[itemRar(it)].col); d.appendChild(previewItem(it,true)); const s=document.createElement('span'); s.textContent=itemName(it); d.appendChild(s); return d; }
$('c-open').onclick=()=>{
  if(spinning||PROF.boxes<=0) return; SFX.init(); const res=openCrate(); if(!res) return; spinning=true; $('c-result').innerHTML=''; $('c-result').className='';
  const reel=$('c-reel'); reel.innerHTML=''; const strip=document.createElement('div'); strip.className='strip'; const N=48, WIN=42;
  for(let i=0;i<N;i++) strip.appendChild(card(i===WIN?res.it:rollItem())); reel.appendChild(strip);
  const cw=strip.children[0].offsetWidth+8, target=WIN*cw+cw/2-reel.clientWidth/2+ (Math.random()-.5)*cw*.7;
  strip.style.transform='translateX(0px)'; void strip.offsetWidth;
  strip.style.transition='transform 5.6s cubic-bezier(.06,.72,.1,1)'; strip.style.transform=`translateX(${-target}px)`;
  let lastIdx=-1; const tick=()=>{ if(!spinning) return; const m=new DOMMatrixReadOnly(getComputedStyle(strip).transform); const idx=Math.floor((-m.m41+reel.clientWidth/2)/cw); if(idx!==lastIdx){ lastIdx=idx; SFX.key(LISTENER.x,LISTENER.y); } requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  renderCrate();
  setTimeout(()=>{ spinning=false; const r=itemRar(res.it), el=$('c-result'); el.className='show'; el.style.setProperty('--rc',RARITY[r].col);
    el.innerHTML=''; const h=document.createElement('div'); h.className='got'; h.textContent=mt('got'); el.appendChild(h); el.appendChild(previewItem(res.it,true));
    const n=document.createElement('b'); n.textContent=itemName(res.it); n.style.color=RARITY[r].col; el.appendChild(n);
    const rr=document.createElement('small'); rr.textContent=RARITY[r][SET.lang]+(res.dup?' · '+mt('dup'):''); el.appendChild(rr);
    const eq=document.createElement('button'); eq.textContent=mt('equip'); eq.onclick=()=>{ equipItem(res.it); eq.textContent='✓ '+mt('equipped'); SFX.buy(); }; el.appendChild(eq);
    SFX.jingle(r!=='c'); renderCrate(); },5800);
};

