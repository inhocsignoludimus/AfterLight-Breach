'use strict';
// =====================================================================
// BREACH — bots. Team plans per mode (who goes where), then each bot
// walks its plan with A*, and drops into combat when it sees someone.
// Combat borrows the After Light v1.13 ideas: reaction delay, turning the
// aim (not snapping), strafing, bursts at range, snipers stand still.
// =====================================================================
const DIFF={ easy:{react:.9,turn:3.8,err:.085,fov:1.8,hs:.15}, normal:{react:.62,turn:5.5,err:.052,fov:2.1,hs:.35}, hard:{react:.38,turn:8.5,err:.03,fov:2.4,hs:.7}, expert:{react:.24,turn:12,err:.02,fov:2.7,hs:1} };
const D=()=>DIFF[SET.diff]||DIFF.normal;
G.plan={}; G.intel={ct:null,t:null};

// ---------------- buying ----------------
function botBuy(a){
  if(a.isVip) return;
  const s=sideOf(a), rifle=s==='t'?'ak47':'m4', pistolRound=G.round===1||(G.half&&G.round===SET.win);
  const team=G.agents.filter(b=>b.group===a.group), avg=team.reduce((m,b)=>m+b.money,0)/team.length;
  const b=w=>buy(a,w)==='ok';
  if(!a.prim){
    if(a.money>=4750+1000 && !team.some(x=>x.prim&&x.prim.id==='m82') && Math.random()<.22) b('m82');
    else if(a.money>=GW[rifle].price+650) b(Math.random()<.07?'m24':rifle);
    else if(a.money>=2400 && Math.random()<.25) b(Math.random()<.7?'sks':'m24');
    else if(!pistolRound && a.money>=1900 && avg>1800) b(pick(['smg','smg','pump','dbsg']));
    else if(pistolRound && Math.random()<.35 && a.money>=700) b('hawk');
  }
  if(a.money>=1000 && (a.prim||Math.random()<.5)) b('vesthelm'); else if(a.money>=650 && (a.prim||pistolRound||Math.random()<.4)) b('vest');
  if(s==='ct'&&SET.mode==='bomb'&&a.money>=400&&Math.random()<.5) b('kit');
  if(a.money>=300&&Math.random()<.55) b('he');
  if(a.money>=200&&Math.random()<(s==='t'?.7:.45)) b('fl');
  if(a.money>=300&&Math.random()<(s==='t'?.5:.3)) b('sm');
  a.cur=bestSlot(a);
}

