// All art is drawn with canvas paths at runtime: karts, drivers, scenery, item boxes.
export function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
export function text(c,str,x,y,size,color,align='center',weight=900){
  c.font=`${weight} ${size}px "Arial Black",Arial,sans-serif`;c.textAlign=align;c.textBaseline='middle';
  c.lineWidth=Math.max(3,size/7);c.strokeStyle='rgba(10,5,30,.85)';c.strokeText(str,x,y);c.fillStyle=color;c.fillText(str,x,y);
}
// Kart seen from behind, w = width in px. tilt -1..1, spin rotates whole kart.
export function drawKart(c,x,y,w,build,tilt=0,spin=0,shield=false,flame=0,number=1){
  const h=w*.78;c.save();c.translate(x,y);c.rotate(tilt*.14+spin);
  // shadow
  c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(0,h*.46,w*.52,h*.13,0,0,7);c.fill();
  if(flame>0){for(const s of[-1,1]){const fx=s*w*.16,fy=h*.42,fl=h*(.26+Math.min(1.2,flame)*.3);
    const g=c.createLinearGradient(0,fy,0,fy+fl);g.addColorStop(0,'#fff6c9');g.addColorStop(.4,'#ffb020');g.addColorStop(1,'rgba(255,60,0,0)');
    c.fillStyle=g;c.beginPath();c.moveTo(fx-w*.07,fy);c.lineTo(fx+w*.07,fy);c.lineTo(fx,fy+fl);c.closePath();c.fill();}}
  // front wheels peeking out ahead of the body
  for(const s of[-1,1]){c.fillStyle='#101016';rr(c,s*w*.47-w*.075,-h*.34,w*.15,h*.34,w*.05);c.fill();
    c.fillStyle='#9aa5ba';c.beginPath();c.arc(s*w*.47,-h*.17,w*.042,0,7);c.fill();
    c.fillStyle='#45455a';c.beginPath();c.arc(s*w*.47,-h*.17,w*.02,0,7);c.fill();}
  // rear wheels: fat slicks with tread stripes, hub and spokes
  for(const s of[-1,1]){const wx=s*w*.5;
    c.fillStyle='#101016';rr(c,wx-w*.145,-h*.04,w*.29,h*.54,w*.08);c.fill();
    c.strokeStyle='rgba(255,255,255,.22)';c.lineWidth=Math.max(1.5,w*.016);
    for(let i=0;i<3;i++){c.beginPath();c.moveTo(wx-w*.12,h*(.06+i*.15));c.lineTo(wx+w*.12,h*(.0+i*.15));c.stroke();}
    c.fillStyle='#45455a';rr(c,wx-w*.095,h*.03,w*.19,h*.4,w*.06);c.fill();
    c.fillStyle='#e8ecf4';c.beginPath();c.arc(wx,h*.23,w*.082,0,7);c.fill();
    c.strokeStyle='#8a93a8';c.lineWidth=Math.max(1.5,w*.02);
    for(let i=0;i<3;i++){const a=i*Math.PI*2/3+.5;c.beginPath();
      c.moveTo(wx-Math.cos(a)*w*.07,h*.23-Math.sin(a)*w*.07);c.lineTo(wx+Math.cos(a)*w*.07,h*.23+Math.sin(a)*w*.07);c.stroke();}
    c.fillStyle=build.color;c.beginPath();c.arc(wx,h*.23,w*.036,0,7);c.fill();
    c.fillStyle='#fff';c.beginPath();c.arc(wx,h*.23,w*.016,0,7);c.fill();}
  // body with side pods and a centre stripe
  const g=c.createLinearGradient(0,-h*.5,0,h*.45);g.addColorStop(0,build.accent);g.addColorStop(.35,build.color);g.addColorStop(1,shade(build.color,-45));
  c.fillStyle=g;rr(c,-w*.44,-h*.28,w*.88,h*.72,w*.16);c.fill();
  c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=Math.max(2,w*.015);c.stroke();
  for(const s of[-1,1]){c.fillStyle=shade(build.color,-38);rr(c,s*w*.44-w*.1,-h*.1,w*.2,h*.42,w*.07);c.fill();
    c.fillStyle=build.accent;rr(c,s*w*.44-w*.07,h*.02,w*.14,h*.07,w*.03);c.fill();
    c.fillStyle='rgba(255,255,255,.5)';rr(c,s*w*.44-w*.07,h*.16,w*.14,h*.045,w*.02);c.fill();}
  c.fillStyle='rgba(255,255,255,.28)';rr(c,-w*.07,-h*.28,w*.14,h*.72,w*.05);c.fill();
  // rear spoiler: wing, accent lip, endplates, twin struts
  c.fillStyle='rgba(0,0,0,.55)';c.fillRect(-w*.31,-h*.42,w*.09,h*.2);c.fillRect(w*.22,-h*.42,w*.09,h*.2);
  const sg2=c.createLinearGradient(0,-h*.56,0,-h*.36);sg2.addColorStop(0,shade(build.color,28));sg2.addColorStop(1,shade(build.color,-34));
  c.fillStyle=sg2;rr(c,-w*.55,-h*.56,w*1.1,h*.16,w*.05);c.fill();
  c.fillStyle=build.accent;rr(c,-w*.55,-h*.44,w*1.1,h*.05,w*.02);c.fill();
  for(const s of[-1,1]){c.fillStyle=shade(build.color,-52);rr(c,s*w*.55-w*.035,-h*.62,w*.07,h*.3,w*.025);c.fill();
    c.fillStyle=build.accent;c.beginPath();c.arc(s*w*.55,-h*.47,w*.026,0,7);c.fill();}
  // twin exhaust pipes with dark bores (flames drawn above when boosting)
  for(const s of[-1,1]){c.fillStyle='#9aa5ba';rr(c,s*w*.16-w*.062,h*.27,w*.124,h*.17,w*.04);c.fill();
    c.fillStyle='#e8ecf4';c.beginPath();c.ellipse(s*w*.16,h*.42,w*.058,h*.045,0,0,7);c.fill();
    c.fillStyle='#14141e';c.beginPath();c.ellipse(s*w*.16,h*.42,w*.04,h*.03,0,0,7);c.fill();}
  // number roundel on the rear
  c.fillStyle='#fff';c.beginPath();c.arc(0,h*.21,w*.125,0,7);c.fill();
  c.strokeStyle=build.accent;c.lineWidth=Math.max(2,w*.028);c.stroke();
  text(c,String(number),0,h*.22,w*.165,'#1b1b2a');
  // seat with headrest + driver torso
  c.fillStyle=shade(build.color,-55);rr(c,-w*.2,-h*.3,w*.4,h*.34,w*.09);c.fill();
  rr(c,-w*.14,-h*.64,w*.28,h*.18,w*.06);c.fill();
  c.fillStyle=build.accent;rr(c,-w*.145,-h*.58,w*.29,h*.33,w*.1);c.fill();
  c.fillStyle='rgba(255,255,255,.35)';rr(c,-w*.04,-h*.58,w*.08,h*.33,w*.035);c.fill();
  // steering wheel rim + arms with gloves gripping it
  c.strokeStyle='#1b1b2a';c.lineWidth=Math.max(2.5,w*.035);
  c.beginPath();c.ellipse(0,-h*.34,w*.21,h*.13,0,Math.PI*.08,Math.PI*.92);c.stroke();
  c.strokeStyle=build.accent;c.lineWidth=w*.1;c.lineCap='round';
  c.beginPath();c.moveTo(-w*.16,-h*.52);c.quadraticCurveTo(-w*.3,-h*.46,-w*.2,-h*.33);
  c.moveTo(w*.16,-h*.52);c.quadraticCurveTo(w*.3,-h*.46,w*.2,-h*.33);c.stroke();
  for(const s of[-1,1]){c.fillStyle=shade(build.color,-25);c.beginPath();c.arc(s*w*.2,-h*.33,w*.048,0,7);c.fill();
    c.strokeStyle='#fff';c.lineWidth=Math.max(1.5,w*.016);c.stroke();}
  // helmet
  const hg=c.createRadialGradient(-w*.07,-h*.95,w*.03,0,-h*.82,w*.24);
  hg.addColorStop(0,'#ffffff');hg.addColorStop(.35,build.color);hg.addColorStop(1,shade(build.color,-40));
  c.fillStyle=hg;c.beginPath();c.arc(0,-h*.78,w*.185,0,7);c.fill();
  c.fillStyle=build.accent;c.beginPath();c.arc(0,-h*.78,w*.185,Math.PI*1.05,Math.PI*1.95);c.lineTo(0,-h*.8);c.fill();
  c.strokeStyle=build.accent;c.lineWidth=w*.045;c.beginPath();c.arc(0,-h*.78,w*.185,Math.PI*1.32,Math.PI*1.68);c.stroke(); // centre stripe
  c.fillStyle='rgba(20,16,40,.85)';rr(c,-w*.175,-h*.84,w*.35,h*.075,w*.035);c.fill(); // goggle strap
  c.fillStyle='rgba(255,255,255,.9)';rr(c,-w*.16,-h*.755,w*.32,h*.05,w*.025);c.fill(); // reflective band
  if(shield){c.strokeStyle='rgba(0,229,255,.9)';c.lineWidth=Math.max(3,w*.03);
    c.beginPath();c.ellipse(0,-h*.2,w*.62,h*.78,0,0,7);c.stroke();
    c.strokeStyle='rgba(0,229,255,.35)';c.lineWidth=Math.max(6,w*.07);c.stroke();}
  c.restore();
}
export function shade(hex,amt){const n=parseInt(hex.slice(1),16);
  const r=Math.max(0,Math.min(255,(n>>16)+amt)),g=Math.max(0,Math.min(255,(n>>8&255)+amt)),b=Math.max(0,Math.min(255,(n&255)+amt));
  return `rgb(${r},${g},${b})`;}
