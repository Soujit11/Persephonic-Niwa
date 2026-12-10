
/* ---------- the sun and its shadows over the garden ---------- */
sun.position.set(SITE.x,0,SITE.z).addScaledVector(SUN_DIR,22);sun.target.position.set(SITE.x,0,SITE.z);scene.add(sun.target);
sun.castShadow=true;{const sc=sun.shadow.camera;sc.left=-12.5;sc.right=12.5;sc.top=12.5;sc.bottom=-12.5;sc.near=2;sc.far=45;sun.shadow.mapSize.set(DEV.shadow,DEV.shadow);sun.shadow.bias=-.0005;sun.shadow.normalBias=.035}

/* ---------- the day: the garden's tending brings on dusk; the bell brings the night ---------- */
let dusk=0,night=0;
const SUN_DAY=new THREE.Color(1,.91,.8),SUN_DUSK=new THREE.Color(1,.64,.42),MOON=new THREE.Color(.6,.7,1);
function updateTime(dt){
  const target=bellRung?1:(raked>=RAKE_GOAL&&waterOn)?.75:.25*Math.min(1,raked/RAKE_GOAL)+(waterOn?.15:0);
  dusk+=(target-dusk)*Math.min(1,dt/22);
  const dk=smooth(0,.75,dusk);night=smooth(.75,1,dusk);
  skyMesh.material.uniforms.uDusk.value=dk;skyMesh.material.uniforms.uNight.value=night;
  sun.intensity=lerp(lerp(1.8,.9,dk),.42,night);   // moonlight: enough to find the paths on an LCD, still clearly nightsun.color.copy(SUN_DAY).lerp(SUN_DUSK,dk).lerp(MOON,night);
  hemi.intensity=lerp(lerp(.45,.26,dk),.21,night);
  scene.fog.color.copy(FOG_DAY).lerp(FOG_DUSK,dk).lerp(FOG_NIGHT,night);scene.fog.density=lerp(.03,.038,night);
  renderer.toneMappingExposure=lerp(lerp(1,.96,dk),.96,night);
  stars.material.opacity=night*.85;
  for(const c of clouds){c.material.color.setRGB(lerp(lerp(1,1,dk),.24,night),lerp(lerp(1,.72,dk),.26,night),lerp(lerp(1,.66,dk),.34,night));c.material.opacity=lerp(.8,.5,night)}
  const mk=Math.max(smooth(.3,.85,dusk)*.7,night);for(const m of mists){m.s.material.opacity=.2*mk*(.8+.2*Math.sin(performance.now()*.0003+m.ph));m.s.material.color.copy(FOG_DUSK).lerp(MIST_NIGHT,night).lerp(MIST_DAY,1-dk)}
  if(Math.abs(dusk-envDusk)>.12)refreshEnv(dusk)}

const MIST_DAY=new THREE.Color('#dcd6c8'),MIST_NIGHT=new THREE.Color('#7f8ba6'),mists=[];
for(const [x,z,w] of [[4.3,-3.6,6],[3.0,-1.8,4],[5.6,-5.2,4],[-3.5,-5.6,7],[-1,-8.6,6],[-7.4,-3,5],[1.6,-7,5],[-6.2,.4,5]]){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:SOFT,transparent:true,depthWrite:false,opacity:0}));
  s.position.set(x,.35,z);s.scale.set(w,1.1,1);scene.add(s);mists.push({s,ph:rand(0,9)})}
function updateBasin(dt){basinT+=dt;const k=Math.min(1,basinT/1.4);basinRing.scale.setScalar(.02+.19*k);basinRing.material.opacity=basinT<1.4?.4*(1-k):0;basinWater.position.y=.3+.004*Math.exp(-basinT*3)*Math.sin(basinT*30)}

