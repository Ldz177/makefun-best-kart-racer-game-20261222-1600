// RIBBONFUEL data: 24 procedural circuits x 9 sky moods x 8 kart builds = 1,728 races.
// Every circuit is generated from a seed and machine-validated before it can be raced:
// closed loop, bounded curvature, ordered checkpoints, and a simulated AI lap that finishes.
export function mulberry(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const MOODS=[
 {name:'Sunrise GP',sky:['#2b1055','#ff7e5f','#feb47b'],sun:'#fff3b0',sunY:.62,grass:['#2fae5f','#278f4e'],road:['#4a4a58','#42424f'],rumble:['#ff4757','#f5f6fa'],fog:'rgba(255,150,110,'},
 {name:'Noon Carnival',sky:['#1e90ff','#54c8ff','#c8f4ff'],sun:'#ffffff',sunY:.25,grass:['#35c759','#2aa84b'],road:['#55555f','#4b4b55'],rumble:['#ff4757','#ffffff'],fog:'rgba(160,220,255,'},
 {name:'Golden Hour',sky:['#3a1c71','#d76d77','#ffaf7b'],sun:'#ffe29a',sunY:.68,grass:['#7fae3f','#6d9734'],road:['#4e4653','#453e4a'],rumble:['#ffb020','#fff7e6'],fog:'rgba(255,170,120,'},
 {name:'Neon Night',sky:['#05001a','#1b0650','#3d0a6e'],sun:'#e8e6ff',sunY:.2,grass:['#123524','#0d2a1c'],road:['#2c2c3e','#262636'],rumble:['#00e5ff','#ff2fb3'],fog:'rgba(80,40,160,'},
 {name:'Sakura Dusk',sky:['#41295a','#b565a7','#ffb7d5'],sun:'#fff0f6',sunY:.55,grass:['#3f9e63','#348552'],road:['#50455a','#463c50'],rumble:['#ff7eb6','#ffffff'],fog:'rgba(255,170,210,'},
 {name:'Desert Mirage',sky:['#f7971e','#ffd200','#fff3c4'],sun:'#ffffff',sunY:.3,grass:['#e0b96a','#d1a856'],road:['#5a5148','#50473f'],rumble:['#e84118','#f5f6fa'],fog:'rgba(255,220,150,'},
 {name:'Storm Front',sky:['#232526','#414345','#7f8c8d'],sun:'#dfe6e9',sunY:.35,grass:['#2e7d52','#256845'],road:['#3d3d47','#35353f'],rumble:['#fbc531','#2f3640'],fog:'rgba(150,160,170,'},
 {name:'Aurora Ice',sky:['#0f2027','#203a43','#2c5364'],sun:'#b8fff1',sunY:.22,grass:['#dff6ff','#c4e8f5'],road:['#3a4a5a','#33424f'],rumble:['#00d2ff','#ffffff'],fog:'rgba(140,220,255,'},
 {name:'Volcano Ash',sky:['#200122','#6f0000','#c0392b'],sun:'#ffb347',sunY:.6,grass:['#4a3a32','#3e302a'],road:['#3a3238','#332b31'],rumble:['#ff6b35','#ffe66d'],fog:'rgba(200,90,60,'},
];
export const BUILDS=[
 {name:'Comet',color:'#ff4757',accent:'#ffd32a',speed:1.0,grip:1.0,drift:1.0},
 {name:'Viper',color:'#2ed573',accent:'#0b3d20',speed:1.03,grip:.92,drift:1.1},
 {name:'Bolt',color:'#1e90ff',accent:'#ffffff',speed:1.06,grip:.88,drift:.95},
 {name:'Bumble',color:'#ffa502',accent:'#2f3542',speed:.97,grip:1.1,drift:1.15},
 {name:'Phantom',color:'#a55eea',accent:'#00e5ff',speed:1.02,grip:.96,drift:1.2},
 {name:'Cactus',color:'#20bf6b',accent:'#ff6b81',speed:.95,grip:1.12,drift:1.05},
 {name:'Rocket',color:'#fc5c65',accent:'#45aaf2',speed:1.08,grip:.84,drift:.9},
 {name:'Marshmallow',color:'#f8a5c2',accent:'#ffffff',speed:.94,grip:1.15,drift:1.25},
];
const NAMES=['Ribbon Ridge','Neon Harbor','Sakura Spiral','Cactus Canyon','Aurora Loop','Volcano Dash','Mirage Mile','Storm Chaser','Grandstand GP','Twilight Esses','Palm Slalom','Crystal Coast','Ember Falls','Frostbite Ring','Jungle Switchback','Sunset Chicane','Moonlit Marina','Thunder Bowl','Petal Parkway','Dune Drifter','Starlight Sprint','Coral Curves','Midnight Metro','Champion Crown'];
export const SEG_LEN=200, ROAD_W=2100;
export function makeCircuit(index){
  const rnd=mulberry(1000+index*7919);
  const segs=[];let y=0;
  const push=(n,curve,dy)=>{for(let i=0;i<n;i++){const t=n===1?1:i/(n-1);segs.push({curve:curve*Math.sin(Math.PI*Math.min(1,t*1.15)),y:y+dy*t,index:segs.length});}y+=dy;};
  push(50,0,0); // start straight / grid
  const turns=7+Math.floor(rnd()*5);
  for(let k=0;k<turns;k++){
    const dir=rnd()<.5?-1:1, sharp=1.2+rnd()*3.4, len=48+Math.floor(rnd()*62);
    push(len,dir*sharp,(rnd()-.5)*2600);
    push(26+Math.floor(rnd()*40),(rnd()-.5)*1.2,(rnd()-.5)*1400);
  }
  // close the loop smoothly: ease height back to 0 and curve to 0
  const back=70;for(let i=0;i<back;i++){const t=(i+1)/back;segs.push({curve:0,y:y*(1-t),index:segs.length});}
  // scenery + item rows + checkpoints
  segs.forEach((s,i)=>{
    s.sprites=[];
    if(i%3===0)s.sprites.push({type:rnd()<.72?'tree':(rnd()<.5?'sign':'lamp'),side:-1,off:1.6+rnd()*2.2,v:rnd()});
    if(i%3===1)s.sprites.push({type:rnd()<.72?'tree':(rnd()<.5?'rock':'banner'),side:1,off:1.6+rnd()*2.2,v:rnd()});
    if(i%160===70)s.sprites.push({type:'stand',side:i%94<47?-1:1,off:3.4,v:rnd()});
    s.items=(i%95===40)?[-0.55,0,0.55]:null; // row of 3 item boxes
    s.checkpoint=(i%Math.floor(segs.length/4)===0);
  });
  return {index,name:NAMES[index],seed:1000+index*7919,segs,length:segs.length*SEG_LEN,turns};
}
export function validateCircuit(c){
  const errs=[];
  if(Math.abs(c.segs[c.segs.length-1].y)>1)errs.push('loop not closed');
  const maxCurve=Math.max(...c.segs.map(s=>Math.abs(s.curve)));
  if(maxCurve>5.2)errs.push('curvature '+maxCurve.toFixed(2));
  let lastCp=-1,cp=0;c.segs.forEach(s=>{if(s.checkpoint){if(s.index<=lastCp)errs.push('checkpoint order');lastCp=s.index;cp++;}});
  if(cp<4)errs.push('checkpoints '+cp);
  // simulated AI lap: speed limited by curvature, must finish in sane time
  let z=0,speed=0,t=0;const dt=1/30;
  while(z<c.length&&t<240){const s=c.segs[Math.floor(z/SEG_LEN)%c.segs.length];
    const target=Math.min(11800,12500-Math.abs(s.curve)*1500);
    speed+=Math.max(-9000*dt,Math.min(5200*dt,target-speed));z+=speed*dt;t+=dt;}
  if(z<c.length)errs.push('AI lap DNF');
  return {ok:errs.length===0,errs,maxCurve:+maxCurve.toFixed(2),aiLap:+t.toFixed(1),segs:c.segs.length};
}
export const CIRCUITS=Array.from({length:24},(_,i)=>makeCircuit(i));
export const VALIDATION=CIRCUITS.map(validateCircuit);
export const VALID_COUNT=VALIDATION.filter(v=>v.ok).length;
