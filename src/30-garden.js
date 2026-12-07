
/* ---------- leaf textures, drawn once ---------- */
function mapleLeaf(x,cx,cy,r,rot){x.save();x.translate(cx,cy);x.rotate(rot);x.beginPath();
  for(let j=0;j<=14;j++){const a=-Math.PI/2+(j/14)*Math.PI*2,rr=j%2?r*.42:r*(j===0||j===14?.95:j===4||j===10?.78:j===6||j===8?.62:1);x.lineTo(Math.cos(a)*rr,Math.sin(a)*rr)}
  x.closePath();x.fill();x.fillRect(-r*.04,0,r*.08,r*.7);x.restore()}
const MAPLE_TEX=canvasTex(256,256,(x)=>{for(let i=0;i<44;i++){const v=205+Math.random()*50|0;x.fillStyle=`rgb(${v},${v},${v})`;const a=Math.random()*6.283,d=Math.pow(Math.random(),.7)*96;mapleLeaf(x,128+Math.cos(a)*d,128+Math.sin(a)*d*.85,rand(22,34),rand(0,6.3))}});
const LEAF_TEX=canvasTex(64,64,(x)=>{x.fillStyle='#fff';mapleLeaf(x,32,32,28,0)});
const BAMBOO_LEAF_TEX=canvasTex(256,256,(x)=>{for(let i=0;i<22;i++){const v=200+Math.random()*55|0;x.fillStyle=`rgb(${v},${v},${v})`;x.save();x.translate(128+rand(-70,70),128+rand(-70,70));x.rotate(rand(-1,1)+Math.PI/2);
  x.beginPath();x.ellipse(0,0,rand(36,52),rand(5,8),0,0,6.283);x.fill();x.restore()}});
const BAMBOO_CULM_TEX=canvasTex(32,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,w,0);g.addColorStop(0,'#6f7a3a');g.addColorStop(.5,'#a9ad62');g.addColorStop(1,'#6f7a3a');x.fillStyle=g;x.fillRect(0,0,w,h);
  for(let y=0;y<h;y+=64){x.fillStyle='rgba(60,60,30,.8)';x.fillRect(0,y,w,3);x.fillStyle='rgba(230,230,190,.5)';x.fillRect(0,y+3,w,2)}});
BAMBOO_CULM_TEX.wrapT=THREE.RepeatWrapping;BAMBOO_CULM_TEX.repeat.set(1,4);
// sway lives in the vertex shader: the higher above the ground, the more it moves; neighbours move together
function sway(mat,amp,H,freq){mat.onBeforeCompile=s=>{s.uniforms.uTime=uTime;s.vertexShader='uniform float uTime;\n'+s.vertexShader.replace('#include <project_vertex>',`
  vec4 mvPosition=vec4(transformed,1.);
  #ifdef USE_INSTANCING
  mvPosition=instanceMatrix*mvPosition;
  #endif
  mvPosition=modelMatrix*mvPosition;
  float hh=max(0.,mvPosition.y)/${H.toFixed(2)};float ph=uTime*${freq.toFixed(2)}+mvPosition.x*.33+mvPosition.z*.27;
  mvPosition.x+=sin(ph)*${amp.toFixed(3)}*hh*hh;mvPosition.z+=cos(ph*.83+1.3)*${(amp*.6).toFixed(3)}*hh*hh;
  mvPosition=viewMatrix*mvPosition;gl_Position=projectionMatrix*mvPosition;`)};mat.customProgramCacheKey=()=>'sway'+amp+H+freq;return mat}
const crossQuad=(()=>{const a=new THREE.PlaneGeometry(1,1),b=new THREE.PlaneGeometry(1,1).rotateY(Math.PI/2),g=mergeGeometries([a,b]);
  const n=g.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,0,1,0);return g})();   // soft, upward-facing normals light foliage evenly