// ---------------- plans ----------------
function botsRoundStart(){
  G.intel={ct:null,t:null}; G.plan={ t:{}, ct:{} }; G.liveAt=null;
  for(const a of G.agents) if(a.bot) botBuy(a);
  // personalities: snipers camp, rifles/SMGs/shotguns are often the active ones, the rest anchor
  for(const a of G.agents) if(a.bot){ const W=a.prim?GW[a.prim.id]:null;
    a.ai.style = W&&W.scope ? 'sniper' : W&&(W.auto||W.pellets)&&Math.random()<.65 ? 'rusher' : 'anchor';
    a.ai.off={x:rnd(-22,22),y:rnd(-18,18)}; a.ai.delay=a.ai.style==='rusher'?rnd(0,.6):a.ai.style==='sniper'?rnd(1.5,4):rnd(.4,2.8); }
  const bots=side=>G.agents.filter(a=>a.bot&&sideOf(a)===side);
  const T=bots('t'), C=bots('ct');
  if(SET.mode==='bomb'){
    const site=pick(['A','B']), routes=site==='A'?['A1','A2']:['B1','B2'];
    G.plan.t={site,execute:false,execAt:rnd(35,65)};
    const carrier=G.agents.find(a=>a.bomb);
    let lurk=Math.random()<.3 ? T.find(a=>!a.bomb) : null;
    T.forEach((a,i)=>{ a.ai.role='route'; a.ai.route=a.bomb?routes[0]:routes[i%2]; a.ai.wp=0; a.ai.site=site; if(a.ai.style==='sniper'&&!a.bomb) a.ai.role='overwatch'; });
    if(lurk){ const other=site==='A'?'B1':'A1'; lurk.ai.role='lurk'; lurk.ai.route=other; }
    const roles=['A','B','A','B','mid','A'].sort(()=>Math.random()-.5);
    const used={A:0,B:0,mid:0};
    C.forEach((a,i)=>{ const r=roles[i%roles.length]; a.ai.role='hold'; a.ai.site=r; a.ai.spot=SPOTS.hold[r][used[r]++%SPOTS.hold[r].length]; if(a.ai.style==='sniper') a.ai.rotated=true; });
  } else if(SET.mode==='host'){
    T.forEach((a,i)=>{ a.ai.role='hold'; a.ai.spot=SPOTS.hostage.tHold[i%6]; a.ai.hunter=a.ai.style==='rusher'?i%2===0:a.ai.style==='sniper'?false:i>=5; });
    if(!T.some(a=>a.ai.hunter)&&T.length>2) T[T.length-1].ai.hunter=true;
    const rk=Object.keys(SPOTS.hostage.ctRoutes); C.forEach((a,i)=>{ a.ai.role='route'; a.ai.route=rk[i%rk.length]; a.ai.wp=0; });
  } else if(SET.mode==='vip'){
    const dir=pick(['W','E']); G.plan.ct={dir};
    C.forEach((a,i)=>{ a.ai.role=a.isVip?'vip':'escort'; a.ai.wp=0; a.ai.off=(i%3-1)*18; });
    const stack=pick(['W','E']), other=stack==='W'?'E':'W';
    const nStack=5;
    const CEN=SPOTS.vip.tHold.C;
    T.forEach((a,i)=>{ let side=i<nStack?stack:other; if(CEN) side='C'; a.ai.role='hold'; a.ai.side=side; a.ai.spot=SPOTS.vip.tHold[side][i%SPOTS.vip.tHold[side].length]; a.ai.hunter=false; });
  }
  for(const a of G.agents) if(a.bot){ a.ai.react=0; a.ai.target=null; a.ai.err=D().err; a.ai.strafe=Math.random()<.5?1:-1; a.ai.strafeT=0; }
}
function routePts(a){
  if(SET.mode==='bomb') return SPOTS.routes[a.ai.route]||[];
  if(SET.mode==='host') return SPOTS.hostage.ctRoutes[a.ai.route]||[];
  return SPOTS.vip.ctRoutes[G.plan.ct.dir]||[];
}

// ---------------- moving along a path ----------------
function clearWalk(x1,y1,x2,y2){ const d=Math.hypot(x2-x1,y2-y1), n=Math.ceil(d/4); for(let i=1;i<=n;i++){ const x=x1+(x2-x1)*i/n, y=y1+(y2-y1)*i/n; if(!boxFree(x,y)) return false; } return true; }
function goTo(a,x,y,dt,walk){
  const ai=a.ai; ai.repath=(ai.repath||0)-dt;
  if(!ai.path||Math.hypot((ai.gx||0)-x,(ai.gy||0)-y)>20||ai.repath<=0){ ai.path=NAV.path(a.x,a.y,x,y,ai.avoid); ai.pi=1; ai.gx=x; ai.gy=y; ai.repath=2.5+Math.random(); }
  const P=ai.path; if(!P){ moveAgent(a,0,0,dt); return Math.hypot(a.x-x,a.y-y)<10; }
  while(ai.pi<P.length && Math.hypot(P[ai.pi].x-a.x,P[ai.pi].y-a.y)<7) ai.pi++;
  if(ai.pi>=P.length || Math.hypot(a.x-x,a.y-y)<7){ moveAgent(a,0,0,dt); return true; }
  let t=P[ai.pi]; for(let k=Math.min(P.length-1,ai.pi+4);k>ai.pi;k--) if(clearWalk(a.x,a.y,P[k].x,P[k].y)){ t=P[k]; if(SET.mode==='ctf') ai.pi=k; break; }   // commit to the shortcut (else it swings back and forth)
  const mx=t.x-a.x, my=t.y-a.y; const ox=a.x, oy=a.y;
  moveAgent(a,mx,my,dt,walk);
  ai.moveAng=Math.atan2(my,mx);
  // stuck?
  const mv=Math.hypot(a.x-ox,a.y-oy); ai.stuck=(mv<speedOf(a)*dt*.2)?(ai.stuck||0)+dt:0;
  if(ai.stuck>.8){ ai.stuck=0; ai.path=null; slideMove(a,rnd(-3,3),rnd(-3,3)); }
  return false;
}
function lookToward(a,ang,dt,rate){ const d=angDiff(ang,a.aim), m=(rate||D().turn)*dt; a.aim+= Math.abs(d)<m?d:Math.sign(d)*m; }

