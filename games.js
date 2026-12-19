/* 미니 게임과 게임 실행 도구 */
window.SND=false;
/* 소리와 게임 */
let AC;
function beep(f, d=.12, type='square'){ if(!window.SND) return; try{ AC = AC || new AudioContext(); const o=AC.createOscillator(), g=AC.createGain(); o.type=type; o.frequency.value=f; g.gain.setValueAtTime(.05,AC.currentTime); g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+d); o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime+d);}catch(e){} }
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
function loop(fn){ let id, last=performance.now(); const f=t=>{ const dt=Math.min(.05,(t-last)/1000); last=t; fn(dt); id=requestAnimationFrame(f); }; id=requestAnimationFrame(f); return ()=>cancelAnimationFrame(id); }
function text(c,t,x,y,size,col='#fff',al='center'){ c.fillStyle=col; c.font=`700 ${size}px "Malgun Gothic",sans-serif`; c.textAlign=al; c.fillText(t,x,y); }
function disc(c,x,y,r,col){ c.fillStyle=col; c.beginPath(); c.arc(x,y,r,0,7); c.fill(); }

function penalty(cv,onEnd){
  cv.width=720; cv.height=420; const c=cv.getContext('2d');
  let st='ready',t=0,shot=0,goals=0,pts=0,aim=360,kx=360,kt=360,p=0,msg='',wait=0,gain=0;
  const act=()=>{
    if(st==='ready'||st==='end'){ st='aim'; shot=0; goals=0; pts=0; t=0; kx=360; p=0; }
    else if(st==='aim'){ st='fly'; p=0; kt=Math.random()<.4?Math.max(140,Math.min(580,aim+(Math.random()-.5)*150)):170+Math.random()*380; beep(220,.08); }
  };
  const key=e=>{ if(e.code==='Space'||e.code==='Enter'){ e.preventDefault(); if(!e.repeat) act(); } };
  cv.addEventListener('pointerdown',act); cv.addEventListener('keydown',key);
  return loop(dt=>{
    if(st==='aim'){ t+=dt*(1.7+shot*.45); aim=360+Math.sin(t)*250; }
    if(st==='fly'){ p=Math.min(1,p+dt*2.1); kx=360+(kt-360)*p; if(p===1){ const ok=Math.abs(aim-kx)>72; if(ok){goals++; gain=10+Math.round(Math.abs(aim-360)/25); pts+=gain; beep(660); setTimeout(()=>beep(880,.2),110);} else beep(130,.3,'sawtooth'); msg=ok?'골! +'+gain:'막혔다!'; shot++; wait=1.1; st='show'; } }
    if(st==='show'&&(wait-=dt)<=0){ if(shot===5){ st='end'; onEnd&&onEnd(pts,goals); } else { st='aim'; p=0; kx=360; } }
    c.fillStyle='#8fc6ea'; c.fillRect(0,0,720,190); c.fillStyle='#2d9553'; c.fillRect(0,190,720,230);
    c.fillStyle='#288849'; for(let i=0;i<4;i++) c.fillRect(0,215+i*56,720,26);
    c.strokeStyle='rgba(255,255,255,.55)'; c.lineWidth=1; c.beginPath(); for(let x=85;x<=635;x+=22){c.moveTo(x,50);c.lineTo(x,215);} for(let y=50;y<=215;y+=22){c.moveTo(85,y);c.lineTo(635,y);} c.stroke();
    c.strokeStyle='#fff'; c.lineWidth=9; c.strokeRect(80,46,560,174);
    c.fillStyle='#f2632a'; c.fillRect(kx-21,128,42,62); c.fillRect(kx-56,130,112,14); c.fillStyle='#14182b'; c.fillRect(kx-18,190,14,30); c.fillRect(kx+4,190,14,30); disc(c,kx,108,19,'#f4c7a0');
    if(st==='aim'){ c.strokeStyle='#ffd23f'; c.lineWidth=5; c.beginPath(); c.arc(aim,130,20,0,7); c.moveTo(aim-30,130); c.lineTo(aim+30,130); c.moveTo(aim,100); c.lineTo(aim,160); c.stroke(); }
    const bx=360+(aim-360)*p, by=372-242*p, r=22-7*p; disc(c,bx,by,r,'#fff'); disc(c,bx,by,r*.4,'#14182b');
    text(c,`${pts}점 · ${shot}/5번`,20,404,22,'#fff','left');
    if(st==='show') text(c,msg,360,300,60,'#ffd23f');
    if(st==='ready'||st==='end'){ c.fillStyle='rgba(16,20,45,.78)'; c.fillRect(0,0,720,420); text(c,st==='end'?`${pts}점! (${goals}골)`:'승부차기',360,195,52,'#ffd23f'); text(c,st==='end'?'눌러서 다시 도전':'과녁이 원하는 곳에 올 때 누르기 (클릭 또는 스페이스)',360,245,21); }
  });
}

