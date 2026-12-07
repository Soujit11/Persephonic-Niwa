
/* ---------- the pond: a dark, still surface that wakes when the spring runs ---------- */
const WATER_N=canvasTex(256,256,(x,w,h)=>{const img=x.createImageData(w,h),H=(i,j)=>Math.sin(i/w*6.283*3+Math.sin(j/h*6.283*2)*1.3)*.5+Math.sin(j/h*6.283*4+i/w*6.283)*.35+Math.sin((i+j)/w*6.283*5)*.2;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const dx=H(i+1,j)-H(i-1,j),dz=H(i,j+1)-H(i,j-1),n=V3(-dx*2,-dz*2,1).normalize(),o=(j*w+i)*4;
    img.data[o]=(n.x*.5+.5)*255;img.data[o+1]=(n.y*.5+.5)*255;img.data[o+2]=(n.z*.5+.5)*255;img.data[o+3]=255}x.putImageData(img,0,0)},false);
WATER_N.wrapS=WATER_N.wrapT=THREE.RepeatWrapping;WATER_N.repeat.set(2.4,1.7);
const pondOutline=[];for(let k=0;k<96;k++){const a=k/96*6.2832,w=1+.12*Math.sin(3*a+.6)+.07*Math.sin(5*a-1.1);pondOutline.push([POND.x+Math.cos(a)*POND.rx*w,POND.z+Math.sin(a)*POND.rz*w])}
const waterMat=new THREE.MeshStandardMaterial({color:0x1b302b,roughness:.08,metalness:.05,transparent:true,opacity:.8,normalMap:WATER_N,normalScale:new THREE.Vector2(.18,.18),envMapIntensity:1.4,depthWrite:false});
const pondMesh=(()=>{const s=new THREE.Shape(pondOutline.map(([x,z])=>new THREE.Vector2(x,-z)));const g=new THREE.ShapeGeometry(s,48).rotateX(-Math.PI/2);
  const uv=g.attributes.uv,p=g.attributes.position;for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)-POND.x)/(POND.rx*2)+.5,(p.getZ(i)-POND.z)/(POND.rz*2)+.5);
  const m=new THREE.Mesh(g,waterMat);m.position.y=WATER_Y;m.renderOrder=2;scene.add(m);return m})();
// rounded stones along the bank, and a long granite slab across the narrow middle
{const im=IM(ROCK_GEOS[0],MAT(0xffffff,.95),80),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),c=new THREE.Color();let n=0,acc=0;
  for(let k=0;k<pondOutline.length;k++){const [x,z]=pondOutline[k],[px,pz]=pondOutline[(k+95)%96];acc+=Math.hypot(x-px,z-pz);if(acc<.34)continue;acc=0;
    if(Math.abs(x-BRIDGE.x)<.6&&(Math.abs(z-BRIDGE.z0)<.6||Math.abs(z-BRIDGE.z1)<.6))continue;if(Math.hypot(x-5.95,z+2)<.35)continue;
    const s=sr(.16,.3);m4.compose(V3(x,WATER_Y+.02,z),q.setFromEuler(new THREE.Euler(0,sr(0,6.3),0)),V3(s*sr(1,1.5),s*sr(.5,.8),s));im.setMatrixAt(n,m4);im.setColorAt(n,c.setHSL(.1,sr(.03,.06),sr(.15,.25)));n++}
  im.count=n;im.castShadow=true;im.receiveShadow=true;scene.add(im)}
{const b=new Baker(),L=BRIDGE.z1-BRIDGE.z0,cz=(BRIDGE.z0+BRIDGE.z1)/2;
  b.add(new THREE.BoxGeometry(BRIDGE.hw*2,.12,L),MAT(0x7d796f,.95),V3(BRIDGE.x,BRIDGE.y-.06,cz));
  for(const z of [BRIDGE.z0+.25,cz,BRIDGE.z1-.25])b.add(new THREE.BoxGeometry(.5,.5,.3),M.stoneDark,V3(BRIDGE.x,-.2,z));b.bake()}

/* ---------- ripples ---------- */
const ripples=[];for(let i=0;i<20;i++){const m=new THREE.Mesh(new THREE.RingGeometry(.92,1,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xeef4f0,transparent:true,opacity:0,depthWrite:false}));
  m.position.y=WATER_Y+.006;m.visible=false;m.renderOrder=3;scene.add(m);ripples.push({m,age:9,dur:1.6,size:.4})}
