
/* ---------- VR pointing: the left hand steps you where it points; the right hand rakes, touches and calls the koi ---------- */
const reticles=[0,1].map(()=>{const r=new THREE.Mesh(new THREE.RingGeometry(.13,.17,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xfff6e0,transparent:true,opacity:.7,depthWrite:false}));r.visible=false;scene.add(r);return r});
const ctrls=[0,1].map(i=>{const c=renderer.xr.getController(i);scene.add(c);c.addEventListener('connected',e=>{c.userData.src=e.data});c.addEventListener('disconnected',()=>{c.userData.src=null});c.addEventListener('selectstart',()=>onPinch(c));c.addEventListener('selectend',()=>onRelease(c));return c});
const _q=new THREE.Quaternion(),_ro=new THREE.Vector3(),_rd=new THREE.Vector3();
function rayHit(c){
  _ro.setFromMatrixPosition(c.matrixWorld);_rd.set(0,0,-1).applyQuaternion(_q.setFromRotationMatrix(c.matrixWorld));
  if(_rd.y>-.08||_ro.lengthSq()===0)return null;
  const below=t=>_ro.y+_rd.y*t<=groundH(_ro.x+_rd.x*t,_ro.z+_rd.z*t);let a=0;
  for(let t=.1;t<=12;t+=.08){if(below(t)){let lo=a,hi=t;for(let k=0;k<6;k++){const m=(lo+hi)/2;if(below(m))hi=m;else lo=m}
    const x=_ro.x+_rd.x*hi,z=_ro.z+_rd.z*hi;return new THREE.Vector3(x,groundH(x,z),z)}a=t}
  return null}
const onGravel=h=>inGravel(h.x,h.z,-.02)&&!onIsland(h.x,h.z,.05);
const onWater=h=>inPond(h.x,h.z)&&!onBridge(h.x,h.z);
let lastTouchAt=0,rTip=null,rSrc=null,rightDown=false;
function handBusy(){return !!(kettleHeld==='vr'||foodHeld||hoverItem||performance.now()-lastTouchAt<700)}
let hoverItem=null,hoverPrev=null;
const hoverGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:SOFT,color:0xfff2d0,transparent:true,opacity:0,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,fog:false,toneMapped:false}));
hoverGlow.renderOrder=21;hoverGlow.visible=false;scene.add(hoverGlow);
function updateHover(t){hoverItem=null;
  if(renderer.xr.isPresenting&&rTip){let bd=1e9;const holding=kettleHeld==='vr'||foodHeld;
    for(const it of touchables){if(!it.ok()||(holding&&!/ (hook|spot)$/.test(it.name)))continue;const P=it.getPos(),d=P.distanceTo(rTip),q=d/(it.r+.06);if(q<1&&q<bd){bd=q;hoverItem=it;hoverGlow.position.copy(P)}}}
  if(hoverItem&&hoverItem!==hoverPrev)buzzSrc(rSrc,.08,12);hoverPrev=hoverItem;
  hoverGlow.visible=!!hoverItem;if(hoverItem){hoverGlow.material.opacity=.45+.15*Math.sin(t*5);hoverGlow.scale.setScalar(.12)}}
const presses=new Map();
function onPinch(c){const src=c.userData.src;if(!renderer.xr.isPresenting||!src)return;startAudio();
  if(src.handedness==='left'){if(seated){sitAt(STAND,SEAT_LOOK);buzzSrc(src,.3,30);presses.set(c,{t0:performance.now(),done:true});return}
    presses.set(c,{t0:performance.now(),move:true,done:false});return}
  rightDown=true;
  if(hoverItem){const it=hoverItem;lastTouchAt=performance.now();it.fn(rTip);if(it.name==='cat')purrBuzzSrc(src);else buzzSrc(src,.45,35);presses.set(c,{t0:performance.now(),done:true});return}
  if(kettleHeld==='vr'||foodHeld){presses.set(c,{t0:performance.now(),done:true});return}
  if(seated)return;
  presses.set(c,{t0:performance.now(),act:0,done:false})}
let moveTipT=0;
function onRelease(c){const src=c.userData.src;if(src&&src.handedness!=='left')rightDown=false;const st=presses.get(c);presses.delete(c);if(!st||st.done||seated||!renderer.xr.isPresenting)return;
  if(!st.move){if(st.act<=0&&!tutorialOn()&&performance.now()-moveTipT>20000){moveTipT=performance.now();showHint('Move with your left hand.','Point it where you want to go and '+moveAct()+'.',6,null)}return}
  const h=rayHit(c);if(h)stepTo(h,src)}
// the right hand, held: rake where it points on the gravel, call the koi where it points on the water
function updatePresses(dt){if(!rake.on)rake.aimOn=false;
  for(const [c,st] of presses){if(st.done||st.move||!c.userData.src||playerInside)continue;
    const h=rayHit(c);if(!h)continue;const src=c.userData.src;
    if(onGravel(h)&&tutAllows('rake')){if(!rake.prev||!rake.aimOn)rake.aim.copy(h);else rake.aim.lerp(h,1-Math.exp(-dt*16));rake.aimOn=true;const fresh=rakeAt(rake.aim,_ro,dt);st.act+=dt;tut.raked+=fresh;if(rake.speed>.05)buzzSrc(src,Math.min(.22,.04+rake.speed*.12),22)}
    else if(onWater(h)){attract.on=true;attract.p.set(h.x,WATER_Y,h.z);attract.t=.5;st.act+=dt;if(Math.random()<dt*2.5)ripple(h.x,h.z,.3,1.4);if(Math.random()<dt*3)buzzSrc(src,.05,15)}
    // on bare moss, holding grows ferns and moss cushions where you point, a few each second
    else if(tutAllows('rake')&&canGrow(h.x,h.z)){st.act+=dt;st.growT=(st.growT||0)+dt;if(st.growT>.24){st.growT=0;if(plantNear(h.x,h.z))buzzSrc(src,.12,30)}}}}

/* ---------- where the visitor may go ---------- */
function gardenBlocked(x,z){
  if(onBridge(x,z))return false;
  if(inPond(x,z))return 'pond';
  if(inGravel(x,z,-.05))return 'gravel';
  const [tl,tz]=teaLocal(x,z);
  if(Math.abs(tl)<1.54&&Math.abs(tz)<1.54){if(Math.abs(tl)<ROOM_IN.x&&Math.abs(tz)<ROOM_IN.z)return false;if((shojiTarget>0||shojiOpen>.35)&&Math.abs(tl)<.64&&tz>.7)return false;return 'tea'}
  const [bl,bz]=bellLocal(x,z);if(Math.abs(bl)<.98&&Math.abs(bz)<.98)return 'bell';
  for(const L of LANTERNS)if(Math.hypot(x-L.foot.x,z-L.foot.z)<.3)return 'lantern';
  if(Math.hypot(x-TSUKU.x,z-TSUKU.z)<.36)return 'lantern';
  return false}
let blockT=0;
function blockHint(why){if(performance.now()-blockT<9000)return;blockT=performance.now();
  if(why==='gravel')showHint('The gravel is for raking.','Walk the stepping stones around it.',5,null);
  else if(why==='pond')showHint('The pond is deep.','Cross by the long stone bridge.',5,null);
  else if(why==='tea'&&!shojiTarget)showHint('The shoji is closed.','Slide it open at its middle edge.',6,cueShoji);
  else if(why==='edge')showHint('The garden ends at the fence.','Turn back toward the pagoda.',5,null)}