// ---------------- senses ----------------
function botHeard(b,x,y,step){ if(b.ai.target) return; b.ai.heard={x,y,t:G.t,step}; }
function botHurt(b,att){ if(b.ai.target) return; b.ai.heard={x:att.x,y:att.y,t:G.t}; b.ai.alarm=G.t; }
function perceive(a){
  if(a.blindT>.6) return null; const d=D(); let best=null, bd=1e9;
  // every bot sees no further than the player's screen shows — a rectangle, wider than it is tall (a bit more with a scope),
  // so nobody (you or the bots next to you) gets shot from off screen
  const sc=wep(a).scope?1.45:1, hw=(viewW/2+10)*sc, hh=(viewH/2+10)*sc;
  for(const e of enemies(a)){ const dd=dist(a,e); if(dd>660||Math.abs(e.x-a.x)>hw||Math.abs(e.y-a.y)>hh) continue;
    const inFov=Math.abs(angDiff(Math.atan2(e.y-a.y,e.x-a.x),a.aim))<d.fov/2 || dd<64;
    if(!inFov) continue; if(!canSee(a,e,660)) continue;
    if(e.disg&&G.t-(e.lastAtk||-9)>2&&dd>40) continue;   // a disguised spy passes for a teammate
    let score=dd; if(e.isVip) score*=.9; if(e===a.ai.target) score*=.6; if(score<bd){ bd=score; best=e; } }
  if(G.sentries&&SET.mode==='ctf') for(const st of G.sentries){ if(st.group===a.group||!st.alive) continue; const dd=dist(a,st); if(Math.abs(st.x-a.x)>hw||Math.abs(st.y-a.y)>hh) continue;
    if(!canSee(a,st,660)) continue; const score=dd*1.25*(st===a.ai.target?.6:1); if(score<bd){ bd=score; best=st; } }
  return best;
}

// ---------------- the tick ----------------
function botTick(a,dt){
  const ai=a.ai, d=D(), side=sideOf(a);
  if(G.state==='freeze'){ moveAgent(a,0,0,dt); return; }
  if(G.state!=='live'&&G.state!=='end'){ return; }
  // pick the gun
  if(a.cur!=='prim'&&a.cur!=='sec'&&a.cur!=='knife') a.cur=bestSlot(a);
  if(a.cur==='prim'&&a.prim&&a.prim.mag===0&&a.prim.res===0&&a.sec) a.cur='sec';
  if(a.cur==='knife'&&(a.prim||a.sec)&&a.cls!=='spy') a.cur=bestSlot(a);
  // perception (every ~0.12 s)
  ai.seeT=(ai.seeT||0)-dt;
  if(ai.seeT<=0){ ai.seeT=.1+Math.random()*.05; const t=perceive(a);
    if(t&&t!==ai.target){ ai.react=Math.max(ai.target?Math.min(ai.react,.12):0, d.react*rnd(.8,1.3)*(ai.alarm&&G.t-ai.alarm<2?.6:1)*(ai.target?.35:1)*(ai.role==='hold'?(SET.mode==='host'?1.35:SET.mode==='bomb'?1.12:1):1)); }
    ai.target=t; if(t){ ai.lastSeen={x:t.x,y:t.y,t:G.t}; G.intel[side]={x:t.x,y:t.y,t:G.t,site:siteAt(t.x,t.y)}; ai.nadeTried=false; } }
  if(ai.target&&!ai.target.alive) ai.target=null;
  if(ai.target){ combat(a,dt); return; }
  // just lost them: throw a grenade at where they were
  if(ai.lastSeen&&G.t-ai.lastSeen.t<3&&!ai.nadeTried&&a.nades.he&&Math.random()<.5){ ai.nadeTried=true; const L=ai.lastSeen, dd=Math.hypot(L.x-a.x,L.y-a.y);
    if(dd>110&&dd<300){ a.cd=0; a.cur='he'; throwNade(a,'he',L.x,L.y); a.cur=bestSlot(a); return; } }
  ai.nadeTried = ai.nadeTried && !!ai.lastSeen;
  // reload when quiet
  const s=wslot(a); if(s&&s.mag<GW[s.id].mag*.4&&s.res>0&&a.reloadT<=0) startReload(a);
  // plan
  const busy = planTick(a,dt);
  // looking around
  if(ai.heard&&G.t-ai.heard.t<2.5){ lookToward(a,Math.atan2(ai.heard.y-a.y,ai.heard.x-a.x),dt,d.turn*.7); }
  else if(busy==='hold'&&ai.spot&&ai.spot.look!==undefined){ lookToward(a,ai.spot.look+Math.sin(G.t*.7+a.id)*.35,dt,3); }
  else if(ai.moveAng!==undefined&&a.moving){ lookToward(a,ai.moveAng,dt,6); }
  a.face=faceFromAng(a.aim); a.alert = ai.heard&&G.t-ai.heard.t<4 || ai.lastSeen&&G.t-ai.lastSeen.t<5;
}