/* ---------- Japanese maples in autumn colour ---------- */
const limbGeo=new THREE.CylinderGeometry(1,1,1,7),Yax=V3(0,1,0);
function limb(b,mat,a,c,r0,r1){const d=c.clone().sub(a),L=d.length();const g=new THREE.CylinderGeometry(r1,r0,L,7);b.add(g,mat,a.clone().addScaledVector(d,.5),new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(Yax,d.normalize())))}
const foliage=[];          // [pos, scale, color] for every leaf cluster
const MAPLE_HUES=[[.995,.62,.38],[.015,.7,.42],[.045,.74,.46],[.075,.72,.5],[.11,.6,.48]];
const trunkBaker=new Baker();
const MAPLES=[];
// lift raises the crown on a longer trunk, for a maple pruned to be walked and looked under
function maple(x,z,s,hueIdx,lift=0){
  const y0=groundBase(x,z),lean=sr(-.25,.25),la=sr(0,6.3),base=V3(x,y0-.05,z);
  const p1=base.clone().add(V3(Math.cos(la)*lean*.4,1.0*s+lift,Math.sin(la)*lean*.4)),p2=p1.clone().add(V3(Math.cos(la)*lean*.5,.85*s,Math.sin(la)*lean*.5));
  limb(trunkBaker,M.bark,base,p1,.11*s,.085*s);limb(trunkBaker,M.bark,p1,p2,.085*s,.06*s);
  const ends=[p2.clone().add(V3(0,.35*s,0))];limb(trunkBaker,M.bark,p2,ends[0],.06*s,.03*s);
  for(const [from,n] of [[p1,3],[p2,3]])for(let i=0;i<n;i++){const a=sr(0,6.283),len=sr(.8,1.3)*s,up=sr(.35,.75);
    const e=from.clone().add(V3(Math.cos(a)*len,up*len,Math.sin(a)*len));limb(trunkBaker,M.bark,from,e,.045*s,.02*s);ends.push(e)}
  const [hh,ss,ll]=MAPLE_HUES[hueIdx%MAPLE_HUES.length];
  const f0=foliage.length;
  for(const e of ends)for(let k=0;k<14;k++){const a=sr(0,6.283),r=Math.sqrt(srand())*.7*s;
    const cy=e.y+sr(-.16,.2)*s,shade=.72+.36*clamp((cy-p1.y+.1)/(1.5*s),0,1);foliage.push([e.x+Math.cos(a)*r,cy,e.z+Math.sin(a)*r,sr(.55,.8)*s,new THREE.Color().setHSL((hh+sr(-.008,.008)+1)%1,ss,ll+sr(-.025,.025)).multiplyScalar(shade)])}
  MAPLES.push({x,z,top:p2.clone().add(V3(0,.3*s,0)),touch:p1.clone().lerp(base,.25),r:1.3*s,f0,f1:foliage.length})}
maple(6.6,-.6,1.05,1);maple(-2.3,3.9,1.0,0);maple(-8.1,-3.3,1.1,2);maple(1.0,-10.4,1.15,0);maple(-.9,-1.5,.82,3,.95);   // beside the start: its crown sits above eye level, framing the first viewmaple(7.4,-4.6,.9,4);
for(const [a,r,s,h] of [[-.35,12.5,1.5,0],[.5,13,1.4,2],[1.2,12.2,1.6,1],[-1.2,12.8,1.5,3],[-2.0,13.5,1.7,0],[2.0,12.4,1.4,2],[-.8,15,1.8,1]])maple(SITE.x+Math.cos(a)*r,SITE.z+Math.sin(a)*r,s,h);