const _sl0=new THREE.Vector3(),_sl1=new THREE.Vector3(),_cue=new THREE.Vector3();
// from inside the room: where a step toward h leaves it (null if it goes out through the open shoji)
function roomExit(h){
  const c=renderer.xr.getCamera();c.getWorldPosition(_sl0);tea.worldToLocal(_sl0);tea.worldToLocal(_sl1.copy(h));
  const dx=_sl1.x-_sl0.x,dz=_sl1.z-_sl0.z;let k=1;
  if(Math.abs(dx)>1e-6)k=Math.min(k,((dx>0?1.45:-1.45)-_sl0.x)/dx);
  let kz=1;if(Math.abs(dz)>1e-6)kz=((dz>0?1.45:-1.45)-_sl0.z)/dz;
  const viaFront=dz>0&&kz<=k,ex=_sl0.x+dx*kz;
  if(viaFront&&shojiTarget>0&&Math.abs(ex)<.5)return null;
  k=Math.max(0,Math.min(k,kz));
  const l=V3(_sl0.x+dx*k,F,_sl0.z+dz*k);l.x=clamp(l.x,-ROOM_IN.x,ROOM_IN.x);l.z=clamp(l.z,-ROOM_IN.z,ROOM_IN.z);return tea.localToWorld(l)}
function stepTo(h,src){
  const no=why=>{tick(h,300,.05,.12,0,1);buzzSrc(src,.15,20);if(why)blockHint(why)};
  if(playerInside&&!inRoom(_cue.set(h.x,F+1,h.z))){const e=roomExit(h);
    if(e){renderer.xr.getCamera().getWorldPosition(_sl1);if(Math.hypot(e.x-_sl1.x,e.z-_sl1.z)<.25)return no();h.copy(e)}}
  if(!inSite(h.x,h.z))return no('edge');
  if(!playerInside&&inRoom(_cue.set(h.x,F+1,h.z))&&!shojiTarget)return no('tea');
  if(inRoom(_cue.set(h.x,F+1,h.z))){const l=tea.worldToLocal(_cue.set(h.x,F,h.z));l.x=clamp(l.x,-ROOM_IN.x,ROOM_IN.x);l.z=clamp(l.z,-ROOM_IN.z,ROOM_IN.z);h.copy(tea.localToWorld(l))}
  else{const why=gardenBlocked(h.x,h.z);if(why)return no(why)}
  teleportTo(h);buzzSrc(src,.25,25)}
function teleportTo(T){tut.stepped++;const h=new THREE.Vector3();renderer.xr.getCamera().getWorldPosition(h);shiftWorld(h.x-T.x,0,h.z-T.z);tick(T,600,.08,.2,0,.8)}
const rayLines=[0,1].map(()=>{const g=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3(0,0,-1)]);
  const l=new THREE.Line(g,new THREE.LineBasicMaterial({color:0xfff6e0,transparent:true,opacity:.22,depthWrite:false,fog:false}));l.frustumCulled=false;l.visible=false;scene.add(l);return l});
function updateReticles(){const busy=renderer.xr.isPresenting&&handBusy();ctrls.forEach((c,i)=>{const r=reticles[i],ln=rayLines[i];
  const left=c.userData.src&&c.userData.src.handedness==='left',st=presses.get(c);
  if(!renderer.xr.isPresenting||seated||(!left&&(busy||playerInside))){r.visible=ln.visible=false;return}
  const h=rayHit(c);r.visible=ln.visible=!!h;if(!h)return;
  const aim=left&&st&&st.move;r.scale.setScalar(aim?1.35:1);r.rotation.y=0;r.material.opacity=.7;
  let col=left?(aim?0xffe2a8:(gardenBlocked(h.x,h.z)&&!inRoom(_cue.set(h.x,F+1,h.z))?0x9a8f80:0xfff6e0)):onGravel(h)?0xeadcc0:onWater(h)?0x9fd6e8:0xcfd8d0;
  if(!left&&onGravel(h)&&tutAllows('rake')){if(!st)rakeHover(h,_ro);r.scale.set(rake.tool==='flat'?1.4:1.05,1,rake.tool==='flat'?.2:.32);r.rotation.y=Math.atan2(-rake.dir.x,-rake.dir.z)}
  else if(!left&&!onWater(h)&&tutAllows('rake')){if(canGrow(h.x,h.z)){col=0x9edb6e;const pz=1.1+.12*Math.sin(performance.now()/180);r.scale.setScalar(pz);r.material.opacity=.9}else{col=0x8c8a80;r.material.opacity=.45}}
  r.position.copy(h);r.position.y+=onGravel(h)?.04:.02;r.material.color.setHex(col);
  const a=ln.geometry.attributes.position;a.setXYZ(0,_ro.x,_ro.y,_ro.z);a.setXYZ(1,h.x,h.y+.02,h.z);a.needsUpdate=true;ln.material.color.setHex(col)})}

/* ---------- the guide: words fade in near your gaze, a soft glow marks what to reach for ---------- */
const hintCv=document.createElement('canvas');hintCv.width=1152;hintCv.height=512;
const hintTex=new THREE.CanvasTexture(hintCv);hintTex.colorSpace=THREE.SRGBColorSpace;
const hintMesh=new THREE.Mesh(new THREE.PlaneGeometry(1.18,.525),new THREE.MeshBasicMaterial({map:hintTex,transparent:true,opacity:0,depthWrite:false,depthTest:false,fog:false,toneMapped:false}));
// larger words on the lower-resolution Quest and Quest 2 screens
hintMesh.scale.setScalar(DEV.text);
hintMesh.renderOrder=20;hintMesh.visible=false;hintMesh.frustumCulled=false;scene.add(hintMesh);
const cueGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:SOFT,color:0xffe9bf,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,toneMapped:false}));
cueGlow.visible=false;cueGlow.renderOrder=19;scene.add(cueGlow);
const _hp=new THREE.Vector3(),_hd=new THREE.Vector3(),_hw=new THREE.Vector3(),_ht=new THREE.Vector3();
const ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
let hint=null,hintAge=0,hintFollow=false,guideStep=0,guideIdle=0,xrAge=0,insideTip=0;
const HF='"Zen Kaku Gothic New", "Hiragino Sans", "Segoe UI", sans-serif';
document.fonts?.load(`500 60px ${HF}`).catch(()=>{});document.fonts?.load(`400 34px ${HF}`).catch(()=>{});
// Text sits left-aligned on a soft ink wash. Lines fill to about 54 characters and are never squeezed;
// if the last line would be one word or a scrap, the lines are evened out instead. Short joining words
// ride with the word after them, so no line ends on "the" or "to". Type steps by 1.6, lines sit at 150%.
// articles and prepositions travel with the word after them (joined before wrapping, with an ordinary space)
const GLUE=new Set(['a','an','the','to','at','of','for','in','on','by','with','your','its']);
// a few pairs that read as one thing are never split across lines
const KEEP=['tea house','left hand','right hand','left trigger','right trigger','bell pavilion','koi food','paper lamp'];
function tokens(text){for(const k of KEEP)text=text.split(k).join(k.replace(' ','\u0001'));const out=[];let carry='';for(const w0 of text.split(' ')){const w=w0.replace(/\u0001/g,' ');if(GLUE.has(w.toLowerCase())){carry+=w+' ';continue}out.push(carry+w);carry=''}if(carry)out.push(carry.trim());return out}
function wrap(x,text,max){const words=tokens(text);
  const greedy=w=>{const L=[];let cur='';for(const wd of words){const t=cur?cur+' '+wd:wd;if(cur&&x.measureText(t).width>w){L.push(cur);cur=wd}else cur=t}L.push(cur);return L};
  let L=greedy(max);const last=L[L.length-1];
  if(L.length>1&&(!/ /.test(last)||x.measureText(last).width<max*.3)){const n=L.length;let lo=max*.35,hi=max;for(let k=0;k<14;k++){const mid=(lo+hi)/2;if(greedy(mid).length>n)lo=mid;else hi=mid}L=greedy(hi)}
  return L}