let ripNext=0;
function ripple(x,z,size=.4,dur=1.8){if(!inPond(x,z))return;const r=ripples[ripNext];ripNext=(ripNext+1)%ripples.length;r.m.position.x=x;r.m.position.z=z;r.age=0;r.dur=dur;r.size=size;r.m.visible=true}
function updateRipples(dt){for(const r of ripples){if(!r.m.visible)continue;r.age+=dt;const k=r.age/r.dur;if(k>=1){r.m.visible=false;continue}
  r.m.scale.setScalar(.03+r.size*k);r.m.material.opacity=.38*(1-k)*Math.min(1,k*6)}}

const LILY_PADS=[];
{const N=16,im=IM(new THREE.CircleGeometry(1,20,.35,Math.PI*2-.7).rotateX(-Math.PI/2),MAT(0xffffff,.55),N),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),c=new THREE.Color();let n=0;
  for(let k=0;k<400&&n<N;k++){const x=POND.x+sr(-1,1)*POND.rx,z=POND.z+sr(-1,1)*POND.rz;if(pondQ(x,z)>.72||Math.abs(x-BRIDGE.x)<.65||Math.hypot(x-5.75,z+4.6)<.5)continue;
    const cl=srand()<.6;for(let j=0;j<(cl?3:1)&&n<N;j++){const s=sr(.09,.18),px=x+sr(-.25,.25),pz=z+sr(-.25,.25);m4.compose(V3(px,WATER_Y+.004+j*.0005,pz),q.setFromEuler(new THREE.Euler(0,sr(0,6.3),0)),V3(s,1,s));im.setMatrixAt(n,m4);LILY_PADS.push({x:px,z:pz,s});
      im.setColorAt(n,srand()<.3?c.setHSL(.13,.45,.33):c.setHSL(sr(.22,.27),sr(.35,.5),sr(.18,.25)));n++}}
  im.count=n;im.receiveShadow=true;scene.add(im);var LILY_IM=im}

/* ---------- koi ---------- */
const KOI_KINDS=[[0xefe9dd,[0xc43f26,0xc43f26]],[0xd7a23f,[]],[0xf0ebe1,[0xc4452a,0x1d1d1d]],[0x8a6646,[]],[0xe0772f,[0xf2ede2]],[0x232323,[0xe8e2d4]],[0xdcdcd4,[]]];
const koiBody=new THREE.SphereGeometry(1,16,10),koiFin=(()=>{const s=new THREE.Shape();s.moveTo(0,0);s.quadraticCurveTo(-.5,.55,-1,.42);s.lineTo(-.82,0);s.lineTo(-1,-.42);s.quadraticCurveTo(-.5,-.55,0,0);return new THREE.ShapeGeometry(s,6)})();
function randomInPond(out,lim=.55){for(let k=0;k<60;k++){const x=POND.x+rand(-1,1)*POND.rx,z=POND.z+rand(-1,1)*POND.rz;if(pondQ(x,z)<lim)return out.set(x,0,z)}return out.set(POND.x,0,POND.z)}
// each koi is three meshes: the body with its patches painted in, both side fins, and the swimming tail
const KOI_MAT=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.45});
function koiPart(sx,sy,sz,x,y,z,hex){const g=koiBody.clone().applyMatrix4(new THREE.Matrix4().compose(V3(x,y,z),new THREE.Quaternion(),V3(sx,sy,sz))),c=new THREE.Color(hex),n=g.attributes.position.count,a=new Float32Array(n*3);
  for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g}
const kois=KOI_KINDS.map(([base,patches],i)=>{
  const g=new THREE.Group(),s=rand(.8,1.2),fm=new THREE.MeshStandardMaterial({color:base,roughness:.5,transparent:true,opacity:.75,side:THREE.DoubleSide});
  g.add(new THREE.Mesh(mergeGeometries([koiPart(.19,.05,.062,0,0,0,base),...patches.map((pc,k)=>koiPart(.07+k*.01,.03,.05,.06-k*.11,.024,(k?-.012:.01),pc))]),KOI_MAT));
  const tail=new THREE.Group();tail.position.x=-.17;g.add(tail);const tf=new THREE.Mesh(koiFin,fm);tf.scale.set(.1,.07,1);tf.rotation.x=Math.PI/2;tail.add(tf);
  g.add(new THREE.Mesh(mergeGeometries([-1,1].map(sz=>koiFin.clone().applyMatrix4(new THREE.Matrix4().compose(V3(.07,-.012,sz*.05),new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI/2,0,sz*.9)),V3(.05,.035,1))))),fm));
  g.scale.setScalar(s);const pos=randomInPond(new THREE.Vector3());pos.y=rand(-.28,-.18);g.position.copy(pos);scene.add(g);
  return {g,tail,pos,head:rand(0,6.28),speed:.1,target:randomInPond(new THREE.Vector3()),ph:rand(0,9),depth:rand(-.28,-.17),mouthT:rand(1,5)}});