/* ---------- lantern flames ---------- */
function updateLanterns(dt,t){const dark=Math.max(smooth(.2,.75,dusk),night);
  for(const L of LANTERNS){if(!L.lit){L.light.intensity=0;L.pm.emissiveIntensity=0;L.fl.material.opacity=0;L.halo.material.opacity=0;continue}
    L.litT+=dt;const on=Math.min(1,L.litT/.3),fl=.88+.08*Math.sin(t*13.7+L.fire.x)+.05*Math.sin(t*23.1+1.3)+.04*Math.sin(t*7.3);
    L.light.intensity=on*(.95+.05*Math.sin(t*1.7+L.fire.x))*(.6+2.4*dark);L.pm.emissiveIntensity=on*fl*(.8+1.8*dark);L.fl.material.opacity=on*.9;L.fl.scale.set(.05*fl,.08*fl,1);L.halo.material.opacity=on*fl*(.08+.32*dark)}}

/* ---------- the tea house through the day ---------- */
const _kp=new THREE.Vector3(),_kh=new THREE.Vector3();let lastSteam=0;
function updateTea(dt,t){
  playerInside=inRoom(renderer.xr.isPresenting?(renderer.xr.getCamera().getWorldPosition(_kh),_kh):camera.position);
  shojiOpen+=(shojiTarget-shojiOpen)*Math.min(1,dt*3.2);for(const s of shoji)s.m.position.x=lerp(s.x0,s.x1,shojiOpen);
  // the charcoal glows and slowly burns down
  if(fireLit){fireT+=dt;fuel=Math.max(0,fuel-dt/360);const on=Math.min(1,fireT/1.6),f=Math.min(1,fuel*1.3),fl=.93+.04*Math.sin(t*1.3)+.03*Math.sin(t*2.9+1);
    const glow=on*Math.max(.1,f);fireLight.intensity=(.3+2.2*glow)*fl;fireGlow.material.opacity=(.1+.35*glow)*fl;charM.emissiveIntensity=glow*(.55+.2*Math.sin(t*2.1));
    if(Math.random()<dt*1.2*f)puff(HEARTH.clone().add(V3(rand(-.1,.1),.05,rand(-.1,.1))),'#ffb060',.012,.3,.3,.8,.8);if(fuel<=0)fireLit=false}
  else{fireLight.intensity=0;fireGlow.material.opacity=0;charM.emissiveIntensity=0}
  // the kettle heats, sings softly, is carried, pours
  if(kettleState==='heating'){if(!fireLit)kettleT=Math.max(0,kettleT-dt);else kettleT+=dt;if(kettleT>4&&Math.random()<dt*(kettleT-3))puff(KSPOUT,'#f4f4f2',.03,1.2,.25,1.5,.4);if(kettleT>9){kettleState='boiled';kettleT=0}}
  else if(kettleState==='boiled'){kettleT+=dt;if(t-lastSteam>.14){lastSteam=t;puff(KSPOUT,'#ffffff',.035,1.6,.32,1.6,.5)}kettle.rotation.z=Math.sin(t*30)*.006}
  else if(kettleState==='carried'){kettleHeldT+=dt;
    if(kettleHeld==='vr'){kettle.getWorldPosition(_kh);_kh.y+=.13;const bp=rTip&&rTip.distanceTo(_kh)<.8?rTip:null;
      if(bp){kettleLost=0;kettle.position.copy(tea.worldToLocal(_kp.copy(bp)));kettle.position.y-=.13}else if((kettleLost+=dt)>2){hangKettle();kettleState='boiled';kettleT=30}}
    const K=kettle.position,hd=Math.hypot(K.x-CUP_L.x,K.z-CUP_L.z);
    if(hd<.24&&K.y>CUP_L.y+.05&&K.y<CUP_L.y+.6){if((pourDwell+=dt)>.35)startPour()}else{pourDwell=0;if(kettleHeldT>45){hangKettle();kettleState='boiled';kettleT=30}}}
  else if(kettleState==='pouring'){kettleT+=dt;kettle.position.lerpVectors(pourFrom,pourTo,smooth(0,.45,kettleT));const tilt=Math.min(1,kettleT/.5)*(kettleT<2.5?1:Math.max(0,1-(kettleT-2.5)*2.5));kettle.rotation.z=-.8*tilt;
    if(kettleT>.45&&kettleT<2.5){cupFill=Math.min(1,cupFill+dt/1.9);const sp=tea.worldToLocal(kettle.localToWorld(_kp.copy(SPOUT_L)));pourLine.visible=true;pourLine.position.copy(sp);pourLine.scale.y=Math.max(.02,sp.y-(CUP_L.y+.015+.045*cupFill))}
    else pourLine.visible=false;
    if(kettleT>3.1){kettleState='idle';teaWarm=1;hangKettle()}}
  kettle.getWorldPosition(KETTLE);kettle.localToWorld(KSPOUT.copy(SPOUT_L));
  teaWarm=Math.max(0,teaWarm-dt/180);teaSurf.visible=cupFill>.01;teaSurf.position.y=CUP_L.y+.015+.045*cupFill;
  if(cupFill>.01&&teaWarm>0&&Math.random()<dt*3*teaWarm)puff(CUP,'#ffffff',.022,1.4,.12,2,.3*teaWarm);
  // the paper lamp, the glow of the shoji at night, the room's daylight
  andonLight.intensity+=((andonOn?1.6:0)-andonLight.intensity)*Math.min(1,dt*4);andonPaper.emissiveIntensity=andonLight.intensity*.8;
  shojiM.emissiveIntensity=(andonOn?.55:0)*Math.max(.15,night)+(fireLit?.12*night:0);
  teaFill.intensity=lerp(.55,.1,Math.max(dusk*.6,night));
  // the cat breathes and flicks its tail; the wind bell's strip turns in the breeze; the branch settles
  const br=1+.04*Math.sin(t*1.6);catBody.scale.set(1.4,.65*br,1*br);catEar=Math.max(0,catEar-dt);catHead.rotation.z=catEar*.25*Math.sin(t*20);
  const wg=Math.min(1,catWag);catTail.rotation.z=Math.PI*.6+.08*Math.sin(t*.8)+(purr>0?.15*Math.sin(t*3):0)+.9*wg*Math.sin(t*7.5);catTail.rotation.y=.45*wg*Math.sin(t*3.7);
  catHead.position.y=.07+.045*wg;catWag=Math.max(0,catWag-dt);meowCD-=dt;purr=Math.max(0,purr-dt);cat.getWorldPosition(CAT);CAT.y+=.08;
  furinSwing=Math.max(0,furinSwing-dt*.5);furinStrip.rotation.x=(.12+.6*furinSwing)*Math.sin(t*1.7);furinStrip.rotation.z=(.08+.3*furinSwing)*Math.sin(t*1.3+1);
  ikeSway=Math.max(0,ikeSway-dt*.5);ikebana.rotation.z=.08*ikeSway*Math.sin(t*6);ikebana.rotation.x=.05*ikeSway*Math.cos(t*5)}

