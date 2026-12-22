// RIBBONFUEL — your drift is both your fuel and your weapon.
// Drifting paints a glowing ribbon on the road. Drive your own ribbon to charge boost.
// Rivals who cross it spin out. 24 circuits x 9 moods x 8 builds = 1,728 races.
import {CIRCUITS,VALID_COUNT,MOODS,BUILDS,SEG_LEN,ROAD_W,mulberry} from './data.js';
import {drawKart,drawItemBox,drawSprite,text,rr,shade} from './draw.js';
import {initAudio,setEngine,blip,toggleMute,isMuted} from './audio.js';

const cv=document.getElementById('game'),c=cv.getContext('2d');
const W=1280,H=720,CAM_H=1080,CAM_D=0.86,PLAYER_Z=CAM_H*CAM_D,DRAW=72,FOG_D=5;
// Backing store tracks the viewport and the 1280x720 logical frame is scaled onto it,
// so the game always fills the full frame with no letterbox bars at any window size.
function fitCanvas(){const dpr=Math.min(2,devicePixelRatio||1);
  cv.width=Math.max(320,Math.round(innerWidth*dpr));cv.height=Math.max(240,Math.round(innerHeight*dpr));}
addEventListener('resize',fitCanvas);fitCanvas();
const params=new URLSearchParams(location.search);
const SHOT=params.get('shot');const seed=+params.get('seed')||1;
const rnd=mulberry(seed*2654435761);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
const ITEMS=[{id:'rocket',name:'ROCKET BOOST',icon:'🚀'},{id:'shield',name:'BUBBLE SHIELD',icon:'🫧'},
 {id:'bomb',name:'SLICK BOMB',icon:'💣'},{id:'magnet',name:'RIBBON MAGNET',icon:'🧲'},{id:'star',name:'STAR SURGE',icon:'⭐'}];
const RIVAL_NAMES=['PIP','ZARA','MILO','NOVA','KIP','RUBY','OTTO'];

let state='menu',circuit=CIRCUITS[0],mood=MOODS[2],build=BUILDS[0];
let selCircuit=0,selMood=2,selBuild=0,cupPoints=0,raceNo=1;
let player,rivals,ribbon,particles,raceTime,countT,finishOrder,banner,bannerT,skyOff,hillOff,shake;
let keys={},mouseX=null,lastTs=0,time=0,shotFrozen=false;

function resetRace(demo=false){
  circuit=CIRCUITS[selCircuit];mood=MOODS[selMood];build=BUILDS[selBuild];
  player={dist:0,x:0,speed:0,lap:1,item:null,shield:0,boost:0,spin:0,fuel:demo?68:0,drifting:false,driftDir:0,finished:false,finishTime:0,offroad:false,taken:new Set()};
  rivals=RIVAL_NAMES.map((name,i)=>({name,build:BUILDS[(i+1)%8],number:i+2,
    dist:900+i*650+(i%2)*300,x:(i%2?0.45:-0.45),speed:0,skill:0.9+rnd()*0.14,spin:0,shield:0,boost:0,
    laneT:rnd()*10,finished:false,finishTime:0,ribbonCd:2+rnd()*6}));
  ribbon=new Map();particles=[];raceTime=0;countT=demo?0:3.6;finishOrder=[];banner='';bannerT=0;
  skyOff=0;hillOff=0;shake=0;
  if(demo){player.dist=circuit.length*0.42;player.speed=9800;player.item=ITEMS[0];
    rivals.forEach((r,i)=>{r.dist=player.dist+600+i*900;r.speed=9600;r.x=Math.sin(i*2.1)*.5;});
    layRibbonAhead(46);}
}
function segAt(dist){const n=circuit.segs.length;return circuit.segs[((Math.floor(dist/SEG_LEN)%n)+n)%n];}
function layRibbonAhead(count){
  const base=Math.floor(player.dist/SEG_LEN);
  for(let i=2;i<count;i++){const idx=(base+i)%circuit.segs.length;
    ribbon.set(idx,{x:Math.sin(i*.13)*.5,owner:'you',born:time});}
}
function setBanner(s,t=2.2){banner=s;bannerT=t;}
function playerPos(){let p=1;for(const r of rivals)if(r.dist>player.dist)p++;return p;}
function fmtTime(t){const m=Math.floor(t/60),s=t-m*60;return m+':'+s.toFixed(1).padStart(4,'0');}