const attract={on:false,p:new THREE.Vector3(),t:0};       // a hand pointing at the water draws the koi
const _kd=new THREE.Vector3();
function updateKoi(dt,t){
  attract.t=Math.max(0,attract.t-dt);if(attract.t<=0)attract.on=false;
  for(const k of kois){let goal=k.target,want=(waterOn?.16:.09),depth=k.depth;
    let flake=null,fd=1e9;for(const f of flakes)if(f.alive){const d=Math.hypot(f.m.position.x-k.pos.x,f.m.position.z-k.pos.z);if(d<fd){fd=d;flake=f}}
    if(flake&&fd<3){goal=flake.m.position;want=.32;depth=WATER_Y-.035;
      if(fd<.08&&k.pos.y>WATER_Y-.08){flake.alive=false;flake.m.visible=false;ripple(k.pos.x,k.pos.z,.18,.9);const P=V3(k.pos.x,WATER_Y,k.pos.z);if(!realSnd('koi_eat',P))drop(P,.6)}}
    else if(attract.on&&k.pos.distanceTo(attract.p)<3.5){goal=attract.p;want=.24;depth=WATER_Y-.05}
    else if(Math.hypot(goal.x-k.pos.x,goal.z-k.pos.z)<.25)randomInPond(k.target);
    _kd.set(goal.x-k.pos.x,0,goal.z-k.pos.z);const close=_kd.length();
    let h=Math.atan2(_kd.z,_kd.x);let dh=((h-k.head+Math.PI*3)%(Math.PI*2))-Math.PI;k.head+=clamp(dh,-dt*1.6,dt*1.6);
    k.speed+=((close<.12?.02:want)-k.speed)*Math.min(1,dt*1.5);
    const nx=k.pos.x+Math.cos(k.head)*k.speed*dt,nz=k.pos.z+Math.sin(k.head)*k.speed*dt;
    if(pondQ(nx,nz)<.8){k.pos.x=nx;k.pos.z=nz}else{k.head+=dt*2.5;randomInPond(k.target)}
    k.pos.y+=(depth-k.pos.y)*Math.min(1,dt*.8);
    if(k.pos.y>WATER_Y-.07&&(k.mouthT-=dt)<0){k.mouthT=rand(.8,2.5);ripple(k.pos.x+Math.cos(k.head)*.15,k.pos.z+Math.sin(k.head)*.15,.12,.8)}
    k.g.position.copy(k.pos);k.g.rotation.set(0,-k.head,0);k.tail.rotation.y=Math.sin(t*(5+k.speed*30)+k.ph)*(.25+k.speed*1.2)}}

/* ---------- koi food: a tin on the bank stone; shake it over the water ---------- */
const FOOD_HOME=V3(2.52,.2,-2.12);
{const s=new THREE.Mesh(ROCK_GEOS[2],M.stone);s.position.set(2.52,.0,-2.12);s.scale.set(.28,.17,.24);s.castShadow=true;scene.add(s)}
const foodTin=group(FOOD_HOME.x,FOOD_HOME.y,FOOD_HOME.z);
cyl(.04,.04,.08,0,.0,0,MAT(0x6a2a22,.5,.3),18,foodTin);cyl(.042,.042,.012,0,.045,0,MAT(0xb08d52,.35,.7),18,foodTin);
const FOOD=FOOD_HOME.clone();
const flakes=[];for(let i=0;i<36;i++){const m=new THREE.Mesh(new THREE.CircleGeometry(.009,5).rotateX(-Math.PI/2),MAT(0xc88a3a,.8));m.visible=false;scene.add(m);flakes.push({m,alive:false,t:0})}
let flakeCount=0,foodHeld=false,foodLost=0,foodHeldT=0,sprinkleT=0;
function dropFlakes(x,z,n){startAudio();let k=0;for(let i=0;i<n;i++){const a=rand(0,6.283),r=rand(0,.12),fx=x+Math.cos(a)*r,fz=z+Math.sin(a)*r;if(!inPond(fx,fz))continue;
  const f=flakes[(flakeCount++)%flakes.length];f.alive=true;f.t=0;f.m.visible=true;f.m.position.set(fx,WATER_Y+.004,fz);k++}
  if(k){ripple(x,z,.2,1);if(!realSnd('koi_food',V3(x,WATER_Y+.2,z)))tick(V3(x,.2,z),4200,.05,.03,0,3)}}
