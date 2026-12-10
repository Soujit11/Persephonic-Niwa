
/* ---------- a small sound kit, everything placed in space ---------- */
let AC=null,master=null,muted=false,noiseBuf=null,ambBus=null,insideBus=null,playerInside=false,verbOut=null,verbRoom=null,RENDER=false,gravelB=null,chirpB=null;
function outFor(P){return insideBus&&inRoom(P)?insideBus:master}
// every placed sound also sends a little of itself into the space it is in: the walled garden, or the small tatami room
function panAt(P,ref=.7,wet=.16){let pan;
  if(RENDER){pan=AC.createGain();pan.gain.value=Math.min(1,ref/1.2)}   // offline listening: as heard from 1.2 m away
  else{pan=AC.createPanner();pan.panningModel=DEV.hrtf?'HRTF':'equalpower';pan.distanceModel='inverse';pan.refDistance=ref;
    if(pan.positionX){pan.positionX.value=P.x;pan.positionY.value=P.y;pan.positionZ.value=P.z}else pan.setPosition(P.x,P.y,P.z)}
  pan.connect(outFor(P));const room=inRoom(P),v=room?verbRoom:verbOut;
  if(v&&wet>0){const s=AC.createGain();s.gain.value=wet*(room?1.3:1);pan.connect(s).connect(v)}return pan}
// a reverb tail made from noise: a few early reflections, then a diffuse fade that darkens as it dies
function makeIR(secs,rt,dark,taps){const sr=AC.sampleRate,n=Math.floor(sr*secs),b=AC.createBuffer(2,n,sr);
  for(let c=0;c<2;c++){const d=b.getChannelData(c);let lp=0;
    for(let i=0;i<n;i++){const t=i/sr,k=Math.min(.96,dark*(.2+.8*t/secs));lp=lp*k+(Math.random()*2-1)*(1-k);d[i]=lp*Math.exp(-6.9*t/rt)*Math.min(1,t/.012)/(1-k+.05)}
    for(const [at,a] of taps)d[Math.floor(sr*(at+(c?.0031:0)))]+=a*.02;
    let e=0;for(let i=0;i<n;i++)e+=d[i]*d[i];const k=1/Math.sqrt(e);for(let i=0;i<n;i++)d[i]*=k}   // unit energy: the tail carries as much as it is sent
  return b}
const MASTER=1.5;   // was .8
let outMeter=null;
// the garden's output level over a few seconds, for checking loudness on a real device: await __niwa.loud()
async function measureLoud(ms=4000){if(!outMeter)return null;const a=new Float32Array(outMeter.fftSize);let ss=0,n=0,pk=0;const t0=performance.now();
  while(performance.now()-t0<ms){outMeter.getFloatTimeDomainData(a);for(const v of a){ss+=v*v;pk=Math.max(pk,Math.abs(v))}n+=a.length;await new Promise(r=>setTimeout(r,45))}
  return {rmsDb:+(10*Math.log10(ss/n+1e-12)).toFixed(1),peakDb:+(20*Math.log10(pk+1e-9)).toFixed(1),satie:!!SA,running:AC.state}}
function buildBuses(dest){
  master=AC.createGain();master.gain.value=0;const lim=AC.createDynamicsCompressor();lim.threshold.value=-7;lim.knee.value=6;lim.ratio.value=12;lim.attack.value=.003;lim.release.value=.25;master.connect(lim).connect(dest);if(!RENDER){outMeter=AC.createAnalyser();outMeter.fftSize=2048;lim.connect(outMeter)}
  insideBus=AC.createGain();insideBus.gain.value=.5;insideBus.connect(master);
  verbOut=AC.createConvolver();verbOut.normalize=false;verbOut.buffer=makeIR(DEV.verb,DEV.verb*.69,.9,[[.021,.5],[.037,.35],[.058,.3],[.083,.2]]);verbOut.connect(master);
  verbRoom=AC.createConvolver();verbRoom.normalize=false;verbRoom.buffer=makeIR(.9,.45,.75,[[.006,.6],[.011,.45],[.017,.35]]);verbRoom.connect(insideBus)}
function nbuf(){return noiseBuf||(noiseBuf=(()=>{const b=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b})())}
// gravel: thousands of tiny stone-on-stone clicks, each ringing at its own pitch, over the soft drag of the tines
function gravelBuf(){if(gravelB)return gravelB;const sr=AC.sampleRate,n=sr*3,b=AC.createBuffer(1,n,sr),d=b.getChannelData(0);
  for(let k=0;k<5200;k++){const at=Math.floor(Math.random()*n),f=rand(1400,7200),len=Math.floor(sr*rand(.001,.007)),amp=Math.pow(Math.random(),2.4),w=2*Math.PI*f/sr;
    for(let i=0;i<len&&at+i<n;i++)d[at+i]+=Math.sin(w*i)*Math.exp(-5*i/len)*amp*(.4+Math.random()*.6)}
  let lp=0,e=0;for(let i=0;i<n;i++){lp+=(Math.random()*2-1-lp)*.03;d[i]+=lp*.9;e+=d[i]*d[i]}
  const k=.1/Math.sqrt(e/n);for(let i=0;i<n;i++)d[i]*=k;
  return gravelB=b}
const ok=()=>AC&&!muted;
function tick(P,f,g,dur=.05,delay=0,q=2){if(!ok())return;const t=AC.currentTime+delay,c=AC.createBufferSource();c.buffer=nbuf();const bf=AC.createBiquadFilter();bf.type='bandpass';bf.frequency.value=f;bf.Q.value=q;
  const cg=AC.createGain();cg.gain.setValueAtTime(0,t);cg.gain.linearRampToValueAtTime(g,t+.004);cg.gain.exponentialRampToValueAtTime(.001,t+dur);c.connect(bf).connect(cg).connect(panAt(P));c.start(t,Math.random()*1.5,dur+.05)}