function combat(a,dt){
  const ai=a.ai, d=D(), t=ai.target;
  if(a.cls==='medic'&&a.cur==='prim') a.cur='sec';
  if(a.cls&&a.cls!=='spy'&&a.cur==='knife'&&dist(a,t)>40&&(a.prim&&a.prim.mag>0||a.sec&&a.sec.mag+a.sec.res>0)) a.cur=a.prim&&a.prim.mag>0&&a.cls!=='medic'?'prim':'sec';
  const W=wep(a);
  const ang=Math.atan2((t.y-8)-(a.y-9),t.x-a.x), dd=dist(a,t);
  lookToward(a,ang,dt,d.turn*(a.blindT>0?.3:1)); a.face=faceFromAng(a.aim); a.alert=true;
  ai.react-=dt;
  // stop planting / defusing to fight (unless it's nearly done)
  if(G.bomb&&G.bomb.defuser===a&&G.bomb.defT<(a.kit?3.5:8)) { G.bomb.defuser=null; G.bomb.defT=0; }
  a.useT=0;
  // move
  ai.strafeT-=dt; if(ai.strafeT<=0){ ai.strafeT=rnd(.35,1.1); ai.strafe=Math.random()<.5?1:-1; ai.stopFire=Math.random()<({expert:.85,hard:.75,normal:.55,easy:.35}[SET.diff]||.55); }
  let mx=0,my=0, walk=false;
  if(W.melee||W.pellets&&dd>(SET.mode==='ctf'?Math.min(130,W.range*.4):130)||W.kind==='flame'&&dd>W.range*.7){ mx=t.x-a.x; my=t.y-a.y; }
  else if(W.kind==='rocket'&&dd<90){ mx=-(t.x-a.x); my=-(t.y-a.y); }
  else if(!W.scope && !a.isVip){ const px=-Math.sin(ang)*ai.strafe, py=Math.cos(ang)*ai.strafe; mx=px; my=py; if(dd>420){ mx+=Math.cos(ang)*.6; my+=Math.sin(ang)*.6; } if(ai.stopFire&&ai.react<=0) { mx=my=0; } walk=dd<260; }
  else if(a.isVip){ mx=-Math.cos(ang); my=-Math.sin(ang); }
  const ox=a.x, oy=a.y;
  if(a.hasFlag&&G.flags){ const h=G.flags[sideOf(a)].home; goTo(a,h.x,h.y,dt); }   // carrying the flag: keep running home while shooting
  else { moveAgent(a,mx,my,dt,walk); if(Math.hypot(a.x-ox,a.y-oy)<.1&&(mx||my)) ai.strafe*=-1; }
  // shoot
  const s=wslot(a);
  if(s&&s.mag===0){ if(s.res>0) startReload(a); else if(a.cur==='prim'&&a.sec) a.cur='sec'; else a.cur='knife'; return; }
  if(ai.react>0) return;
  if(W.melee&&dd>26) return;
  if(W.kind==='flame'&&dd>W.range) return;
  if(W.kind==='charge'&&(a.charge||0)<.5&&dd>160) return;
  if(Math.abs(angDiff(ang,a.aim))>(W.scope?.05:.14)) return;
  if(W.scope&&moveFrac(a)>.25) return;
  if(W.auto&&dd>300&&W.kind!=='mini'&&W.kind!=='flame'){ ai.burst=(ai.burst||0)+dt; if(ai.burst>.32){ if(ai.burst>.62) ai.burst=0; return; } }
  ai.err=d.err*(1+dd/520)*(a.blindT>0?3:1);
  // aiming for the head sometimes
  const keep=a.aim; if(Math.random()<d.hs*.25) a.aim=Math.atan2((t.y-8)-(a.y-9),t.x-a.x);
  if(fire(a,true)&&!W.auto&&!W.melee) a.cd+=rnd(.02,.12)*(SET.diff==='easy'?3:1);
  a.aim=keep;
}