/* ---------- black pines, cloud-pruned (niwaki) ---------- */
const PINE_M=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95}),padGeos=[];
// a clipped pad of needles: lumpy, lighter where the sun reaches the top, dark underneath
const PAD=(()=>{const g=new THREE.SphereGeometry(1,18,10),p=g.attributes.position,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=vnoise(v.x*2.6+3,v.z*2.6+v.y*1.7)*.22+vnoise(v.x*6+9,v.z*6)*.08;v.multiplyScalar(.88+n);p.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();return g})();
function padAt(pos,ry,scl){const g=PAD.clone().applyMatrix4(new THREE.Matrix4().compose(pos,new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,0)),scl));const n=g.attributes.normal,col=new Float32Array(n.count*3),c=new THREE.Color();
  for(let i=0;i<n.count;i++){c.setHSL(.27+.02*Math.random(),.42,lerp(.07,.2,clamp(n.getY(i)*.5+.5,0,1)));col.set([c.r,c.g,c.b],i*3)}g.setAttribute('color',new THREE.BufferAttribute(col,3));padGeos.push(g)}
function pine(x,z,s){
  const y0=groundBase(x,z),a0=sr(0,6.283),lean=sr(.2,.45);
  const pts=[V3(x,y0-.05,z)];let p=pts[0].clone();for(let i=1;i<=5;i++){p=p.clone().add(V3(Math.cos(a0+i*.6)*lean*.25*s,.62*s,Math.sin(a0+i*.6)*lean*.25*s));pts.push(p)}
  for(let i=0;i<pts.length-1;i++)limb(trunkBaker,M.bark,pts[i],pts[i+1],(.15-.022*i)*s,(.13-.022*i)*s);
  for(let i=2;i<=5;i++){const n=i===5?1:2;for(let k=0;k<n;k++){const a=sr(0,6.283),len=(i===5?.1:sr(.7,1.15))*s,e=pts[i].clone().add(V3(Math.cos(a)*len,sr(.05,.25)*s,Math.sin(a)*len));
    if(i<5)limb(trunkBaker,M.bark,pts[i],e,.05*s,.025*s);
    const w=sr(.55,.85)*s*(i===5?.8:1);padAt(e.clone().add(V3(0,.08*s,0)),sr(0,6),V3(w,.3*s,w*sr(.75,.95)))}}}
pine(5.4,.6,1.0);pine(-6.3,-9.0,.95);pine(9.6,-11,1.5);pine(-4.4,-14.2,1.6);pine(12.4,-4.2,1.4);pine(-12.6,-6.5,1.5);
{const m=new THREE.Mesh(mergeGeometries(padGeos),PINE_M);m.castShadow=m.receiveShadow=true;scene.add(m)}

/* ---------- bamboo behind the tea house, beyond the fence ---------- */
const BN=120,culmM=sway(new THREE.MeshStandardMaterial({map:BAMBOO_CULM_TEX,roughness:.5}),.26,8,.7);
const culms=IM(new THREE.CylinderGeometry(1,1,1,7,1,true).translate(0,.5,0),culmM,BN);
const bLeaves=[];
{const m4=new THREE.Matrix4(),q=new THREE.Quaternion();
  for(let i=0;i<BN;i++){const a=sr(1.85,3.45),r=sr(10.9,15.5),x=SITE.x+Math.cos(a)*r,z=SITE.z+Math.sin(a)*r,h=sr(5.5,9),rad=sr(.03,.055),y0=groundBase(x,z)-.05;
    culms.setMatrixAt(i,m4.compose(V3(x,y0,z),q.setFromEuler(new THREE.Euler(sr(-.04,.04),0,sr(-.04,.04))),V3(rad,h,rad)));
    for(let k=0;k<6;k++)bLeaves.push([x+sr(-.45,.45),y0+h*sr(.55,1),z+sr(-.45,.45),sr(.7,1.1)])}
  culms.castShadow=true;culms.receiveShadow=true;scene.add(culms)}
const bLeafM=sway(new THREE.MeshStandardMaterial({map:BAMBOO_LEAF_TEX,alphaTest:.45,side:THREE.DoubleSide,roughness:.7}),.26,8,.7);
{const im=IM(crossQuad,bLeafM,bLeaves.length),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),c=new THREE.Color();
  bLeaves.forEach(([x,y,z,s],i)=>{im.setMatrixAt(i,m4.compose(V3(x,y,z),q.setFromEuler(new THREE.Euler(sr(-.3,.3),sr(0,6.3),sr(-.3,.3))),V3(s,s,s)));im.setColorAt(i,c.setHSL(sr(.2,.25),sr(.35,.5),sr(.17,.27)))});
  im.castShadow=true;scene.add(im)}