function tone(P,f,g,dur,type='sine',delay=0,f2=null,ref=.7){if(!ok())return;const t=AC.currentTime+delay,o=AC.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);
  const og=AC.createGain();og.gain.setValueAtTime(0,t);og.gain.linearRampToValueAtTime(g,t+.01);og.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(og).connect(panAt(P,ref));o.start(t);o.stop(t+dur+.05)}
function swish(P,f0,f1,g,dur,delay=0){if(!ok())return;const t=AC.currentTime+delay,s=AC.createBufferSource();s.buffer=nbuf();const bf=AC.createBiquadFilter();bf.type='bandpass';bf.Q.value=.9;
  bf.frequency.setValueAtTime(f0,t);bf.frequency.exponentialRampToValueAtTime(f1,t+dur);const g2=AC.createGain();g2.gain.setValueAtTime(0,t);g2.gain.linearRampToValueAtTime(g,t+dur*.3);g2.gain.linearRampToValueAtTime(0,t+dur);
  s.connect(bf).connect(g2).connect(panAt(P));s.start(t,Math.random(),dur+.1)}
// building blocks: one ringing partial (optionally gliding), and one filtered burst of noise
function partial(out,f,a,d,t,det=0,att=.006,f2=0){const o=AC.createOscillator();o.frequency.setValueAtTime(f+det,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2+det,t+d*.5);
  const g=AC.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a,t+att);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(out);o.start(t);o.stop(t+d+.05)}
// a struck body that rings at f: two copies a hair apart, so the ring swells and fades in slow beats
function ringPair(out,f,a,d,t,beat,att=.003){partial(out,f,a*.5,d,t,-beat/2,att);partial(out,f,a*.5,d*.93,t,beat/2,att)}
function noiseHit(out,type,f,q,a,d,t){const s=AC.createBufferSource();s.buffer=nbuf();const b=AC.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;
  const g=AC.createGain();g.gain.setValueAtTime(a,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(b).connect(g).connect(out);s.start(t,Math.random()*1.5,d+.05)}
function bus(P,g,ref,wet){const o=AC.createGain();o.gain.value=g;o.connect(panAt(P,ref,wet));return o}
// a recorded Satie sound when the scene is running; false means fall back to the built-in one
function realSnd(n,P,text){if(!RENDER&&SA&&SAstarted&&!muted&&AC&&AC.state==='running'){try{SA.event(n,{x:P.x,y:P.y,z:P.z},text);return true}catch(e){}}return false}

// the temple bell: the log's soft thud, a bright clang that dies within a second,
// then the long hum whose partials beat slowly as they fade (naminari), and the hills answering
function bonsho(P){if(!ok())return;const t=AC.currentTime+.01,out=bus(P,.36,3.5,.45),F=92;
  for(const [m,a,d,b] of [[.5,.30,22,.45],[1,.46,16,.8],[1.21,.22,10,1.3],[1.53,.2,8,1.7],[2.05,.15,6,2.3],[2.47,.09,4.5,2.9],[3.06,.06,3,3.5]])ringPair(out,F*m,a,d,t,b,.012);
  for(const [m,a,d] of [[4.13,.07,1.4],[5.37,.05,.9],[6.92,.035,.6],[8.6,.02,.4]])partial(out,F*m*(1+rand(-.004,.004)),a,d,t,0,.002);
  noiseHit(out,'lowpass',320,.7,.5,.22,t);partial(out,58,.35,.35,t,0,.003);
  const echo=AC.createDelay(2);echo.delayTime.value=.62;const el=AC.createBiquadFilter();el.type='lowpass';el.frequency.value=650;const eg=AC.createGain();eg.gain.value=.2;
  out.connect(echo).connect(el).connect(eg).connect(panAt(V3(P.x-10,P.y+4,P.z-14),8,.6));setTimeout(()=>{try{echo.disconnect()}catch(e){}},26000)}
// the shishi-odoshi: its hollow bamboo tube striking the stone, the dry "kon" every Japanese garden is known by
function hollowKnock(P){if(!ok())return;const t=AC.currentTime,out=bus(P,.6,1.4,.25);
  noiseHit(out,'bandpass',2600,1.5,.9,.025,t);
  partial(out,790,.5,.17,t,0,.002,745);partial(out,1190,.17,.09,t,0,.002);partial(out,2040,.06,.05,t,0,.001);
  partial(out,262,.34,.24,t,0,.004,248);noiseHit(out,'bandpass',790,9,.3,.2,t)}
// water: one bubble ringing up in pitch as it closes, a single drop, a short spill
function bubble(out,t,f,a){const o=AC.createOscillator();o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*1.9,t+.04);
  const g=AC.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a,t+.002);g.gain.exponentialRampToValueAtTime(.001,t+.055);o.connect(g).connect(out);o.start(t);o.stop(t+.07)}