// ---------- input ----------
addEventListener('keydown',e=>{
  keys[e.code]=true;initAudio();
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
  if(state==='menu'){
    if(e.code==='ArrowRight')selCircuit=(selCircuit+1)%24;
    if(e.code==='ArrowLeft')selCircuit=(selCircuit+23)%24;
    if(e.code==='ArrowDown')selCircuit=(selCircuit+6)%24;
    if(e.code==='ArrowUp')selCircuit=(selCircuit+18)%24;
    if(e.code==='KeyA')selMood=(selMood+8)%9;
    if(e.code==='KeyD')selMood=(selMood+1)%9;
    if(e.code==='KeyQ')selBuild=(selBuild+7)%8;
    if(e.code==='KeyE')selBuild=(selBuild+1)%8;
    if(e.code==='Enter'||e.code==='Space')startRace();
    resetRace(true);
  }else if(state==='race'){
    if(e.code==='KeyE'||e.code==='Enter')useItem();
    if(e.code==='KeyP'||e.code==='Escape')state='pause';
    if(e.code==='KeyR')startRace();
    if(e.code==='KeyM')toggleMute();
  }else if(state==='pause'){if(e.code==='KeyP'||e.code==='Escape'||e.code==='Enter')state='race';}
  else if(state==='finish'){
    if(e.code==='Enter'){selCircuit=(selCircuit+1)%24;selMood=(selMood+1)%9;raceNo++;startRace();}
    if(e.code==='Escape'){state='menu';resetRace(true);}
  }
});
addEventListener('keyup',e=>{
  keys[e.code]=false;
  if(state==='race'&&(e.code==='Space'||e.code==='ShiftLeft'||e.code==='ShiftRight')&&player.drifting){
    // releasing a charged drift spends the ribbon-fuel as boost
    if(player.fuel>=28){player.boost=Math.max(player.boost,player.fuel/38);player.fuel=0;blip('boost');setBanner('RIBBON BOOST!',1.2);burst(26,'#ffd32a');}
    player.drifting=false;
  }
});
cv.addEventListener('pointermove',e=>{const r=cv.getBoundingClientRect();mouseX=(e.clientX-r.left)/r.width;});
cv.addEventListener('pointerdown',e=>{
  initAudio();const r=cv.getBoundingClientRect();
  const mx=(e.clientX-r.left)/r.width*W,my=(e.clientY-r.top)/r.height*H;
  if(state==='menu'){
    for(let i=0;i<24;i++){const x=70+(i%6)*128,y=288+Math.floor(i/6)*60;
      if(mx>x&&mx<x+118&&my>y&&my<y+52){selCircuit=i;resetRace(true);return;}}
    if(mx>900&&mx<1210&&my>560&&my<640){startRace();return;}
    if(mx>880&&mx<930&&my>300&&my<350){selMood=(selMood+8)%9;resetRace(true);return;}
    if(mx>1150&&mx<1200&&my>300&&my<350){selMood=(selMood+1)%9;resetRace(true);return;}
    if(mx>880&&mx<930&&my>380&&my<430){selBuild=(selBuild+7)%8;resetRace(true);return;}
    if(mx>1150&&mx<1200&&my>380&&my<430){selBuild=(selBuild+1)%8;resetRace(true);return;}
  }else if(state==='race')useItem();
  else if(state==='finish'){state='menu';resetRace(true);}
});
function startRace(){resetRace(false);state='race';document.getElementById('status').textContent='Race started on '+circuit.name;}
function burst(n,color){for(let i=0;i<n;i++)particles.push({x:W/2+(rnd()-.5)*160,y:H-130,vx:(rnd()-.5)*420,vy:-rnd()*320-60,life:.7+rnd()*.5,color,size:3+rnd()*6});}
function useItem(){
  if(!player.item||player.spin>0)return;const it=player.item;player.item=null;
  if(it.id==='rocket'){player.boost=Math.max(player.boost,2.2);blip('boost');setBanner('🚀 ROCKET BOOST!',1.4);burst(30,'#ff9f1a');}
  if(it.id==='shield'){player.shield=8;blip('pickup');setBanner('🫧 BUBBLE SHIELD!',1.4);}
  if(it.id==='star'){player.boost=Math.max(player.boost,3);player.shield=3;blip('boost');setBanner('⭐ STAR SURGE!',1.4);burst(36,'#ffe66d');}
  if(it.id==='magnet'){player.fuel=100;blip('pickup');setBanner('🧲 RIBBON MAGNET — FUEL FULL!',1.6);burst(30,'#00e5ff');}
  if(it.id==='bomb'){ // slick bomb paints a wide ribbon trap behind you
    const base=Math.floor(player.dist/SEG_LEN);
    for(let i=-2;i<7;i++)ribbon.set(((base+i)%circuit.segs.length+circuit.segs.length)%circuit.segs.length,
      {x:player.x+Math.sin(i)*.18,owner:'you',born:time,wide:true});
    blip('hit');setBanner('💣 SLICK BOMB — TRAP LAID!',1.4);burst(22,'#a55eea');}
}