function dodge(cv,opt){
  cv.width=640; cv.height=360; const c=cv.getContext('2d');
  let st='ready',x=320,tx=320,balls=[],bits=[],pops=[],next=.4,time=0,life=3,safe=0,shake=0,keys={},best=0;
  const start=()=>{ st='play'; balls=[]; bits=[]; pops=[]; time=0; life=3; safe=0; next=.3; };
  const pos=e=>{ const r=cv.getBoundingClientRect(); tx=(e.clientX-r.left)/r.width*640; };
  cv.addEventListener('pointerdown',e=>{ pos(e); if(st!=='play') start(); });
  cv.addEventListener('pointermove',pos);
  cv.addEventListener('keydown',e=>{ if(['ArrowLeft','ArrowRight','Space'].includes(e.code)){ e.preventDefault(); if(st!=='play'&&e.code==='Space') start(); keys[e.code]=1; } });
  cv.addEventListener('keyup',e=>delete keys[e.code]); cv.addEventListener('blur',()=>keys={});
  return loop(dt=>{
    const o=opt();
    if(st==='play'){
      if(keys.ArrowLeft) tx=x-60; if(keys.ArrowRight) tx=x+60;
      tx=Math.max(24,Math.min(616,tx)); x+=(tx-x)*Math.min(1,dt*9); time+=dt; safe-=dt;
      const lv=o.rule?1+time/18:1;
      if((next-=dt)<=0){ balls.push({x:30+Math.random()*580,y:-20,v:(150+Math.random()*90)*lv,d:0}); next=.62/lv; }
      for(const b of balls){ b.y+=b.v*dt;
        if(!b.d&&Math.hypot(b.x-x,b.y-302)<36&&safe<=0){ b.d=1; b.hit=1;
          if(o.react){ shake=.3; beep(120,.25,'sawtooth'); pops.push({x,y:250,t:.8,s:'으악!'}); for(let i=0;i<16;i++) bits.push({x:b.x,y:b.y,a:Math.random()*7,v:60+Math.random()*160,t:.6}); }
          if(o.rule){ life--; safe=1; if(life<=0){ st='over'; best=Math.max(best,Math.floor(time)); } } }
        else if(!b.d&&b.y>345){ b.d=1; if(o.react&&Math.abs(b.x-x)<90){ pops.push({x:b.x,y:290,t:.6,s:'아슬아슬!'}); beep(700,.06); } } }
      balls=balls.filter(b=>b.y<390&&!(b.hit&&o.react));
    }
    shake=Math.max(0,shake-dt); c.save(); if(shake&&!calm) c.translate((Math.random()-.5)*14,(Math.random()-.5)*14);
    if(o.design){ c.fillStyle='#e0a463'; c.fillRect(-10,-10,660,380); c.strokeStyle='#cf8f4d'; c.lineWidth=2; for(let i=0;i<=640;i+=40){c.beginPath();c.moveTo(i,0);c.lineTo(i,360);c.stroke();} c.strokeStyle='#fff'; c.lineWidth=5; c.strokeRect(14,14,612,332); c.beginPath();c.arc(320,180,60,0,7);c.stroke(); }
    else { c.fillStyle='#e4e4e4'; c.fillRect(-10,-10,660,380); }
    if(o.design){ c.fillStyle='#2446c8'; c.fillRect(x-16,292,32,34); c.fillStyle='#14182b'; c.fillRect(x-13,326,10,16); c.fillRect(x+3,326,10,16); disc(c,x,278,17,'#f4c7a0'); c.fillStyle='#ffd23f'; c.fillRect(x-17,267,34,7); disc(c,x-6,280,2.5,'#14182b'); disc(c,x+6,280,2.5,'#14182b'); if(safe>0&&o.rule){c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.arc(x,302,44,0,7);c.stroke();} }
    else { c.fillStyle='#888'; c.fillRect(x-18,284,36,36); }
    for(const b of balls){ if(o.design){ disc(c,b.x,b.y,17,'#d3381c'); disc(c,b.x-5,b.y-6,5,'#ff8a6b'); } else { c.fillStyle='#aaa'; c.fillRect(b.x-15,b.y-15,30,30); } }
    for(const b of bits){ b.t-=dt; b.x+=Math.cos(b.a)*b.v*dt; b.y+=Math.sin(b.a)*b.v*dt; c.fillStyle='#ffd23f'; c.fillRect(b.x-4,b.y-4,8,8); } bits=bits.filter(b=>b.t>0);
    for(const p of pops){ p.t-=dt; p.y-=40*dt; text(c,p.s,Math.max(60,Math.min(580,p.x)),p.y,24,'#14182b'); } pops=pops.filter(p=>p.t>0);
    c.restore();
    if(o.rule){ c.fillStyle='rgba(16,20,45,.8)'; c.fillRect(0,0,640,36); text(c,`${Math.floor(time)}초 버팀`,14,26,20,'#ffd23f','left'); text(c,`목숨 ${life}`,626,26,20,'#fff','right'); }
    if(st!=='play'){ c.fillStyle='rgba(16,20,45,.72)'; c.fillRect(0,0,640,360); text(c,st==='over'?`${Math.floor(time)}초! 최고 ${best}초`:'눌러서 시작',320,178,38,'#ffd23f'); text(c,st==='over'?'눌러서 다시 하기':'마우스, 손가락, 좌우 방향키로 움직이기',320,218,20); }
  });
}