/* ---------- the maple foliage, all in one draw ---------- */
const mapleM=sway(new THREE.MeshStandardMaterial({map:MAPLE_TEX,alphaTest:.45,side:THREE.DoubleSide,roughness:.75}),.05,4,1.1);
const MAPLE_BASE=[];   // each leaf cluster's place and colour, so the revival can thin, fill and tint it
{const im=IM(crossQuad,mapleM,foliage.length),m4=new THREE.Matrix4(),q=new THREE.Quaternion();
  foliage.forEach(([x,y,z,s,c],i)=>{const p=V3(x,y,z),qq=q.setFromEuler(new THREE.Euler(sr(-.5,.5),sr(0,6.3),sr(-.5,.5))).clone(),sc=V3(s,s*.8,s);im.setMatrixAt(i,m4.compose(p,qq,sc));im.setColorAt(i,c);MAPLE_BASE.push({p,q:qq,s:sc,c:c.clone()})});
  im.castShadow=true;scene.add(im);var mapleIM=im}
trunkBaker.bake();

/* ---------- clipped azaleas (karikomi) ---------- */
{const b=new Baker(),bush=MAT(0x37502c,.95),s=new THREE.SphereGeometry(1,14,9);
  for(const [x,z,w] of [[2.0,-2.0,.6],[6.9,-3.0,.7],[6.3,-1.4,.5],[3.0,-6.6,.6],[-.2,-8.0,.55],[-1.4,2.9,.5],[-6.8,-.6,.55],[-7.9,-5.0,.5],[4.7,-.4,.45],[-.3,-3.4,.5]]){
    const y=groundBase(x,z);for(let k=0;k<3;k++)b.add(s,bush,V3(x+sr(-.25,.25)*w,y+.12*w,z+sr(-.25,.25)*w),null,V3(w*sr(.7,1),w*sr(.45,.6),w*sr(.7,1)))}
  b.bake()}

/* ---------- fallen leaves on the moss, a few floating on the pond ---------- */
const leafM=new THREE.MeshStandardMaterial({map:LEAF_TEX,alphaTest:.45,side:THREE.DoubleSide,roughness:.8});
const floatLeaves=[];
{const N=640,im=IM(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),leafM,N),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),c=new THREE.Color();let n=0;
  for(let k=0;k<5000&&n<N;k++){const m=MAPLES[k%MAPLES.length],a=sr(0,6.283),r=Math.abs(sr(-1,1)*sr(0,1))*3.2,x=m.x+Math.cos(a)*r,z=m.z+Math.sin(a)*r;
    if(onBridge(x,z))continue;const [tl,tz]=teaLocal(x,z);if(teaPlatform(tl,tz)!==null)continue;
    const water=inPond(x,z);if(water&&srand()>.25)continue;if(inGravel(x,z)&&srand()>.12)continue;
    const y=water?WATER_Y+.004:inGravel(x,z)?.03:groundBase(x,z)+.012,s=sr(.05,.08);
    m4.compose(V3(x,y,z),q.setFromEuler(new THREE.Euler(sr(-.15,.15),sr(0,6.3),sr(-.15,.15))),V3(s,s,s));im.setMatrixAt(n,m4);
    const [hh,ss,ll]=MAPLE_HUES[k%5];im.setColorAt(n,c.setHSL(hh+sr(-.02,.03),ss*sr(.7,1),ll*sr(.75,1)));if(water)floatLeaves.push({i:n,x,z,ry:sr(0,6.3),s,ph:sr(0,9)});n++}
  im.count=n;im.receiveShadow=true;scene.add(im);var fallenIM=im}