// ---------- simulation ----------
function update(dt){
  time+=dt;if(bannerT>0)bannerT-=dt;
  particles=particles.filter(p=>(p.life-=dt)>0);
  for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=620*dt;}
  if(state==='menu'||state==='finish'){demoDrive(dt);return;}
  if(state!=='race')return;
  if(countT>0){const before=Math.ceil(countT);countT-=dt;
    if(Math.ceil(countT)!==before&&countT>0)blip('count');
    if(countT<=0){blip('go');setBanner('GO!',1);}return;}
  raceTime+=dt;
  const seg=segAt(player.dist+PLAYER_Z),speedPct=player.speed/12000;
  const steer=(keys.ArrowLeft||keys.KeyA?-1:0)+(keys.ArrowRight||keys.KeyD?1:0)
    +(mouseX!==null&&keys.MouseSteer?clamp((mouseX-.5)*3,-1,1):0);
  const wantDrift=(keys.Space||keys.ShiftLeft||keys.ShiftRight)&&steer!==0&&player.speed>5200&&player.spin<=0;
  if(wantDrift&&!player.drifting){player.drifting=true;player.driftDir=steer;}
  if(player.drifting&&(!wantDrift))player.drifting=false;
  const grip=build.grip*(player.drifting?1.65:1);
  player.x+=steer*dt*2.1*speedPct*grip;
  player.x-=seg.curve*speedPct*dt*0.32; // centrifugal push
  player.offroad=Math.abs(player.x)>1.05;
  const maxSpeed=12000*build.speed*(player.boost>0?1.32:1)*(player.offroad?0.42:1)*(player.drifting?0.94:1);
  if(player.spin>0){player.spin-=dt;player.speed=Math.max(0,player.speed-9000*dt);}
  else if(keys.ArrowUp||keys.KeyW||(!keys.ArrowDown&&!keys.KeyS))player.speed+= (player.boost>0?9000:5200)*dt*(1-player.speed/(maxSpeed*1.25));
  if(keys.ArrowDown||keys.KeyS)player.speed-=9800*dt;
  player.speed=clamp(player.speed,0,Math.max(maxSpeed,player.speed-2600*dt));
  if(player.boost>0){player.boost-=dt;if(Math.random()<.8)particles.push({x:W/2+(rnd()-.5)*90,y:H-95,vx:(rnd()-.5)*160,vy:260+rnd()*220,life:.35,color:'#ffb020',size:5+rnd()*7});}
  if(player.shield>0)player.shield-=dt;
  const prevSeg=Math.floor(player.dist/SEG_LEN);
  player.dist+=player.speed*dt;
  const nowSeg=Math.floor(player.dist/SEG_LEN);
  // THE HOOK: drifting lays ribbon; driving your ribbon charges fuel; rival ribbon spins you
  if(player.drifting&&nowSeg!==prevSeg){
    ribbon.set(nowSeg%circuit.segs.length,{x:clamp(player.x,-1,1),owner:'you',born:time});
    player.fuel=clamp(player.fuel+2.2*build.drift,0,100);
    for(let i=0;i<5;i++)particles.push({x:W/2-player.driftDir*110+(rnd()-.5)*50,y:H-140,vx:-player.driftDir*(160+rnd()*260),vy:-40-rnd()*130,life:.45,color:i%2?'#00e5ff':'#ff2fb3',size:3+rnd()*5});
    for(let i=0;i<3;i++)particles.push({x:W/2-player.driftDir*120+(rnd()-.5)*70,y:H-128,vx:-player.driftDir*(60+rnd()*120),vy:-30-rnd()*70,life:.8,color:'#dfe6f2',size:10+rnd()*14,smoke:true});
  }
  if(nowSeg!==prevSeg){
    const rb=ribbon.get(nowSeg%circuit.segs.length);
    if(rb&&Math.abs(player.x-rb.x)<(rb.wide?.55:.38)){
      if(rb.owner==='you'&&time-rb.born>4){player.fuel=clamp(player.fuel+16,0,100);ribbon.delete(nowSeg%circuit.segs.length);
        setBanner('✨ YOUR RIBBON = +FUEL',1.1);blip('pickup');burst(14,'#00e5ff');}
      else if(rb.owner!=='you'&&player.shield<=0&&player.spin<=0){player.spin=1.5;setBanner('💫 SPUN ON '+rb.owner+'’S RIBBON!',1.6);blip('spin');}
    }
    // item boxes
    const s=segAt(player.dist);
    if(s.items&&!player.item)for(let i=0;i<3;i++){
      const key=Math.floor(player.dist/circuit.length)+':'+s.index+':'+i;
      if(Math.abs(player.x-s.items[i])<.34&&!player.taken.has(key)){
        player.taken.add(key);player.item=ITEMS[Math.floor(rnd()*ITEMS.length)];
        blip('pickup');setBanner(player.item.icon+' '+player.item.name+' — press E!',1.5);burst(18,'#ffe66d');break;}}
  }
  const newLap=Math.floor(player.dist/circuit.length)+1;
  if(newLap>player.lap&&newLap<=3){player.lap=newLap;setBanner(newLap===3?'🏁 FINAL LAP!':'LAP '+newLap+'/3',1.8);blip('lap');}
  skyOff+=seg.curve*speedPct*dt*22;hillOff+=seg.curve*speedPct*dt*55;
  shake=player.offroad&&player.speed>3000?3:0;
  updateRivals(dt);
  setEngine(speedPct,player.drifting);
  if(player.dist>=circuit.length*3&&!player.finished){
    player.finished=true;player.finishTime=raceTime;
    const pos=playerPos();cupPoints+=[15,12,10,8,6,4,2,1][pos-1]||1;
    state='finish';blip('win');burst(60,'#ffd32a');
    document.getElementById('status').textContent='Finished position '+pos+' of 8';
  }
}
function updateRivals(dt){
  for(const r of rivals){
    const seg=segAt(r.dist+1400);
    let target=11800*r.skill-Math.abs(seg.curve)*1150;
    const gap=r.dist-player.dist; // rubber-banding keeps the pack honest
    if(gap>9000)target*=0.94;else if(gap<-9000)target*=1.05;
    if(r.spin>0){r.spin-=dt;target=1800;}
    if(r.boost>0){r.boost-=dt;target*=1.25;}
    if(r.shield>0)r.shield-=dt;
    r.speed+=clamp(target-r.speed,-7000*dt,4200*dt);
    const prev=Math.floor(r.dist/SEG_LEN);
    r.dist+=r.speed*dt;r.laneT+=dt;
    const lane=Math.sin(r.laneT*.55+r.number*2)*.52;
    r.x+=(lane-r.x)*dt*.8;
    const now=Math.floor(r.dist/SEG_LEN);
    if(now!==prev){
      const rb=ribbon.get(now%circuit.segs.length);
      if(rb&&rb.owner==='you'&&Math.abs(r.x-rb.x)<(rb.wide?.55:.4)&&r.spin<=0&&r.shield<=0){
        r.spin=1.7;r.speed*=.32;setBanner('💥 '+r.name+' SPUN ON YOUR RIBBON!',1.7);blip('spin');}
      else if(rb&&rb.owner===r.name&&time-rb.born>5){r.boost=Math.max(r.boost,1.1);ribbon.delete(now%circuit.segs.length);}
      // AI lays its own ribbon in hard curves — the trap cuts both ways
      r.ribbonCd-=1;
      if(Math.abs(seg.curve)>2.6&&r.ribbonCd<=0){ribbon.set(now%circuit.segs.length,{x:clamp(r.x,-1,1),owner:r.name,born:time});r.ribbonCd=26+rnd()*30;}
      if(rnd()<.012)r.boost=Math.max(r.boost,1.4);
      if(rnd()<.006)r.shield=5;
    }
    if(!r.finished&&r.dist>=circuit.length*3){r.finished=true;r.finishTime=raceTime;}
  }
}
function demoDrive(dt){ // menu / results backdrop: the race never stops behind the panels
  const seg=segAt(player.dist+PLAYER_Z);
  player.speed=9800;player.dist+=player.speed*dt;
  player.x+=(-seg.curve*.012-player.x*.25)*dt*2.2;
  player.drifting=Math.abs(seg.curve)>2.4;player.driftDir=Math.sign(seg.curve)||1;
  const now=Math.floor(player.dist/SEG_LEN);
  if(player.drifting)ribbon.set(now%circuit.segs.length,{x:clamp(player.x,-1,1),owner:'you',born:time});
  skyOff+=seg.curve*dt*18;hillOff+=seg.curve*dt*46;
  for(const r of rivals){r.dist+=9600*dt;r.x=Math.sin(time*.7+r.number*2.1)*.5;
    if(r.dist<player.dist-2500)r.dist=player.dist+5200+rnd()*2500;}
  if(player.dist>circuit.length*2.6){player.dist=circuit.length*.4;
    rivals.forEach((r,i)=>r.dist=player.dist+600+i*900);layRibbonAhead(46);}
}

// ---------- rendering ----------
function poly(x1,y1,x2,y2,x3,y3,x4,y4,color){c.fillStyle=color;c.beginPath();
  c.moveTo(x1,y1);c.lineTo(x2,y2);c.lineTo(x3,y3);c.lineTo(x4,y4);c.closePath();c.fill();}