function drop(P,g=1,delay=0){if(!ok())return;const t=AC.currentTime+delay,out=bus(P,.2*g,.8,.3);bubble(out,t,rand(900,1400),1);noiseHit(out,'highpass',4000,.7,.25,.02,t)}
function splash(P,g=.22,dur=.6){if(!ok())return;const t=AC.currentTime,out=bus(P,g,1,.25),s=AC.createBufferSource();s.buffer=nbuf();
  const b=AC.createBiquadFilter();b.type='bandpass';b.frequency.setValueAtTime(800,t);b.frequency.linearRampToValueAtTime(1500,t+dur);b.Q.value=.6;
  const e=AC.createGain();e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(.55,t+.05);e.gain.setValueAtTime(.5,t+dur*.6);e.gain.exponentialRampToValueAtTime(.001,t+dur);
  s.connect(b).connect(e).connect(out);s.start(t,Math.random(),dur+.1);for(let i=0;i<9;i++)bubble(out,t+rand(.02,dur),rand(450,1500),rand(.12,.35))}
// the glass wind bell: the paper strip pulls the clapper against the rim, a bright tink, then a ring that shimmers as it fades
function furinChime(P,vel=1){if(!ok())return;const t=AC.currentTime,out=bus(P,.1*vel,1.2,.22),hits=Math.random()<.45?2:1;
  for(let h=0;h<hits;h++){const th=t+h*rand(.07,.16),a=h?.45:1,f=2350*(1+rand(-.003,.003));noiseHit(out,'highpass',5200,1,.5*a,.012,th);
    for(const [m,am,d,b] of [[1,1,2.6,1.6],[2.27,.32,1.4,2.4],[3.86,.12,.7,3.1],[5.6,.05,.35,0]])ringPair(out,f*m,am*a,d,th,b,.002)}}
// the rin: a brass bowl struck with a padded stick, one long singing tone that wavers as its partials beat
function rinStrike(P){if(!ok())return;const t=AC.currentTime,out=bus(P,.17,.8,.3),f=rand(1030,1050);noiseHit(out,'bandpass',2400,1.2,.35,.02,t);partial(out,330,.12,.08,t,0,.002);
  for(const [m,a,d,b] of [[1,1,9,1.1],[2.71,.42,5,2.3],[5.15,.16,2.4,3.4],[8.2,.06,1,0]])ringPair(out,f*m,a,d,t,b)}
// a soft meow: a voice through vowel resonances moving from "mee" to "ow"
function meow(P){if(!ok())return;const t=AC.currentTime,d=.55,o=AC.createOscillator();o.type='sawtooth';
  o.frequency.setValueAtTime(470,t);o.frequency.linearRampToValueAtTime(720,t+.18);o.frequency.exponentialRampToValueAtTime(430,t+d);
  const env=AC.createGain();env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(.1,t+.06);env.gain.setValueAtTime(.1,t+.3);env.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(env);const out=panAt(P,.5,.15);
  for(const [f0,f1,f2,q,a] of [[420,950,620,5,1],[2300,1500,1000,7,.55],[3200,2600,2400,9,.2]]){const b=AC.createBiquadFilter();b.type='bandpass';b.Q.value=q;
    b.frequency.setValueAtTime(f0,t);b.frequency.linearRampToValueAtTime(f1,t+.22);b.frequency.linearRampToValueAtTime(f2,t+d);const g=AC.createGain();g.gain.value=a*2.5;env.connect(b).connect(g).connect(out)}
  o.start(t);o.stop(t+d+.05)}
// a shoji on its wooden runners: a soft rumble of wood on wood, a breath of paper, and the frame tapping home
function shojiSlide(P){if(!ok())return;const t=AC.currentTime,d=.7,out=bus(P,.6,.9,.2),s=AC.createBufferSource();s.buffer=gravelBuf();s.playbackRate.value=.28;
  const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1100;const e=AC.createGain();e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(.55,t+.12);e.gain.setValueAtTime(.45,t+d-.15);e.gain.linearRampToValueAtTime(0,t+d);
  s.connect(lp).connect(e).connect(out);s.start(t,rand(0,2),d+.1);swish(P,1600,1100,.04,d);partial(out,190,.25,.12,t+d,0,.003);noiseHit(out,'bandpass',1300,2,.2,.04,t+d)}
// footsteps when Satie has none: grass, stepping stone or wood
function footstep(P,s,delay=0){if(!ok())return;const t=AC.currentTime+delay,out=bus(P,.5,.6,.06);
  if(s==='wood'){partial(out,120,.25,.12,t,0,.004);noiseHit(out,'bandpass',550,1.5,.25,.06,t)}
  else if(s==='stone'){noiseHit(out,'bandpass',1500,2.5,.35,.035,t);partial(out,240,.1,.06,t,0,.002)}
  else{noiseHit(out,'bandpass',2800,.8,.2,.12,t);noiseHit(out,'lowpass',200,.7,.3,.08,t)}}
// suzumushi, the bell crickets of autumn nights: a clear high ring trilled fast, then a pause
function chirpBuf(){if(chirpB)return chirpB;const sr=AC.sampleRate,len=.85,n=Math.floor(sr*len),b=AC.createBuffer(1,n,sr),d=b.getChannelData(0);let ph=0;
  for(let i=0;i<n;i++){const t=i/sr;ph+=2*Math.PI*(4300+35*Math.sin(2*Math.PI*2.5*t))/sr;const env=Math.min(1,t/.05)*Math.min(1,(len-t)/.22),am=.5+.5*Math.sin(2*Math.PI*46*t);d[i]=Math.sin(ph)*env*am*am*am}
  return chirpB=b}
