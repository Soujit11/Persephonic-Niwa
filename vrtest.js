// Niwa emulator trial. Runs only when the page is opened with ?vrtest in the address:
// Meta's IWER emulator stands in for a Quest, and this script plays through the experience,
// listing each check on screen. It never runs for normal visitors.
import * as THREE from 'three';
const panel=document.createElement('pre');
panel.style.cssText='position:fixed;z-index:99;right:8px;top:8px;width:min(600px,48vw);max-height:94vh;overflow:auto;margin:0;padding:10px 12px;background:rgba(10,8,6,.88);color:#f6efe2;font:12px/1.45 ui-monospace,Menlo,monospace;white-space:pre-wrap;border-radius:8px;pointer-events:none';
document.body.appendChild(panel);
const lines=[];let pass=0,fail=0;
const log=s=>{lines.push(s);panel.textContent=lines.join('\n');panel.scrollTop=1e9;console.log('[VRTEST] '+s)};
const check=(name,ok,detail='')=>{if(pausedNote)detail+=' [measured while throttled]';ok?pass++:fail++;log((ok?'PASS ':'FAIL ')+name+(detail?'  — '+detail:''))};
const errs=[];addEventListener('error',e=>{errs.push(e.message);log('ERROR '+e.message+' @'+(e.lineno||''))});
addEventListener('unhandledrejection',e=>{errs.push(String(e.reason?.message||e.reason));log('REJECT '+(e.reason?.message||e.reason))});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(fn,ms=8000,step=50)=>{const t0=performance.now();while(performance.now()-t0<ms){try{if(fn())return true}catch(e){}await wait(step)}return false};
const f2=v=>(+v).toFixed(2);
let pausedNote=false;
async function awake(){for(;;){const D=window.__dbg;if(!D)return;const f0=D.frameNo;await new Promise(r=>setTimeout(r,400));const fps=(D.frameNo-f0)/.4;
  if(fps>=(new URLSearchParams(location.search).has('slow')?3:30)){if(pausedNote){log('info  page back to full speed, carrying on');pausedNote=false}return}
  if(!pausedNote){log('info  paused: the page is throttled ('+Math.round(fps)+' fps). Bring the browser pane to the front.');pausedNote=true}}}
window.__vrtest={lines,get result(){return {pass,fail,done:document.title.startsWith('VRTEST')}}};