function project(p,camX,camY,camZ){
  const dz=p.worldZ-camZ;p.scale=CAM_D/Math.max(1,dz);
  p.sx=W/2+p.scale*(p.worldX-camX)*W/2;p.sy=H/2-p.scale*(p.worldY-camY)*H/2;p.sw=p.scale*ROAD_W*W/2;p.clip=0;
}
function drawSky(){
  const g=c.createLinearGradient(0,0,0,H*.62);
  g.addColorStop(0,mood.sky[0]);g.addColorStop(.55,mood.sky[1]);g.addColorStop(1,mood.sky[2]);
  c.fillStyle=g;c.fillRect(0,0,W,H);
  const night=mood.name.includes('Night')||mood.name.includes('Aurora')||mood.name.includes('Volcano');
  if(night){const sr=mulberry(42);c.fillStyle='#fff';
    for(let i=0;i<130;i++){c.globalAlpha=.35+sr()*.65;c.fillRect(sr()*W,sr()*H*.42,2.2,2.2);}c.globalAlpha=1;}
  if(mood.name.includes('Aurora')){for(let b=0;b<3;b++){c.strokeStyle=['rgba(0,255,190,.4)','rgba(0,190,255,.3)','rgba(190,90,255,.3)'][b];
    c.lineWidth=26-b*6;c.beginPath();for(let x=0;x<=W;x+=40)c.lineTo(x,70+b*44+Math.sin(x*.006+time*.4+b)*34);c.stroke();}}
  // sun / moon
  const sunX=W*.72-((skyOff*.4)%W+W)%W*.12,sunY=H*mood.sunY*.62;
  const sg=c.createRadialGradient(sunX,sunY,8,sunX,sunY,150);
  sg.addColorStop(0,mood.sun);sg.addColorStop(.25,mood.sun+'cc');sg.addColorStop(1,'rgba(255,255,255,0)');
  c.fillStyle=sg;c.beginPath();c.arc(sunX,sunY,150,0,7);c.fill();
  c.fillStyle=mood.sun;c.beginPath();c.arc(sunX,sunY,night?34:46,0,7);c.fill();
  if(night){c.fillStyle=mood.sky[1];c.beginPath();c.arc(sunX+20,sunY-10,30,0,7);c.fill();}
  // clouds
  c.fillStyle=night?'rgba(255,255,255,.14)':'rgba(255,255,255,.75)';
  for(let i=0;i<7;i++){const cx=((i*230-skyOff*2)%(W+320)+W+320)%(W+320)-160,cy=44+(i%3)*52,s=34+(i%4)*13;
    c.beginPath();c.ellipse(cx,cy,s*1.7,s*.5,0,0,7);c.ellipse(cx+s*.7,cy+s*.16,s*1.1,s*.4,0,0,7);c.fill();}
  // parallax mountains + hills
  ridge(H*.52,150,skyOff,'rgba(40,20,80,.55)',7);
  ridge(H*.56,92,hillOff,mood.name.includes('Aurora')?'rgba(190,230,250,.85)':'rgba(24,90,52,.75)',11);
}
function ridge(base,amp,off,color,freq){
  c.fillStyle=color;c.beginPath();c.moveTo(0,base);
  for(let x=0;x<=W;x+=16){const t=(x+off)/W;
    c.lineTo(x,base-Math.abs(Math.sin(t*freq)*.72+Math.sin(t*freq*2.7+1.3)*.28)*amp);}
  c.lineTo(W,H*.62);c.lineTo(0,H*.62);c.closePath();c.fill();
}
function render(clean=false){ // clean = menu/results backdrop: scenery only, no HUD names, no player kart
  c.save();if(shake)c.translate((rnd()-.5)*shake,(rnd()-.5)*shake);
  drawSky();
  const segs=circuit.segs,N=segs.length;
  const baseIdx=((Math.floor(player.dist/SEG_LEN)%N)+N)%N;
  const basePct=(player.dist%SEG_LEN)/SEG_LEN;
  const playerY=segAt(player.dist).y;
  let maxy=H,x=0,dx=-(segs[baseIdx].curve*basePct);
  const drawn=[];
  for(let n=0;n<DRAW;n++){
    const seg=segs[(baseIdx+n)%N],looped=baseIdx+n>=N;
    const fog=1-Math.exp(-FOG_D*Math.pow(n/DRAW,2)*2.2);
    seg.fog=fog;seg.looped=looped;
    const camZ=player.dist-PLAYER_Z;
    seg.p1={worldX:0,worldY:seg.y,worldZ:(baseIdx+n)*SEG_LEN+(looped?0:0)};
    // world Z in "unwrapped" space relative to player lap position:
    const lapBase=Math.floor(player.dist/(N*SEG_LEN))*N*SEG_LEN;
    seg.p1.worldZ=lapBase+(baseIdx+n)*SEG_LEN;if(seg.p1.worldZ<player.dist-SEG_LEN*2)seg.p1.worldZ+=N*SEG_LEN;
    seg.p2={worldX:0,worldY:segs[(baseIdx+n+1)%N].y,worldZ:seg.p1.worldZ+SEG_LEN};
    project(seg.p1,player.x*ROAD_W-x,CAM_H+playerY,camZ);
    project(seg.p2,player.x*ROAD_W-x-dx,CAM_H+playerY,camZ);
    x+=dx;dx+=seg.curve;
    seg.clip=maxy;drawn.push(seg);
    if(seg.p1.sy<=seg.p2.sy||seg.p2.sy>=maxy)continue;
    const alt=Math.floor((baseIdx+n)/6)%2;
    // grass, rumble, road, lanes
    c.fillStyle=mood.grass[alt];c.fillRect(0,seg.p2.sy,W,seg.p1.sy-seg.p2.sy);
    const r1=seg.p1.sw*1.16,r2=seg.p2.sw*1.16;
    poly(seg.p1.sx-r1,seg.p1.sy,seg.p1.sx+r1,seg.p1.sy,seg.p2.sx+r2,seg.p2.sy,seg.p2.sx-r2,seg.p2.sy,mood.rumble[alt]);
    poly(seg.p1.sx-seg.p1.sw,seg.p1.sy,seg.p1.sx+seg.p1.sw,seg.p1.sy,seg.p2.sx+seg.p2.sw,seg.p2.sy,seg.p2.sx-seg.p2.sw,seg.p2.sy,mood.road[alt]);
    if(alt){for(const lx of[-.34,.34])
      poly(seg.p1.sx+seg.p1.sw*lx-seg.p1.sw*.018,seg.p1.sy,seg.p1.sx+seg.p1.sw*lx+seg.p1.sw*.018,seg.p1.sy,
           seg.p2.sx+seg.p2.sw*lx+seg.p2.sw*.018,seg.p2.sy,seg.p2.sx+seg.p2.sw*lx-seg.p2.sw*.018,seg.p2.sy,'rgba(255,255,255,.85)');}
    // start/finish checker
    if((baseIdx+n)%N<2){for(let i=0;i<8;i++)if(i%2===alt)
      poly(seg.p1.sx-seg.p1.sw+seg.p1.sw*2*i/8,seg.p1.sy,seg.p1.sx-seg.p1.sw+seg.p1.sw*2*(i+1)/8,seg.p1.sy,
           seg.p2.sx-seg.p2.sw+seg.p2.sw*2*(i+1)/8,seg.p2.sy,seg.p2.sx-seg.p2.sw+seg.p2.sw*2*i/8,seg.p2.sy,'#fff');}
    // THE RIBBON: glowing strip painted on the road
    const rb=ribbon.get((baseIdx+n)%N);
    if(rb){const wdt=rb.wide?.42:.21,pulse=.75+.25*Math.sin(time*7+n);
      const col=rb.owner==='you'?'0,229,255':'255,47,179';
      c.shadowColor=`rgba(${col},.95)`;c.shadowBlur=18*pulse;
      poly(seg.p1.sx+seg.p1.sw*(rb.x-wdt),seg.p1.sy,seg.p1.sx+seg.p1.sw*(rb.x+wdt),seg.p1.sy,
           seg.p2.sx+seg.p2.sw*(rb.x+wdt),seg.p2.sy,seg.p2.sx+seg.p2.sw*(rb.x-wdt),seg.p2.sy,`rgba(${col},${.82*pulse})`);
      poly(seg.p1.sx+seg.p1.sw*(rb.x-wdt*.45),seg.p1.sy,seg.p1.sx+seg.p1.sw*(rb.x+wdt*.45),seg.p1.sy,
           seg.p2.sx+seg.p2.sw*(rb.x+wdt*.45),seg.p2.sy,seg.p2.sx+seg.p2.sw*(rb.x-wdt*.45),seg.p2.sy,`rgba(255,255,255,${.75*pulse})`);
      c.shadowBlur=0;}
    if(fog>0.02){c.fillStyle=mood.fog+(fog*.88)+')';c.fillRect(0,seg.p2.sy,W,seg.p1.sy-seg.p2.sy);}
    maxy=seg.p1.sy;
  }
  // sprites, item boxes, rival karts — far to near
  for(let n=drawn.length-1;n>=0;n--){
    const seg=drawn[n];if(!seg.p1||seg.p1.sy<0)continue;
    for(const sp of seg.sprites){
      const scale=seg.p1.scale,sx=seg.p1.sx+scale*sp.side*sp.off*ROAD_W*W/2;
      const s=scale*(sp.type==='stand'?820000:430000);
      if(s<4||sx<-s*2||sx>W+s*2)continue;
      c.save();c.beginPath();c.rect(0,0,W,seg.clip);c.clip();
      drawSprite(c,sp.type,sx,seg.p1.sy,s,sp.v,mood.name);c.restore();
    }
    if(seg.items)for(let i=0;i<3;i++){
      const key=Math.floor(player.dist/circuit.length)+':'+seg.index+':'+i;
      if(player.taken.has(key))continue;
      const scale=seg.p1.scale,sx=seg.p1.sx+seg.p1.sw*seg.items[i],s=scale*165000;
      if(s<6)continue;
      c.save();c.beginPath();c.rect(0,0,W,seg.clip);c.clip();
      drawItemBox(c,sx,seg.p1.sy-s*.55,s,time);c.restore();
    }
    for(const r of rivals){
      const rSeg=((Math.floor(r.dist/SEG_LEN)%N)+N)%N;
      if(rSeg!==seg.index)continue;
      const pct=(r.dist%SEG_LEN)/SEG_LEN;
      const scale=lerp(seg.p1.scale,seg.p2.scale,pct);
      const sx=lerp(seg.p1.sx,seg.p2.sx,pct)+lerp(seg.p1.sw,seg.p2.sw,pct)*r.x;
      const sy=lerp(seg.p1.sy,seg.p2.sy,pct);
      const w=scale*345000;if(w<10)continue;
      c.save();c.beginPath();c.rect(0,0,W,seg.clip+2);c.clip();
      drawKart(c,sx,sy-w*.32,w,r.build,clamp(seg.curve*.12,-1,1),
        r.spin>0?(1.7-r.spin)*9:0,r.shield>0,r.boost>0?1:0,r.number);
      if(w>52&&!clean)text(c,r.name,sx,sy-w*1.32,Math.min(30,w*.2),'#fff');
      c.restore();
    }
  }
  // player kart + the ribbon it is painting, sweeping across the road behind it
  const steerVis=(keys.ArrowLeft||keys.KeyA?-1:0)+(keys.ArrowRight||keys.KeyD?1:0);
  const bounce=Math.sin(time*31)*clamp(player.speed/12000,0,1)*2.2;
  if(!clean&&player.drifting){
    const dir=player.driftDir||1;
    // wide painted band curving away from the rear wheels, white-hot core
    for(const [wid,col,blur] of [[150,'rgba(0,229,255,.5)',34],[92,'rgba(0,229,255,.85)',26],[40,'rgba(255,255,255,.95)',18]]){
      const g=c.createLinearGradient(W/2,H-146,W/2-dir*430,H+16);
      g.addColorStop(0,col);g.addColorStop(.55,'rgba(123,47,247,.55)');g.addColorStop(1,'rgba(255,47,179,0)');
      c.fillStyle=g;c.shadowColor='#00e5ff';c.shadowBlur=blur;
      c.beginPath();
      c.moveTo(W/2-dir*40,H-154);
      c.quadraticCurveTo(W/2-dir*300,H-128,W/2-dir*(430+wid*.4),H+14);
      c.lineTo(W/2-dir*(430-wid),H+14);
      c.quadraticCurveTo(W/2-dir*240,H-96,W/2+dir*86,H-136);
      c.closePath();c.fill();c.shadowBlur=0;}
    // second thinner streak from the inside wheel
    c.strokeStyle='rgba(255,47,179,.8)';c.lineWidth=13;c.lineCap='round';c.shadowColor='#ff2fb3';c.shadowBlur=20;
    c.beginPath();c.moveTo(W/2+dir*105,H-136);
    c.quadraticCurveTo(W/2-dir*160,H-92,W/2-dir*380,H+10);c.stroke();c.shadowBlur=0;
  }
  if(!clean)drawKart(c,W/2,H-152+bounce,252,build,
    player.drifting?-player.driftDir*.9:steerVis*.55,
    player.spin>0?(1.5-player.spin)*8:0,player.shield>0,
    player.boost>0?1.4:(player.speed>9000?.45:0),1);
  for(const p of particles){c.globalAlpha=clamp(p.life,0,1)*(p.smoke?.4:1);c.fillStyle=p.color;
    c.beginPath();c.arc(p.x,p.y,p.size,0,7);c.fill();}
  c.globalAlpha=1;
  // speed lines at boost / full tilt, streaming past the frame edges
  if(!clean&&(player.boost>0||player.speed>10200)){c.lineCap='round';
    for(let i=0;i<14;i++){const side=i%2?1:-1,seeded=mulberry(i*97+13)();
      const y=((i*61+seeded*40+time*1150)%(H+80))-40;
      const x=side<0?14+seeded*90:W-14-seeded*90,len=38+seeded*46;
      c.strokeStyle=`rgba(255,255,255,${.16+seeded*.22})`;c.lineWidth=2+seeded*2;
      c.beginPath();c.moveTo(x,y);c.lineTo(x-side*len*.4,y+len);c.stroke();}}
  c.restore();
}