/* ---------- leaves coming down; fireflies over the pond at night ---------- */
const _lm=new THREE.Matrix4(),_lq=new THREE.Quaternion(),_le=new THREE.Euler();
function updateLeaves(dt,t){for(let i=0;i<DL;i++){const d=dls[i];d.y-=dt*d.vy;d.x+=Math.sin(t*.6+d.ph)*dt*.18;d.z+=Math.cos(t*.5+d.ph)*dt*.12;d.rx+=dt*d.vr;d.ry+=dt*d.vr*.7;
    const floor=inPond(d.x,d.z)?WATER_Y:groundBase(d.x,d.z);if(d.y<floor+.02){respawnLeaf(d)}
    _lm.compose(V3(d.x,d.y,d.z),_lq.setFromEuler(_le.set(d.rx,d.ry,0)),V3(.06,.06,.06));dlIM.setMatrixAt(i,_lm)}
  dlIM.instanceMatrix.needsUpdate=true}
const FN=90,ffPos=new Float32Array(FN*3),ffCol=new Float32Array(FN*3),ffs=[];
for(let i=0;i<FN;i++){const near=i<55,a=rand(0,6.283),r=near?rand(.5,3.2):rand(1,8);ffs.push({bx:near?POND.x+Math.cos(a)*r:SITE.x+Math.cos(a)*r,bz:near?POND.z+Math.sin(a)*r*.8:SITE.z+Math.sin(a)*r,by:rand(.2,1.8),ph:rand(0,99),sp:rand(.2,.5)})}
const ffGeo=new THREE.BufferGeometry();ffGeo.setAttribute('position',new THREE.BufferAttribute(ffPos,3));ffGeo.setAttribute('color',new THREE.BufferAttribute(ffCol,3));
const fireflies=new THREE.Points(ffGeo,new THREE.PointsMaterial({size:.03,map:SOFT,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));fireflies.frustumCulled=false;scene.add(fireflies);
// the fireflies come out with dusk, but only in numbers once the lanterns are lit
function updateFireflies(t){const k=smooth(.55,1,dusk)*(.12+.88*litCount()/LANTERNS.length);fireflies.visible=k>.02;if(!fireflies.visible)return;
  for(let i=0;i<FN;i++){const o=ffs[i];ffPos.set([o.bx+Math.sin(t*o.sp+o.ph)*.7,o.by+Math.sin(t*o.sp*1.3+o.ph*2)*.3,o.bz+Math.cos(t*o.sp*.8+o.ph)*.7],i*3);
    const b=k*(.3+.7*Math.max(0,Math.sin(t*1.4+o.ph*3)));ffCol.set([.75*b,.85*b,.35*b],i*3)}
  ffGeo.attributes.position.needsUpdate=ffGeo.attributes.color.needsUpdate=true}

if(new URLSearchParams(location.search).has('vrtest'))window.__dbg={THREE,renderer,scene,camera,reticles,rayLines,hintMesh,cueGlow,vignette,refM,
  GRAVEL,POND,BRIDGE,SITE,LANTERNS,ROPE,BELL_P,SHOJI_OUT,SHOJI_IN,HEARTH,KETTLE,KETTLE_HOOK,CUP,ZABU_P,SEAT,STAND,ENGAWA,ANDON,RIN,FURIN,CAT,FOOD_HOME,plug,tea,L2W,MAPLES,
  groundH,inPond,onBridge,inGravel,inSite,inRoom,gardenBlocked,teaLocal,act,handBusy,rayHit,
  get raked(){return raked},get coverDone(){return coverDone},get waterOn(){return waterOn},get flowT(){return flowT},get soPhase(){return soPhase},get soKnocks(){return soKnocks},
  get litCount(){return litCount()},get bellRung(){return bellRung},get shojiTarget(){return shojiTarget},get shojiOpen(){return shojiOpen},get playerInside(){return playerInside},
  get fireLit(){return fireLit},get kettleState(){return kettleState},get cupFill(){return cupFill},get seated(){return seated},get andonOn(){return andonOn},get purr(){return purr},
  get foodHeld(){return foodHeld},get flakesAlive(){return flakes.filter(f=>f.alive).length},get kettleHeld(){return kettleHeld},kois,attract,presses,ctrls,get rightDown(){return rightDown},onGravel,skipTut(){tut.i=TUT.length},get tutI(){return tut.i},
  
  get dusk(){return dusk},get night(){return night},get lastHint(){return window.__lastHint},get hint(){return hint},get guideStep(){return guideStep},
  get tutStep(){return tutorialOn()?TUT[tut.i].id:null},get hoverName(){return hoverItem&&hoverItem.name},get rTip(){return rTip},get rakeOn(){return rake.on},
  get rung(){return rung},set rung(v){rung=v;applyQuality()},set perfHold(v){perfHold=v},get gardenVisible(){return garden.visible},
  // the revival
  // round 10: the rake's hover and progress circle, glints, the reticle's colour, the floor's hysteresis, groove continuity
  touchables,skipTutorial(){tut.i=TUT.length},get kettle(){return kettle},get seatedNow(){return seated},
  get rakeTool(){return rake.tool},swapRake:()=>swapRake(null),get swapPos(){return RAKE_SWAP_P().clone()},
  get rakeHead(){return rakeG.position},get ensoA(){return ensoA},get glints(){return GLINTS.filter(g=>g.s.visible).length},retCol:()=>reticles.map(r=>r.visible?r.material.color.getHex():null),
  floorTest(x,z,fy){const s=floorY;floorY=fy;const v=floorUnder(x,z);floorY=s;return v},
  groove(z,x0,x1){const img=gbx.getImageData(0,0,GW,GH).data,win=Math.ceil(.16*PXM);let ok=0,n=0;
    for(let s=0;s<60;s++){const x=lerp(x0,x1,(s+.5)/60);if(onIsland(x,z,.2))continue;const [gx,gy]=toG(x,z),c=Math.round(gx);let dark=0,prev=false;
      for(let dy=-win;dy<=win;dy++){const yy=Math.round(gy)+dy;if(yy<0||yy>=GH)continue;const d=img[(yy*GW+c)*4]<80;if(d&&!prev)dark++;prev=d}n++;if(dark>=4)ok++}return n?ok/n:0},
  get lifeMean(){return lifeMean},lifeHere,get litterCleared(){return litterCleared},get litterTotal(){return LITTER.length},get clarity(){return clarity},get bloomed(){return bloomed},
  get bambooF(){return bambooF},get mapleV(){return MV.reduce((a,m)=>a+m.v,0)/MV.length},mapleOne:i=>MV[i].v,get fernCount(){return FERNS.length},canGrow,get fireflyGlow(){return fireflies.visible?smooth(.55,1,dusk)*(.12+.88*litCount()/LANTERNS.length):0},DEV,get hz(){return renderer.xr.getSession()?.frameRate},get shadowSize(){return sun.shadow.mapSize.x},get shadowType(){return renderer.shadowMap.type},handLights,
  // lay out every lesson and tea-room tip in both wordings; report any that overflow or run long
  textAudit(){const out=[],keep=lastHintArgs;
    for(const mode of ['press the right trigger','pinch']){actForce=mode;
      for(const t of TUT)out.push([t.a,t.b(),'5 of 5']);for(const t of INSIDE)out.push([t.a,(typeof t.b==='function'?t.b():t.b).replace('%',act()),'']);
      out.push(['The moss is waking.',growText(),'Each place you grow greens the moss around it.']);
      out.push(['You have the koi food.',mode==='pinch'?'Over the water, hold your pinch to scatter it.':'Over the water, hold the right trigger to scatter it.',mode==='pinch'?'Pinch at its place to put it back.':'Press A, or the right trigger at its place, to put it back.'])}
    actForce=null;const bad=[];for(const [a,b,c] of out){drawHint(a,b,c);const L=hintLayout;if(!L.fits||L.blocks.some(n=>n>3)||/^[a-z]/.test(b))bad.push(a+' / '+b)}
    if(keep)drawHint(...keep);return {count:out.length,bad}},get floorY(){return floorY},get vigA(){return vigA},get inWall(){return inWall},
  get tips(){return tips.length},get tipSrcs(){return tipSrc.map(s=>s&&s.handedness)},get frameNo(){return frameNo},
  toBase:v=>v.clone().applyMatrix4(refM),dirToBase:v=>v.clone().transformDirection(refM),
  head:()=>{const c=renderer.xr.isPresenting?renderer.xr.getCamera():camera,p=new THREE.Vector3(),d=new THREE.Vector3();c.getWorldPosition(p);c.getWorldDirection(d);return {p,d}}};
const SLOW=new URLSearchParams(location.search).has('slow');   // the emulator trial on a software renderer: smaller frames, no shadows, simulation keeps wall-clock time
if(SLOW){renderer.xr.setFramebufferScaleFactor(.25);renderer.shadowMap.enabled=false;renderer.setPixelRatio(.5)}
let soKnocks=0;{const k0=shishiKnock;shishiKnock=function(){soKnocks++;k0()}}

const clock=new THREE.Clock();let lastPct=-1;
renderer.setAnimationLoop((time,frame)=>{
  const dt=Math.min(clock.getDelta(),SLOW?.4:.05),t=time*.001;uTime.value=t;
  if(!renderer.xr.isPresenting)controls.update();
  collectPoints(frame);if(frame){readSticks(frame,dt);followGround(dt);unstick(dt);updatePresses(dt)}
  updateRakeIdle(dt);updateEnso(dt);rakeNote();flushGravel();
  const pct=Math.round(raked*100);if(pct!==lastPct){lastPct=pct;rakedEl.textContent=pct+'%'}
  updateTime(dt);updateLanterns(dt,t);updateBell(dt,t);updateSpring(dt,t);updateRevival(dt);updateGlints(dt,t);updateKoi(dt,t);updateFood(dt,t);updateRipples(dt);
  updateTea(dt,t);updateBasin(dt);updatePuffs(dt);updateLeaves(dt,t);updateFireflies(t);
  updatePlayer(dt);updateListener();updateAmbience(dt);updateSatie();updateHover(t);updateReticles();vrGuide(dt,t);
  governPerf(dt,frame);updateVignette(dt);updateSealed();if(shadowsDue())renderer.shadowMap.needsUpdate=true;
  renderer.render(scene,camera)});

// for screenshots and checks: place the camera, set the hour, rake a few strokes
// ?audiolab: render any built-in sound offline, to check its level and shape without a headset
if(new URLSearchParams(location.search).has('audiolab')){

  const LAB={
    bell:()=>bonsho(BELL_P),
    shishi:()=>{splash(SO_P.clone().setY(WATER_Y+.05),.2,.6)},
    knock:()=>hollowKnock(SO_P),
    furin:()=>furinChime(FURIN,1),
    rin:()=>rinStrike(RIN),
    drop:()=>{const P=TSUKU.clone().setY(.3);drop(P);drop(P,.5,.3)},
    meow:()=>meow(CAT),
    shoji:()=>shojiSlide(SHOJI_OUT),
    rake:()=>{const v=rakeVoice(V3(-3,0,-5)),t=AC.currentTime;for(const [a,b,sp] of [[.2,1.3,.6],[1.8,3.2,1]]){v.g.gain.setTargetAtTime(Math.min(.3,.07+sp*.28),t+a,.03);v.s.playbackRate.setValueAtTime(.75+sp*.5,t+a);v.g.gain.setTargetAtTime(0,t+b,.08)}},
    simmer:()=>{const v=simmerVoice(KETTLE_HOOK);v.g.gain.setTargetAtTime(.2,AC.currentTime,.8);for(let i=0;i<24;i++)bubble(v.pan,AC.currentTime+rand(1,6),rand(300,700),.035)},
    crickets:()=>{let d=0;for(let i=0;i<7;i++){chirp(CRICKETS[i%3].p,.05,d);d+=rand(.5,1.3)}},
    steps:()=>{['grass','grass','stone','stone','wood','wood'].forEach((s,i)=>footstep(V3(0,0,0),s,i*.5))},
    lantern:()=>igniteSound(V3(0,1,0),.6),
    bloom:()=>bloomSound(V3(0,.1,-1)),
    grow:()=>growSound(V3(0,.2,-1)),
    frog:()=>{frogCall(V3(0,.1,-1.2),.05);frogCall(V3(.6,.1,-1.5),.035,1.9)},
    verb:()=>noiseHit(verbOut,'highpass',100,.7,1,.008,AC.currentTime+.05),
    room:()=>noiseHit(verbRoom,'highpass',100,.7,1,.008,AC.currentTime+.05),
  };
  window.__audioLab={names:Object.keys(LAB),async render(name,secs=4,rate=44100){
    const keep={AC,master,insideBus,verbOut,verbRoom,noiseBuf,gravelB,chirpB,muted,RENDER};
    const off=new OfflineAudioContext(2,Math.ceil(rate*secs),rate);
    AC=off;noiseBuf=gravelB=chirpB=null;muted=false;RENDER=true;buildBuses(off.destination);master.gain.value=MASTER;insideBus.gain.value=1;
    try{LAB[name]()}finally{({AC,master,insideBus,verbOut,verbRoom,noiseBuf,gravelB,chirpB,muted,RENDER}=keep)}
    const buf=await off.startRendering(),L=buf.getChannelData(0),R=buf.getChannelData(1),n=L.length,i16=new Int16Array(n*2);let peak=0,ss=0;
    for(let i=0;i<n;i++){const a=L[i],b=R[i];peak=Math.max(peak,Math.abs(a),Math.abs(b));ss+=a*a+b*b;i16[2*i]=Math.max(-1,Math.min(1,a))*32767;i16[2*i+1]=Math.max(-1,Math.min(1,b))*32767}
    const u8=new Uint8Array(i16.buffer);let bin='';for(let i=0;i<u8.length;i+=32768)bin+=String.fromCharCode.apply(null,u8.subarray(i,i+32768));
    return {name,rate,peak,rms:Math.sqrt(ss/(2*n)),pcm:btoa(bin)}}};
}
// ?textlab: place a guide panel exactly where a headset shows it, and render it at a headset's sharpness
if(QS.has('textlab')){const eye=V3(0,1.6,.4),fwd=V3(-.25,0,-1).normalize();   // the starting spot, facing the pagoda and the bright sky
  window.__textLab={place(a,b,c='',scale=DEV.text){drawHint(a,b,c);hint=null;hintMesh.scale.setScalar(scale);
      hintMesh.position.copy(eye).addScaledVector(fwd,1.6).setY(eye.y-.23);hintMesh.lookAt(eye.x,hintMesh.position.y,eye.z);hintMesh.material.opacity=.95;hintMesh.visible=true},
    view(ppd,degW=52,degH=27){const keep=renderer.getSize(new THREE.Vector2()),pr=renderer.getPixelRatio(),fov=camera.fov,asp=camera.aspect;
      renderer.setPixelRatio(1);renderer.setSize(Math.round(degW*ppd),Math.round(degH*ppd),false);camera.position.copy(eye);camera.fov=degH;camera.aspect=degW/degH;camera.updateProjectionMatrix();
      camera.lookAt(hintMesh.position.x,eye.y-.12,hintMesh.position.z);hintMesh.visible=true;hintMesh.material.opacity=.95;renderer.render(scene,camera);const url=renderer.domElement.toDataURL('image/png');
      renderer.setPixelRatio(pr);renderer.setSize(keep.x,keep.y,false);camera.fov=fov;camera.aspect=asp;camera.updateProjectionMatrix();return url},
    hintCanvas(){return hintCv.toDataURL('image/png')}}}
/* ---------- inside with every shoji shut, the garden can't be seen: don't draw it ----------
   The garden's objects move into one group that is hidden while the room is sealed. Lights stay put
   (hiding one would rebuild every shader), and nothing else changes: positions and touch targets are the same. */
const garden=new THREE.Group();garden.name='garden';
for(const o of scene.children.slice(OUTDOOR_FROM,OUTDOOR_TO)){let lit=false;o.traverse(c=>{if(c.isLight)lit=true});if(!lit)garden.add(o)}
scene.add(garden);
let sealed=false;
function updateSealed(){const s=playerInside&&shojiOpen<.02&&shojiTarget===0;if(s!==sealed){sealed=s;garden.visible=!s;renderer.shadowMap.needsUpdate=true}}
window.__niwa={loud:measureLoud,
  // a player's-eye camera (field of view in degrees, vertical), and what the last frame cost
  eye(p,t,fov=90){camera.fov=fov;camera.updateProjectionMatrix();camera.position.set(...p);controls.target.set(...t);controls.update()},
  spots(){const v=w=>[w.x,w.y,w.z];return {teaStand:[v(STAND.clone().setY(STAND.y+1.6)),v(SEAT_LOOK)],teaSeat:[v(SEAT),v(SEAT_LOOK)],engawa:[v(ENGAWA.clone().setY(ENGAWA.y+1.6)),v(SHOJI_OUT)]}},
  // which objects the camera draws from here, grouped by what they belong to (for chasing draw calls)
  breakdown(){const fr=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)),by={};let cast=0;
    scene.traverseVisible(o=>{if(!(o.isMesh||o.isPoints||o.isSprite||o.isLine))return;if(o.castShadow)cast++;if(o.frustumCulled&&o.geometry&&!o.isSprite){o.geometry.boundingSphere||o.geometry.computeBoundingSphere();if(!fr.intersectsObject(o))return}
      let g=o,path=[];while(g.parent&&g.parent!==scene){g=g.parent}const k=(g===o?'(scene)':(g.name||g.type))+' / '+(o.isInstancedMesh?'instanced':o.isSprite?'sprite':o.type)+' '+(o.material?.type||'');by[k]=(by[k]||0)+1});
    return {cast,by:Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,14)}},
  stats(){const i=renderer.info;let lights=0,meshes=0;scene.traverse(o=>{if(o.isLight)lights++;if(o.isMesh&&o.visible)meshes++});
    return {calls:i.render.calls,tris:i.render.triangles,geometries:i.memory.geometries,textures:i.memory.textures,programs:i.programs?.length,lights,meshes}},look(p,t){camera.position.set(...p);controls.target.set(...t);controls.update()},setDusk(v){dusk=v},rake(n=6){for(let k=0;k<n;k++){const z=lerp(GRAVEL.z0+.4,GRAVEL.z1-.4,k/(n-1));rakeStroke(GRAVEL.x0+.3,z,GRAVEL.x1-.3,z)}gDirty=true;gUpT=0},touch(name,i=0){const t=touchables.filter(x=>x.name===name)[i];if(t&&t.ok()){t.fn(null);return true}return false},names:()=>[...new Set(touchables.map(t=>t.name))],
  grow:(x,z)=>plantFern(x,z),fastForward:sec=>{for(let i=0;i<sec/.2;i++){updateSpring(.2,performance.now()/1000);updateRevival(.2)}},revival:()=>({life:+lifeMean.toFixed(3),floor:+lifeU.uLifeFloor.value.toFixed(3),clarity:+clarity.toFixed(3),bloomed,ferns:FERNS.length,maples:+(MV.reduce((a,m)=>a+m.v,0)/MV.length).toFixed(3),litter:litterCleared+'/'+LITTER.length,bamboo:+bambooF.toFixed(3)}),
  state:()=>({raked,waterOn,lit:litCount(),bellRung,dusk,shojiTarget,fireLit,kettleState})};
if(statusEl.textContent==='Laying out the garden…')statusEl.textContent='Drag across the gravel to rake it.';
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
</script>
<script type="module">
// Emulator trial: only with ?vrtest in the address. Loads Meta's IWER Quest emulator and ./vrtest.js; does nothing otherwise.
if(new URLSearchParams(location.search).has('vrtest')){const lib=await import('https://cdn.jsdelivr.net/npm/iwer/+esm'),pick={quest1:'oculusQuest1',quest2:'metaQuest2',pro:'metaQuestPro',quest3:'metaQuest3',glasses:'metaVRGlasses'}[new URLSearchParams(location.search).get('device')]||'metaQuest3';const d=new lib.XRDevice(lib[pick]||lib.metaQuest3);d.installRuntime({forceInstall:true});window.xrDevice=d;await window.__setupVR?.();if(!new URLSearchParams(location.search).has('manual'))await import('./vrtest.js')}
</script>
</body>
</html>