const HT={font:`500 64px ${HF}`,lh:84},HB={font:`400 40px ${HF}`,lh:60},HC={font:`500 30px ${HF}`,lh:44};
let lastHintArgs=null,hintLayout=null;
function drawHint(a,b,c){lastHintArgs=[a,b,c];const x=hintCv.getContext('2d'),W=1152,H=512,MAX=1000,PAD=52;x.clearRect(0,0,W,H);x.textAlign='left';x.textBaseline='middle';
  x.font=HT.font;const tl=wrap(x,a,MAX);let wm=Math.max(...tl.map(l=>x.measureText(l).width));
  x.font=HB.font;const bl=b?wrap(x,b,MAX):[];for(const l of bl)wm=Math.max(wm,x.measureText(l).width);
  x.font=HC.font;const cl=c?wrap(x,c,MAX):[];for(const l of cl)wm=Math.max(wm,x.measureText(l).width);
  const g1=bl.length?14:0,g2=cl.length?12:0,h=tl.length*HT.lh+g1+bl.length*HB.lh+g2+cl.length*HC.lh;
  hintLayout={lines:[...tl,...bl,...cl],widest:wm,max:MAX,blocks:[tl.length,bl.length,cl.length],fits:wm<=MAX&&h<=H-40};
  // a soft wash of sumi ink behind the words, so they read against bright sky and busy leaves alike
  const pw=Math.min(W-30,wm+PAD*2),ph=Math.min(H-30,h+52),px=(W-pw)/2,py=(H-ph)/2,tx=px+PAD;
  x.save();x.shadowColor='rgba(22,20,17,.75)';x.shadowBlur=30;x.fillStyle='rgba(22,20,17,.6)';x.beginPath();x.roundRect(px,py,pw,ph,30);x.fill();x.restore();
  let y=(H-h)/2;x.shadowColor='rgba(16,14,12,.6)';x.shadowBlur=6;
  x.fillStyle='#f7f2e8';x.font=HT.font;for(const l of tl){x.fillText(l,tx,y+HT.lh/2);y+=HT.lh}y+=g1;
  x.fillStyle='rgba(240,234,222,.94)';x.font=HB.font;for(const l of bl){x.fillText(l,tx,y+HB.lh/2);y+=HB.lh}y+=g2;
  x.fillStyle='#cbd3a6';x.font=HC.font;for(const l of cl){x.fillText(l,tx,y+HC.lh/2);y+=HC.lh}
  x.shadowBlur=0;hintTex.needsUpdate=true}
// the panel's font may arrive after the first hint was drawn: draw it again once it has
document.fonts?.addEventListener?.('loadingdone',()=>{if(lastHintArgs)drawHint(...lastHintArgs)});
function headPose(){const c=renderer.xr.getCamera();c.getWorldPosition(_hp);c.getWorldDirection(_hd);_hd.y=0;if(_hd.lengthSq()<1e-4)_hd.set(0,0,-1);_hd.normalize()}
function hintSpot(out){headPose();return out.copy(_hp).addScaledVector(_hd,1.6).setY(_hp.y-.2)}
function showHint(a,b,dur=12,cue=null,c=''){window.__lastHint=[a,b,performance.now()];
  drawHint(a,b,c);hintSpot(hintMesh.position);hintMesh.position.y-=.03;hint={dur,cue};hintAge=0;hintMesh.visible=true;guideIdle=0;cueGlow.visible=!!cue;cueGlow.material.opacity=0}
function updateHint(dt,t){if(!hint)return;hintAge+=dt;const left=hint.dur-hintAge,k=ease(hintAge/1.8)*ease(left/2.2);
  hintSpot(_hw);headPose();_ht.copy(hintMesh.position).sub(_hp).setY(0).normalize();
  if(_ht.dot(_hd)<.82)hintFollow=true;else if(_ht.dot(_hd)>.97)hintFollow=false;
  if(hintFollow)hintMesh.position.lerp(_hw,1-Math.exp(-dt*1.4));
  hintMesh.position.y+=(_hw.y+.02*ease(hintAge/3)-hintMesh.position.y)*Math.min(1,dt*1.5);
  hintMesh.lookAt(_hp.x,hintMesh.position.y,_hp.z);hintMesh.material.opacity=k*.95;
  if(hint.cue&&hint.cue(_cue)){cueGlow.position.copy(_cue);const pulse=.5+.5*Math.sin(t*1.8);cueGlow.material.opacity=Math.min(1,ease(hintAge/2.5)*ease((left+4)/3))*(.35+.3*pulse);cueGlow.scale.setScalar(.32+.1*pulse)}
  else cueGlow.material.opacity=0;
  if(left<=-4){hint=null;hintMesh.visible=false;cueGlow.visible=false}else if(left<=0)hintMesh.material.opacity=0}
function hideHint(){if(hint&&hint.dur-hintAge>2.2)hint.dur=hintAge+2.2}
let actForce=null;   // the text audit sets this to lay out both wordings
const act=()=>{if(actForce)return actForce;const se=renderer.xr.getSession();if(se)for(const src of se.inputSources)if(src.hand)return 'pinch';return 'press the right trigger'};
const moveAct=()=>act()==='pinch'?'pinch with your left hand':'press the left trigger';
const holdVerb=()=>act()==='pinch'?'hold your pinch':'hold the trigger';
const angleTo=P=>{headPose();_ht.copy(P).sub(_hp).setY(0).normalize();return _ht.dot(_hd)};
const cueGravel=o=>{headPose();const x=clamp(_hp.x+_hd.x*3,GRAVEL.x0+.4,GRAVEL.x1-.4),z=clamp(_hp.z+_hd.z*3,GRAVEL.z0+.4,GRAVEL.z1-.4);return o.set(x,.15,z)};
const cuePlug=o=>o.copy(plug.position);
const cueLantern=o=>{headPose();let best=null,bd=1e9;for(const L of LANTERNS)if(!L.lit){const d=L.fire.distanceTo(_hp);if(d<bd){bd=d;best=L}}return best?o.copy(best.fire):null};
const cueBell=o=>o.copy(ROPE);
const cueShoji=o=>o.copy(SHOJI_OUT);
const cueInside=o=>o.copy(L2W(0,F+.08,.2));
// while something is carried: what to do with it, and how to put it back
function holdHint(what,how){if(!renderer.xr.isPresenting)return;const hands=act()==='pinch';
  showHint(what,typeof how==='function'?how(hands):how,7,null,hands?'Pinch at its place to put it back.':'Press A, or the right trigger at its place, to put it back.')}
const INSIDE=[
  {ok:()=>!fireLit||fuel<.08,a:'The hearth is cold.',b:'Reach for the charcoal and % to light it.',cue:o=>o.copy(HEARTH)},
  {ok:()=>fireLit&&kettleState==='idle',a:'The kettle hangs over the charcoal.',b:'Reach for it and % to set it heating. When it sings, lift it and pour.',cue:o=>o.copy(KETTLE)},
  {ok:()=>kettleState==='boiled',a:'The water is ready.',b:'Reach for the kettle, % to lift it, and tip it over the bowl.',cue:o=>o.copy(KETTLE)},
  {ok:()=>cupFill>.1,a:'The tea is poured.',b:'Reach for the bowl and % to sip.',cue:o=>o.copy(CUP)},
  {ok:()=>!seated,a:'A cushion faces the garden.',b:'Reach for it and % to kneel.',cue:o=>o.copy(ZABU_P)},
  {ok:()=>!andonOn&&night>.2,a:'It is getting dark.',b:'Reach for the paper lamp and %.',cue:o=>o.copy(ANDON)},
  {ok:()=>true,a:'A small bell waits in the alcove.',b:'Reach for it and %.',cue:o=>o.copy(RIN)},
  {ok:()=>seated,a:'Stay as long as you like.',b:()=>act()==='pinch'?'Pinch at the cushion to stand.':'Push a stick, press A, or press the left trigger to stand.',cue:null}];