// and a few still coming down
const DL=56,dlIM=IM(new THREE.PlaneGeometry(1,1),leafM,DL),dls=[];
function respawnLeaf(d){const m=MAPLES[Math.floor(Math.random()*MAPLES.length)];d.x=m.top.x+rand(-1,1);d.y=m.top.y+rand(-.4,.3);d.z=m.top.z+rand(-1,1);d.vy=rand(.18,.32)}
for(let i=0;i<DL;i++){const d={rx:rand(0,6),ry:rand(0,6),vr:rand(.6,1.6),ph:rand(0,9)};respawnLeaf(d);d.y=rand(.2,d.y);dls.push(d);dlIM.setColorAt(i,new THREE.Color().setHSL(...MAPLE_HUES[i%5]))}
scene.add(dlIM);
function shakeMaple(m){reviveMaple(m);for(let k=0;k<10;k++){const d=dls[Math.floor(Math.random()*DL)];d.x=m.top.x+rand(-.9,.9);d.y=m.top.y+rand(-.6,.2);d.z=m.top.z+rand(-.9,.9);d.vy=rand(.25,.4)}}

/* ---------- three stone lanterns, lit by the visitor at dusk ---------- */
const LANTERNS=[];
{const b=new Baker(),G=M.granite;
  const hex=(rt,rb,h)=>new THREE.CylinderGeometry(rt,rb,h,6);
  function paper(){return new THREE.MeshStandardMaterial({color:0xf2e8d2,roughness:.9,emissive:0xffb060,emissiveIntensity:0,side:THREE.DoubleSide})}
  function windows(x,y,z,ry,d,w,h,pm,sides=[0,Math.PI]){for(const a of sides){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),pm);m.position.set(x+Math.sin(ry+a)*d,y,z+Math.cos(ry+a)*d);m.rotation.y=ry+a;scene.add(m)}}
  function finish(name,x,fy,z,pm){const fire=V3(x,fy,z),light=new THREE.PointLight(0xffb468,0,5,1.5);light.position.copy(fire).add(V3(0,.02,0));scene.add(light);
    const fl=new THREE.Sprite(new THREE.SpriteMaterial({map:SOFT,color:0xffc070,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));fl.position.copy(fire);fl.scale.setScalar(.06);scene.add(fl);
    const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:SOFT,color:0xff9a48,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));halo.position.copy(fire);halo.scale.setScalar(.9);scene.add(halo);
    LANTERNS.push({name,fire,pm,light,fl,halo,lit:false,litT:0,foot:V3(x,0,z)})}
  {const [x,z,ry]=[2.6,-5.6,.9],y=groundBase(x,z),pm=paper();      // kasuga: tall, on a hexagonal pillar
    b.add(hex(.27,.31,.12),G,V3(x,y+.06,z),[0,ry,0]);b.add(new THREE.CylinderGeometry(.085,.1,.74,10),G,V3(x,y+.49,z));b.add(hex(.21,.15,.12),G,V3(x,y+.92,z),[0,ry,0]);
    b.add(hex(.145,.145,.27),G,V3(x,y+1.115,z),[0,ry,0]);b.add(hex(.06,.37,.19),G,V3(x,y+1.345,z),[0,ry,0]);b.add(new THREE.SphereGeometry(.055,10,8),G,V3(x,y+1.47,z));b.add(new THREE.ConeGeometry(.03,.07,8),G,V3(x,y+1.55,z));
    windows(x,y+1.115,z,ry,.127,.1,.15,pm);finish('kasuga lantern',x,y+1.115,z,pm)}
  {const [x,z,ry]=[5.95,-2.0,.3],y=Math.max(groundBase(x,z),WATER_Y-.05),pm=paper();   // yukimi: low, wide roof, three legs at the water's edge
    for(let k=0;k<3;k++){const a=ry+k*2.094,lx=x+Math.cos(a)*.17,lz=z+Math.sin(a)*.17;b.add(new THREE.CylinderGeometry(.03,.04,.42,7),G,V3(lx,y+.2,lz),[Math.sin(a)*.22,0,-Math.cos(a)*.22])}
    b.add(hex(.13,.13,.17),G,V3(x,y+.48,z),[0,ry,0]);b.add(hex(.05,.52,.15),G,V3(x,y+.635,z),[0,ry,0]);b.add(new THREE.SphereGeometry(.05,10,8),G,V3(x,y+.74,z));
    windows(x,y+.48,z,ry,.114,.09,.11,pm);finish('yukimi lantern',x,y+.48,z,pm)}
  {const [x,z,ry]=[-3.0,2.35,-.9],y=groundBase(x,z),pm=paper();     // oribe: a square post planted in the moss by the tea path
    b.add(new THREE.BoxGeometry(.16,.78,.16),G,V3(x,y+.39,z),[0,ry,0]);b.add(new THREE.BoxGeometry(.27,.06,.27),G,V3(x,y+.81,z),[0,ry,0]);b.add(new THREE.BoxGeometry(.2,.2,.2),G,V3(x,y+.94,z),[0,ry,0]);
    b.add(new THREE.CylinderGeometry(.03,.25,.14,4),G,V3(x,y+1.11,z),[0,ry+Math.PI/4,0]);b.add(new THREE.SphereGeometry(.045,10,8),G,V3(x,y+1.21,z));
    windows(x,y+.94,z,ry,.102,.12,.12,pm);finish('oribe lantern',x,y+.94,z,pm)}
  b.bake()}