function chirp(P,g,delay=0){if(!ok())return;const s=AC.createBufferSource();s.buffer=chirpBuf();s.playbackRate.value=rand(.95,1.05);const e=AC.createGain();e.gain.value=g;s.connect(e).connect(panAt(P,1,.12));s.start(AC.currentTime+delay)}
// the raked gravel and the simmering kettle are continuous voices, faded in and out as they play
function rakeVoice(P){const s=AC.createBufferSource();s.buffer=gravelBuf();s.loop=true;const hp=AC.createBiquadFilter();hp.type='highpass';hp.frequency.value=650;const g=AC.createGain();g.gain.value=0;const pan=panAt(P,.9,.1);s.connect(hp).connect(g).connect(pan);s.start();return {s,g,pan}}
// matsukaze, "wind in the pines": the iron kettle's low breathy song, with small bubbles rising under it
function simmerVoice(P){const g=AC.createGain();g.gain.value=0;const pan=panAt(P,.6,.2);g.connect(pan);
  const s=AC.createBufferSource();s.buffer=nbuf();s.loop=true;const b=AC.createBiquadFilter();b.type='bandpass';b.frequency.value=620;b.Q.value=1.4;
  for(const [r,a] of [[.23,140],[.37,90]]){const l=AC.createOscillator(),lg=AC.createGain();l.frequency.value=r;lg.gain.value=a;l.connect(lg).connect(b.frequency);l.start()}
  const h=AC.createBufferSource();h.buffer=nbuf();h.loop=true;const hb=AC.createBiquadFilter();hb.type='highpass';hb.frequency.value=3500;const hg=AC.createGain();hg.gain.value=.1;
  s.connect(b).connect(g);h.connect(hb).connect(hg).connect(g);s.start(0,.3);h.start(0,1.1);return {g,pan}}
// a water lily opening: a soft pair of tones from the garden's pentatonic, like a breath let out
function bloomSound(P){if(!ok())return;const t=AC.currentTime,out=bus(P,.12,1,.35),f=[880,987.8,1174.7,1318.5][Math.floor(Math.random()*4)];
  partial(out,f,.6,2.6,t,0,.25);partial(out,f*1.5,.32,2.2,t+.18,0,.25);partial(out,f*2,.1,1.2,t+.18,0,.2)}
// something growing under your hand: a leafy rustle and a soft, low pluck, never the same note twice running
const GROW_NOTES=[293.7,329.6,392,440,493.9,587.3];let growNote=0;
function growSound(P){if(!ok())return;const t=AC.currentTime,out=bus(P,.16,.7,.25);noiseHit(out,'bandpass',2600,1.2,.3,.25,t);
  growNote=(growNote+1+(Math.random()*3|0))%GROW_NOTES.length;const f=GROW_NOTES[growNote];
  partial(out,f,.7,1.1,t+.04,0,.004);partial(out,f*2.01,.18,.5,t+.04,0,.003);partial(out,f*3.02,.06,.25,t+.04,0,.002)}
// kajika, the river frog of Japanese summer evenings: a run of clear rising whistles that ends in a trill
let frogB=null;
function frogBuf(){if(frogB)return frogB;const sr=AC.sampleRate,notes=[[0,.11,1650,2150],[.2,.11,1700,2250],[.4,.12,1760,2320],[.62,.12,1820,2380],[.86,.55,2300,2520]],len=1.5,n=Math.floor(sr*len),b=AC.createBuffer(1,n,sr),d=b.getChannelData(0);
  for(const [at,dur,f0,f1] of notes){let ph=0;const i0=Math.floor(at*sr),m=Math.floor(dur*sr),trill=dur>.3;
    for(let i=0;i<m&&i0+i<n;i++){const u=i/m,f=f0+(f1-f0)*Math.sqrt(u);ph+=2*Math.PI*f/sr;const env=Math.min(1,u/.12)*Math.min(1,(1-u)/.25),am=trill?.55+.45*Math.sin(2*Math.PI*26*i/sr):1;d[i0+i]+=Math.sin(ph)*env*am}}
  return frogB=b}
function frogCall(P,g,delay=0){if(!ok())return;const s=AC.createBufferSource();s.buffer=frogBuf();s.playbackRate.value=rand(.93,1.07);const e=AC.createGain();e.gain.value=g;s.connect(e).connect(panAt(P,1.2,.3));s.start(AC.currentTime+delay)}
function igniteSound(P,big=1){if(!ok())return;swish(P,3200,2600,.35*big,.18);
  const t=AC.currentTime,s=AC.createBufferSource();s.buffer=nbuf();const l=AC.createBiquadFilter();l.type='lowpass';l.frequency.setValueAtTime(250,t+.12);l.frequency.exponentialRampToValueAtTime(1500,t+.45);
  const g=AC.createGain();g.gain.setValueAtTime(0,t+.12);g.gain.linearRampToValueAtTime(.4*big,t+.3);g.gain.exponentialRampToValueAtTime(.01,t+1.1);s.connect(l).connect(g).connect(panAt(P));s.start(t+.12,.8,1.2);
  for(let k=0;k<4;k++)tick(P,2600,.12,.03,.6+k*rand(.2,.5),3)}

/* ---------- puffs: steam, smoke, spray ---------- */
const puffs=[];for(let i=0;i<48;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:SOFT,transparent:true,depthWrite:false,opacity:0}));sp.visible=false;scene.add(sp);puffs.push({sp,life:0})}
let puffNext=0;
function puff(p,col,size,grow,vy,dur,op){const q=puffs[puffNext];puffNext=(puffNext+1)%puffs.length;q.sp.position.copy(p);q.sp.material.color.set(col);q.sp.visible=true;q.life=1;q.dur=dur;q.size=size;q.grow=grow;q.op=op;q.v=V3(rand(-.05,.05),vy,rand(-.05,.05))}
function updatePuffs(dt){for(const q of puffs){if(!q.sp.visible)continue;q.life-=dt/q.dur;if(q.life<=0){q.sp.visible=false;continue}q.sp.position.addScaledVector(q.v,dt);const k=1-q.life;q.sp.scale.setScalar(q.size*(1+q.grow*k*3));q.sp.material.opacity=q.op*Math.sin(Math.min(1,q.life)*Math.PI)}}