export function drawItemBox(c,x,y,s,t){
  const bob=Math.sin(t*3+x*.05)*s*.09,pulse=.5+.5*Math.sin(t*4+x*.05);
  c.save();c.translate(x,y+bob);
  // pulsing halo + ground glow so boxes read at thumbnail size
  const halo=c.createRadialGradient(0,0,s*.2,0,0,s*(.95+pulse*.25));
  halo.addColorStop(0,'rgba(255,214,64,.55)');halo.addColorStop(1,'rgba(255,47,179,0)');
  c.fillStyle=halo;c.beginPath();c.arc(0,0,s*(.95+pulse*.25),0,7);c.fill();
  c.fillStyle='rgba(255,214,64,.35)';c.beginPath();c.ellipse(0,s*.72-bob,s*.55,s*.13,0,0,7);c.fill();
  c.rotate(Math.sin(t*2+x*.05)*.14);
  const g=c.createLinearGradient(-s/2,-s/2,s/2,s/2);
  g.addColorStop(0,'#ffe66d');g.addColorStop(.5,'#ff9f1a');g.addColorStop(1,'#ff2fb3');
  c.shadowColor='#ffb020';c.shadowBlur=s*.4;c.fillStyle=g;rr(c,-s/2,-s/2,s,s,s*.18);c.fill();c.shadowBlur=0;
  c.strokeStyle='#fff';c.lineWidth=Math.max(2,s*.06);rr(c,-s/2,-s/2,s,s,s*.18);c.stroke();
  c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=Math.max(1.5,s*.035);
  rr(c,-s*.36,-s*.36,s*.72,s*.72,s*.12);c.stroke();
  text(c,'?',0,s*.04,s*.72,'#ffffff');
  c.fillStyle='#fff';for(let i=0;i<4;i++){const a=t*2.4+i*Math.PI/2;
    c.beginPath();c.arc(Math.cos(a)*s*.72,Math.sin(a)*s*.72,s*.045,0,7);c.fill();}
  c.restore();
}
export function drawSprite(c,type,x,y,s,v,moodName){
  c.save();c.translate(x,y);
  if(type==='tree'){
    c.fillStyle='#6b4226';c.fillRect(-s*.05,-s*.5,s*.1,s*.5);
    const cols=moodName.includes('Sakura')?['#ff9ecb','#ff7eb6','#ffc2dd']:moodName.includes('Aurora')?['#bfefff','#8fd8f2','#e6fbff']:moodName.includes('Desert')?['#3f9e4d','#2f7d3a','#57b864']:['#1e8e4f','#27ae60','#2ecc71'];
    for(let i=0;i<5;i++){c.fillStyle=cols[i%3];c.beginPath();
      c.arc(Math.sin(v*9+i*2.4)*s*.22,-s*(.62+i*.16),s*(.34-i*.035),0,7);c.fill();}
  }else if(type==='lamp'){
    c.fillStyle='#2f3542';c.fillRect(-s*.03,-s*1.15,s*.06,s*1.15);
    c.shadowColor='#00e5ff';c.shadowBlur=s*.3;c.fillStyle='#aef7ff';
    c.beginPath();c.arc(0,-s*1.2,s*.13,0,7);c.fill();
  }else if(type==='sign'){
    c.fillStyle='#57606f';c.fillRect(-s*.04,-s*.7,s*.08,s*.7);
    c.fillStyle=['#ff4757','#1e90ff','#ffa502','#2ed573'][Math.floor(v*4)%4];
    rr(c,-s*.42,-s*1.15,s*.84,s*.48,s*.08);c.fill();c.strokeStyle='#fff';c.lineWidth=s*.04;c.stroke();
    text(c,['GO!','DRIFT!','BOOST','RIBBON'][Math.floor(v*4)%4],0,-s*.9,s*.24,'#fff');
  }else if(type==='banner'){
    c.fillStyle='#2f3542';c.fillRect(-s*.03,-s*1.3,s*.06,s*1.3);
    c.fillStyle=['#ff2fb3','#00e5ff','#ffd32a'][Math.floor(v*3)%3];
    c.beginPath();c.moveTo(0,-s*1.3);c.lineTo(s*.62,-s*1.12);c.lineTo(0,-s*.92);c.closePath();c.fill();
  }else if(type==='rock'){
    c.fillStyle='#7f8c8d';c.beginPath();c.moveTo(-s*.4,0);c.lineTo(-s*.22,-s*.42);c.lineTo(s*.15,-s*.55);c.lineTo(s*.42,-s*.18);c.lineTo(s*.36,0);c.closePath();c.fill();
    c.fillStyle='#95a5a6';c.beginPath();c.moveTo(-s*.22,-s*.42);c.lineTo(s*.15,-s*.55);c.lineTo(s*.1,-s*.1);c.lineTo(-s*.18,-s*.08);c.closePath();c.fill();
  }else if(type==='stand'){
    c.fillStyle='#3b3b52';rr(c,-s*.9,-s*.85,s*1.8,s*.85,s*.06);c.fill();
    const cols=['#ff4757','#ffd32a','#1e90ff','#2ed573','#ff7eb6','#ffffff'];
    for(let rI=0;rI<4;rI++)for(let i=0;i<14;i++){c.fillStyle=cols[(i+rI*3+Math.floor(v*6))%6];
      c.beginPath();c.arc(-s*.8+i*s*.123,-s*(.72-rI*.17),s*.045,0,7);c.fill();}
    c.fillStyle='#ff2fb3';rr(c,-s*.95,-s*1.02,s*1.9,s*.18,s*.05);c.fill();
    text(c,'RIBBONFUEL',0,-s*.93,s*.13,'#fff');
  }
  c.restore();
}
