'use strict';
// =====================================================================
// BREACH — sound. Same live synthesis as After Light (js/sound.js):
// no audio files, works offline. Positional: pan + distance + muffling.
// Listener = whoever the camera follows (LISTENER.x/y, set by the game).
// =====================================================================
const LISTENER={x:0,y:0};
const SFX=(()=>{
  let ac=null, master, bus, noiseBuf, brownBuf, ready=false, vol=+(localStorage.getItem('breach_vol')||70);
  function init(){
    if(ac) return; const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return;
    ac=new AC(); master=ac.createGain(); master.gain.value=(vol/100)**1.6; master.connect(ac.destination);
    const comp=ac.createDynamicsCompressor(); comp.threshold.value=-14; comp.ratio.value=4; comp.connect(master);
    bus=ac.createGain(); bus.connect(comp);
    const n=ac.sampleRate*2; noiseBuf=ac.createBuffer(1,n,ac.sampleRate); brownBuf=ac.createBuffer(1,n,ac.sampleRate);
    const w=noiseBuf.getChannelData(0), b=brownBuf.getChannelData(0); let last=0;
    for(let i=0;i<n;i++){ w[i]=Math.random()*2-1; last=(last+0.02*(Math.random()*2-1))/1.02; b[i]=last*3.5; }
    ready=true;
  }
  const unlock=()=>{ init(); if(ac&&ac.state==='suspended') ac.resume(); };
  addEventListener('pointerdown',unlock,true); addEventListener('keydown',unlock,true); addEventListener('touchstart',unlock,true);
  document.addEventListener('visibilitychange',()=>{ if(!ac) return; if(document.hidden) ac.suspend(); else ac.resume(); });
  function setVol(v){ vol=v; try{ localStorage.setItem('breach_vol',v); }catch(e){} if(master) master.gain.setTargetAtTime((v/100)**1.6,ac.currentTime,.05); }
  const now=()=>ac.currentTime, R=(a,b)=>a+Math.random()*(b-a);
  function place(x,y,range=40){
    if(x===undefined) return {g:1,pan:0,lp:20000};
    const dx=x-LISTENER.x, dy=y-LISTENER.y, d=Math.hypot(dx,dy)/16;
    const g=Math.max(0,1-d/range)**1.4, pan=Math.max(-1,Math.min(1,dx/160));
    return {g,pan,lp:Math.max(600,20000-d*650)};
  }
  function out(pos,v=1){
    const p=pos||{g:1,pan:0,lp:20000}; if(p.g*v<0.01) return null;
    const g=ac.createGain(); g.gain.value=p.g*v; const f=ac.createBiquadFilter(); f.type='lowpass'; f.frequency.value=p.lp;
    const pn=ac.createStereoPanner?ac.createStereoPanner():null;
    if(pn){ pn.pan.value=p.pan; f.connect(pn); pn.connect(g); } else f.connect(g);
    g.connect(bus); return f;
  }
  function noise(dst,{t=now(),dur=.1,type='bandpass',f=1000,q=1,a=.002,d=dur,vol=1,f2,brown=false}){
    const s=ac.createBufferSource(); s.buffer=brown?brownBuf:noiseBuf; s.loop=true;
    const fl=ac.createBiquadFilter(); fl.type=type; fl.frequency.setValueAtTime(f,t); fl.Q.value=q; if(f2) fl.frequency.exponentialRampToValueAtTime(f2,t+dur);
    const g=ac.createGain(); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+a); g.gain.exponentialRampToValueAtTime(0.0008,t+a+d);
    s.connect(fl); fl.connect(g); g.connect(dst); s.start(t,Math.random()*1.5); s.stop(t+a+d+.05);
  }
  function tone(dst,{t=now(),f=200,f2,dur=.1,type='sine',vol=.5,a=.002}){
    const o=ac.createOscillator(); o.type=type; o.frequency.setValueAtTime(f,t); if(f2) o.frequency.exponentialRampToValueAtTime(f2,t+dur);
    const g=ac.createGain(); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+a); g.gain.exponentialRampToValueAtTime(0.0008,t+a+dur);
    o.connect(g); g.connect(dst); o.start(t); o.stop(t+a+dur+.05);
  }
  // guns (same recipe as After Light)
  const GUN={ pistol:{lp:3800,boom:120,crack:.6,tail:.25,vol:.75}, revolver:{lp:3200,boom:95,crack:.8,tail:.4,vol:.95}, smg:{lp:4200,boom:130,crack:.5,tail:.25,vol:.7},
    shotgun:{lp:2200,boom:80,crack:.45,tail:.6,vol:1.05}, dbshotgun:{lp:2000,boom:75,crack:.5,tail:.7,vol:1.1}, sks:{lp:4600,boom:100,crack:.85,tail:.6,vol:.95},
    sniper:{lp:5500,boom:85,crack:1,tail:1.2,vol:1.1}, m82:{lp:3000,boom:55,crack:1,tail:1.6,vol:1.35}, ak47:{lp:3600,boom:100,crack:.75,tail:.5,vol:.9}, m4:{lp:4500,boom:110,crack:.8,tail:.45,vol:.85} };
  function gun(id,x,y){ if(!ready) return; const G=GUN[id]||GUN.pistol, dst=out(place(x,y,70),G.vol); if(!dst) return; const t=now();
    noise(dst,{type:'lowpass',f:G.lp,f2:400,dur:.12,vol:1,a:.001}); noise(dst,{type:'highpass',f:3000,dur:.025,vol:G.crack,a:.0005});
    tone(dst,{f:G.boom,f2:35,dur:.18,vol:.9}); noise(dst,{type:'lowpass',f:900,dur:G.tail,vol:.25,t:t+.05,a:.02,brown:true});
    if(id==='shotgun'||id==='dbshotgun') noise(dst,{type:'lowpass',f:1400,dur:.25,vol:.5,t:t+.01});
    if(id==='sniper'||id==='m82'||id==='shotgun'){ const xx=x,yy=y; setTimeout(()=>{ const d2=out(place(xx,yy,20),.35); if(d2){ tone(d2,{f:1800,f2:1500,dur:.03,vol:.2,type:'square'}); noise(d2,{f:2500,q:4,dur:.05,vol:.25}); } },id==='shotgun'?300:420); } }
  function click(){ if(!ready) return; const d=out(null,.6); tone(d,{f:2200,f2:1800,dur:.02,vol:.3,type:'square'}); noise(d,{f:3000,q:5,dur:.02,vol:.3}); }
  function reload(x,y){ if(!ready) return; const d=out(place(x,y,16),.6); if(!d) return; const t=now();
    noise(d,{t,f:1800,q:3,dur:.04,vol:.5}); tone(d,{t:t+.35,f:900,f2:700,dur:.03,vol:.25,type:'square'}); noise(d,{t:t+.36,f:2600,q:4,dur:.05,vol:.4}); }
  function step(x,y,hard,v=1){ if(!ready) return; const d=out(place(x,y,18),v*.7); if(!d) return;
    if(hard){ noise(d,{type:'highpass',f:R(2500,3500),dur:.035,vol:.28}); tone(d,{f:110,f2:60,dur:.04,vol:.35}); }
    else { noise(d,{f:R(1600,2400),q:.6,dur:.08,vol:.3}); tone(d,{f:85,f2:45,dur:.05,vol:.3}); } }
  function swing(x,y){ if(!ready) return; const d=out(place(x,y,14),.5); if(d) noise(d,{f:600,f2:2400,q:1.5,dur:.16,a:.03,vol:.45}); }
  function hit(x,y){ if(!ready) return; const d=out(place(x,y,24),.8); if(!d) return; tone(d,{f:140,f2:60,dur:.09,vol:.7}); noise(d,{f:700,q:1,dur:.07,vol:.5}); }
  function head(x,y){ if(!ready) return; const d=out(place(x,y,30),.7); if(!d) return; tone(d,{f:2400,f2:1900,dur:.05,vol:.25,type:'triangle'}); noise(d,{f:4000,q:3,dur:.04,vol:.4}); }
  function hurt(){ if(!ready) return; const d=out(null,.7); tone(d,{f:95,f2:45,dur:.14,vol:.8}); noise(d,{f:400,q:.8,dur:.1,vol:.35}); }
  function ricochet(x,y){ if(!ready) return; const d=out(place(x,y,14),.25); if(d) tone(d,{f:R(2500,4000),f2:R(1200,1800),dur:.12,vol:.15,type:'triangle'}); }
  function boom(x,y){ if(!ready) return; const d=out(place(x,y,90),1.4); if(!d) return; const t=now();
    noise(d,{type:'lowpass',f:2500,f2:200,dur:.7,vol:1,a:.002}); tone(d,{f:60,f2:22,dur:.8,vol:1}); noise(d,{type:'lowpass',f:500,dur:2.2,vol:.5,t:t+.1,a:.05,brown:true}); }
  function bang(x,y){ if(!ready) return; const d=out(place(x,y,70),1.1); if(!d) return; noise(d,{type:'highpass',f:2000,dur:.3,vol:1,a:.001}); tone(d,{f:90,f2:40,dur:.25,vol:.8}); }
  function ring(sec){ if(!ready) return; const d=out(null,.25); tone(d,{f:3800,dur:sec,vol:.18}); }
  function hiss(x,y){ if(!ready) return; const d=out(place(x,y,30),.6); if(d) noise(d,{type:'highpass',f:3000,dur:2.5,vol:.35,a:.1}); }
  function bounce(x,y){ if(!ready) return; const d=out(place(x,y,16),.5); if(d) tone(d,{f:R(500,700),f2:300,dur:.05,vol:.4,type:'triangle'}); }
  function pin(){ if(!ready) return; const d=out(null,.4); tone(d,{f:1400,f2:2200,dur:.05,vol:.2,type:'square'}); }
  function beep(x,y,hi){ if(!ready) return; const d=out(place(x,y,45),.6); if(d) tone(d,{f:hi?2100:1600,dur:.08,vol:.35,type:'square'}); }
  function key(x,y){ if(!ready) return; const d=out(place(x,y,14),.4); if(d) tone(d,{f:R(1100,1500),dur:.04,vol:.2,type:'square'}); }
  function ui(){ if(!ready) return; const d=out(null,.25); tone(d,{f:900,f2:1100,dur:.03,vol:.2,type:'triangle'}); }
  function buy(){ if(!ready) return; const d=out(null,.35); tone(d,{f:660,dur:.05,vol:.2,type:'triangle'}); tone(d,{f:990,dur:.08,vol:.2,type:'triangle',t:now()+.06}); }
  function jingle(win){ if(!ready) return; const d=out(null,.4), t=now(); const n=win?[523,659,784,1046]:[440,415,392,330];
    n.forEach((f,i)=>tone(d,{t:t+i*.12,f,dur:.18,vol:.22,type:'triangle'})); }
  function radio(){ if(!ready) return; const d=out(null,.25); noise(d,{f:1800,q:2,dur:.12,vol:.4}); tone(d,{f:1200,dur:.05,vol:.1,type:'square',t:now()+.1}); }
  // ---- map radios: an original funk carioca loop (tamborzão-style beat, synthesized, no samples, no existing song) ----
  // One loop; its position is the nearest radio, so it gets louder as you walk up to it. Small-speaker colour.
  let rad=null, radNext=0, radStep=0;
  const BPM=130, STEP=60/BPM/4;
  const PAT={ kick:'x..x..x...x.x...', tom:'.x..x.xx.x..x.x.', clap:'....x.......x...', hat:'x.x.x.x.x.x.x.x.', bass:'x.....x...x.....' };
  const BASS=[55,55,49,52];   // A1 A1 G1 G#1 — one note per bar
  function radioChain(){ const g=ac.createGain(); g.gain.value=0; const bp=ac.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=1400; bp.Q.value=.55;
    const lp=ac.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=6000; const pn=ac.createStereoPanner?ac.createStereoPanner():null;
    const sh=ac.createWaveShaper(); const c=new Float32Array(256); for(let i=0;i<256;i++){ const x=i/128-1; c[i]=Math.tanh(x*2.2); } sh.curve=c;
    g.connect(sh); sh.connect(bp); bp.connect(lp); if(pn){ lp.connect(pn); pn.connect(bus); } else lp.connect(bus); return {g,lp,pn}; }
  function radioStep(t,i){ const d=rad.g, k=i%16, bar=Math.floor(i/16)%4;
    if(PAT.kick[k]==='x'){ tone(d,{t,f:110,f2:42,dur:.16,vol:1}); }
    if(PAT.tom[k]==='x'){ tone(d,{t,f:k%3?190:150,f2:k%3?120:95,dur:.09,vol:.55,type:'triangle'}); noise(d,{t,f:900,q:2,dur:.03,vol:.15}); }
    if(PAT.clap[k]==='x'){ for(let j=0;j<3;j++) noise(d,{t:t+j*.009,f:1500,q:1.2,dur:.06,vol:.45}); }
    if(PAT.hat[k]==='x'){ noise(d,{t,type:'highpass',f:7000,dur:.025,vol:k%4?.12:.2}); }
    if(PAT.bass[k]==='x'){ const f=BASS[bar]; const o=ac.createOscillator(), gg=ac.createGain(), fl=ac.createBiquadFilter(); o.type='sawtooth'; o.frequency.value=f*2; fl.type='lowpass'; fl.frequency.value=500;
      gg.gain.setValueAtTime(0,t); gg.gain.linearRampToValueAtTime(.35,t+.01); gg.gain.exponentialRampToValueAtTime(.001,t+STEP*5); o.connect(fl); fl.connect(gg); gg.connect(d); o.start(t); o.stop(t+STEP*5+.05); }
    if(k===14&&bar===3){ tone(d,{t,f:880,f2:660,dur:.12,vol:.18,type:'square'}); }   // a little whistle at the end of each 4-bar phrase
  }
  // radios: [{x,y}] in pixels; on=false stops it
  function radioUpdate(radios,on){
    if(!ready) return; if(!rad) rad=radioChain();
    let best=null, bd=1e9; if(on&&radios) for(const r of radios){ const d=Math.hypot(r.x-LISTENER.x,r.y-LISTENER.y); if(d<bd){ bd=d; best=r; } }
    const p=best?place(best.x,best.y,30):{g:0,pan:0,lp:2000};
    rad.g.gain.setTargetAtTime(best?p.g*.5:0,ac.currentTime,.15); if(rad.pn) rad.pn.pan.setTargetAtTime(p.pan,ac.currentTime,.15); rad.lp.frequency.setTargetAtTime(Math.min(6000,p.lp),ac.currentTime,.2);
    if(!best||p.g<.005){ radNext=0; return; }
    const now=ac.currentTime; if(radNext<now) radNext=now+.05;
    while(radNext<now+.15){ radioStep(radNext,radStep++); radNext+=STEP; }
  }
  return { init, setVol, radioUpdate, get vol(){ return vol; }, gun, click, reload, step, swing, hit, head, hurt, ricochet, boom, bang, ring, hiss, bounce, pin, beep, key, ui, buy, jingle, radio, get ready(){ return ready; } };
})();