// the opening lesson: each control in turn; the next appears only once this one has been tried
const tut={i:0,shown:-1,reset:-1,t:0,stepped:0,turned:0,walked:0,raked:0};
const TUT=[
  {id:'look',a:'Welcome to Niwa.',b:()=>'Look around. Take your time.',done:()=>tut.t>4.5},
  {id:'step',a:'To move, point your left hand at the ground.',b:()=>act()==='pinch'?'Pinch with your left hand, then let go to step there.':'Press the left trigger, then let go to step there.',done:()=>tut.stepped>0},
  {id:'turn',ctrl:1,a:'To turn, flick the right thumbstick.',b:()=>'Left or right, a little at a time.',done:()=>tut.turned>0},
  {id:'walk',ctrl:1,a:'To walk, push the left thumbstick.',b:()=>'The edges of your view soften as you go.',done:()=>tut.walked>1},
  {id:'rake',a:'The gravel remembers the wind.',b:()=>'Point your right hand at it and '+holdVerb()+' to rake.',cue:o=>cueGravel(o),done:()=>tut.raked>40}];
const tutorialOn=()=>renderer.xr.isPresenting&&tut.i<TUT.length;
const tutAllows=id=>!tutorialOn()||tut.i>=TUT.findIndex(s=>s.id===id);
function lessonDone(){if(!ok())return;headPose();tone(_hp,659.3,.035,.5,'sine');tone(_hp,987.8,.03,.8,'sine',.14)}
function runTutorial(dt){
  if(tut.i>=TUT.length)return false;const hands=act()==='pinch',s=TUT[tut.i];
  if(s.ctrl&&hands){tut.i++;return true}
  if(tut.reset!==tut.i){tut.reset=tut.i;tut.t=0;tut.stepped=tut.turned=tut.walked=tut.raked=0}
  if(tut.shown===tut.i&&!hint)tut.shown=-1;
  if(tut.shown!==tut.i){if(hint&&hint.dur<1e5)return true;tut.shown=tut.i;const list=TUT.filter(x=>!(x.ctrl&&hands)),k=list.indexOf(s)+1;showHint(s.a,s.b(),1e6,s.cue||null,k+' of '+list.length);return true}
  tut.t+=dt;if(tut.t>1&&s.done()){tut.i++;lessonDone();if(tut.i>=TUT.length){hideHint();guideStep=0}}
  return true}
let growTipT=0;
const growText=()=>act()==='pinch'?'Point at the pale moss. Where the ring turns green, hold your pinch.':'Point your right hand at the pale moss. Where the ring turns green, hold the trigger.';
function vrGuide(dt,t){
  if(!renderer.xr.isPresenting){xrAge=0;guideStep=0;hint=null;hintMesh.visible=false;cueGlow.visible=false;return}
  updateHint(dt,t);xrAge+=dt;if(xrAge<2)return;
  if(runTutorial(dt))return;
  if(guideStep===8)growTipT+=dt;
  const want=raked<RAKE_GOAL?1:!waterOn?2:(FERNS.length<3&&growTipT<30)?8:litCount()<LANTERNS.length?3:!bellRung?4:!playerInside&&!shojiTarget?5:!playerInside?6:7;
  guideIdle+=dt;
  if(want!==guideStep){guideStep=want;
    if(want===1)showHint('The gravel remembers the wind.','Point your right hand at it and '+holdVerb()+' to rake. The rake shows where it will touch.',13,cueGravel,'The circle beside the rake fills as you go.');
    else if(want===2)showHint('The bamboo spring is stopped.','Reach for its wooden plug and '+act()+'.',13,cuePlug,'The gravel is calm. Water will wake the moss.');
    else if(want===8)showHint('The moss can grow again.',growText(),14,null,'Follow the green glints. Touch the thin maples to wake them too.');
    else if(want===3)showHint('Evening is coming.','Light the stone lanterns: reach for each and '+act()+'.',13,cueLantern,litCount()+' of '+LANTERNS.length+' lit');
    else if(want===4)showHint('One bell to close the day.','At the bell pavilion, reach for the rope and '+act()+'.',13,cueBell);
    else if(want===5)showHint(angleTo(SHOJI_OUT)<-.2?'Turn around. The tea house is waiting.':'The tea house is waiting.','Reach for the middle of the shoji and '+act()+' to slide it.',12,cueShoji);
    else if(want===6)showHint('Come in.','Point your left hand inside and '+moveAct()+'.',11,cueInside);
    else{insideTip=0;hideHint()}
    return}
  if(want===7){const quiet=(performance.now()-lastTouchAt)/1000;
    if(!hint&&quiet>12&&guideIdle>14)for(let n=0;n<INSIDE.length;n++){const tip=INSIDE[(insideTip+n)%INSIDE.length];if(tip.ok()){insideTip=(insideTip+n+1)%INSIDE.length;showHint(tip.a,(typeof tip.b==='function'?tip.b():tip.b).replace('%',act()),10,tip.cue);break}}
    return}
  if(!hint&&guideIdle>26)guideStep=0}

/* ---------- sound: a built-in bed under the Satie scene, plus the sounds Satie has no recording for yet ---------- */
let trickleGain=null,trickPan=null,rakeV=null,simmerV=null,windGain=null,gust=0,gustT=4;
// the crickets sit low in the moss around the edges of the garden
const FROGS=[[-.95,.1],[.9,-.35],[.2,.95]].map(([u,v])=>({p:V3(POND.x+u*POND.rx,WATER_Y+.05,POND.z+v*POND.rz),t:rand(2,6)}));
const CRICKETS=[.35,1.5,2.4,3.6,4.4,5.5].map(a=>({p:V3(SITE.x+Math.cos(a)*8.6,.05,SITE.z+Math.sin(a)*8.6),t:rand(0,3)}));
const AMB_UNDER=.45;
function startAudio(){
  if(muted)return;if(sndBtn.textContent!=='Sound off')sndBtn.textContent='Sound off';
  if(AC){startSatie();AC.resume();return}
  try{AC=new (window.AudioContext||window.webkitAudioContext)();buildBuses(AC.destination);master.gain.linearRampToValueAtTime(MASTER,AC.currentTime+4);startSatie();
    ambBus=AC.createGain();ambBus.gain.value=SA?AMB_UNDER:1;ambBus.connect(master);
    // wind: soft brown noise whose brightness drifts, with gusts that also stir the wind bell
    const len=AC.sampleRate*6,buf=AC.createBuffer(1,len,AC.sampleRate),d=buf.getChannelData(0);let last=0;for(let i=0;i<len;i++){last=(last+.02*(Math.random()*2-1))/1.02;d[i]=last*3.2}
    const src=AC.createBufferSource();src.buffer=buf;src.loop=true;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=420;
    const lfo=AC.createOscillator(),lg=AC.createGain();lfo.frequency.value=.06;lg.gain.value=220;lfo.connect(lg).connect(lp.frequency);
    windGain=AC.createGain();windGain.gain.value=.4;src.connect(lp).connect(windGain).connect(ambBus);src.start();lfo.start();
    // leaves high in the maples, only in the gusts
    {const l=AC.createBufferSource();l.buffer=nbuf();l.loop=true;const b=AC.createBiquadFilter();b.type='bandpass';b.frequency.value=5200;b.Q.value=.5;const g=AC.createGain();g.gain.value=0;l.connect(b).connect(g).connect(ambBus);l.start();windGain.leaves=g}
    // the spring's trickle at the spout (only without Satie, which has a real brook recording)
    {const s2=AC.createBufferSource();s2.buffer=nbuf();s2.loop=true;const b=AC.createBiquadFilter();b.type='bandpass';b.frequency.value=1900;b.Q.value=.7;trickleGain=AC.createGain();trickleGain.gain.value=0;
      trickPan=panAt(SPOUT,1.2);trickPan.disconnect();trickPan.connect(ambBus);s2.connect(b).connect(trickleGain).connect(trickPan);s2.start()}
    // the rake on gravel and the kettle's song have no recordings yet, so these always play
    rakeV=rakeVoice(rakeG.position);simmerV=simmerVoice(KETTLE_HOOK);
    // a quiet drone tuned to the garden's pentatonic, under everything
    const pf=AC.createBiquadFilter();pf.type='lowpass';pf.frequency.value=650;const pg=AC.createGain();pg.gain.value=.03;pf.connect(pg).connect(ambBus);
    [146.8,220,293.7,392].forEach(f=>{const o=AC.createOscillator();o.type='sine';o.frequency.value=f;o.detune.value=rand(-5,5);const g=AC.createGain();g.gain.value=.25;const t=AC.createOscillator(),tg=AC.createGain();t.frequency.value=rand(.04,.1);tg.gain.value=.2;t.connect(tg).connect(g.gain);o.connect(g).connect(pf);o.start();t.start()});
  }catch(e){console.warn('audio',e);AC=null}}