const SAMPLE = `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><title>타이밍 농구</title>
<style>body{margin:0;text-align:center;font-family:sans-serif;background:#fff3df}canvas{max-width:100%;background:#f7c98b}button{font-size:22px;padding:10px 28px}</style></head>
<body><h2>타이밍 농구</h2><canvas id="c" width="600" height="320"></canvas><br><button id="b">슛!</button>
<script>
// 이 숫자들을 바꿔 보세요
let 속도 = 3;
let 골대크기 = 90;
let 제한시간 = 30;

let x = 100, 방향 = 1, 공 = 280, 날아감 = false, 점수 = 0, 남은시간 = 제한시간;
const c = document.getElementById('c').getContext('2d');
function 슛() { if (!날아감 && 남은시간 > 0) 날아감 = true; }
document.getElementById('b').onclick = 슛;
setInterval(() => { if (남은시간 > 0) 남은시간--; }, 1000);
function 그리기() {
  if (남은시간 > 0) {
    x += 속도 * 방향;
    if (x > 600 - 골대크기 / 2 || x < 골대크기 / 2) 방향 *= -1;
    if (날아감) {
      공 -= 9;
      if (공 < 60) { if (Math.abs(x - 300) < 골대크기 / 2) 점수++; 공 = 280; 날아감 = false; }
    }
  }
  c.clearRect(0, 0, 600, 320);
  c.fillStyle = '#d33'; c.fillRect(x - 골대크기 / 2, 55, 골대크기, 10);
  c.fillStyle = '#e8702a'; c.beginPath(); c.arc(300, 공, 20, 0, 7); c.fill();
  c.fillStyle = '#222'; c.font = '22px sans-serif';
  c.fillText('점수 ' + 점수, 16, 30); c.fillText('시간 ' + 남은시간, 500, 30);
  if (남은시간 <= 0) c.fillText('끝! ' + 점수 + '점', 255, 170);
  requestAnimationFrame(그리기);
}
그리기();
<\/script></body></html>`;

function clean(t){ const m=[...t.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].map(x=>x[1]); if(m.length) t=m.find(x=>/<html|<!doctype/i.test(x))||m.sort((a,b)=>b.length-a.length)[0]; const i=t.search(/<!doctype|<html/i); if(i>0) t=t.slice(i); const j=t.toLowerCase().lastIndexOf('</html>'); if(j>0) t=t.slice(0,j+7); return t.trim(); }
const HELPER='<script>(function(){var m=function(){var d=document.documentElement,b=document.body;if(b)parent.postMessage({vibeSize:[Math.max(d.scrollWidth,b.scrollWidth),Math.max(d.scrollHeight,b.scrollHeight),innerWidth,innerHeight]},"*")},hid=function(){return [document.documentElement,document.body].some(function(x){return x&&/hidden|clip/.test(getComputedStyle(x).overflowY)})};addEventListener("load",function(){[0,300,1000].forEach(function(t){setTimeout(m,t)})});addEventListener("click",function(){setTimeout(function(){if(!hid())m()},300)});addEventListener("message",function(e){if(e.source===parent&&e.data==="vibeMeasure")setTimeout(m,60)});var q=function(m){parent.postMessage({vibeErr:String(m)},"*")};addEventListener("error",function(e){if(e.message)q(e.message+(e.lineno?" ("+e.lineno+"번째 줄 근처)":""))});addEventListener("unhandledrejection",function(e){q(e.reason&&e.reason.message||e.reason)});try{localStorage.length}catch(_){var d={},s={getItem:function(k){return k in d?d[k]:null},setItem:function(k,v){d[k]=String(v)},removeItem:function(k){delete d[k]},clear:function(){d={}}};try{Object.defineProperty(window,"localStorage",{value:s})}catch(_){}}})()<\/script>';
function withHelper(h){ const m=h.match(/<head[^>]*>/i)||h.match(/<html[^>]*>/i)||h.match(/<!doctype[^>]*>/i); const at=m?m.index+m[0].length:0; return h.slice(0,at)+HELPER+h.slice(at); }