/* ---------- things within reach: the right hand touches them with the trigger; a click does the same on a screen ---------- */
const touchables=[];
function touchable(getPos,r,fn,ok_=()=>true,name=''){touchables.push({getPos,r,fn,ok:ok_,name})}
function clickTouchable(e){let best=null,bd=46;
  for(const t of touchables){if(!t.ok())continue;const v=t.getPos().clone().project(camera);if(v.z>1)continue;
    const d=Math.hypot((v.x+1)/2*innerWidth-e.clientX,(1-v.y)/2*innerHeight-e.clientY);if(d<bd){bd=d;best=t}}
  if(best){lastTouchAt=performance.now();best.fn(null);return true}return false}

/* ---------- where the visitor stands: steps and snap turns build one rigid offset ---------- */
let seated=false,prevCam=null,baseRef=null,offY=0,seatAt=0,seatOK=0;
const refM=new THREE.Matrix4(),_m4=new THREE.Matrix4(),_m4b=new THREE.Matrix4(),_rp=new THREE.Vector3(),_rq=new THREE.Quaternion(),_rs=new THREE.Vector3();
function applyRef(){if(!baseRef)return;refM.decompose(_rp,_rq,_rs);renderer.xr.setReferenceSpace(baseRef.getOffsetReferenceSpace(new XRRigidTransform({x:_rp.x,y:_rp.y,z:_rp.z},{x:_rq.x,y:_rq.y,z:_rq.z,w:_rq.w})))}
function shiftWorld(dx,dy,dz){refM.multiply(_m4.makeTranslation(dx,dy,dz));applyRef()}      // moves the visitor by (-dx,-dy,-dz)
function snapTurn(th){tut.turned++;const H=new THREE.Vector3();renderer.xr.getCamera().getWorldPosition(H);
  refM.multiply(_m4.makeTranslation(H.x,0,H.z)).multiply(_m4b.makeRotationY(-th)).multiply(_m4.makeTranslation(-H.x,0,-H.z));applyRef()}
// kneel on the cushion facing the garden, or get up again
function sitAt(spot,look){
  if(performance.now()-seatAt<800)return;seatAt=performance.now();
  startAudio();if(!seated){if(!realSnd('cushion_pat',ZABU_P))tick(ZABU_P,300,.2,.18,0,.8)}else tick(ZABU_P,420,.1,.12,0,1);
  if(renderer.xr.isPresenting){const h=new THREE.Vector3();renderer.xr.getCamera().getWorldPosition(h);
    const T=seated?STAND:spot,oy=offY;
    if(!seated){const hb=h.y+offY,want=spot.y;offY=hb>want+.2?hb-want:0}else offY=0;
    seated=!seated;walkV.set(0,0,0);seatOK=0;blink();shiftWorld(h.x-T.x,offY-oy,h.z-T.z);
    if(seated)showHint('Stay as long as you like.',act()==='pinch'?'Pinch at the cushion to stand.':'Push a stick, press A, or press the left trigger to stand.',8,null);return}
  if(!seated){prevCam={p:camera.position.clone(),t:controls.target.clone()};camera.position.copy(spot);controls.target.copy(look);seated=true}
  else{camera.position.copy(prevCam.p);controls.target.copy(prevCam.t);seated=false}
  controls.update()}

/* ---------- the stone lanterns ---------- */
function toggleLantern(L){startAudio();L.lit=!L.lit;L.litT=0;
  if(L.lit){if(!realSnd('lantern_light',L.fire))igniteSound(L.fire,.6);puff(L.fire,'#ffd9a0',.04,.8,.15,.7,.5)}
  else{if(!realSnd('lantern_out',L.fire))swish(L.fire,1800,600,.12,.35);puff(L.fire.clone().add(V3(0,.06,0)),'#d8d0c4',.03,1.2,.12,1.5,.4)}}
for(const L of LANTERNS)touchable(()=>L.fire,.26,()=>toggleLantern(L),()=>true,L.name);
const litCount=()=>LANTERNS.filter(L=>L.lit).length;

/* ---------- the bell: pull the rope; the log swings back, then into the bell ---------- */
let bellRung=0,bellAnim=-1,bellSwing=0;
function ringBell(){if(bellAnim>=0)return;bellAnim=0;startAudio();tick(ROPE,700,.1,.2,0,1)}
function updateBell(dt,t){
  if(bellAnim>=0){bellAnim+=dt;const a=bellAnim;
    striker.position.x=a<.6?.32*smooth(0,.6,a):a<.78?.32*(1-smooth(.6,.78,a))-.02:-.02+.02*smooth(.78,1.6,a);
    if(a>=.78&&a-dt<.78){bonsho(BELL_P);bellSwing=1;bellRung++;lastTouchAt=performance.now();buzzPattern(rSrc,[[0,.9,120],[180,.5,200],[480,.3,300],[900,.15,400],[1500,.08,500]]);for(let k=0;k<6;k++)puff(BELL_P.clone().add(V3(rand(-.3,.3),rand(-.3,.3),rand(-.3,.3))),'#d7ccb8',.03,.8,.02,1.2,.25)}
    if(a>1.8){bellAnim=-1;striker.position.x=0}}
  bellSwing=Math.max(0,bellSwing-dt*.12);bellPivot.rotation.z=.05*bellSwing*Math.sin(t*2.6);bellPivot.rotation.x=.02*bellSwing*Math.sin(t*2.1+1)}