const setPos=(pan,P)=>{if(!pan)return;if(pan.positionX){pan.positionX.value=P.x;pan.positionY.value=P.y;pan.positionZ.value=P.z}else if(pan.setPosition)pan.setPosition(P.x,P.y,P.z)};
let furinWind=6;
function updateAmbience(dt){if(!AC||RENDER)return;const n=AC.currentTime;
  trickleGain?.gain.setTargetAtTime(flowT*.35,n,.3);
  // gusts come every so often: the wind swells, the leaves hiss, and the wind bell answers
  if((gustT-=dt)<=0){gustT=rand(9,22);gust=1;furinWind=Math.min(furinWind,rand(.4,1.4))}gust=Math.max(0,gust-dt*.22);
  if(windGain){windGain.gain.setTargetAtTime(.3+.22*gust,n,.8);windGain.leaves.gain.setTargetAtTime(.035*gust*gust,n,.6)}
  if(rakeV){const on=rake.on&&rake.speed>.03;const fl=rake.tool==='flat';rakeV.g.gain.setTargetAtTime(on?Math.min(.3,.07+rake.speed*.28)*(fl?.8:1):0,n,on?.03:.08);rakeV.s.playbackRate.setTargetAtTime((.75+Math.min(1,rake.speed)*.5)*(fl?.68:1),n,.05);setPos(rakeV.pan,rake.head);
    if(on&&Math.random()<dt*rake.speed*18)tick(rake.head,rand(2500,5000),.06,.02,0,4)}
  const simmering=kettleState==='boiled'||(kettleState==='heating'&&kettleT>4);
  if(simmerV){simmerV.g.gain.setTargetAtTime(simmering?.2:0,n,.8);setPos(simmerV.pan,KETTLE);if(simmering&&Math.random()<dt*5)bubble(simmerV.pan,n+rand(0,.05),rand(300,700),.035)}
  insideBus?.gain.setTargetAtTime(playerInside?1:(shojiOpen>.5?.75:.4),n,.3);
  if((furinWind-=dt)<=0){furinWind=rand(6,16);furinSwing=Math.max(furinSwing,.35);furinChime(FURIN,rand(.25,.5))}
  if(fireLit&&!SA&&(crackleT-=dt)<=0){crackleT=rand(.3,1.4);tick(HEARTH,2400+Math.random()*2400,.05*Math.min(1,fuel+.2),.02,0,3)}
  // kajika frogs sing from the banks once the water runs and the evening comes
  const fl=waterOn?smooth(.55,.85,dusk):0;for(const f of FROGS){if((f.t-=dt)>0)continue;f.t=rand(5,12);if(fl>.02)frogCall(f.p,.05*fl*(playerInside?.45:1))}
  // bell crickets come out as the light goes
  const nl=smooth(.45,.9,dusk);for(const c of CRICKETS){if((c.t-=dt)>0)continue;c.t=rand(1,2.6);if(nl>.02)chirp(c.p,.05*nl*(playerInside?.45:1))}}
sndBtn.addEventListener('click',()=>{if(!AC&&!muted){startAudio();sndBtn.textContent='Sound off';return}
  muted=!muted;if(AC)muted?AC.suspend():AC.resume();{const sc=SA?.engine?.audioContext;if(sc)muted?sc.suspend():sc.resume()}sndBtn.textContent=muted?'Sound on':'Sound off'});
const camPos=new THREE.Vector3(),camQ=new THREE.Quaternion(),fwd=new THREE.Vector3(),upv=new THREE.Vector3();
function updateListener(){if(!AC)return;const L=AC.listener;const cam=renderer.xr.isPresenting?renderer.xr.getCamera():camera;cam.getWorldPosition(camPos);cam.getWorldQuaternion(camQ);
  fwd.set(0,0,-1).applyQuaternion(camQ);upv.set(0,1,0).applyQuaternion(camQ);
  if(L.positionX){L.positionX.value=camPos.x;L.positionY.value=camPos.y;L.positionZ.value=camPos.z;L.forwardX.value=fwd.x;L.forwardY.value=fwd.y;L.forwardZ.value=fwd.z;L.upX.value=upv.x;L.upY.value=upv.y;L.upZ.value=upv.z}
  else{L.setPosition(camPos.x,camPos.y,camPos.z);L.setOrientation(fwd.x,fwd.y,fwd.z,upv.x,upv.y,upv.z)}}

/* ---------- footsteps and walking on a screen ---------- */
const keys=new Set(),WALK_KEYS=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
addEventListener('keydown',e=>{if(e.code==='KeyR'&&!e.repeat&&!playerInside){swapRake(null);return}if(WALK_KEYS.includes(e.code)){keys.add(e.code);e.preventDefault();startAudio()}});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
const pFwd=new THREE.Vector3(),pRight=new THREE.Vector3(),pMove=new THREE.Vector3(),feet=new THREE.Vector3(),lastFeet=new THREE.Vector3();
let hasLast=false,stepAcc=0,moveSpeed=0;
function surfaceAt(x,z){if(playerInside)return 'wood';const [tl,tz]=teaLocal(x,z);if(teaPlatform(tl,tz)!==null)return 'wood';if(onBridge(x,z)||onStone(x,z))return 'stone';return 'grass'}
function updatePlayer(dt){
  if(renderer.xr.isPresenting){const c=renderer.xr.getCamera();c.getWorldPosition(camPos);feet.set(camPos.x,0,camPos.z)}
  else{camera.getWorldDirection(pFwd);pFwd.y=0;pFwd.normalize();pMove.set(0,0,0);pRight.set(-pFwd.z,0,pFwd.x);
    if(keys.has('KeyW')||keys.has('ArrowUp'))pMove.add(pFwd);if(keys.has('KeyS')||keys.has('ArrowDown'))pMove.sub(pFwd);
    if(keys.has('KeyD')||keys.has('ArrowRight'))pMove.add(pRight);if(keys.has('KeyA')||keys.has('ArrowLeft'))pMove.sub(pRight);
    if(pMove.lengthSq()&&!seated){pMove.normalize().multiplyScalar(1.1*dt);const nx=camera.position.x+pMove.x,nz=camera.position.z+pMove.z;
      if(Math.hypot(nx-SITE.x,nz-SITE.z)<SITE.r+3){camera.position.add(pMove);controls.target.add(pMove)}}
    feet.set(camera.position.x,0,camera.position.z)}
  if(hasLast){const d=Math.hypot(feet.x-lastFeet.x,feet.z-lastFeet.z),sp=d/Math.max(dt,1e-3);if(sp<3){moveSpeed=lerp(moveSpeed,Math.min(sp,2),.15);stepAcc+=d}
    if(stepAcc>.42&&moveSpeed>.18){stepAcc=0;const s=surfaceAt(feet.x,feet.z);if(!SA?.step?.(s)&&!SA)footstep(feet,s)}}
  lastFeet.copy(feet);hasLast=true}