function grabFood(){if(!renderer.xr.isPresenting){dropFlakes(3.1,-2.7,7);return}
  startAudio();foodHeld=true;foodLost=0;foodHeldT=0;tick(FOOD,1500,.12,.08,0,2);holdHint('You have the koi food.',h=>h?'Over the water, hold your pinch to scatter it.':'Over the water, hold the right trigger to scatter it.')}
function returnFood(){foodHeld=false;foodTin.position.copy(FOOD_HOME);foodTin.rotation.set(0,0,0);tick(FOOD_HOME,900,.12,.08,0,2)}
function updateFood(dt,t){
  for(const f of flakes)if(f.alive){f.t+=dt;f.m.position.x+=Math.sin(t*.7+f.t)*dt*.01;if(f.t>40){f.alive=false;f.m.visible=false}}
  if(!foodHeld){FOOD.copy(FOOD_HOME);return}
  foodHeldT+=dt;const bp=rTip&&rTip.distanceTo(foodTin.position)<.8?rTip:null;
  if(!bp){if((foodLost+=dt)>2)returnFood();return}
  foodLost=0;foodTin.position.copy(bp);foodTin.position.y-=.04;FOOD.copy(bp);
  const over=inPond(bp.x,bp.z)&&bp.y<WATER_Y+1.4;
  foodTin.rotation.z+=((over?2.1:0)-foodTin.rotation.z)*Math.min(1,dt*8);
  if(over&&rightDown&&(sprinkleT-=dt)<=0){sprinkleT=.3;dropFlakes(bp.x,bp.z,3);buzzSrc(rSrc,.12,30)}
  if(foodHeldT>90)returnFood()}

/* ---------- the spring: a bamboo pipe (kakei) stopped with a wooden plug, feeding a shishi-odoshi ---------- */
const SRC=V3(7.35,1.0,-6.45),SPOUT=V3(5.86,.84,-4.72),SO_P=V3(6.05,.42,-4.94),SO_D=V3(-.664,0,.747);
{const b=new Baker(),d=SPOUT.clone().sub(SRC),L=d.length();
  b.add(new THREE.CylinderGeometry(.042,.042,L,10),M.bamboo,SRC.clone().addScaledVector(d,.5),new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(Yax,d.clone().normalize())));
  for(const t of [.3,.75]){const p=SRC.clone().addScaledVector(d,t),side=V3(-d.z,0,d.x).normalize();
    for(const s of [-1,1]){const foot=p.clone().addScaledVector(side,s*.32).setY(groundBase(p.x+side.x*s*.32,p.z+side.z*s*.32)),top=p.clone().addScaledVector(side,-s*.06).setY(p.y+.08);limb(b,M.bambooDry,foot,top,.022,.02)}}
  const st=new THREE.Mesh(ROCK_GEOS[3],M.stone);st.position.copy(SRC).setY(groundBase(SRC.x,SRC.z)+.2);st.scale.set(.42,.5,.38);b.addMesh(st);
  for(const s of [-1,1]){const p=SO_P.clone().add(V3(SO_D.z*s*.08,0,-SO_D.x*s*.08)),foot=p.clone().setY(-.05);limb(b,M.bambooDry,foot,p.clone().setY(.5),.025,.022)}
  const knock=new THREE.Mesh(ROCK_GEOS[4],M.stoneDark);knock.position.copy(SO_P).addScaledVector(SO_D,-.36).setY(.02);knock.scale.set(.16,.12,.15);b.addMesh(knock);
  b.bake()}
const plug=cyl(.036,.03,.07,0,0,0,M.woodMid,10);plug.position.copy(SPOUT).addScaledVector(SPOUT.clone().sub(SRC).normalize(),.02);plug.quaternion.setFromUnitVectors(Yax,SPOUT.clone().sub(SRC).normalize());
const soG=group(SO_P.x,SO_P.y,SO_P.z,Math.atan2(-SO_D.z,SO_D.x));
const soTube=group(0,0,0,0,soG);
{const t=cyl(.045,.045,.8,.05,0,0,M.bamboo,12,soTube);t.rotation.z=Math.PI/2;cyl(.049,.049,.02,-.1,0,0,M.bambooDry,12,soTube).rotation.z=Math.PI/2;
  const cap=new THREE.Mesh(new THREE.CircleGeometry(.045,12),M.bambooDry);cap.position.x=-.35;cap.rotation.y=-Math.PI/2;soTube.add(cap)}