/* ---------- the bell pavilion (shōrō): pull the rope, the log swings into the bell ---------- */
const bellG=group(BELL.x,0,BELL.z,BELL.ry);bellG.name="bell pavilion";
{const b=new Baker();b.add(new THREE.BoxGeometry(1.9,.14,1.9),M.granite,V3(0,.05,0));
  for(const sx of [-1,1])for(const sz of [-1,1])b.add(new THREE.CylinderGeometry(.065,.075,2.36,10),M.woodDark,V3(sx*.75,1.3,sz*.75));
  for(const s of [-1,1]){b.add(new THREE.BoxGeometry(1.74,.14,.12),M.woodDark,V3(0,2.45,s*.75));b.add(new THREE.BoxGeometry(.12,.14,1.74),M.woodDark,V3(s*.75,2.45,0))}
  b.add(new THREE.BoxGeometry(2.25,.1,.1),M.woodDark,V3(.25,2.43,0));
  b.add(new THREE.BoxGeometry(.1,.16,.1),M.woodDark,V3(0,2.32,0));
  b.bake(bellG);
  const roof=new THREE.Mesh(roofGeo(2.9,2.9,.55,.24,16),M.tile);roof.position.y=2.52;roof.castShadow=true;bellG.add(roof);
  ball(.07,0,2.52+1.45*.55+.04,0,M.bronze,bellG)}
const bellPivot=group(0,2.3,0,0,bellG);
{const pts=[[0,0],[.05,0],[.05,-.06],[.2,-.08],[.25,-.14],[.27,-.38],[.285,-.62],[.33,-.72],[.335,-.78],[.3,-.78]].map(([r,y])=>new THREE.Vector2(r,y));
  const bm=new THREE.MeshStandardMaterial({color:0x4b5a4a,roughness:.42,metalness:.7,side:THREE.DoubleSide});
  const bm_=new THREE.Mesh(new THREE.LatheGeometry(pts,32),bm);bm_.castShadow=true;bellPivot.add(bm_);
  for(const [y,r] of [[-.3,.276],[-.5,.282],[-.66,.3]]){const t=new THREE.Mesh(new THREE.TorusGeometry(r,.008,6,32),bm);t.rotation.x=Math.PI/2;t.position.y=y;bellPivot.add(t)}
  const boss=new THREE.Mesh(new THREE.CircleGeometry(.05,16),bm);boss.position.set(.285,-.55,0);boss.rotation.y=Math.PI/2;bellPivot.add(boss);mergeChildren(bellPivot,bm)}
