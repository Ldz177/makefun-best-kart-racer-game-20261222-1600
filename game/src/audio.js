// WebAudio synth: engine hum, drift hiss, pickup/boost/spin blips. No audio files.
let ctx=null,engine=null,engineGain=null,muted=false;
export function initAudio(){
  if(ctx)return;try{ctx=new(window.AudioContext||window.webkitAudioContext)();
  engine=ctx.createOscillator();engine.type='sawtooth';engine.frequency.value=60;
  const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=420;
  engineGain=ctx.createGain();engineGain.gain.value=0;
  engine.connect(f).connect(engineGain).connect(ctx.destination);engine.start();}catch(e){}
}
export function setEngine(speedRatio,drifting){
  if(!ctx||muted)return;const t=ctx.currentTime;
  engine.frequency.setTargetAtTime(55+speedRatio*165+(drifting?28:0),t,.06);
  engineGain.gain.setTargetAtTime(speedRatio>0.02?0.028+speedRatio*0.03:0,t,.09);
}
export function blip(kind){
  if(!ctx||muted)return;const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();
  const seq={pickup:[880,1320],boost:[300,900],spin:[700,180],count:[440,440],go:[880,1320],hit:[160,90],lap:[660,990],win:[523,784]}[kind]||[600,900];
  o.type=kind==='hit'?'square':'triangle';o.frequency.setValueAtTime(seq[0],t);
  o.frequency.exponentialRampToValueAtTime(seq[1],t+.22);
  g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+.28);
  o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.3);
}
export function toggleMute(){muted=!muted;if(engineGain)engineGain.gain.value=0;return muted;}
export const isMuted=()=>muted;