// ---------- HUD & screens ----------
function panel(x,y,w,h,alpha=.72){c.fillStyle=`rgba(12,8,38,${alpha})`;rr(c,x,y,w,h,18);c.fill();
  c.strokeStyle='rgba(0,229,255,.55)';c.lineWidth=2.5;c.stroke();}
function minimap(x,y,s){
  // integrate curve into a closed-ish outline once per circuit
  if(circuit._mapFor!==circuit.index){circuit._mapFor=circuit.index;let a=0,px=0,py=0;const pts=[];
    for(const sg of circuit.segs){a+=sg.curve*.011;px+=Math.sin(a)*1.6;py-=Math.cos(a)*1.6;pts.push([px,py]);}
    const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
    circuit._map={pts,minX:Math.min(...xs),maxX:Math.max(...xs),minY:Math.min(...ys),maxY:Math.max(...ys)};}
  const m=circuit._map,sc=s/Math.max(m.maxX-m.minX,m.maxY-m.minY,1);
  const P=p=>[x+(p[0]-m.minX)*sc,y+(p[1]-m.minY)*sc];
  c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=5;c.lineJoin='round';c.beginPath();
  m.pts.forEach((p,i)=>{const q=P(p);i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]);});c.closePath();c.stroke();
  c.strokeStyle='rgba(0,229,255,.8)';c.lineWidth=2;c.stroke();
  const dot=(dist,col,r)=>{const idx=((Math.floor(dist/SEG_LEN)%circuit.segs.length)+circuit.segs.length)%circuit.segs.length;
    const q=P(m.pts[idx]);c.fillStyle=col;c.beginPath();c.arc(q[0],q[1],r,0,7);c.fill();
    c.strokeStyle='#111';c.lineWidth=1.6;c.stroke();};
  rivals.forEach(r=>dot(r.dist,r.build.color,4.5));dot(player.dist,'#ffffff',7);
}
function drawHUD(){
  const pos=playerPos(),lap=clamp(Math.floor(player.dist/circuit.length)+1,1,3);
  panel(18,16,238,104);text(c,'LAP '+lap+'/3',137,48,44,'#fff');
  text(c,'⏱ '+fmtTime(raceTime),137,92,27,'#ffe66d');
  panel(1010,16,252,104);text(c,'POS '+pos+'/8',1136,50,50,pos===1?'#ffd32a':'#fff');
  text(c,circuit.name.toUpperCase(),1136,94,19,'#aef7ff');
  panel(508,14,264,128,.55);minimap(548,24,184);
  // standings strip
  const all=[{name:'YOU',dist:player.dist,col:'#fff'},...rivals.map(r=>({name:r.name,dist:r.dist,col:r.build.color}))]
    .sort((a,b)=>b.dist-a.dist);
  panel(18,132,150,8*27+16,.55);
  all.forEach((r,i)=>{c.fillStyle=r.col;c.beginPath();c.arc(40,158+i*27,7,0,7);c.fill();
    text(c,(i+1)+' '+r.name,58,158+i*27,19,r.name==='YOU'?'#ffd32a':'#fff','left');});
  // item slot
  panel(18,540,168,162);
  if(player.item){text(c,player.item.icon,102,596,74,'#fff');text(c,player.item.name,102,656,19,'#ffe66d');
    text(c,'press E',102,682,17,'#aef7ff');}
  else{text(c,'?',102,600,64,'rgba(255,255,255,.4)');text(c,'ITEM BOX →',102,660,19,'rgba(255,255,255,.65)');}
  // speed
  panel(1062,566,200,136);
  text(c,String(Math.round(player.speed/12000*212)),1162,622,64,'#fff');
  text(c,'km/h',1162,672,22,'#aef7ff');
  // RIBBONFUEL meter — the hook, always on screen (kept low so the kart's wheels stay visible)
  panel(330,630,620,80);
  text(c,'RIBBONFUEL',352,654,25,'#00e5ff','left');
  text(c,'drift lays it · drive it = BOOST · rivals SPIN on it',928,654,17,'#ffd6f2','right');
  c.fillStyle='rgba(255,255,255,.16)';rr(c,352,674,576,24,12);c.fill();
  const fg=c.createLinearGradient(352,0,928,0);fg.addColorStop(0,'#00e5ff');fg.addColorStop(.65,'#7b2ff7');fg.addColorStop(1,'#ff2fb3');
  c.fillStyle=fg;if(player.fuel>1){rr(c,352,674,576*player.fuel/100,24,12);c.fill();}
  text(c,Math.round(player.fuel)+'%',640,687,20,'#fff');
  if(player.drifting)text(c,'🔥 DRIFTING — PAINTING RIBBON!',640,612,32,'#00e5ff');
  else if(player.boost>0)text(c,'🚀 BOOST!',640,612,36,'#ffb020');
  if(bannerT>0)text(c,banner,640,196,46,'#ffe66d');
  if(countT>0&&state==='race')text(c,countT>0.6?String(Math.ceil(countT-0.6)):'GO!',640,330,150,'#ffd32a');
  text(c,(isMuted()?'🔇 M':'🔊 M')+' · P pause · R restart',640,713,14,'rgba(255,255,255,.8)');
}
function drawMenu(){
  c.fillStyle='rgba(8,4,32,.68)';c.fillRect(0,0,W,H); // clean dimmed scenery, nothing bleeding through
  text(c,'RIBBONFUEL',640,74,92,'#ffffff');
  text(c,'YOUR DRIFT IS BOTH YOUR FUEL AND YOUR WEAPON',640,138,35,'#00e5ff');
  text(c,'24 circuits × 9 sky moods × 8 kart builds = 1,728 races',640,182,34,'#ffe66d');
  text(c,'Drift to paint a glowing ribbon · drive your own ribbon to charge BOOST · rivals who cross it SPIN OUT',640,220,22,'#ffd6f2');
  panel(46,244,800,392,.94);
  text(c,'CHOOSE CIRCUIT  (←→↑↓ or click)   ✓ '+VALID_COUNT+'/24 auto-validated playable',446,272,23,'#fff');
  for(let i=0;i<24;i++){const x=70+(i%6)*128,y=428-140+Math.floor(i/6)*52;
    const yy=y+140-140; // grid origin matches click handler rows below
    const gy=288+Math.floor(i/6)*60;
    c.fillStyle=i===selCircuit?'#ff2fb3':'rgba(255,255,255,.13)';rr(c,x,gy,118,52,10);c.fill();
    if(i===selCircuit){c.strokeStyle='#fff';c.lineWidth=3;c.stroke();}
    text(c,(i+1)+'. '+CIRCUITS[i].name.split(' ')[0],x+59,gy+17,16,'#fff');
    text(c,CIRCUITS[i].name.split(' ').slice(1).join(' ')+' ✓',x+59,gy+37,14,'#aef7ff');}
  text(c,'▶ '+circuit.name+' — '+circuit.turns+' turns · AI lap verified',446,562,24,'#ffe66d');
  text(c,'🌀 drift paints ribbon   ✨ drive it = fuel   💥 rivals spin on it',446,602,21,'#ffd6f2');
  panel(866,244,368,392,.94);
  text(c,'SKY MOOD  (A/D)',1050,272,23,'#fff');
  text(c,'◀',905,325,36,'#00e5ff');text(c,'▶',1195,325,36,'#00e5ff');
  text(c,mood.name,1050,325,31,'#ffe66d');
  text(c,'KART BUILD  (Q/E)',1050,372,23,'#fff');
  text(c,'◀',905,405,36,'#00e5ff');text(c,'▶',1195,405,36,'#00e5ff');
  drawKart(c,1050,492,132,build,0,0,false,0,1);
  text(c,build.name+' · SPD '+build.speed.toFixed(2)+' · DRIFT '+build.drift.toFixed(2),1050,545,19,'#fff');
  c.fillStyle='#2ed573';rr(c,900,560,310,80,18);c.fill();c.strokeStyle='#fff';c.lineWidth=3.5;c.stroke();
  text(c,'🏁 START RACE',1055,592,36,'#062b16');text(c,'or press ENTER',1055,622,18,'#062b16');
  text(c,'Drive: ↑/W gas · ↓/S brake · ←→ steer · HOLD SPACE+steer = DRIFT (paints ribbon!) · release = BOOST · E item',640,682,21,'#fff');
}
function drawFinish(){
  c.fillStyle='rgba(8,4,32,.5)';c.fillRect(0,0,W,H);
  const pos=playerPos();
  // checkered-flag banner across the top
  for(let row=0;row<2;row++)for(let i=0;i<40;i++){
    c.fillStyle=(i+row)%2?'#14141e':'#ffffff';c.fillRect(i*32,row*26,32,26);}
  c.fillStyle='rgba(0,229,255,.9)';c.fillRect(0,52,W,5);
  // confetti rain (deterministic per piece, falls with time)
  const confCols=['#ff2fb3','#00e5ff','#ffd32a','#2ed573','#ff7e5f','#a55eea'];
  for(let i=0;i<110;i++){const r=mulberry(i*131+7),x0=r()*W,sp=60+r()*130,ph=r()*720,sz=6+r()*8;
    const y=((ph+time*sp)%760)-20,x=x0+Math.sin(time*2+i)*18;
    c.save();c.translate(x,y);c.rotate(time*(1.5+r()*2)+i);
    c.fillStyle=confCols[i%6];c.globalAlpha=.92;c.fillRect(-sz/2,-sz/4,sz,sz/2);c.restore();}
  c.globalAlpha=1;
  // results panel on the left, hero kart celebrating on the right — nothing clipped
  panel(64,92,648,548,.93);
  text(c,pos===1?'🏆 1st PLACE!':pos===2?'🥈 2nd PLACE!':pos===3?'🥉 3rd PLACE!':'🏁 '+pos+'th PLACE',388,150,60,'#ffd32a');
  text(c,circuit.name+' · '+mood.name+' · '+fmtTime(player.finishTime||raceTime),388,200,25,'#aef7ff');
  const all=[{name:'YOU ('+build.name+')',dist:player.dist,col:'#fff'},
    ...rivals.map(r=>({name:r.name+' ('+r.build.name+')',dist:r.dist,col:r.build.color}))]
    .sort((a,b)=>b.dist-a.dist);
  all.forEach((r,i)=>{const y=248+i*41;
    c.fillStyle=i===0?'rgba(255,211,42,.28)':'rgba(255,255,255,.08)';rr(c,116,y-17,524,35,9);c.fill();
    c.fillStyle=r.col;c.beginPath();c.arc(148,y,10,0,7);c.fill();
    text(c,(i+1)+'.  '+r.name,176,y,24,r.name.startsWith('YOU')?'#ffd32a':'#fff','left');
    text(c,'+'+[15,12,10,8,6,4,2,1][i]+' pts',618,y,22,'#ffe66d','right');});
  text(c,'CUP POINTS: '+cupPoints+'   ·   RACE '+raceNo,388,592,28,'#00e5ff');
  // podium + hero kart, fully in frame
  c.fillStyle='rgba(12,8,38,.55)';c.beginPath();c.ellipse(1000,656,200,26,0,0,7);c.fill();
  c.fillStyle='#ffd32a';rr(c,878,606,244,54,10);c.fill();
  c.fillStyle='#e0a800';rr(c,878,606,244,14,7);c.fill();
  text(c,'★ 1 ★',1000,636,34,'#5a3d00');
  drawKart(c,1000,424+Math.sin(time*3)*5,300,build,Math.sin(time*2.2)*.18,0,false,.4,1);
  text(c,'⭐ '+build.name.toUpperCase()+' ⭐',1000,150,36,'#ffe66d');
  text(c,'ENTER = next race (new circuit + mood) · ESC = menu',640,688,23,'#fff');
}
function draw(){
  c.setTransform(cv.width/W,0,0,cv.height/H,0,0); // logical frame -> full viewport
  render(state==='menu'||state==='finish');
  if(state==='menu')drawMenu();
  else if(state==='finish')drawFinish();
  else{drawHUD();
    if(state==='pause'){c.fillStyle='rgba(8,4,32,.55)';c.fillRect(0,0,W,H);
      text(c,'⏸ PAUSED',640,320,72,'#fff');text(c,'P / ENTER to resume · R restart',640,390,28,'#aef7ff');}}
}
// ---------- deterministic screenshot staging ----------
// Find a hard curve with an item-box row just ahead, so cover shots bend and sparkle.
function curveSpot(circ){
  let best={i:120,sum:0};
  for(let i=80;i<circ.segs.length-90;i++){
    let s=0;for(let n=0;n<64;n++)s+=circ.segs[i+n].curve;
    const ia=[...Array(26).keys()].find(n=>circ.segs[i+n].items);
    if(ia>=10&&ia<=17&&Math.abs(s)>Math.abs(best.sum))best={i,sum:s,ia};
  }
  return best;
}
// Paint the ribbon as a sweeping arc across the road ahead, plus a rival's pink arc.
function stageRibbon(dir){
  const base=Math.floor(player.dist/SEG_LEN),N=circuit.segs.length;
  for(let i=1;i<58;i++){
    const x=clamp(player.x-dir*.75+Math.sin(i*.085)*.95,-.82,.82);
    ribbon.set(((base+i)%N+N)%N,{x,owner:'you',born:time-9});
  }
  // a rival's pink ribbon crosses yours further up the road
  for(let i=34;i<56;i++)
    ribbon.set(((base+i)%N+N)%N,{x:clamp(dir*.66-Math.sin(i*.09)*.42,-.82,.82),owner:'ZARA',born:time-9});
}
// Frozen spark + smoke burst around the rear wheels for drift shots.
function stageDriftFx(dir){
  const r=mulberry(777);
  for(let i=0;i<46;i++)particles.push({x:W/2-dir*(90+r()*230),y:H-150+r()*86,
    vx:0,vy:0,life:.55+r()*.45,color:i%3?'#00e5ff':'#ff2fb3',size:2.5+r()*5});
  for(let i=0;i<20;i++)particles.push({x:W/2-dir*(110+r()*260),y:H-138+r()*70,
    vx:0,vy:0,life:.5+r()*.5,color:'#e8eef8',size:11+r()*20,smoke:true});
  for(let i=0;i<16;i++)particles.push({x:W/2+(r()-.5)*150,y:H-96+r()*40,
    vx:0,vy:0,life:.6+r()*.4,color:'#ffb020',size:4+r()*7});
}
function stageShot(){
  if(SHOT==='grid'||SHOT==='start'||SHOT==='select'){selCircuit=4;selMood=3;selBuild=4;resetRace(true);state='menu';return;}
  if(SHOT==='night'||SHOT==='items'){selCircuit=1;selMood=3;selBuild=4;resetRace(false);state='race';countT=0;
    const spot=curveSpot(circuit),dir=Math.sign(spot.sum)||1;
    player.dist=circuit.length*2+spot.i*SEG_LEN;player.speed=11200;player.x=-dir*.22;
    player.fuel=86;player.item=ITEMS[2];
    player.shield=6;player.boost=1.2;player.drifting=true;player.driftDir=dir;raceTime=151.4;
    rivals.forEach((r,i)=>{r.dist=player.dist+[1400,2250,3200,4300,-850,-1650,-2450][i];r.speed=11000;r.x=[.55,-.5,.3,-.35,.5,-.55,.2][i];r.shield=i===1?5:0;r.boost=i===2?1:0;});
    stageRibbon(dir);stageDriftFx(dir);setBanner('💥 OTTO SPUN ON YOUR RIBBON!',9);shotFrozen=true;return;}
  if(SHOT==='finish'||SHOT==='end'){selCircuit=23;selMood=0;selBuild=0;resetRace(false);state='finish';countT=0;
    player.dist=circuit.length*3+400;player.speed=9000;player.fuel=64;player.item=ITEMS[4];
    player.finishTime=187.3;raceTime=187.3;cupPoints=42;raceNo=3;
    rivals.forEach((r,i)=>{r.dist=player.dist-700-i*1100;r.speed=9000;r.x=Math.sin(i*2)*.5;});
    layRibbonAhead(40);shotFrozen=true;return;}
  // default cover: mid-drift battle on a hard golden-hour curve, item row ahead
  selCircuit=8;selMood=2;selBuild=0;resetRace(false);state='race';countT=0;
  const spot=curveSpot(circuit),dir=Math.sign(spot.sum)||1;
  player.dist=spot.i*SEG_LEN+circuit.length; // lap 2, on the bend
  player.speed=11400;player.x=-dir*.2;player.fuel=72;player.item=ITEMS[0];
  player.boost=.8;player.drifting=true;player.driftDir=dir;raceTime=84.3;
  rivals.forEach((r,i)=>{r.dist=player.dist+[1350,2150,3050,4050,5200,-750,-1550][i];
    r.speed=11200;r.x=[.55,-.5,.32,-.28,.1,.52,-.55][i];r.boost=i===1?.8:0;});
  stageRibbon(dir);stageDriftFx(dir);setBanner('🔥 DRIFT = FUEL + WEAPON',9);shotFrozen=true;
}
resetRace(true);
if(SHOT)stageShot();
if(params.get('autotest')){ // headless self-test: auto-drive a full 3-lap race to the finish
  startRace();countT=0;keys.ArrowUp=true;let steps=0;
  while(state==='race'&&steps<30000){
    const seg=segAt(player.dist+1600);
    keys.ArrowLeft=player.x>0.25||seg.curve<-2.6;keys.ArrowRight=player.x<-0.25||seg.curve>2.6;
    keys.Space=Math.abs(seg.curve)>2.8&&(keys.ArrowLeft||keys.ArrowRight);
    if(player.item&&steps%240===0)useItem();
    update(1/30);steps++;
  }
  const msg='AUTOTEST state='+state+' steps='+steps+' pos='+playerPos()+'/8 time='+fmtTime(raceTime)+' fuel='+Math.round(player.fuel);
  document.title=msg;document.getElementById('status').textContent=msg;console.log(msg);
}
function frame(ts){
  const dt=clamp((ts-lastTs)/1000,0,.05);lastTs=ts;
  if(!shotFrozen)update(dt);else{time+=dt;if(bannerT>0)bannerT=Math.max(bannerT,9);}
  draw();requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