const striker=group(0,0,0,0,bellG);       // the log (shumoku), hung by two ropes, swung by its rope
{const log=cyl(.065,.065,1.0,.85,1.75,0,MAT(0x8a6d4c,.85),12,striker);log.rotation.z=Math.PI/2;
  for(const x of [.5,1.15])cyl(.008,.008,.68,x,2.09,0,M.rope,5,striker,false);
  cyl(.012,.012,.62,1.35,1.44,0,M.rope,6,striker,false);ball(.03,1.35,1.12,0,M.rope,striker);mergeChildren(striker,M.rope)}
const ROPE_L=V3(1.35,1.15,0),ROPE=new THREE.Vector3(),BELL_P=new THREE.Vector3();
bellG.updateMatrixWorld(true);ROPE.copy(bellG.localToWorld(ROPE_L.clone()));BELL_P.copy(bellG.localToWorld(V3(0,1.85,0)));

/* ---------- the pagoda (gojū-no-tō), beyond the fence across the garden ---------- */
const PAGODA_WALL=MAT(0xffffff,.9,0,{map:canvasTex(256,256,(x,w,h)=>{x.fillStyle='#e3dccb';x.fillRect(0,0,w,h);const W='#3b2d23';x.fillStyle=W;
  x.fillRect(0,0,w,12);x.fillRect(0,h-16,w,16);x.fillRect(0,0,14,h);x.fillRect(w-14,0,14,h);x.fillRect(82,0,10,h);x.fillRect(w-92,0,10,h);x.fillRect(0,64,w,7);
  x.fillStyle='#4a3326';x.fillRect(96,78,64,h-98);x.fillStyle='rgba(190,160,110,.8)';for(let r=0;r<5;r++)for(let c=0;c<3;c++){x.beginPath();x.arc(108+c*20,96+r*26,2.6,0,6.283);x.fill()}
  x.fillStyle=W;x.fillRect(127,78,2,h-98);for(const ox of [24,182]){x.fillRect(ox,96,50,4);x.fillRect(ox,170,50,4);for(let k=0;k<7;k++)x.fillRect(ox+3+k*7,96,3,78)}})});
{const b=new Baker(),root=V3(PAGODA.x,groundBase(PAGODA.x,PAGODA.z),PAGODA.z),box=new THREE.BoxGeometry(1,1,1);
  b.add(box,M.granite,root.clone().add(V3(0,.35,0)),null,V3(6.2,.7,6.2));
  let y=.7;
  for(let i=0;i<5;i++){const w=3.3-i*.38,h=1.42-i*.05,c=root.clone().add(V3(0,y,0));
    b.add(box,PAGODA_WALL,c.clone().add(V3(0,h/2,0)),null,V3(w-.1,h,w-.1));
    if(i===0)for(let k=0;k<3;k++)b.add(box,M.granite,root.clone().add(V3(0,.58-k*.23,3.25+k*.3)),null,V3(1.7-k*.0,.23,.32));
    b.add(box,M.woodDark,c.clone().add(V3(0,h-.08,0)),null,V3(w+.04,.18,w+.04));
    b.add(box,M.woodDark,c.clone().add(V3(0,h+.12,0)),null,V3(w+.55,.24,w+.55));
    const R=w+2.25,top=i===4?R/2:1.1;b.add(roofGeo(R,R,.42,.32,14,top),M.tile,c.clone().add(V3(0,h+.22,0)));
    y+=h+.22+top*.42-.06}
  const sp=root.clone().add(V3(0,y,0));b.add(new THREE.CylinderGeometry(.045,.07,3.1,8),M.bronze,sp.clone().add(V3(0,1.5,0)));
  for(let k=0;k<9;k++)b.add(new THREE.TorusGeometry(.2-k*.009,.025,6,16),M.bronze,sp.clone().add(V3(0,.45+k*.2,0)),[Math.PI/2,0,0]);
  b.add(new THREE.SphereGeometry(.09,10,8),M.bronze,sp.clone().add(V3(0,3.1,0)));
  b.bake(scene,false)}