touchable(()=>ROPE,.22,ringBell,()=>bellAnim<0,'bell rope');

/* ---------- the spring, the koi food, the maples ---------- */
touchable(()=>plug.position,.2,openSpring,()=>!waterOn,'spring plug');
touchable(()=>FOOD,.13,grabFood,()=>!foodHeld,'koi food');
touchable(()=>FOOD_HOME,.16,returnFood,()=>foodHeld,'koi food spot');
for(const m of MAPLES.filter(m=>inSite(m.x,m.z)))touchable(()=>m.touch,.3,()=>{startAudio();shakeMaple(m);if(!realSnd('leaf_rustle',m.touch))for(let i=0;i<4;i++)tick(m.touch,3500+Math.random()*1500,.08,.07,i*.06,1.2)},()=>true,'maple');

touchable(()=>TSUKU.clone().setY(.35),.24,()=>{startAudio();basinT=0;const P=TSUKU.clone().setY(.3);if(!realSnd('drip_land',P,'water')){drop(P);drop(P,.5,rand(.2,.4))}},()=>true,'water basin');

/* ---------- the tea house ---------- */
function toggleShoji(){shojiTarget=1-shojiTarget;startAudio();lastTouchAt=performance.now();const P=L2W(0,F+.9,1.45);shojiSlide(P)}
touchable(()=>SHOJI_OUT,.22,toggleShoji,()=>true,'shoji');
touchable(()=>SHOJI_IN,.22,toggleShoji,()=>playerInside,'shoji');
// the charcoal: lit by touch, burning down over about six real minutes
let fireLit=false,fireT=0,fuel=0,crackleT=0;
function touchHearth(){startAudio();
  if(!fireLit||fuel<.08){fireLit=true;fireT=0;fuel=1;if(!realSnd('hearth_light',HEARTH))igniteSound(HEARTH,1.2);puff(HEARTH,'#ffb070',.04,.6,.2,.8,.6);return}
  fuel=Math.min(1,fuel+.4);for(let i=0;i<5;i++)tick(HEARTH,1200+Math.random()*2400,.15,.04,i*.05,3);puff(HEARTH,'#ff9a50',.03,.6,.25,.9,.5)}
touchable(()=>HEARTH,.3,touchHearth,()=>true,'hearth');
// the kettle: heats over the charcoal, simmers, is lifted and poured into the bowl
let pourDwell=0,pourFrom=new THREE.Vector3(),pourTo=new THREE.Vector3(),kettleState='idle',kettleT=0,cupFill=0,teaWarm=0,steamT=0,kettleHeld=null,kettleLost=0,kettleHeldT=0,kettleQuietAt=0;
function kettleClank(){startAudio();if(!realSnd('kettle_clank',KETTLE)){tick(KETTLE,900,.3,.12,0,6);tone(KETTLE,320,.07,.25,'triangle')}}
function liftKettle(){kettleQuietAt=performance.now();kettleState='carried';kettleT=0;kettleClank();kettleHeld=renderer.xr.isPresenting?'vr':'mouse';if(kettleHeld==='vr')holdHint('You have the kettle.','Tip it over the tea bowl to pour.');kettleHeldT=0;kettleLost=0;if(kettleHeld==='mouse')startPour()}
function hangKettle(){kettleQuietAt=performance.now();kettleHeld=null;kettle.position.copy(KETTLE_HOME_L);kettle.rotation.set(0,0,0);pourLine.visible=false;kettleClank()}
function touchKettle(){
  if(kettleState==='carried'){hangKettle();kettleState='boiled';kettleT=30;return}
  if(kettleState==='pouring')return;
  if(kettleState==='boiled'){liftKettle();return}
  if(!fireLit||fuel<.08){touchHearth();return}
  if(kettleState==='idle'){kettleState='heating';kettleT=0;kettleClank()}}
function startPour(){const K=kettle.position,dx=CUP_L.x-K.x,dz=CUP_L.z-K.z,d=Math.hypot(dx,dz)||1;
  kettleState='pouring';kettleT=0;pourDwell=0;pourFrom.copy(kettle.position);pourTo.set(CUP_L.x-dx/d*.16,CUP_L.y+.24,CUP_L.z-dz/d*.16);kettle.rotation.set(0,-Math.atan2(dz/d,dx/d),0);
  if(!realSnd('tea_pour',CUP))swish(CUP,1700,800,.16,2.4)}
touchable(()=>KETTLE,.17,touchKettle,()=>!(kettleState==='carried'&&kettleHeld==='vr'),'kettle');
touchable(()=>KETTLE_HOOK,.22,()=>{hangKettle();kettleState='boiled';kettleT=30},()=>kettleState==='carried'&&kettleHeld==='vr','kettle hook');
touchable(()=>CUP,.12,()=>{startAudio();if(cupFill<=.02){tick(CUP,3000,.12,.05,0,6);return}
  if(!realSnd('tea_sip',CUP)){swish(CUP,900,500,.12,.5);tick(CUP,600,.1,.08,.5,2)}cupFill=Math.max(0,cupFill-.25)},()=>true,'tea bowl');