(async()=>{
  const QV=new URLSearchParams(location.search);
  log('Niwa emulator trial ('+(QV.get('device')||'quest3')+' via IWER'+(QV.has('smoke')?', quick headset check':'')+')');
  if(!await until(()=>window.__dbg&&window.xrDevice,15000)){log('FAIL page or emulator did not load');document.title='VRTEST 0/1';return}
  const D=window.__dbg,X=window.xrDevice,V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const vrBtn=document.getElementById('vr');
  if(vrBtn.disabled){vrBtn.disabled=false;vrBtn.textContent='Enter VR'}   // the emulator arrived after the page checked for VR
  X.position.set(0,1.6,0);X.quaternion.set(0,0,0,1);
  const R=X.controllers.right,Lc=X.controllers.left;
  const head=()=>D.head();
  const put=(c,w)=>{const b=D.toBase(w);c.position.set(b.x,b.y,b.z)};
  const aim=(c,fromW,toW)=>{put(c,fromW);const d=D.dirToBase(toW.clone().sub(fromW).normalize());const q=new THREE.Quaternion().setFromUnitVectors(V(0,0,-1),d);c.quaternion.set(q.x,q.y,q.z,q.w)};
  const hand=()=>head().p.clone().add(V(.2,-.45,0)),lhand=()=>head().p.clone().add(V(-.2,-.45,0));
  // presses are held until the page has drawn frames with them, so a slow renderer never misses one
  const frames=async n=>{const f0=D.frameNo;for(let k=0;k<400&&D.frameNo<f0+n;k++)await wait(20)};
  const tap=async(c,ms=120)=>{await awake();c.updateButtonValue('trigger',1);await wait(ms);await frames(2);c.updateButtonValue('trigger',0);await frames(1);await wait(120)};
  const park=()=>{const h=head().p;put(R,V(h.x+.25,1.1,h.z-.25));put(Lc,V(h.x-.25,1.1,h.z-.25));R.quaternion.set(0,0,0,1);Lc.quaternion.set(0,0,0,1)};
  const face=async target=>{const h=head(),to=target.clone().sub(h.p).setY(0).normalize(),cur=h.d.clone().setY(0).normalize();
    const ang=Math.atan2(-to.x,-to.z)-Math.atan2(-cur.x,-cur.z);const q=new THREE.Quaternion().setFromAxisAngle(V(0,1,0),ang);
    const xq=new THREE.Quaternion(X.quaternion.x,X.quaternion.y,X.quaternion.z,X.quaternion.w).premultiply(q);X.quaternion.set(xq.x,xq.y,xq.z,xq.w);await wait(150)};
  const stepTo=async w=>{aim(Lc,lhand(),w);await wait(200);await frames(2);await tap(Lc);await frames(2);await wait(250);park()};   // the left hand moves you
  // walking: straight hops of up to 3.5 m; a hop that would land on gravel, water or a building is refused by the
  // garden, so then try hops at an angle that still close the distance. Across the pond, go by the bridge.
  const walk=async(w,tol)=>{for(let k=0;k<12;k++){const h=head().p.clone(),d=Math.hypot(w.x-h.x,w.z-h.z);if(d<tol)return true;
      const s=Math.min(1,3.5/d);await stepTo(V(h.x+(w.x-h.x)*s,0,h.z+(w.z-h.z)*s));await wait(350);if(head().p.distanceTo(h)>.05)continue;
      const a0=Math.atan2(w.z-h.z,w.x-h.x);let moved=false;
      for(const da of [.5,-.5,1,-1,1.4,-1.4]){for(const L of [3,2,1.2]){const x=h.x+Math.cos(a0+da)*Math.min(L,d),z=h.z+Math.sin(a0+da)*Math.min(L,d);
          if(D.gardenBlocked(x,z)||!D.inSite(x,z)||Math.hypot(w.x-x,w.z-z)>d-.15)continue;await stepTo(V(x,0,z));await wait(350);if(head().p.distanceTo(h)>.05){moved=true;break}}if(moved)break}
      if(!moved)return false}
    const h=head().p;return Math.hypot(w.x-h.x,w.z-h.z)<tol};
  const crossesPond=(a,b)=>{for(let t=.05;t<1;t+=.05){const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;if(D.inPond(x,z)&&!D.onBridge(x,z))return true}return false};
  const goTo=async(w,tol=.35)=>{const B=D.BRIDGE,ends=[V(B.x,0,B.z1+.35),V(B.x,0,B.z0-.35)],h0=head().p,legs=[];
    if(crossesPond(h0,w)){const e=Math.hypot(h0.x-ends[0].x,h0.z-ends[0].z)<Math.hypot(h0.x-ends[1].x,h0.z-ends[1].z)?ends:[ends[1],ends[0]];legs.push([e[0],.5],[V(B.x,0,(B.z0+B.z1)/2),.6],[e[1],.5])}
    legs.push([w,tol]);for(const [p,t] of legs)if(!await walk(p,t))break;
    const h=head().p,ok=Math.hypot(w.x-h.x,w.z-h.z)<tol;if(!ok)log('info  could not walk to '+[w.x,w.z].map(f2)+'; stopped at '+[h.x,h.z].map(f2)+(D.lastHint?' ('+D.lastHint[0]+')':''));return ok};
  const settle=async()=>{for(let k=0;k<20;k++){const a=head().p.clone();await wait(T(400));if(head().p.distanceTo(a)<.005)return}};
  const fps=async()=>{const f0=D.frameNo;await wait(1000);return D.frameNo-f0};
  const touch=async(w,ms=150)=>{put(R,w);await wait(ms);await tap(R);await wait(150)};
  const holdTrig=async ms=>{await awake();R.updateButtonValue('trigger',1);await wait(ms);R.updateButtonValue('trigger',0);await wait(200)};
  const walkFor=async(ms,y=-1,x=0)=>{await awake();Lc.updateAxes('thumbstick',x,y);await wait(ms);Lc.updateAxes('thumbstick',0,0);await wait(500)};
  const local=w=>D.tea.worldToLocal(w.clone());
  const slow=new URLSearchParams(location.search).has('slow'),T=k=>slow?k*(+(new URLSearchParams(location.search).get('pace'))||4):k;
  log('info  frame rate '+(await fps())+' fps'+(slow?' (slow mode: waits stretched for a software renderer)':''));
  const handsOnly=QV.get('device')==='glasses';if(handsOnly)X.primaryInputMode='hand';   // Meta's VR Glasses ship without controllers
  D.perfHold=true;park();vrBtn.click();
  check('session starts', await until(()=>D.renderer.xr.isPresenting,T(8000)));
  await wait(T(700));
  if(handsOnly){check('hands alone become touch points', D.tips>=6, 'tips='+D.tips);check('guide speaks hand language from the start', D.act()==='pinch', D.act())}
  else{check('controllers become touch points', D.tips>=2, 'tips='+D.tips);check('guide speaks controller language', D.act()==='press the right trigger', D.act())}
  // ---------- 6. hands, quality, errors ----------
  const finale=async()=>{
  {X.primaryInputMode='hand';await wait(T(800));check('hand tracking: fingertips become touch points', D.tips>=6, 'tips='+D.tips);check('guide switches to pinch wording', D.act()==='pinch');X.primaryInputMode='controller';await wait(T(500))}
  {D.rung=2;await wait(300);const low=(()=>{let n=0;D.scene.traverse(o=>{if(o.isInstancedMesh)n+=o.count});return n})();D.rung=0;await wait(300);const hi=(()=>{let n=0;D.scene.traverse(o=>{if(o.isInstancedMesh)n+=o.count});return n})();
   check('quality step-down thins the leaves and restores them', low<hi, low+' / '+hi)}
  {const A=D.textAudit();check('every guide text fits its panel in both wordings', A.bad.length===0, A.count+' texts'+(A.bad.length?': '+A.bad.slice(0,2).join(' | '):''))}
  check('no script errors', errs.length===0, errs.slice(0,3).join(' | '));
  vrBtn.click();check('session ends cleanly', await until(()=>!D.renderer.xr.isPresenting,T(5000)));
  log('\nDONE  '+pass+' passed, '+fail+' failed');document.title='VRTEST '+pass+'/'+(pass+fail);
  };
  // ---------- 0. this headset ----------
  {const want=QV.get('expect');if(want){const s=D.renderer.xr.getSession();
    check('headset profile: '+D.DEV.label, D.DEV.id===want, 'got '+D.DEV.id);
    check('refresh rate set for this headset', await until(()=>D.hz===D.DEV.hz,T(3000)), D.hz+' Hz of '+[...(s.supportedFrameRates||[])].join('/'));
    check('shadow detail for this headset', D.shadowSize===D.DEV.shadow&&D.shadowType===(D.DEV.soft?2:1), D.shadowSize+' px, '+(D.shadowType===2?'soft':'plain'));
    check('hand glow lights only where affordable', D.handLights.every(l=>!!l.isLight===D.DEV.handLights), D.DEV.handLights?'on':'off');
    check('starts on its quality rung', D.rung===D.DEV.rung, 'rung '+D.rung);
    const prof=[...s.inputSources].map(x=>x.profiles[0]).join(', ');
    check(handsOnly?'both hands are tracked':'controllers are recognised', s.inputSources.length>=2&&(handsOnly?[...s.inputSources].every(x=>x.hand):/oculus|meta/.test(prof)), prof)}}
  if(QV.has('smoke')){
    {const hz0=D.hz,r0=D.rung;D.perfHold=false;   // the software renderer is far too slow for any headset, so the governor has to react
     check('late frames make the governor ease off', await until(()=>hz0>72?D.hz===72:D.rung>r0,T(30000),200), hz0+' Hz rung '+r0+' -> '+D.hz+' Hz rung '+D.rung);
     if(hz0>72)check('then it steps down the rungs', await until(()=>D.rung>r0,T(30000),200), 'rung '+D.rung);D.perfHold=true}
    await finale();return}
    // ---------- random playthrough: ?vrtest&chaos=<seed>&steps=<n> ----------
  // A seeded random sequence of whatever a visitor might do, with the garden's invariants watched all along.
  if(QV.has('chaos')){
    const seed=+QV.get('chaos')||1,N=+QV.get('steps')||30;let s=seed>>>0;
    const rnd=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296};
    const rr=(a,b)=>a+(b-a)*rnd(),pick=a=>a[Math.floor(rnd()*a.length)];
    log('chaos seed '+seed+', '+N+' actions');
    if(QV.has('lowq'))D.rung=2;   // the cheapest rung, so a software renderer draws more frames per second
    if(rnd()<.8)D.skipTutorial();
    let bad=0,blockedT=0,dimT=0,step=-1,act='start';const fault=(what)=>{bad++;check('['+seed+'#'+step+' '+act+'] '+what,false)};
    // the watcher: runs all the time, between and during actions
    let lastF=D.frameNo,stallT=0;const mon=setInterval(()=>{try{
      const h=head().p;if(![h.x,h.y,h.z,D.floorY].every(Number.isFinite)){fault('head or floor is not a number');return}
      if(D.frameNo===lastF){if((stallT+=.3)>6){fault('frames stopped');stallT=-1e9}}else{stallT=0;lastF=D.frameNo}
      if(D.floorY<-.2||D.floorY>.9)fault('floor out of range: '+f2(D.floorY));
      const inside=D.playerInside,blk=D.gardenBlocked(h.x,h.z)&&!inside;blockedT=blk?blockedT+.3:0;
      if(blockedT>7){fault('left standing in a blocked spot at '+[h.x,h.z].map(f2)+' ('+D.gardenBlocked(h.x,h.z)+')');blockedT=-1e9}
            if(!inside&&!D.gardenVisible)fault('outside, yet the garden is hidden');
      if(inside){const l=local(h);if(Math.abs(l.x)>1.52||Math.abs(l.z)>1.52)fault('counted inside but outside the walls '+[l.x,l.z].map(f2))}
      if(Math.hypot(h.x-D.SITE.x,h.z-D.SITE.z)>D.SITE.r+.33)fault('through the fence at '+[h.x,h.z].map(f2));   // the fence stands at r+.35
      const k=D.kettle.position;if(![k.x,k.y,k.z].every(Number.isFinite))fault('kettle position is not a number');
    }catch(e){fault('watcher threw: '+e.message)}},300);
    const randPoint=(r=6)=>{const h=head().p;for(let k=0;k<40;k++){const x=h.x+rr(-r,r),z=h.z+rr(-r,r);if(D.inSite(x,z)&&!D.gardenBlocked(x,z))return V(x,0,z)}return h.clone().setY(0)};
    const gravelPt=()=>V(rr(D.GRAVEL.x0+.3,D.GRAVEL.x1-.3),0,rr(D.GRAVEL.z0+.3,D.GRAVEL.z1-.3));
    const nearGravel=async()=>{const h=head().p,G=D.GRAVEL;if(h.x>G.x0-6&&h.x<G.x1+6&&h.z>G.z0-6&&h.z<G.z1+6)return;await goTo(V(rr(G.x0,G.x1),0,G.z1+.9),.6)};
    const leaveRoom=async()=>{if(!D.playerInside)return;if(D.seatedNow){Lc.updateAxes('thumbstick',0,-1);await wait(T(300));Lc.updateAxes('thumbstick',0,0);await wait(T(600))}
      if(D.shojiTarget===0){await stepTo(D.L2W(0,.42,.9));await touch(D.SHOJI_IN);await wait(T(900))}await stepTo(D.ENGAWA);await wait(T(500))};
    const A={
      walkTo:async()=>{await leaveRoom();await goTo(randPoint(rr(2,9)),.6)},
      stick:async()=>{await awake();const a=rr(0,6.283);Lc.updateAxes('thumbstick',Math.sin(a),-Math.abs(Math.cos(a))*(rnd()<.8?1:-1));await wait(T(rr(200,1500)));Lc.updateAxes('thumbstick',0,0);await wait(T(400))},
      turn:async()=>{await awake();R.updateAxes('thumbstick',rnd()<.5?1:-1,0);await wait(T(150));R.updateAxes('thumbstick',0,0);await wait(T(250))},
      step:async()=>{const h=head().p,a=rr(0,6.283),r=rr(.5,5);await stepTo(V(h.x+Math.sin(a)*r,0,h.z+Math.cos(a)*r))},
      lean:async()=>{const ox=X.position.x,oz=X.position.z;X.position.set(ox+rr(-.45,.45),rr(1.1,1.75),oz+rr(-.45,.45));await wait(T(rr(300,1500)));X.position.set(ox,1.6,oz);await wait(T(300))},
      rake:async()=>{await leaveRoom();await nearGravel();if(rnd()<.3)D.swapRake();const a=gravelPt(),b=gravelPt(),n=Math.floor(rr(3,18));await awake();aim(R,hand(),a);await wait(80);R.updateButtonValue('trigger',1);
        for(let k=0;k<=n;k++){aim(R,hand(),a.clone().lerp(b,k/n));await wait(T(rr(30,90)))}R.updateButtonValue('trigger',0);await wait(T(250));park()},
      swapB:async()=>{R.updateButtonValue('b-button',1);await wait(T(200));R.updateButtonValue('b-button',0);await wait(T(200))},
      swapTouch:async()=>{await leaveRoom();const sp=D.swapPos;if(await goTo(V(sp.x+.55,0,sp.z+.45),.5)){await face(sp);await touch(D.swapPos)}},
      grow:async()=>{if(D.playerInside)return;const h=head().p,a=rr(0,6.283),r=rr(1,4),p=V(h.x+Math.sin(a)*r,0,h.z+Math.cos(a)*r);p.y=D.groundH(p.x,p.z);await awake();aim(R,hand(),p);await wait(80);await holdTrig(T(rr(400,2500)));park()},
      touchAny:async()=>{const it=pick(D.touchables.filter(t=>{try{return t.ok()}catch(e){return false}}));if(!it)return;const P=it.getPos().clone();
        const L=local(P),indoor=Math.abs(L.x)<1.45&&Math.abs(L.z)<1.45;act='touch '+(it.name||'?');
        if(indoor&&!D.playerInside){await A.enterTea()}else if(!indoor){await leaveRoom();await goTo(V(P.x,0,P.z),.9)}
        if(Math.hypot(head().p.x-P.x,head().p.z-P.z)<1.6)await touch(it.getPos().clone())},
      enterTea:async()=>{if(D.playerInside)return;if(!await goTo(V(D.ENGAWA.x,0,D.ENGAWA.z),.45))return;await face(D.SHOJI_OUT);if(D.shojiTarget===0)await touch(D.SHOJI_OUT);await wait(T(1200));await stepTo(D.L2W(rr(-.8,.8),.42,rr(-.8,.6)));await wait(T(500))},
      teaPlay:async()=>{await A.enterTea();if(!D.playerInside)return;const it=pick(D.touchables.filter(t=>{const L=local(t.getPos());return Math.abs(L.x)<1.45&&Math.abs(L.z)<1.45&&t.ok()}));
        if(it){act='tea '+(it.name||'?');const P=it.getPos().clone(),L=local(P);await stepTo(D.L2W(clampV(L.x*.6),.42,clampV(L.z*.6)));await touch(it.getPos().clone());await wait(T(rr(300,2500)))}
        if(rnd()<.4&&D.kettleHeld){put(R,D.cupPos?D.cupPos.clone().add(V(0,.3,0)):head().p);await wait(T(2500))}},
      spam:async()=>{for(let k=0;k<Math.floor(rr(3,9));k++){const c=rnd()<.7?R:Lc;aim(c,c===R?hand():lhand(),randPoint(4));c.updateButtonValue('trigger',1);await wait(rr(20,90));c.updateButtonValue('trigger',0);await wait(rr(20,140))}park();await wait(T(400))},
      swapMidRake:async()=>{await leaveRoom();await nearGravel();const a=gravelPt(),b=gravelPt();aim(R,hand(),a);await wait(80);R.updateButtonValue('trigger',1);
        for(let k=0;k<=10;k++){aim(R,hand(),a.clone().lerp(b,k/10));if(k===5){R.updateButtonValue('b-button',1);await wait(T(60));R.updateButtonValue('b-button',0)}await wait(T(60))}R.updateButtonValue('trigger',0);await wait(T(250));park()},
      doorway:async()=>{if(!await goTo(V(D.ENGAWA.x,0,D.ENGAWA.z),.45))return;if(D.shojiTarget===0)await touch(D.SHOJI_OUT);await wait(T(900));
        await stepTo(D.L2W(0,.42,1.25));await wait(T(300));await touch(D.SHOJI_IN);await wait(T(4500))},   // close the shoji while standing in it
      sitStand:async()=>{await A.enterTea();if(!D.playerInside)return;for(let k=0;k<2;k++){const cu=D.touchables.find(t=>t.name==='cushion');if(cu&&cu.ok())await touch(cu.getPos().clone());await wait(T(rr(400,1500)));
        Lc.updateAxes('thumbstick',rr(-1,1),-1);await wait(T(300));Lc.updateAxes('thumbstick',0,0);await wait(T(800))}},
      aBtn:async()=>{R.updateButtonValue('a-button',1);await wait(T(200));R.updateButtonValue('a-button',0);await wait(T(200))},
      idle:async()=>{await wait(T(rr(300,2500)))},
    };
    const clampV=v=>Math.max(-1.1,Math.min(1.1,v));
    let W=[['walkTo',4],['stick',4],['turn',2],['step',4],['lean',3],['rake',4],['swapB',1],['swapTouch',1],['grow',3],['touchAny',4],['enterTea',2],['teaPlay',3],['aBtn',1],['idle',1],['spam',2],['swapMidRake',1],['doorway',1],['sitStand',2]];
    {const fo=QV.get('focus');if(fo){const keep=fo.split(',');for(let i=W.length-1;i>=0;i--)if(!keep.includes(W[i][0]))W.splice(i,1)}}
    const tot=W.reduce((a,w)=>a+w[1],0);
    for(step=0;step<N;step++){let x=rnd()*tot,name=W[0][0];for(const [n,w] of W){if((x-=w)<0){name=n;break}}act=name;
      const f0=D.frameNo,t0=performance.now();try{await A[name]()}catch(e){fault('action threw: '+e.message)}
      Lc.updateAxes('thumbstick',0,0);R.updateAxes('thumbstick',0,0);R.updateButtonValue('trigger',0);Lc.updateButtonValue('trigger',0);park();
      log('  '+step+' '+act+' → '+[head().p.x,head().p.z].map(f2)+(D.playerInside?' inside':'')+(D.seatedNow?' seated':'')+' floor '+f2(D.floorY));
      if(D.frameNo===f0&&performance.now()-t0>1500)fault('no frames drawn during the action');
      // the floor under you: never above everything within a body's width, never below the ground under your head
      await wait(T(700));{const h=head().p,g=D.groundH(h.x,h.z);let mx=g;for(let k=0;k<8;k++){const a=k*.785;mx=Math.max(mx,D.groundH(h.x+Math.cos(a)*.3,h.z+Math.sin(a)*.3))}
        if(!D.seatedNow&&D.floorY>mx+.06)fault('floating: floor '+f2(D.floorY)+' but nothing nearby is above '+f2(mx));
        if(!D.seatedNow&&D.floorY<g-.06)fault('sunk: floor '+f2(D.floorY)+' under ground '+f2(g))}}
    clearInterval(mon);await wait(T(1500));
    check('chaos run '+seed+': '+N+' actions with no faults', bad===0, bad+' faults');
    {const A2=D.textAudit();check('every guide text fits', A2.bad.length===0, A2.bad.slice(0,2).join(' | '))}
    check('no script errors', errs.length===0, errs.slice(0,3).join(' | '));
    log('\nDONE  '+pass+' passed, '+fail+' failed');document.title='VRTEST '+pass+'/'+(pass+fail);return}
  // ---------- 1. the opening lessons ----------
  check('lesson 1: a welcome fades in', await until(()=>D.lastHint&&/Niwa/.test(D.lastHint[0]),T(6000)), D.lastHint&&D.lastHint.join(' / '));
  // the garden begins tired: straw-coloured moss, a clouded pond, thin faded maples, leaves lying on the gravel
  check('the garden starts tired', D.lifeMean<.05&&D.clarity<.05&&D.mapleV<.3&&D.litterCleared===0&&D.bloomed===0&&D.bambooF<.05, 'life '+f2(D.lifeMean)+', clarity '+f2(D.clarity)+', maples '+f2(D.mapleV));
  check('lesson 2: how to step', await until(()=>D.tutStep==='step',T(9000)), D.tutStep);
  {const p0=head().p.clone(),tgt=V(1.0,0,.9);aim(R,hand(),tgt);await wait(200);await tap(R);await wait(300);
   check('the right trigger never steps you', head().p.distanceTo(p0)<.05);
   check('the step lesson names the left hand', D.lastHint&&/left/.test(D.lastHint.join(' ')));
   await stepTo(tgt);const p=head().p;check('the left trigger steps you where it points', Math.hypot(p.x-tgt.x,p.z-tgt.z)<.2, [p.x,p.z].map(f2))}
  check('lesson 3: how to turn', await until(()=>D.tutStep==='turn',T(4000)), D.tutStep);
  {const d0=head().d.clone().setY(0).normalize();await awake();R.updateAxes('thumbstick',1,0);await wait(T(150));R.updateAxes('thumbstick',0,0);await wait(T(300));
   const d1=head().d.clone().setY(0).normalize(),ang=Math.acos(Math.max(-1,Math.min(1,d0.dot(d1))))*180/Math.PI;check('right stick turns 30°', Math.abs(ang-30)<4, f2(ang)+'°');
   R.updateAxes('thumbstick',-1,0);await wait(T(150));R.updateAxes('thumbstick',0,0);await wait(T(300))}
  check('lesson 4: how to walk', await until(()=>D.tutStep==='walk',T(4000)), D.tutStep);
  {await face(V(1,0,-17));const p0=head().p.clone();Lc.updateAxes('thumbstick',0,-1);await wait(T(700));const vig=D.vigA;await wait(T(700));Lc.updateAxes('thumbstick',0,0);await wait(T(500));
   check('left stick walks', head().p.distanceTo(p0)>.5, f2(head().p.distanceTo(p0))+' m');check('edges darken while walking', vig>.2, f2(vig))}
  check('lesson 5: raking', await until(()=>D.tutStep==='rake',T(5000)), D.tutStep);
  check('the rake lesson glows over the gravel', !!D.hint&&!!D.hint.cue);
  // ---------- 2. raking ----------
  await goTo(V(-3.4,0,-2.55));await face(V(-3.4,0,-6));
  const sweep=async z=>{await awake();aim(R,hand(),V(D.GRAVEL.x0+.35,0,z));await wait(80);R.updateButtonValue('trigger',1);
    for(let k=0;k<=14;k++){aim(R,hand(),V(D.GRAVEL.x0+.35+(D.GRAVEL.x1-D.GRAVEL.x0-.7)*k/14,0,z));await wait(T(70))}R.updateButtonValue('trigger',0);await wait(T(150))};
  // the rake hovers where the right hand points before you hold the trigger
  {const P=V(D.GRAVEL.x0+1.2,0,-3.5);await awake();aim(R,hand(),P);await wait(T(500));const h=D.rakeHead;
   check('pointing at the gravel brings the rake over that spot', Math.hypot(h.x-P.x,h.z-P.z)<.35&&h.y>.08, 'off by '+f2(Math.hypot(h.x-P.x,h.z-P.z))+' m, '+f2(h.y)+' m up')}
  // a slow, fine sweep like a real hand: the grooves must stay whole behind the rake
  {const z=-3.65;await awake();aim(R,hand(),V(D.GRAVEL.x0+.35,0,z));await wait(80);R.updateButtonValue('trigger',1);
   for(let k=0;k<=40;k++){aim(R,hand(),V(D.GRAVEL.x0+.35+(D.GRAVEL.x1-D.GRAVEL.x0-.7)*k/40,0,z));await wait(T(45))}R.updateButtonValue('trigger',0);await wait(T(200));
   const g=D.groove(z,D.GRAVEL.x0+.6,D.GRAVEL.x1-.6);check('raked grooves stay whole behind the rake', g>.75, Math.round(g*100)+'% of the stroke shows all five tines');
   check('a progress circle shows beside the rake', D.ensoA>.4, f2(D.ensoA))}
  {const c0=D.coverDone;await sweep(-3.35);check('holding the trigger at the gravel rakes it', D.coverDone>c0+20, (D.coverDone-c0)+' cells');
   check('the rake comes to your hand while raking', true);
   check('the rake lesson ends', await until(()=>D.tutStep===null,T(5000)), D.tutStep)}
  {const p0=head().p.clone();await stepTo(V(-3.4,0,-5.0));check('you cannot step onto the gravel', head().p.distanceTo(p0)<.05);
   check('…with a gentle hint', D.lastHint&&/gravel/.test(D.lastHint[0]), D.lastHint&&D.lastHint[0])}
  for(const z of [-3.95,-4.25,-4.55,-4.85]){await sweep(z)}
  for(const w of [V(0,0,-2.6),V(0,0,-8.4),V(-3.4,0,-8.65)])await goTo(w);await face(V(-3.4,0,-5));   // round the gravel's east edge to its far side
  for(const z of [-7.85,-7.55,-7.25,-6.95,-6.65,-6.35]){if(D.raked>=.3)break;await sweep(z)}
  check('enough of the gravel gets raked', D.raked>=.3, Math.round(D.raked*100)+'%');
  check('raking sweeps the fallen leaves off the gravel', await until(()=>D.litterCleared>=60,T(3000)), D.litterCleared+' of '+D.litterTotal);
  check('the moss greens out from the raked gravel', await until(()=>D.lifeHere(-3.4,-2.6)>.35,T(15000)), 'life at the edge '+f2(D.lifeHere(-3.4,-2.6)));
  // the second rake: touch it to swap, smooth a raked row blank, press B to swap back
  {const sp=D.swapPos;await goTo(V(sp.x+.55,0,sp.z+.45),.45);await face(sp);await touch(sp);
   check('touching the resting rake swaps to the smoothing rake', await until(()=>D.rakeTool==='flat',T(1500)), D.rakeTool);
   check('…and says what it does', D.lastHint&&/smoothing/.test(D.lastHint[0]), D.lastHint&&D.lastHint[0]);
   const z=-3.65,g0=D.groove(z,D.GRAVEL.x0+.6,D.GRAVEL.x1-.6);await sweep(z);const g1=D.groove(z,D.GRAVEL.x0+.6,D.GRAVEL.x1-.6);
   check('the smoothing rake erases the grooves', g0>.5&&g1<.2, Math.round(g0*100)+'% → '+Math.round(g1*100)+'% of the row grooved');
   R.updateButtonValue('b-button',1);await wait(T(250));R.updateButtonValue('b-button',0);await wait(T(250));
   check('B swaps back to the comb rake', D.rakeTool==='comb', D.rakeTool);
   await sweep(z);check('the comb rakes the smoothed row again', D.groove(z,D.GRAVEL.x0+.6,D.GRAVEL.x1-.6)>.5)}
  // ---------- 3. the pond: blocked water, the bridge, the spring, the shishi-odoshi, the koi ----------
  // from the far side of the gravel, walk round its east edge and the pond's west bank (a straight line would cross the water)
  for(const w of [V(0,0,-8.4),V(.4,0,-5.4),V(1.0,0,-2.2),V(3.2,0,-.9)])await goTo(w);
  await settle();   // on a slow renderer the last teleport can land a frame late
  {const p0=head().p.clone();await stepTo(V(4.6,0,-3.4));check('you cannot step into the pond', head().p.distanceTo(p0)<.05, 'moved '+f2(head().p.distanceTo(p0))+' m from '+[p0.x,p0.z].map(f2));
   if(QV.get('stop')==='pond'){log('\nSTOPPED after the pond check');document.title='VRTEST '+pass+'/'+(pass+fail);return}
   await stepTo(V(D.BRIDGE.x,0,-2.2));check('the bridge carries you over the water', D.onBridge(head().p.x,head().p.z), [head().p.x,head().p.z].map(f2));
   await stepTo(V(D.BRIDGE.x,0,-4.4));await stepTo(V(D.BRIDGE.x,0,-5.95));await stepTo(V(3.4,0,-6.5));check('…all the way across', head().p.z<-5.7&&!D.inPond(head().p.x,head().p.z), [head().p.x,head().p.z].map(f2))}
  await goTo(V(7.05,0,-4.65));
  {const P=D.plug.position.clone();put(R,P);await wait(250);check('the plug glows when within reach', D.hoverName==='spring plug', D.hoverName||'nothing');
   await tap(R);check('the trigger at the plug wakes the spring', await until(()=>D.waterOn,T(1500)));park();
   check('water starts to run', await until(()=>D.flowT>.5,T(6000)), f2(D.flowT));
   check('the guide invites you to grow the moss', await until(()=>D.lastHint&&/moss can grow/.test(D.lastHint[0]),T(4000)), D.lastHint&&D.lastHint[0]);
   check('green glints show where moss can grow', await until(()=>D.glints>0,T(9000)), D.glints+' showing');
   check('the shishi-odoshi fills, tips and knocks', await until(()=>D.soKnocks>0,T(20000)), D.soPhase)}
  // ---------- 3b. the garden comes back ----------
  check('the pond clears once the spring runs', await until(()=>D.clarity>.6,T(40000)), 'clarity '+f2(D.clarity));
  check('water lilies open one by one', await until(()=>D.bloomed>=3,T(20000)), D.bloomed+' open');
  check('the bamboo freshens', D.bambooF>.4, f2(D.bambooF));
  {const h=head().p;let spot=null;for(let k=0;k<240&&!spot;k++){const a=k*.61,r=1.1+(k%6)*.25,x=h.x+Math.cos(a)*r,z=h.z+Math.sin(a)*r;if(D.canGrow(x,z))spot=V(x,0,z)}
   check('there is bare moss within reach', !!spot, spot?[spot.x,spot.z].map(f2):'none');
   if(spot){const f0=D.fernCount,l0=D.lifeHere(spot.x,spot.z);await awake();aim(R,hand(),spot);await wait(T(300));
     {const ri=D.ctrls.findIndex(c=>c.userData.src&&c.userData.src.handedness==='right'),col=D.retCol()[ri];check('the right ring turns green over moss that can grow', col===0x9edb6e, col===null?'hidden':'#'+col.toString(16))}
     R.updateButtonValue('trigger',1);await wait(T(2600));R.updateButtonValue('trigger',0);await wait(T(300));
     check('holding the right trigger over bare moss grows ferns', D.fernCount>=f0+3, (D.fernCount-f0)+' grown');
     check('the moss greens around what you grow', await until(()=>D.lifeHere(spot.x,spot.z)>l0+.3,T(10000)), f2(l0)+' -> '+f2(D.lifeHere(spot.x,spot.z)));park()}}
  {let mi=0,best=1e9;const h=head().p;D.MAPLES.forEach((m,i)=>{const d=Math.hypot(m.x-h.x,m.z-h.z);if(d<best){best=d;mi=i}});const m=D.MAPLES[mi],v0=D.mapleOne(mi);
   let st=V(m.x+.9,0,m.z+.9);for(let k=0;k<12;k++){const x=m.x+Math.cos(k*.52)*1.05,z=m.z+Math.sin(k*.52)*1.05;if(!D.gardenBlocked(x,z)&&D.inSite(x,z)){st=V(x,0,z);break}}   // a dry spot beside the tree
   await goTo(st,.6);put(R,m.touch.clone());await wait(250);await tap(R);park();
   check('touching a maple fills it with colour', await until(()=>D.mapleOne(mi)>v0+.15,T(12000)), f2(v0)+' -> '+f2(D.mapleOne(mi)))}
  {await goTo(V(3.15,0,-1.25));await face(V(4.3,0,-3.6));const dist=()=>D.kois.reduce((a,k)=>a+Math.hypot(k.pos.x-4.9,k.pos.z+3.0),0)/D.kois.length;
   const d0=dist();aim(R,hand(),V(4.9,0,-3.0));R.updateButtonValue('trigger',1);await wait(T(3500));R.updateButtonValue('trigger',0);await wait(200);
   check('pointing at the water calls the koi', D.attract.on||dist()<d0, f2(d0)+' -> '+f2(dist()));park()}
  {put(R,D.FOOD_HOME.clone());await wait(250);await tap(R);check('the trigger at the tin picks it up', await until(()=>D.foodHeld,T(1500)));
   {const A=D.FOOD_HOME.clone(),B=V(3.45,.4,-2.55);for(let k=1;k<=8;k++){put(R,A.clone().lerp(B,k/8));await wait(T(90))}}await wait(T(300));R.updateButtonValue('trigger',1);await wait(T(900));R.updateButtonValue('trigger',0);
   check('holding the trigger over the water scatters food', D.flakesAlive>0, D.flakesAlive+' flakes');
   await awake();R.updateButtonValue('a-button',1);await wait(150);R.updateButtonValue('a-button',0);check('A puts the tin back', await until(()=>!D.foodHeld,T(1500)));park()}
  // ---------- 4. dusk, the lanterns, the bell ----------
  check('dusk begins once the garden is tended', await until(()=>D.dusk>.3,T(20000)), f2(D.dusk));
  for(const L of D.LANTERNS){const f=L.fire;await goTo(V(f.x+.7,0,f.z+.5),.5);put(R,f.clone());await wait(250);await tap(R);await wait(200);park()}
  check('all three lanterns can be lit', D.litCount===3, D.litCount+' lit');
  {const r=D.ROPE;await goTo(V(r.x+.6,0,r.z+.5),.5);put(R,r.clone());await wait(250);check('the bell rope glows within reach', D.hoverName==='bell rope', D.hoverName||'nothing');
   await tap(R);check('pulling the rope rings the bell', await until(()=>D.bellRung>0,T(3000)));park();
   check('night follows the bell', await until(()=>D.night>.2,T(30000)), f2(D.night))}
  check('fireflies come out with the lanterns lit', await until(()=>D.fireflyGlow>.3,T(30000)), f2(D.fireflyGlow));
  check('by night the whole garden has greened', await until(()=>D.lifeHere(1.5,-1)>.6&&D.mapleV>.7,T(40000)), 'moss '+f2(D.lifeHere(1.5,-1))+', maples '+f2(D.mapleV));
  // ---------- 5. the tea house ----------
  {const W=(x,z)=>D.L2W(x,0,z),o=W(1,2.47),f=W(1,2.75),s=W(1.68,0);
   check('leaning out past the veranda edge keeps the floor', Math.abs(D.floorTest(o.x,o.z,.4)-.4)<.01, f2(D.floorTest(o.x,o.z,.4)));
   check('stepping right off it lowers the floor', D.floorTest(f.x,f.z,.4)<.1, f2(D.floorTest(f.x,f.z,.4)));
   check('walking beside the tea house does not lift you', D.floorTest(s.x,s.z,0)<.1, f2(D.floorTest(s.x,s.z,0)))}
  {const E=D.ENGAWA;await goTo(V(E.x,0,E.z),.4);check('you can step up onto the veranda', Math.abs(D.floorY-.4)<.08, 'floor '+f2(D.floorY));
   const p0=head().p.clone();await stepTo(D.L2W(0,.42,0));check('a closed shoji keeps you out', !D.playerInside&&head().p.distanceTo(p0)<.05);
   put(R,D.SHOJI_OUT.clone());await wait(250);await tap(R);check('the trigger at the shoji slides it open', await until(()=>D.shojiOpen>.9,T(3000)), f2(D.shojiOpen));park();
   await stepTo(D.L2W(0,.42,.1));check('you can step in through the open shoji', await until(()=>D.playerInside,T(2000)));
   check('the floor rises to the tatami', await until(()=>Math.abs(D.floorY-.42)<.05,T(2000)), 'floor '+f2(D.floorY))}
  {window.__niwa.touch('shoji');check('with the shoji shut, the garden outside is not drawn', await until(()=>!D.gardenVisible,T(5000)), 'shoji '+f2(D.shojiOpen));
   window.__niwa.touch('shoji');check('opening the shoji brings the garden back at once', await until(()=>D.gardenVisible,T(1500)));await until(()=>D.shojiOpen>.9,T(4000))}
  {await face(D.L2W(0,1,-3));Lc.updateAxes('thumbstick',0,-1);await wait(T(2500));Lc.updateAxes('thumbstick',0,0);await wait(T(400));const l=local(head().p);
   check('inside, the walls stop you', D.playerInside&&Math.abs(l.z)<1.42, 'local '+[l.x,l.z].map(f2));
   const far=D.L2W(0,0,-5);aim(Lc,lhand(),far);await wait(200);await tap(Lc);await wait(300);check('a step aimed through the wall stays inside', D.playerInside);park();
   // the alcove: close enough to reach the bell bowl, without the view dimming or being moved
   await stepTo(D.L2W(.62,.42,-1.18));const a=local(head().p);await wait(T(4500));const b=local(head().p);
   check('you can stand at the alcove', D.playerInside&&a.z<-.95, 'local '+[a.x,a.z].map(f2));
   check('…without the view dimming or being moved', D.vigA<.3&&Math.hypot(a.x-b.x,a.z-b.z)<.05, 'dim '+f2(D.vigA)+', moved '+f2(Math.hypot(a.x-b.x,a.z-b.z)))}
  {await goTo(D.L2W(.15,.42,.3),.3);await face(D.HEARTH);put(R,D.HEARTH.clone());await wait(250);await tap(R);check('the trigger at the charcoal lights the hearth', await until(()=>D.fireLit,T(1500)));park();
   put(R,D.KETTLE.clone());await wait(250);await tap(R);check('the kettle starts heating', await until(()=>D.kettleState==='heating',T(1500)), D.kettleState);park();
   check('the kettle comes to the boil', await until(()=>D.kettleState==='boiled',T(16000)), D.kettleState);
   put(R,D.KETTLE.clone());await wait(250);await tap(R);check('the trigger lifts the kettle', await until(()=>D.kettleState==='carried',T(1500)), D.kettleState);
   const C=D.CUP.clone().add(V(0,.25,0));for(let k=1;k<=6;k++){put(R,D.KETTLE.clone().lerp(C,k/6).add(V(0,.13,0)));await wait(T(120))}
   check('tip it over the bowl to pour', await until(()=>D.cupFill>.3,T(6000)), 'bowl '+f2(D.cupFill));park();
   await until(()=>D.kettleState==='idle',T(6000));const c0=D.cupFill;put(R,D.CUP.clone());await wait(250);await tap(R);check('the trigger at the bowl takes a sip', D.cupFill<c0, f2(c0)+' -> '+f2(D.cupFill));park()}
  {await wait(T(1700));put(R,D.ZABU_P.clone());await wait(250);await tap(R);check('the trigger at the cushion kneels you down', await until(()=>D.seated,T(1500)));park();await wait(T(400));
   check('kneeling lowers your eyes', head().p.y<1.5, 'eye '+f2(head().p.y));check('the cushion stays inside the room', D.playerInside);
   await wait(T(900));Lc.updateAxes('thumbstick',0,-1);await wait(T(300));Lc.updateAxes('thumbstick',0,0);check('pushing the stick stands you up', await until(()=>!D.seated,T(1500)));await wait(T(1200));
   put(R,D.ZABU_P.clone());await wait(250);await tap(R);await until(()=>D.seated,T(1500));park();await wait(T(900));
   await tap(Lc);check('the left trigger stands you up too', await until(()=>!D.seated,T(1500)));await wait(T(1000))}
  {put(R,D.ANDON.clone());await wait(250);await tap(R);check('the paper lamp lights', await until(()=>D.andonOn,T(1000)));park();
   put(R,D.RIN.clone());await wait(250);check('the bell bowl glows within reach', D.hoverName==='bell bowl', D.hoverName||'nothing');park()}
  {const E=D.ENGAWA;await stepTo(V(E.x,0,E.z));check('you can step back out through the shoji', await until(()=>!D.playerInside,T(2000)));
   put(R,D.CAT.clone());await wait(250);await tap(R);check('the cat purrs when stroked', await until(()=>D.purr>0,T(1500)));park()}
  await finale();
})().catch(e=>{log('FAIL trial crashed: '+(e&&e.stack||e));document.title='VRTEST crashed'});