/* ---------- cedars (sugi) far beyond the fence, layered into the haze ---------- */
{const b=new Baker(),cone=new THREE.ConeGeometry(1,1,10),near=MAT(0x35443a,1),far=MAT(0x4c5856,1),pa=Math.atan2(PAGODA.z-SITE.z,PAGODA.x-SITE.x);
  const ring=(r0,r1,mat,n,gap)=>{let made=0;for(let k=0;k<400&&made<n;k++){const a=sr(-Math.PI,Math.PI),r=sr(r0,r1);if(Math.abs(((a-pa+Math.PI*3)%(Math.PI*2))-Math.PI)<gap)continue;
    const x=SITE.x+Math.cos(a)*r,z=SITE.z+Math.sin(a)*r,y=groundBase(x,z)-.3,h=sr(7,12),w=sr(.8,1.25);
    for(let t=0;t<3;t++){const f=1-t*.28;b.add(cone,mat,V3(x+sr(-.08,.08),y+h*(.3+t*.24),z+sr(-.08,.08)),[0,sr(0,6),0],V3(w*f,h*.5*f,w*f))}made++}};
  ring(20,27,near,46,.5);ring(30,40,far,56,.3);b.bake(scene,false)}

/* ---------- a stone water basin (tsukubai) by the tea path, with a bamboo ladle ---------- */
const TSUKU=V3(-3.55,0,3.05);
{const b=new Baker();b.add(new THREE.CylinderGeometry(.27,.31,.32,22),M.granite,V3(TSUKU.x,.15,TSUKU.z));
  b.add(new THREE.CylinderGeometry(.008,.008,.46,6),M.bambooDry,V3(TSUKU.x+.02,.33,TSUKU.z),[0,.5,Math.PI/2]);b.add(new THREE.CylinderGeometry(.036,.032,.05,12),M.bambooDry,V3(TSUKU.x-.2,.345,TSUKU.z+.11));
  for(const [dx,dz,s] of [[.0,.48,.24],[-.38,.3,.16],[.4,.28,.14]]){const r=new THREE.Mesh(ROCK_GEOS[(dx*10|0)&3],M.stone);r.position.set(TSUKU.x+dx,.02,TSUKU.z+dz);r.scale.set(s,s*.45,s);b.addMesh(r)}
  b.bake()}
const basinWater=new THREE.Mesh(new THREE.CircleGeometry(.2,24).rotateX(-Math.PI/2),MAT(0x1b2e29,.06,.05,{envMapIntensity:1.4}));basinWater.position.set(TSUKU.x,.3,TSUKU.z);scene.add(basinWater);
const basinRing=new THREE.Mesh(new THREE.RingGeometry(.9,1,28).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xeef4f0,transparent:true,opacity:0,depthWrite:false}));basinRing.position.set(TSUKU.x,.302,TSUKU.z);scene.add(basinRing);
let basinT=9;

/* ---------- distant wooded hills, softened by haze ---------- */
{const b=new Baker(),s=new THREE.SphereGeometry(1,18,10,0,Math.PI*2,0,Math.PI/2),near=MAT(0x56603f,1),far=MAT(0x6f7a77,1);
  for(let k=0;k<14;k++){const a=k/14*6.283+sr(-.2,.2),r=sr(34,44);b.add(s,near,V3(SITE.x+Math.cos(a)*r,-.5,SITE.z+Math.sin(a)*r),null,V3(sr(10,16),sr(4,8),sr(8,12)))}
  for(let k=0;k<10;k++){const a=k/10*6.283+sr(-.3,.3),r=sr(60,75);b.add(s,far,V3(SITE.x+Math.cos(a)*r,-1,SITE.z+Math.sin(a)*r),null,V3(sr(18,26),sr(9,15),sr(14,20)))}
  b.bake(scene,false)}