/* ---------- Satie: the garden's sound scene, built from the recordings made for Dry River ---------- */
const GROVE=V3(SITE.x+Math.cos(2.65)*13,1,SITE.z+Math.sin(2.65)*13);
const gardenProgress=()=>clamp(raked/RAKE_GOAL,0,1)*.4+(waterOn?.3:0)+litCount()/LANTERNS.length*.2+Math.min(1,FERNS.length/12)*.1;
let lastHearth=-1;
function updateSatie(){if(!SA)return;
  SA.signalTarget('water_flow',flowT);SA.signalTarget('garden',gardenProgress(),{smoothS:.5});
  // birds sing more as the garden is tended and hush as night falls; the insects take over at dusk
  const day=1-smooth(.35,.85,dusk);SA.signalTarget('birds',Math.pow(gardenProgress(),1.2)*day,{smoothS:3});SA.signalTarget('insects',Math.max(.05+gardenProgress()*.55,smooth(.3,.8,dusk)),{smoothS:2});
  const hv=fireLit&&fuel>.1&&playerInside?1:.5;if(hv!==lastHearth){lastHearth=hv;SA.signal('hearth',hv)}
  SA.update(camera)}
async function loadSatie(){
  try{satieMods=await Promise.all([import('satie-runtime/three'),import('satie-runtime'),import('satie-runtime/badge')]);
    credit=satieMods[2].badge({dev:false});credit.intro();if(AC&&AC.state==='running'&&!muted)startSatie();
  }catch(e){console.info('Satie sound scene not available here, using the built-in sounds.',e?.message||e)}}
const SATIE_GAIN=1;   // Satie gains from the louder master (and the lower anchor) instead
async function loadSatieScene(){
  const [{SatieScene},{SatieEngine}]=satieMods;const prev=statusEl.textContent;statusEl.textContent='Loading the sounds of the garden…';
  let into=null;if(AC&&master&&!RENDER){into=AC.createGain();into.gain.value=SATIE_GAIN;into.connect(master);window.__satieIn=into}
  try{const a=await SatieScene.load('./satie/scene.satie','./satie/samples.json',{seed:7,levelAnchorDb:41,engine:new SatieEngine(into?{audioContext:AC,destination:into,loopVoiceBudget:{maxRealVoices:16}}:{loopVoiceBudget:{maxRealVoices:16}})});
    const anchor=(id,x,y,z)=>{const o=new THREE.Object3D();o.position.set(x,y,z);scene.add(o);o.updateMatrixWorld(true);a.bind(id,o,{anchor:'origin'})};
    anchor('pond',POND.x,WATER_Y+.1,POND.z);anchor('spring',SPOUT.x,SPOUT.y,SPOUT.z);anchor('teahouse',TEA.x,1.4,TEA.z);anchor('bamboo',GROVE.x,GROVE.y,GROVE.z);
    anchor('moss',SITE.x,.3,SITE.z);anchor('garden',(GRAVEL.x0+GRAVEL.x1)/2,.2,(GRAVEL.z0+GRAVEL.z1)/2);anchor('distant_pine',9.6,4,-11);
    a.bind('player',camera,{anchor:'origin'});a.bindListener(camera);
    a.signal('hearth',.5);lastHearth=.5;a.signal('birds',0);a.signal('insects',.05);
    SA=a;window.__satie=a;if(ambBus)ambBus.gain.value=AMB_UNDER;
    if(a.bindWarnings?.length)console.warn('Satie bind warnings',a.bindWarnings);
    if(!muted){SAstarted=true;await a.start()}
    if(statusEl.textContent==='Loading the sounds of the garden…')statusEl.textContent=prev;
  }catch(e){satieLoading=false;statusEl.textContent=prev;console.warn('Satie sounds could not load, using the built-in sounds.',e)}}
loadSatie();

/* ---------- the VR session ---------- */
async function setupVR(){const ok_=navigator.xr&&await navigator.xr.isSessionSupported('immersive-vr').catch(()=>false);
  if(!ok_){vrBtn.textContent='VR: open on a headset';statusEl.textContent='No VR on this device. To step inside, open '+location.host+' in the Browser on your Quest.';return}
  vrBtn.disabled=false;vrBtn.textContent='Enter VR';statusEl.textContent='Press Enter VR to step inside.'+(DEV.label?' Tuned for '+DEV.label+'.':'')}
function resetVR(){tut.i=0;tut.shown=-1;tut.reset=-1;offY=0;refM.identity();floorY=0;walkV.set(0,0,0);presses.clear();rightDown=false;seated=false}
vrBtn.addEventListener('click',async()=>{if(renderer.xr.isPresenting){renderer.xr.getSession().end();return}
  startAudio();if(!muted)sndBtn.textContent='Sound off';
  try{const s=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor','hand-tracking']});
    await renderer.xr.setSession(s);vrBtn.textContent='Exit VR';credit?.hide?.();baseRef=renderer.xr.getReferenceSpace();resetVR();loadControllerModels();
    // the fastest refresh this headset offers up to its profile's rate: 90 Hz on Quest Pro, 3 and 3S, 72 Hz on Quest and Quest 2
    if(s.updateTargetFrameRate&&s.supportedFrameRates){const r=[...s.supportedFrameRates].filter(f=>f<=DEV.hz);if(r.length)s.updateTargetFrameRate(Math.max(...r)).catch(()=>{})}
    applyQuality();
    s.addEventListener('visibilitychange',()=>{const c=SA?.engine?.audioContext;if(c)s.visibilityState==='hidden'?c.suspend():c.resume()});
    s.addEventListener('end',()=>{SA?.engine?.audioContext?.resume();baseRef=null;resetVR();vrBtn.textContent='Enter VR'});
  }catch(err){statusEl.textContent='The headset refused the VR session. Make sure the page is served over https.'}});
setupVR();
if(QS.has('vrtest'))window.__setupVR=setupVR;   // the emulator arrives after this check; it asks again

/* ---------- haptics ---------- */
const buzzCD=new Map();
function buzzSrc(src,v,ms){const gp=src&&src.gamepad;if(!gp||!renderer.xr.isPresenting)return;const now=performance.now();if((buzzCD.get(src)||0)>now)return;buzzCD.set(src,now+Math.min(ms,60));v=clamp(v,0,1);
  try{const h=gp.hapticActuators&&gp.hapticActuators[0];if(h&&h.pulse)h.pulse(v,ms);else if(gp.vibrationActuator&&gp.vibrationActuator.playEffect)gp.vibrationActuator.playEffect('dual-rumble',{duration:ms,strongMagnitude:v,weakMagnitude:v})}catch(e){}}
function buzzPattern(src,steps){if(!src||!src.gamepad)return;for(const [at,v,ms] of steps)setTimeout(()=>{buzzCD.delete(src);buzzSrc(src,v,ms)},at)}
function purrBuzzSrc(src){const st=[];for(let k=0;k<14;k++)st.push([k*105,.12+.06*Math.sin(k*.9),55]);buzzPattern(src,st)}

/* ---------- thumbsticks: the left walks, the right turns 30 degrees per flick; A or X puts things down ---------- */
const WALK_SPEED=1.2;
const btnDown=new Map(),stickArmed=new Map(),walkV=new THREE.Vector3(),_mv=new THREE.Vector3(),_mf=new THREE.Vector3(),_mn=new THREE.Vector3(),_fg=new THREE.Vector3();
let floorY=0;
function putDownHeld(){
  if(seated&&!foodHeld&&kettleHeld!=='vr'){sitAt(STAND,SEAT_LOOK);return true}
  if(foodHeld){returnFood();return true}
  if(kettleHeld==='vr'&&kettleState==='carried'){hangKettle();kettleState='boiled';kettleT=30;return true}
  return false}