const cushionFree=()=>kettleState!=='pouring'&&kettleState!=='carried'&&performance.now()-kettleQuietAt>1500;
touchable(()=>ZABU_P,.22,()=>sitAt(SEAT,SEAT_LOOK),cushionFree,'cushion');
let andonOn=false;
touchable(()=>ANDON,.2,()=>{startAudio();andonOn=!andonOn;tick(ANDON,1600,.15,.04,0,4);if(andonOn&&!realSnd('lantern_light',ANDON))igniteSound(ANDON,.3)},()=>true,'paper lamp');
touchable(()=>RIN,.15,()=>{startAudio();rinStrike(RIN);buzzSrc(rSrc,.2,60)},()=>true,'bell bowl');
let ikeSway=0;
touchable(()=>IKEBANA,.2,()=>{startAudio();ikeSway=1;if(!realSnd('leaf_rustle',IKEBANA))for(let i=0;i<4;i++)tick(IKEBANA,3500+Math.random()*1500,.06,.07,i*.06,1.2)},()=>true,'maple branch');
let furinSwing=0;
touchable(()=>FURIN,.18,()=>{startAudio();furinSwing=1;furinChime(FURIN,1);setTimeout(()=>furinChime(FURIN,.5),rand(250,500))},()=>true,'wind bell');
// the cat purrs when stroked
let purr=0,catEar=0,catWag=0,meowCD=0;
function stroke(){startAudio();catEar=1;catWag=4;
  if(meowCD<=0){meowCD=2.2;const MP=catHead.getWorldPosition(new THREE.Vector3());if(!realSnd('cat_meow',MP))meow(MP)}
  if(!ok()||purr>0){purr=Math.max(purr,6);return}purr=6;
  if(SA&&SAstarted){setTimeout(()=>realSnd('cat_purr',cat.getWorldPosition(new THREE.Vector3())),1400);return}
  const P=cat.getWorldPosition(new THREE.Vector3()),t=AC.currentTime,s=AC.createBufferSource();s.buffer=nbuf();s.loop=true;
  const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=260;const g=AC.createGain();g.gain.value=0;
  const am=AC.createOscillator(),ag=AC.createGain();am.frequency.value=26;ag.gain.value=.22;am.connect(ag).connect(g.gain);
  const env=AC.createGain();env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(.9,t+.8);env.gain.setValueAtTime(.9,t+5);env.gain.linearRampToValueAtTime(0,t+6.5);
  s.connect(lp).connect(g).connect(env).connect(panAt(P,.4));s.start(t);am.start(t);s.stop(t+6.7);am.stop(t+6.7)}
touchable(()=>CAT,.22,stroke,()=>true,'cat');

/* ---------- the rake: it comes to the right hand whenever it points at the gravel and holds the trigger ---------- */
const RAKE_HOME=V3(GRAVEL.x1+.28,0,GRAVEL.z1+.22);
cyl(.025,.03,.9,RAKE_HOME.x+.06,.45,RAKE_HOME.z,M.bambooDry,8);
const rakeG=new THREE.Group();scene.add(rakeG);
function rakeHeads(g){const h=cyl(.014,.016,1.55,0,.8,0,M.woodLight,8,g);h.castShadow=true;
  const comb=new THREE.Group(),flat=new THREE.Group();g.add(comb,flat);
  bx(.34,.03,.04,0,.03,0,M.woodLight,comb);for(let k=-2;k<=2;k++)cyl(.008,.006,.06,k*.065,-.015,0,M.woodLight,6,comb,false);
  // the smoothing board: wider, a plain straight edge, darker with use
  bx(.44,.07,.018,0,.02,0,M.woodMid,flat);bx(.06,.05,.03,0,.07,0,M.woodLight,flat);
  return {comb,flat}}
const rakeHeadsHeld=rakeHeads(rakeG);
const RAKE_REST_Q=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,.4,-.32));
rakeG.position.copy(RAKE_HOME).add(V3(-.2,.0,0));rakeG.quaternion.copy(RAKE_REST_Q);
// the other rake leans on the far side of the same post
const restRakeG=new THREE.Group();scene.add(restRakeG);const rakeHeadsRest=rakeHeads(restRakeG);
restRakeG.position.copy(RAKE_HOME).add(V3(.32,0,.04));restRakeG.quaternion.setFromEuler(new THREE.Euler(0,-.4,.32));
const RAKE_SWAP_P=()=>restRakeG.localToWorld(_rsw.set(0,1.05,0));const _rsw=new THREE.Vector3();
function showTools(){const f=rake.tool==='flat';rakeHeadsHeld.comb.visible=!f;rakeHeadsHeld.flat.visible=f;rakeHeadsRest.comb.visible=f;rakeHeadsRest.flat.visible=!f}
const rake={lastAt:0,on:false,prev:null,head:new THREE.Vector3(),speed:0,idle:9,lastFresh:0,dir:new THREE.Vector3(1,0,0),aim:new THREE.Vector3(),aimOn:false,hover:0,tool:'comb',swaps:0};
showTools();
function swapRake(src){rake.tool=rake.tool==='comb'?'flat':'comb';rake.swaps++;rake.prev=null;showTools();hollowKnock(RAKE_HOME.clone().setY(.8));
  if(src)buzzSrc(src,.3,35);if(typeof onRakeSwap==='function')onRakeSwap()}