const waterLine=new THREE.MeshStandardMaterial({color:0xdcebf0,roughness:.05,transparent:true,opacity:.55,depthWrite:false});
const stream=new THREE.Mesh(new THREE.CylinderGeometry(.008,.011,1,6).translate(0,-.5,0),waterLine);stream.visible=false;scene.add(stream);
const pourStream=new THREE.Mesh(new THREE.CylinderGeometry(.012,.02,1,6).translate(0,-.5,0),waterLine);pourStream.visible=false;scene.add(pourStream);
let waterOn=false,flowT=0,soAng=.42,soVel=0,soFill=0,soPhase='fill',soPourT=0,plugFall=0;
const SO_REST=.42,SO_TIP=-.62,_mouth=new THREE.Vector3();
function mouthWorld(out){return soTube.localToWorld(out.set(.45,.02,0))}
function openSpring(){if(waterOn)return;waterOn=true;plugFall=.001;startAudio();lastTouchAt=performance.now();
  if(!realSnd('water_wake',SPOUT))swish(SPOUT,1900,700,.2,1.2);setTimeout(()=>realSnd('basin_fill',SPOUT),900);
  ripple(POND.x,POND.z,1.2,3);hideHint()}
function shishiKnock(){const P=soG.localToWorld(V3(-.36,0,0));hollowKnock(P);
  if(rSrc&&rTip&&rTip.distanceTo(P)<4)buzzSrc(rSrc,.08,20)}
function updateSpring(dt,t){
  flowT+=((waterOn?1:0)-flowT)*Math.min(1,dt*.6);
  if(plugFall>0&&plugFall<2){plugFall+=dt;plug.position.y=Math.max(.02,plug.position.y-dt*plugFall*2.2);plug.rotation.x+=dt*4;if(plug.position.y<=.021&&plugFall<1.9){plugFall=2;tick(plug.position,500,.15,.06,0,1)}}
  const m=mouthWorld(_mouth);
  stream.visible=flowT>.05;if(stream.visible){stream.position.copy(SPOUT);stream.scale.set(flowT,Math.max(.02,SPOUT.y-m.y-.01),flowT);if(Math.random()<dt*14*flowT)puff(m.clone().add(V3(0,.04,0)),'#e8f2f4',.02,.5,.05,.4,.5)}
  // fill, tip and pour, swing back and knock on the stone
  if(soPhase==='fill'){soFill=Math.min(1,soFill+dt*flowT/5.5);const target=SO_REST-soFill*.22;soAng+=(target-soAng)*Math.min(1,dt*4);if(soFill>=1)soPhase='tip'}
  else if(soPhase==='tip'){soVel-=dt*9;soAng+=soVel*dt;if(soAng<=SO_TIP){soAng=SO_TIP;soVel=0;soPhase='pour';soPourT=0;splash(m.clone().setY(WATER_Y+.05),.2,.6)}}
  else if(soPhase==='pour'){soPourT+=dt;soFill=Math.max(0,1-soPourT/.55);if(Math.random()<dt*20)ripple(m.x+rand(-.04,.04),m.z+rand(-.04,.04),.25,1.2);if(soPourT>.6){soPhase='back'}}
  else if(soPhase==='back'){soVel+=dt*7;soAng+=soVel*dt;if(soAng>=SO_REST){soAng=SO_REST;soVel=0;soPhase='fill';soFill=0;shishiKnock()}}
  soTube.rotation.z=soAng;
  pourStream.visible=soPhase==='pour';if(pourStream.visible){pourStream.position.copy(m);pourStream.scale.set(1,Math.max(.02,m.y-WATER_Y),1)}
  waterMat.normalScale.setScalar(lerp(.12,.3,flowT));WATER_N.offset.x=(t*.006*(1+flowT*2))%1;WATER_N.offset.y=(t*.004)%1;
  waterMat.color.setRGB(lerp(.10,.13,flowT),lerp(.17,.24,flowT),lerp(.15,.21,flowT));
  for(const f of floatLeaves){/* leaves drift a little when the water moves */}
}