const btnB=new Map();
function readSticks(frame,dt){let mx=0,my=0;
  for(const src of frame.session.inputSources){const gp=src.gamepad;if(!gp||src.hand)continue;
    const four=gp.axes.length>=4,x=four?gp.axes[2]:(gp.axes[0]||0),y=four?gp.axes[3]:(gp.axes[1]||0);
    {const a=gp.buttons[4],down=!!(a&&a.pressed),was=btnDown.get(src)||false;btnDown.set(src,down);if(down&&!was&&putDownHeld())buzzSrc(src,.35,40)}
    if(src.handedness==='right'){const b=gp.buttons[5],down=!!(b&&b.pressed),was=btnB.get(src)||false;btnB.set(src,down);if(down&&!was&&!playerInside&&tutAllows('rake'))swapRake(src)}
    if(seated&&Math.hypot(x,y)>.6){if(seatOK>.6){sitAt(STAND,SEAT_LOOK);stickArmed.set(src,false)}continue}
    if(src.handedness==='left'){mx=x;my=y;continue}
    const armed=stickArmed.get(src)!==false;
    if(armed&&Math.abs(x)>.7){stickArmed.set(src,false);if(!seated){snapTurn(x>0?-Math.PI/6:Math.PI/6);buzzSrc(src,.12,18)}}else if(Math.abs(x)<.3)stickArmed.set(src,true)}
  walk(mx,my,dt)}
function walk(x,y,dt){if(seated)seatOK+=dt;
  const dz=.18,mag=Math.hypot(x,y);_mv.set(0,0,0);const c=renderer.xr.getCamera();
  if(mag>dz&&!seated){c.getWorldDirection(_mf);_mf.y=0;if(_mf.lengthSq()>1e-6){_mf.normalize();const k=Math.min(1,(mag-dz)/(1-dz))*WALK_SPEED/mag;_mv.set(_mf.x*-y-_mf.z*x,0,_mf.z*-y+_mf.x*x).multiplyScalar(k)}}
  walkV.lerp(_mv,1-Math.exp(-dt*(_mv.lengthSq()?6:10)));if(walkV.lengthSq()<1e-5){walkV.set(0,0,0);return}
  c.getWorldPosition(_fg);_mn.copy(_fg).addScaledVector(walkV,dt);
  if(!inSite(_mn.x,_mn.z)&&inSite(_fg.x,_fg.z)){blockHint('edge');walkV.set(0,0,0);return}
  let why=false;{const m=Math.max(1,Math.ceil(Math.hypot(_mn.x-_fg.x,_mn.z-_fg.z)/.05));for(let k=1;k<=m&&!why;k++){const u=k/m;why=gardenBlocked(_fg.x+(_mn.x-_fg.x)*u,_fg.z+(_mn.z-_fg.z)*u)}}if(why&&!gardenBlocked(_fg.x,_fg.z)){blockHint(why);walkV.set(0,0,0);return}
  shiftWorld(-walkV.x*dt,0,-walkV.z*dt);tut.walked+=walkV.length()*dt}
// the real floor follows the ground: over the moss, onto the bridge, up onto the veranda and the tatami
function floorUnder(x,z){const c=groundH(x,z);if(c>=floorY-.01)return c;let h=c;for(let k=0;k<6;k++){const a=k*1.0472;h=Math.max(h,groundH(x+Math.cos(a)*.24,z+Math.sin(a)*.24))}return Math.min(h,floorY)}
function followGround(dt){if(!renderer.xr.isPresenting||seated)return;renderer.xr.getCamera().getWorldPosition(_fg);
  const want=clamp(floorUnder(_fg.x,_fg.z),-.15,1),d=(want-floorY)*(1-Math.exp(-dt*(want>floorY?6:4)));if(Math.abs(d)<.0005)return;floorY+=d;shiftWorld(0,-d,0)}

/* ---------- controller models, fingertips and the right hand's touch point ---------- */
let ctrlModels=false;
async function loadControllerModels(){if(ctrlModels)return;ctrlModels=true;
  try{const {XRControllerModelFactory}=await import('three/addons/webxr/XRControllerModelFactory.js');const f=new XRControllerModelFactory();
    for(let i=0;i<2;i++){const g=renderer.xr.getControllerGrip(i);g.add(f.createControllerModel(g));scene.add(g)}}catch(e){console.info('Controller models unavailable.',e?.message||e)}}
const tips=[],tipSrc=[],_tipPool=[],_rt=new THREE.Vector3();
const tipV=(x,y,z)=>{const i=tips.length;return (_tipPool[i]||(_tipPool[i]=new THREE.Vector3())).set(x,y,z)};
const _ctp=new THREE.Vector3(),_ctq=new THREE.Quaternion(),_ctr=new THREE.Vector3();
const TIPS=['thumb-tip','index-finger-tip','middle-finger-tip','ring-finger-tip','pinky-finger-tip'];
const tPos=new Float32Array(12*3),tGeo=new THREE.BufferGeometry();tGeo.setAttribute('position',new THREE.BufferAttribute(tPos,3));
const tPts=new THREE.Points(tGeo,new THREE.PointsMaterial({color:0xffd2b0,size:.06,map:SOFT,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));tPts.frustumCulled=false;scene.add(tPts);
function collectPoints(frame){let tc=0,hi=0;tips.length=0;tipSrc.length=0;rTip=null;rSrc=null;
  if(frame){const ref=renderer.xr.getReferenceSpace();
    for(const src of frame.session.inputSources){
      if(src.hand){for(const js of src.hand.values()){if(!TIPS.includes(js.jointName)&&js.jointName!=='middle-finger-metacarpal')continue;const pose=frame.getJointPose(js,ref);if(!pose)continue;const p=pose.transform.position;
          if(TIPS.includes(js.jointName)&&tc<12){tPos.set([p.x,p.y,p.z],3*tc++);tips.push(tipV(p.x,p.y,p.z));tipSrc.push(src)}
          if(js.jointName==='index-finger-tip'&&src.handedness!=='left'){rTip=_rt.set(p.x,p.y,p.z);rSrc=src}
          if(js.jointName==='middle-finger-metacarpal'&&hi<2)handLights[hi++].position.set(p.x,p.y,p.z)}}
      else if(src.gripSpace){const pose=frame.getPose(src.gripSpace,ref);if(!pose)continue;let q=pose.transform.position;
        const rp=src.targetRaySpace&&frame.getPose(src.targetRaySpace,ref);
        if(rp){const o=rp.transform.orientation,rq=rp.transform.position;q=_ctp.set(0,0,-.03).applyQuaternion(_ctq.set(o.x,o.y,o.z,o.w)).add(_ctr.set(rq.x,rq.y,rq.z))}
        tips.push(tipV(q.x,q.y,q.z));tipSrc.push(src);if(src.handedness!=='left'){rTip=_rt.set(q.x,q.y,q.z);rSrc=src}
        if(tc<12)tPos.set([q.x,q.y,q.z],3*tc++);if(hi<2)handLights[hi++].position.set(q.x,q.y,q.z)}}}
  tGeo.setDrawRange(0,tc);tGeo.attributes.position.needsUpdate=true;handLights.forEach((l,i)=>l.intensity=i<hi?.25:0)}

/* ---------- on a screen: drag across the gravel to rake, click to touch, click the water for the koi ---------- */
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();let downAt=null,mouseRake=false,mouseRakeT=0;
const _mh=new THREE.Vector3();
function pick(e,obj){ndc.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);ray.setFromCamera(ndc,camera);return ray.intersectObject(obj,false)[0]}
renderer.domElement.addEventListener('pointerdown',e=>{startAudio();downAt={x:e.clientX,y:e.clientY,t:performance.now()};
  const g=pick(e,gravelMesh);if(g&&!onIsland(g.point.x,g.point.z,.05)){mouseRake=true;controls.enabled=false;rake.prev=null;mouseRakeT=performance.now();rakeAt(g.point,_mh.copy(camera.position).setY(camera.position.y-.4),.016)}});
renderer.domElement.addEventListener('pointermove',e=>{if(!mouseRake)return;const g=pick(e,gravelMesh);if(g){const now=performance.now(),dt=Math.max(.008,(now-mouseRakeT)/1000);mouseRakeT=now;rakeAt(g.point,_mh.copy(camera.position).setY(camera.position.y-.4),dt)}});
addEventListener('pointerup',e=>{
  if(mouseRake){mouseRake=false;controls.enabled=true}
  if(downAt&&Math.hypot(e.clientX-downAt.x,e.clientY-downAt.y)<6&&performance.now()-downAt.t<350&&e.target===renderer.domElement){
    if(!clickTouchable(e)){const w=pick(e,pondMesh);if(w){attract.on=true;attract.p.set(w.point.x,WATER_Y,w.point.z);attract.t=4;ripple(w.point.x,w.point.z,.35,1.6)}
      else{const g=pick(e,groundMesh);if(g&&canGrow(g.point.x,g.point.z)){for(let k=0;k<3;k++)setTimeout(()=>plantNear(g.point.x,g.point.z),k*250)}}}}
  downAt=null});