// returns 'hold' when standing at a spot (to scan), true when moving, false otherwise
function planTick(a,dt){
  if(SET.mode==='ctf') return ctfPlan(a,dt);
  const ai=a.ai, side=sideOf(a), B=G.bomb;
  // anyone can be sent to investigate after a while
  const late = ROUND_TIME[SET.mode]-G.roundT;
  if(SET.mode==='elim'){   // grab a gun off the floor first, then hunt
    if(!a.prim&&G.items.length){ const it=G.items.filter(i=>GW[i.id].slot==='prim').sort((p,q)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(q.x-a.x,q.y-a.y))[0]; if(it){ goTo(a,it.x,it.y,dt); return true; } }
    return hunt(a,dt); }
  if(SET.mode==='bomb'){
    if(side==='t'){
      if(B&&B.state==='ground'){ const fetcher=G.agents.filter(b=>b.bot&&b.alive&&sideOf(b)==='t').sort((x,y)=>dist(x,B)-dist(y,B))[0]; if(fetcher===a){ goTo(a,B.x,B.y,dt); return true; } }
      if(B&&B.state==='planted'){ if(ai.role==='overwatch'&&ai.owSpot){ if(goTo(a,ai.owSpot.x,ai.owSpot.y,dt)) return 'hold'; return true; } const spots=SPOTS.tHold[B.site]; ai.spot=spots[a.id%spots.length]; if(goTo(a,ai.spot.x,ai.spot.y,dt)) return 'hold'; return true; }
      const P=G.plan.t; if(!P.execute){ const T=G.agents.filter(b=>b.alive&&sideOf(b)==='t'); const atG=T.filter(b=>b.ai&&b.ai.atGather).length;
        if(atG>=Math.ceil(T.length*.6)||late>P.execAt||G.roundT<45) { P.execute=true; P.execGo=G.t; } }
      if(G.t<(G.liveT||0)+ai.delay){ moveAgent(a,0,0,dt); return 'hold'; }   // don't all leave spawn on the same frame
      if(ai.role==='lurk'){ const g=SPOTS.gather[ai.route]; if(goTo(a,g.x,g.y,dt)){ ai.spot={x:g.x,y:g.y,look:-Math.PI/2}; return 'hold'; } return true; }
      if(ai.role==='overwatch'){ // the sniper: sits at the gather point covering the site, later holds the plant from range
        const g=SPOTS.gather[ai.route], c=zoneCenter(Z[P.site]);
        if(!ai.owSpot){ ai.owSpot={x:g.x+ai.off.x,y:g.y+ai.off.y}; if(!boxFree(ai.owSpot.x,ai.owSpot.y)) ai.owSpot={x:g.x,y:g.y}; }
        if(goTo(a,ai.owSpot.x,ai.owSpot.y,dt)){ ai.atGather=true; ai.spot={x:a.x,y:a.y,look:Math.atan2(c.y-a.y,c.x-a.x)}; return 'hold'; } return true; }
      if(!P.execute){ const pts=routePts(a); if(ai.wp<pts.length){ const q=wpOff(a,pts[ai.wp]); if(goTo(a,q.x,q.y,dt)) ai.wp++; return true; }
        ai.atGather=true; ai.spot={x:a.x,y:a.y,look:Math.atan2(zoneCenter(Z[P.site]).y-a.y,zoneCenter(Z[P.site]).x-a.x)}; moveAgent(a,0,0,dt); return 'hold'; }
      // execute: utility first
      if(!ai.utilDone){ ai.utilDone=true; const c=zoneCenter(Z[P.site]);
        if(a.nades.sm&&Math.hypot(c.x-a.x,c.y-a.y)<520){ const sp=pick(SPOTS.smoke[P.site]); a.cd=0; throwNade(a,'sm',sp.x,sp.y); }
        else if(a.nades.fl&&Math.hypot(c.x-a.x,c.y-a.y)<420){ a.cd=0; throwNade(a,'fl',c.x+rnd(-40,40),c.y+rnd(-40,40)); }
        a.cur=bestSlot(a); }
      if(!ai.siteSpot){ const z=Z[P.site]; for(let k=0;k<30;k++){ const x=(z.x+2+Math.random()*(z.w-4))*T, y=(z.y+2+Math.random()*(z.h-4))*T; if(boxFree(x,y)){ ai.siteSpot={x,y}; break; } } if(!ai.siteSpot) ai.siteSpot=zoneCenter(z); }
      // the bomb carrier hangs back, out of sight, until someone has gone in (or time is short / he's alone)
      if(a.bomb){ const mates=G.agents.filter(b=>b.alive&&sideOf(b)==='t'&&b!==a), inSite=mates.some(b=>siteAt(b.x,b.y)===P.site);
        if(!inSite&&mates.length>0&&G.t-(P.execGo||0)<7&&G.roundT>35){ ai.atGather=true; moveAgent(a,0,0,dt); ai.spot={x:a.x,y:a.y,look:a.aim}; return 'hold'; } }
      else if(ai.style!=='rusher'&&G.t-(P.execGo||0)<ai.delay*.6){ moveAgent(a,0,0,dt); return 'hold'; }   // rushers go in first
      if(a.bomb){ const arrived=goTo(a,ai.siteSpot.x,ai.siteSpot.y,dt) || siteAt(a.x,a.y)&&Math.hypot(a.x-ai.siteSpot.x,a.y-ai.siteSpot.y)<40; if(arrived&&siteAt(a.x,a.y)){ moveAgent(a,0,0,dt); a.vx=a.vy=0; plantTick(a,dt,true); return 'hold'; } return true; }
      if(goTo(a,ai.siteSpot.x,ai.siteSpot.y,dt)){ ai.spot={x:a.x,y:a.y,look:a.aim}; return 'hold'; } return true;
    } else {
      if(B&&B.state==='planted'){ // retake and defuse
        const cts=G.agents.filter(b=>b.bot&&b.alive&&sideOf(b)==='ct').sort((x,y)=>dist(x,B)-dist(y,B));
        const stage=SPOTS.stage[B.site], allCT=G.agents.filter(b=>b.alive&&sideOf(b)==='ct');
        const grouped=allCT.filter(b=>Math.hypot(b.x-stage.x,b.y-stage.y)<150||siteAt(b.x,b.y)===B.site).length>=Math.min(3,allCT.length);
        const I=G.intel.ct, hot=I&&G.t-I.t<4&&I.site===B.site;
        if(!grouped && !ai.go && B.timer>20 && !siteAt(a.x,a.y)){ if(goTo(a,stage.x+ (a.id%3-1)*14,stage.y,dt)){ ai.spot={x:a.x,y:a.y,look:Math.atan2(B.y-a.y,B.x-a.x)}; return 'hold'; } return true; }
        ai.go=true;
        if((cts[0]===a&&(!hot||B.timer<14))||Math.hypot(a.x-B.x,a.y-B.y)<30&&!(B.defuser&&B.defuser!==a)){
          if(Math.hypot(a.x-B.x,a.y-B.y)<16){ moveAgent(a,0,0,dt); a.vx=a.vy=0; const need=a.kit?5:10; const quiet=!ai.lastSeen||G.t-ai.lastSeen.t>1.2||B.timer<need+.8; if(quiet) defuseTick(a,dt,true); return 'hold'; }
          goTo(a,B.x,B.y,dt); return true; }
        if(!ai.retake||ai.retake.site!==B.site){ const sp=SPOTS.hold[B.site]; ai.retake={site:B.site,p:pick(sp)}; }
        if(goTo(a,ai.retake.p.x,ai.retake.p.y,dt)){ ai.spot={x:a.x,y:a.y,look:Math.atan2(B.y-a.y,B.x-a.x)}; return 'hold'; } return true; }
      // rotate when T are spotted at a site
      const I=G.intel.ct; if(I&&I.site&&G.t-I.t<6&&ai.site!==I.site&&!ai.rotated){ const stay=G.agents.filter(b=>b.bot&&b.alive&&sideOf(b)==='ct'&&b.ai.site===ai.site).length;
        if(stay>1||ai.site==='mid'||ai.style==='rusher'){ ai.rotated=true; ai.site=I.site; ai.spot=pick(SPOTS.hold[I.site]); } }
      if(ai.style==='rusher'&&!ai.peeked&&late>18&&late<70&&ai.site!=='mid'&&!(I&&G.t-I.t<10)){   // go take a look down the T side, then come back
        const g=SPOTS.gather[ai.site+(Math.random()<.5?'1':'2')]||SPOTS.gather[ai.site+'1'];
        if(!ai.peekT) ai.peekT=G.t; if(g&&G.t-ai.peekT<9){ if(goTo(a,g.x,g.y,dt)) ai.peeked=true; return true; } ai.peeked=true; }
      if(ai.spot){ if(goTo(a,ai.spot.x,ai.spot.y,dt)) return 'hold'; return true; }
    }
  }
  if(SET.mode==='host'){
    if(side==='t'){ if(ai.hunter&&late>10) return hunt(a,dt); if(ai.spot){ if(goTo(a,ai.spot.x,ai.spot.y,dt)) return 'hold'; return true; } }
    else {
      const mine=G.hostages.filter(h=>h.follow===a&&h.alive&&!h.rescued);
      if(mine.length){ const c=zoneCenter(Z.rescue); goTo(a,c.x,c.y+40,dt); return true; }
      const pts=routePts(a); if(ai.wp<pts.length){ if(goTo(a,pts[ai.wp].x,pts[ai.wp].y,dt)) ai.wp++; return true; }
      const free=G.hostages.filter(h=>h.alive&&!h.rescued&&!h.follow).sort((x,y)=>dist(x,a)-dist(y,a));
      if(free.length){ const h=free[0]; if(Math.hypot(h.x-a.x,h.y-a.y)<24){ takeHostages(a); return true; } goTo(a,h.x,h.y,dt); return true; }
      return hunt(a,dt);
    }
  }
  if(SET.mode==='vip'){
    if(side==='ct'){
      const vip=G.agents.find(b=>b.isVip&&b.alive);
      if(a.isVip){ const pts=routePts(a);
        const escorts=G.agents.filter(b=>b.alive&&sideOf(b)==='ct'&&!b.isVip); const near=escorts.some(b=>dist(a,b)<170);
        if(!near&&escorts.length&&late<70){ moveAgent(a,0,0,dt); return 'hold'; }
        const wp=Math.min(ai.wp,pts.length-1); if(goTo(a,pts[wp].x,pts[wp].y,dt)&&ai.wp<pts.length-1) ai.wp++; return true; }
      if(!vip) return hunt(a,dt);
      if(!vip.bot){ // escorting the player: stay close, a step ahead toward the nearest pad
        const pads=[zoneCenter(Z.exW),zoneCenter(Z.exE)].sort((p,q)=>Math.hypot(p.x-vip.x,p.y-vip.y)-Math.hypot(q.x-vip.x,q.y-vip.y));
        const dir=Math.atan2(pads[0].y-vip.y,pads[0].x-vip.x); const tx_=vip.x+Math.cos(dir+ai.off*.04)*50, ty_=vip.y+Math.sin(dir+ai.off*.04)*50;
        if(dist(a,vip)<70&&Math.hypot(a.x-tx_,a.y-ty_)<40){ moveAgent(a,0,0,dt); ai.spot={x:a.x,y:a.y,look:dir+ai.off*.05}; return 'hold'; }
        goTo(a,tx_,ty_,dt); return true; }
      const pts=routePts(a); const vwp=vip.ai.wp||0; const myWp=Math.min(pts.length-1,Math.max(ai.wp,vwp));
      if(dist(a,vip)>150&&ai.wp>vwp){ goTo(a,vip.x,vip.y,dt); return true; }
      if(goTo(a,pts[myWp].x+ai.off,pts[myWp].y,dt)){ if(ai.wp<=vwp&&ai.wp<pts.length-1) ai.wp++; ai.spot={x:a.x,y:a.y,look:a.aim}; return 'hold'; } return true;
    } else {
      if(ai.hunter&&late>45) return hunt(a,dt);
      // drift to the side where the VIP was seen
      const I=G.intel.t;
      if(ai.side==='C'){ if(I&&G.t-I.t<8){ if(goTo(a,I.x,I.y,dt)) ai.spot={x:a.x,y:a.y,look:a.aim}; return true; } if(goTo(a,ai.spot.x,ai.spot.y,dt)) return 'hold'; return true; }
      if(I&&G.t-I.t<10){ const iside=nearExit(I.x,I.y);
        if(iside!==ai.side){ ai.side=iside; ai.spot=pick(SPOTS.vip.tHold[iside]); }      // rotate to where the CTs were seen
        if(late>25&&Math.hypot(a.x-I.x,a.y-I.y)>120){ goTo(a,I.x,I.y,dt); return true; } }
      // heard footsteps on the other route? lean that way
      if(ai.heard&&G.t-ai.heard.t<1&&ai.heard.step){ const hs=nearExit(ai.heard.x,ai.heard.y); if(hs!==ai.side&&Math.random()<.02){ ai.side=hs; ai.spot=pick(SPOTS.vip.tHold[hs]); } }
      if(ai.spot){ if(goTo(a,ai.spot.x,ai.spot.y,dt)) return 'hold'; return true; }
    }
  }
  return hunt(a,dt);
}
function hunt(a,dt){
  const ai=a.ai, I=G.intel[sideOf(a)];
  const tgt = ai.lastSeen&&G.t-ai.lastSeen.t<10 ? ai.lastSeen : I&&G.t-I.t<15 ? I : ai.heard&&G.t-ai.heard.t<8 ? ai.heard : null;
  if(tgt){ if(goTo(a,tgt.x,tgt.y,dt)){ ai.lastSeen=null; if(ai.heard===tgt) ai.heard=null; } return true; }
  if(ai.style==='sniper'&&ai.roam&&Math.hypot(a.x-ai.roam.x,a.y-ai.roam.y)<12){ if(!ai.campT) ai.campT=G.t; if(G.t-ai.campT<12){ moveAgent(a,0,0,dt); ai.spot={x:a.x,y:a.y,look:a.aim+Math.sin(G.t*.5)*.6}; return 'hold'; } ai.campT=0; }
  if(!ai.roam||Math.hypot(a.x-ai.roam.x,a.y-ai.roam.y)<12){ ai.roam=pick(roamPts()); }
  goTo(a,ai.roam.x,ai.roam.y,dt); return true;
}

function nearExit(x,y){ const w=zoneCenter(Z.exW), e=zoneCenter(Z.exE); return Math.hypot(x-w.x,y-w.y)<Math.hypot(x-e.x,y-e.y)?'W':'E'; }
function roamPts(){ const out=[...SPOTS.ctSpawn,...SPOTS.tSpawn]; const add=o=>{ if(!o) return; for(const v of Object.values(o)) if(Array.isArray(v)) out.push(...v); };
  if(SPOTS.roam) out.push(...SPOTS.roam); add(SPOTS.hold); add(SPOTS.tHold); if(SPOTS.hostage) out.push(...SPOTS.hostage.tHold); if(SPOTS.vip) add(SPOTS.vip.tHold); return out; }

// each bot walks its own line through a route (an offset it keeps), so a team doesn't move as one blob
function wpOff(a,p){ const o=a.ai.off; if(!o) return p; const q={x:p.x+o.x,y:p.y+o.y}; return boxFree(q.x,q.y)&&losPx(p.x,p.y-4,q.x,q.y-4)?q:p; }