touchable(RAKE_SWAP_P,.24,()=>swapRake(rSrc),()=>!playerInside,'other rake');
const _rx=new THREE.Vector3(),_ry=new THREE.Vector3(),_rz=new THREE.Vector3(),_rm=new THREE.Matrix4(),_rq2=new THREE.Quaternion();
// the head touches down at p; the handle reaches back toward the hand
const ensoCv=document.createElement('canvas');ensoCv.width=ensoCv.height=160;const ensoTex=new THREE.CanvasTexture(ensoCv);ensoTex.colorSpace=THREE.SRGBColorSpace;
const enso=new THREE.Sprite(new THREE.SpriteMaterial({map:ensoTex,transparent:true,opacity:0,depthWrite:false,depthTest:false,fog:false,toneMapped:false}));enso.scale.setScalar(.2);enso.renderOrder=20;enso.visible=false;scene.add(enso);
let ensoPc=-1,ensoA=0,ensoDone=0,rakeMile=0;
function drawEnso(f,done){const x=ensoCv.getContext('2d'),c=80;x.clearRect(0,0,160,160);
  x.fillStyle='rgba(22,20,17,.55)';x.beginPath();x.arc(c,c,74,0,6.283);x.fill();
  x.lineCap='round';x.strokeStyle='rgba(240,234,222,.22)';x.lineWidth=9;x.beginPath();x.arc(c,c,52,0,6.283);x.stroke();
  x.strokeStyle=done?'#b9d68a':'#f4eee2';x.lineWidth=11;x.beginPath();x.arc(c,c,52,-1.571,-1.571+6.283*Math.max(.02,f));x.stroke();
  x.fillStyle='#f7f2e8';x.textAlign='center';x.textBaseline='middle';x.font='600 34px system-ui,sans-serif';x.fillText(done?'✓':Math.floor(f*100)+'%',c,c+1);ensoTex.needsUpdate=true}
function updateEnso(dt){const f=clamp(raked/RAKE_GOAL,0,1),pc=Math.floor(f*100),done=f>=1;
  if(pc!==ensoPc){ensoPc=pc;drawEnso(f,done)}
  // a soft chime each quarter of the way, and a small bloom when it is done
  const mile=Math.min(4,Math.floor(f*4+1e-6));if(mile>rakeMile){rakeMile=mile;if(mile<4)furinChime(rake.head.clone().setY(.5),.45);else{bloomSound(rake.head.clone().setY(.4));ensoDone=3}}
  const want=renderer.xr.isPresenting&&!playerInside&&(rake.on||frameNo-(rake.hoverF??-9)<=2||ensoDone>0)?1:0;ensoDone=Math.max(0,ensoDone-dt);
  ensoA+=(want-ensoA)*Math.min(1,dt*(want?6:2.5));enso.visible=ensoA>.02;enso.material.opacity=ensoA;
  if(enso.visible){const c=renderer.xr.getCamera();c.getWorldPosition(_ry);_rx.copy(rakeG.position).setY(.05);_rz.copy(_ry).sub(_rx).setY(0);
    const d=_rz.length();if(d>1e-3)_rz.multiplyScalar(1/d);enso.position.copy(_rx).addScaledVector(_rz,Math.min(.35,d*.3)).setY(.5+Math.min(.4,d*.08))}}
function rakeAt(p,hand,dt){
  if(!inGravel(p.x,p.z,-.02)||onIsland(p.x,p.z,.08)){rake.prev=null;return 0}
  let fresh=0;if(rake.prev&&rake.prev.distanceTo(p)<.6){fresh=rakeStroke(rake.prev.x,rake.prev.z,p.x,p.z,rake.tool==='flat');const d=p.clone().sub(rake.prev).setY(0);if(d.lengthSq()>1e-6)rake.dir.lerp(d.normalize(),.3).normalize();rake.speed=lerp(rake.speed,d.length()/Math.max(dt,1e-3),.3)}
  else rake.speed*=.8;
  rake.prev=(rake.prev||new THREE.Vector3()).copy(p);rake.on=true;rake.idle=0;rake.lastAt=performance.now();rake.head.copy(p);
  rakePose(p,hand,dt,.05,1);
  if(fresh>0)rake.lastFresh=performance.now();
  return fresh}
// the rake's pose: head at p (lifted by y), handle reaching back toward the hand
function rakePose(p,hand,dt,y,snap){_ry.copy(hand).sub(p);if(_ry.lengthSq()<.01)_ry.set(0,1,0);_ry.normalize();
  _rx.set(-rake.dir.z,0,rake.dir.x);_rz.crossVectors(_rx,_ry).normalize();_rx.crossVectors(_ry,_rz).normalize();
  _rm.makeBasis(_rx,_ry,_rz);rakeG.quaternion.slerp(_rq2.setFromRotationMatrix(_rm),Math.min(1,dt*18));
  if(snap)rakeG.position.copy(p).setY(y);else rakeG.position.lerp(_rz.copy(p).setY(y),Math.min(1,dt*14))}
// pointing at the gravel without holding: the rake hovers there, so you can see where it will touch down
function rakeHover(p,hand){if(rake.on)return;const now=performance.now(),dt=Math.min(.25,(now-(rake.hoverAt||0))/1000);rake.hoverAt=now;rake.hoverF=frameNo;rake.lastAt=Math.max(rake.lastAt,now-400);
  if(rakeG.position.distanceTo(_rz.copy(p).setY(.13))>1.2){rakeG.position.copy(_rz)}
  const d=_rz.copy(hand).sub(p).setY(0);if(d.lengthSq()>1e-4){d.normalize();rake.dir.lerp(d,Math.min(1,dt*6)).normalize()}rakePose(p,hand,dt,.13,0)}
function updateRakeIdle(dt){const away=(performance.now()-(rake.lastAt||0))/1000;rake.idle=away;if(away>.25){rake.on=false;rake.prev=null;rake.speed*=Math.exp(-dt*8)}
  if(rake.idle>1.2){rakeG.position.lerp(_rx.copy(RAKE_HOME).add(V3(-.2,0,0)),Math.min(1,dt*4));rakeG.quaternion.slerp(RAKE_REST_Q,Math.min(1,dt*4))}}