/* ---------- adaptive quality ----------
   Rungs from richest to lightest; each headset starts on its profile's rung. If frames run late, a 90 Hz
   headset first drops to 72 Hz, then steps down the rungs. Frame times can't show spare power (they never
   beat the display), so after a while on a lower rung it tries one rung up, and backs off longer each time
   that fails. Nothing recompiles, so a step never hitches. */
const RUNGS=[{leaves:1,shadowEvery:2,fov:DEV.fov},{leaves:.75,shadowEvery:4,fov:Math.max(DEV.fov,.85)},{leaves:.55,shadowEvery:16,fov:1}];
let rung=DEV.rung,perfAcc=0,perfN=0,perfT=0,perfWarm=0,frameNo=0,perfHold=false,probing=false,probeAt=0,backoff=20;
const QIM=[];
function applyQuality(){if(!QIM.length)scene.traverse(o=>{if(o.isInstancedMesh&&(o.material===mapleM||o.material===bLeafM||o.material===leafM))QIM.push({o,n:o.count})});
  const R=RUNGS[rung];for(const q of QIM)q.o.count=Math.floor(q.n*R.leaves);if(renderer.xr.isPresenting)renderer.xr.setFoveation(R.fov)}
function governPerf(dt,frame){frameNo++;
  if(!frame){if(rung!==DEV.rung){rung=DEV.rung;applyQuality()}perfAcc=perfN=perfT=perfWarm=0;probing=false;backoff=20;return}
  if(perfHold||(perfWarm+=dt)<5)return;perfAcc+=dt;perfN++;perfT+=dt;if(perfT<3)return;
  const avg=perfAcc/perfN,s=frame.session,hz=s.frameRate||DEV.hz,target=1/hz,now=performance.now()/1000;perfAcc=perfN=perfT=0;
  if(avg>target*1.2){
    if(probing){probing=false;rung++;backoff=Math.min(backoff*2,160);probeAt=now+backoff;applyQuality();console.info('Niwa: rung '+(rung-1)+' was too much; back to '+rung+', next try in '+backoff+' s');return}
    if(hz>72&&s.updateTargetFrameRate&&[...(s.supportedFrameRates||[])].includes(72)){s.updateTargetFrameRate(72).catch(()=>{});perfWarm=2;console.info('Niwa: '+(avg*1000).toFixed(1)+' ms a frame, dropping to 72 Hz');return}
    if(rung<RUNGS.length-1){rung++;probeAt=now+backoff;applyQuality();console.info('Niwa: '+(avg*1000).toFixed(1)+' ms a frame, easing to rung '+rung)}}
  else if(avg<target*1.05){if(probing){probing=false;backoff=20}else if(rung>DEV.rung&&now>probeAt){rung--;probing=true;applyQuality();console.info('Niwa: frames on time, trying rung '+rung)}}}
function shadowsDue(){if(!renderer.xr.isPresenting)return true;return frameNo%RUNGS[rung].shadowEvery===0}

/* ---------- comfort: the edges of the view soften while walking; never left stuck in a wall ---------- */
const vignette=new THREE.Mesh(new THREE.RingGeometry(.2,1.4,48,1),new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,fog:false,toneMapped:false,uniforms:{uA:{value:0}},
  vertexShader:`varying float vR;void main(){vR=length(position.xy);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float uA;varying float vR;void main(){gl_FragColor=vec4(.05,.045,.04,smoothstep(.2,.44,vR)*uA);}`}));
vignette.position.z=-.3;vignette.renderOrder=30;vignette.frustumCulled=false;vignette.visible=false;camera.add(vignette);scene.add(camera);
let vigA=0,inWall=false,stuckT=0;
let rakeNoteShown=false;const _rn=new THREE.Vector3();
function onRakeSwap(){const f=rake.tool==='flat';showHint(f?'The smoothing rake.':'The comb rake.',f?'Draw it across the gravel to smooth it blank, ready to rake again.':'Draw it across the gravel to rake new lines.',6,null,rake.swaps<3?(rSrc&&rSrc.gamepad?'Touch the other rake, or press B, to swap.':'Touch the other rake to swap.'):'');rakeNoteShown=true}
function rakeNote(){if(rakeNoteShown||hint||!renderer.xr.isPresenting||playerInside||raked<RAKE_GOAL||tutorialOn())return;
  renderer.xr.getCamera().getWorldPosition(_rn);if(Math.hypot(_rn.x-RAKE_HOME.x,_rn.z-RAKE_HOME.z)>2.2)return;rakeNoteShown=true;
  showHint('A second rake rests here.','The flat one smooths the gravel blank, so you can rake it again.',10,o=>o.copy(RAKE_SWAP_P()),rSrc&&rSrc.gamepad?'Touch it, or press B, to swap.':'Touch it to swap.')}
function blink(){vigA=1}
const START=V3(0,0,0);
function unstick(dt){if(!renderer.xr.isPresenting||!baseRef)return;const c=renderer.xr.getCamera();c.getWorldPosition(_fg);
  if(seated&&!inRoom(_fg)){offY=0;seated=false;seatAt=0}
  const why=gardenBlocked(_fg.x,_fg.z),bad=(why&&why!=='lantern'&&!seated)||!inSite(_fg.x,_fg.z);
  stuckT=bad&&walkV.lengthSq()<.01?stuckT+dt:0;
  if(stuckT>3.5){stuckT=0;blink();let T;
    if(!inSite(_fg.x,_fg.z))T=V3(SITE.x+(_fg.x-SITE.x)*.85,0,SITE.z+(_fg.z-SITE.z)*.85);
    else if(why==='tea'){T=(Math.hypot(_fg.x-STAND.x,_fg.z-STAND.z)<Math.hypot(_fg.x-ENGAWA.x,_fg.z-ENGAWA.z)&&shojiTarget?STAND:ENGAWA).clone()}
    else if(why==='pond'){const dx=_fg.x-POND.x,dz=_fg.z-POND.z,l=Math.hypot(dx/POND.rx,dz/POND.rz)||1;T=V3(POND.x+dx/l*1.4,0,POND.z+dz/l*1.4);if(gardenBlocked(T.x,T.z))T=START.clone()}
    else if(why==='gravel'){const opts=[V3(_fg.x,0,GRAVEL.z1+.35),V3(_fg.x,0,GRAVEL.z0-.35),V3(GRAVEL.x0-.35,0,_fg.z),V3(GRAVEL.x1+.35,0,_fg.z)];T=opts.sort((a,b)=>a.distanceTo(_fg.clone().setY(0))-b.distanceTo(_fg.clone().setY(0)))[0]}
    else T=bellG.localToWorld(V3(1.4,0,.6));
    shiftWorld(_fg.x-T.x,0,_fg.z-T.z);tick(T,600,.08,.2,0,.8)}}
function updateVignette(dt){
  if(renderer.xr.isPresenting){renderer.xr.getCamera().getWorldPosition(_fg);const w=gardenBlocked(_fg.x,_fg.z);inWall=(w==='tea'||w==='bell')||!inSite(_fg.x,_fg.z)}else inWall=false;
  const want=renderer.xr.isPresenting?Math.max(Math.min(1,walkV.length()/WALK_SPEED)*.8,inWall?.85:0):0;
  vigA+=(want-vigA)*(1-Math.exp(-dt*(want>vigA?8:4)));vignette.material.uniforms.uA.value=vigA;vignette.visible=vigA>.01}
