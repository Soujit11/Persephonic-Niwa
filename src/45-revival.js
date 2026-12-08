
/* ---------- revival: the garden starts tired, and comes back as it is tended ----------
   A life map lies over the ground. Raked gravel, running water, lit lanterns, touched maples and ferns
   grown by hand each feed it, and green creeps slowly outward from them. As the garden is tended the
   whole of it greens a little too, so by nightfall nothing is left behind. */
const LIFE_N=128,LIFE={x0:SITE.x-12,z0:SITE.z-12,size:24},LIFE_C=LIFE.size/LIFE_N;
let lifeV=new Float32Array(LIFE_N*LIFE_N),lifeNext=new Float32Array(LIFE_N*LIFE_N);
const lifeSrc=new Float32Array(LIFE_N*LIFE_N),lifeBytes=new Uint8Array(LIFE_N*LIFE_N);
const lifeTex=new THREE.DataTexture(lifeBytes,LIFE_N,LIFE_N,THREE.RedFormat,THREE.UnsignedByteType);
lifeTex.magFilter=lifeTex.minFilter=THREE.LinearFilter;lifeTex.needsUpdate=true;
const lifeU={uLife:{value:lifeTex},uLifeBox:{value:new THREE.Vector3(LIFE.x0,LIFE.z0,1/LIFE.size)},uLifeFloor:{value:.08}};
// tired moss is the same moss drained to straw; life brings its own colour back
groundMesh.material.onBeforeCompile=s=>{Object.assign(s.uniforms,lifeU);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform vec3 uLifeBox;varying vec2 vLifeUv;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvLifeUv=((modelMatrix*vec4(transformed,1.)).xz-uLifeBox.xy)*uLifeBox.z;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uLife;uniform float uLifeFloor;varying vec2 vLifeUv;')
    .replace('#include <color_fragment>',`#include <color_fragment>
  float life=smoothstep(0.,1.,max(texture2D(uLife,vLifeUv).r,uLifeFloor));
  float lum=dot(diffuseColor.rgb,vec3(.3,.59,.11));
  vec3 tired=lum*vec3(1.5,1.14,.62),alive=diffuseColor.rgb*vec3(.9,1.16,.8)*1.12;   // living moss a shade greener and brighter than the base
  diffuseColor.rgb=mix(tired,alive,life);`)};
groundMesh.material.needsUpdate=true;
const lifeIdx=(x,z)=>{const i=Math.floor((x-LIFE.x0)/LIFE_C),j=Math.floor((z-LIFE.z0)/LIFE_C);return (i<0||j<0||i>=LIFE_N||j>=LIFE_N)?-1:j*LIFE_N+i};
function seedLife(x,z,r,v){const k0=lifeIdx(x,z);if(k0<0)return;const i0=k0%LIFE_N,j0=(k0/LIFE_N)|0,n=Math.ceil(r/LIFE_C);
  for(let dj=-n;dj<=n;dj++)for(let di=-n;di<=n;di++){const i=i0+di,j=j0+dj;if(i<0||j<0||i>=LIFE_N||j>=LIFE_N)continue;const d=Math.hypot(di,dj)*LIFE_C;if(d>r)continue;
    const k=j*LIFE_N+i;lifeSrc[k]=Math.max(lifeSrc[k],v*(1-.35*d/r))}}
function boostLife(x,z,r,v){const k0=lifeIdx(x,z);if(k0<0)return;const i0=k0%LIFE_N,j0=(k0/LIFE_N)|0,n=Math.ceil(r/LIFE_C);
  for(let dj=-n;dj<=n;dj++)for(let di=-n;di<=n;di++){const i=i0+di,j=j0+dj;if(i<0||j<0||i>=LIFE_N||j>=LIFE_N)continue;const d=Math.hypot(di,dj)*LIFE_C;if(d>r)continue;
    const k=j*LIFE_N+i,w=v*(1-d/r);if(w>lifeV[k]){lifeV[k]=w;lifeBytes[k]=w*255|0}}lifeTex.needsUpdate=true}
const lifeHere=(x,z)=>{const k=lifeIdx(x,z);return k<0?0:Math.max(lifeV[k],lifeU.uLifeFloor.value)};
// where water brings life: the pond's banks and the line of the spring down to it
const BANK=[];for(let k=0;k<LIFE_N*LIFE_N;k++){const x=LIFE.x0+(k%LIFE_N+.5)*LIFE_C,z=LIFE.z0+((k/LIFE_N|0)+.5)*LIFE_C,q=pondQ(x,z);if(q>.92&&q<1.6)BANK.push(k)}
for(let t=0;t<=1;t+=.04){const p=SRC.clone().lerp(SPOUT,t),k=lifeIdx(p.x,p.z);if(k>=0)BANK.push(k)}
// each raked gravel cell feeds the life map where it lies
const GR_LIFE=new Int32Array(CW*CH);for(let j=0;j<CH;j++)for(let i=0;i<CW;i++)GR_LIFE[j*CW+i]=lifeIdx(lerp(GRAVEL.x0,GRAVEL.x1,(i+.5)/CW),lerp(GRAVEL.z0,GRAVEL.z1,(j+.5)/CH));
// green creeps from each fed cell to its neighbours, losing a little with each step
function stepLife(){const N=LIFE_N;let sum=0;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i,v=lifeV[k];
    let m=Math.max(lifeSrc[k],.958*Math.max(i>0?lifeV[k-1]:0,i<N-1?lifeV[k+1]:0,j>0?lifeV[k-N]:0,j<N-1?lifeV[k+N]:0));
    const nv=m>v?v+(m-v)*.12:v;lifeNext[k]=nv;sum+=nv;lifeBytes[k]=nv*255|0}
  [lifeV,lifeNext]=[lifeNext,lifeV];lifeTex.needsUpdate=true;return sum/(N*N)}
let lifeMean=0;

/* ---------- leaf litter on the gravel, swept away by the rake ---------- */
const LITTER=[];let litterCleared=0;
{const N=240,im=IM(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),leafM,N),c=new THREE.Color();let n=0;
  for(let k=0;k<4000&&n<N;k++){const x=rand(GRAVEL.x0+.1,GRAVEL.x1-.1),z=rand(GRAVEL.z0+.1,GRAVEL.z1-.1);if(onIsland(x,z,.12))continue;
    const s=rand(.05,.085),p=V3(x,.032+rand(0,.004),z),q=new THREE.Quaternion().setFromEuler(new THREE.Euler(rand(-.12,.12),rand(0,6.3),rand(-.12,.12)));
    im.setMatrixAt(n,new THREE.Matrix4().compose(p,q,V3(s,s,s)));im.setColorAt(n,c.setHSL(rand(.05,.09),rand(.35,.55),rand(.16,.28)));
    const gi=Math.min(CW-1,Math.floor((x-GRAVEL.x0)/(GRAVEL.x1-GRAVEL.x0)*CW)),gj=Math.min(CH-1,Math.floor((z-GRAVEL.z0)/(GRAVEL.z1-GRAVEL.z0)*CH));
    LITTER.push({im,i:n,p,q,s,ci:gj*CW+gi,v:1});n++}
  im.count=n;im.receiveShadow=true;scene.add(im)}
// the maple leaves that already lie on the gravel are swept up the same way
{const m4=new THREE.Matrix4(),s=new THREE.Vector3();for(let i=0;i<fallenIM.count;i++){fallenIM.getMatrixAt(i,m4);const p=new THREE.Vector3(),q=new THREE.Quaternion();m4.decompose(p,q,s);if(!inGravel(p.x,p.z))continue;
  const gi=Math.min(CW-1,Math.floor((p.x-GRAVEL.x0)/(GRAVEL.x1-GRAVEL.x0)*CW)),gj=Math.min(CH-1,Math.floor((p.z-GRAVEL.z0)/(GRAVEL.z1-GRAVEL.z0)*CH));LITTER.push({im:fallenIM,i,p,q,s:s.x,ci:gj*CW+gi,v:1})}}
const _vm=new THREE.Matrix4(),_vs=new THREE.Vector3(),_vc=new THREE.Color();
function sweepLitter(){let any=null;const dirty=new Set();
  for(const L of LITTER){if(L.v<=0||covered[L.ci]!==1)continue;L.v=Math.max(0,L.v-.34);if(L.v===0){litterCleared++;any=L.p}
    _vm.compose(L.p,L.q,_vs.setScalar(L.s*Math.max(L.v,1e-4)));L.im.setMatrixAt(L.i,_vm);dirty.add(L.im)}
  for(const im of dirty)im.instanceMatrix.needsUpdate=true;
  if(any&&Math.random()<.5)tick(any,rand(2600,3600),.025,.05,0,2)}

/* ---------- the pond: still and clouded until the spring runs, then clear, with lilies opening ---------- */
const MURK=new THREE.Color(0x3f3c27);let clarity=0;
const FLOWER_GEO=(()=>{const parts=[],petal=new THREE.Shape();petal.moveTo(0,0);petal.quadraticCurveTo(.34,.36,0,1);petal.quadraticCurveTo(-.34,.36,0,0);
  const pg=new THREE.ShapeGeometry(petal,6),tint=(g,c)=>{const n=g.attributes.position.count,a=new Float32Array(n*3),y=g.attributes.position;
    for(let i=0;i<n;i++){const k=c(y.getY(i));a[i*3]=k.r;a[i*3+1]=k.g;a[i*3+2]=k.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
  const W=new THREE.Color('#f4eee8'),P=new THREE.Color('#e7a9b8'),Y=new THREE.Color('#e8c24a'),tmp=new THREE.Color();
  const ring=(n,len,tilt,off,pink)=>{for(let k=0;k<n;k++){const g=pg.clone().scale(len*.5,len,1);tint(g,y=>tmp.copy(P).lerp(W,clamp(1-pink+y*.6/len,0,1)).clone());
    g.rotateX(-Math.PI/2+tilt).rotateY(k*Math.PI*2/n+off);parts.push(g)}};
  ring(8,1,.28,0,.45);ring(6,.72,.85,.4,.85);
  const c=new THREE.SphereGeometry(.13,8,5).scale(1,.55,1).translate(0,.07,0);tint(c,()=>Y);parts.push(c);
  return mergeGeometries(parts)})();
const flowerM=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.6,emissive:0x2c2226});
const FLOWERS=[];
{const pads=LILY_PADS.filter(p=>p.s>.12).slice(0,8);const im=IM(FLOWER_GEO,flowerM,Math.max(1,pads.length));
  pads.forEach((p,i)=>{FLOWERS.push({p:V3(p.x+rand(-.03,.03),WATER_Y+.012,p.z+rand(-.03,.03)),ry:rand(0,6.3),sz:rand(.12,.15),age:-1});im.setMatrixAt(i,new THREE.Matrix4().makeScale(0,0,0))});
  im.count=pads.length;scene.add(im);var flowerIM=im}
let bloomNext=0,bloomed=0;const _vq=new THREE.Quaternion(),_ve=new THREE.Euler();
function updateFlowers(dt){if(clarity>.35&&bloomed<FLOWERS.length&&(bloomNext-=dt)<=0){const f=FLOWERS[bloomed++];f.age=0;bloomNext=rand(2.5,4.5);bloomSound(f.p)}
  let dirty=false;for(let i=0;i<FLOWERS.length;i++){const f=FLOWERS[i];if(f.age<0||f.age>7)continue;f.age+=dt;dirty=true;
    const bud=smooth(0,1.4,f.age),b=smooth(1.2,6.5,f.age);   // first a closed bud rises, then it opens flat
    _vm.compose(f.p,_vq.setFromEuler(_ve.set(0,f.ry,0)),_vs.set(f.sz*bud*lerp(.32,1,b),f.sz*bud*lerp(1.9,1,b),f.sz*bud*lerp(.32,1,b)));flowerIM.setMatrixAt(i,_vm)}
  if(dirty)flowerIM.instanceMatrix.needsUpdate=true}

/* ---------- bamboo: pale and dry until the water returns ---------- */
let bambooF=0;

/* ---------- maples: faded and thin at first; tending the garden, or a touch, fills them with colour ---------- */
const MV=MAPLES.map(()=>({v:.2,boost:0,shown:-1}));
const MB=MAPLE_BASE.map(b=>{const hsl={};b.c.getHSL(hsl);return {...b,ord:Math.random(),dc:new THREE.Color().setHSL(.075,.3,hsl.l*.85)}});
function setMaple(mi,v){const m=MAPLES[mi];for(let i=m.f0;i<m.f1;i++){const b=MB[i],f=clamp((.3+.75*v-b.ord)/.1,0,1);
    _vm.compose(b.p,b.q,_vs.copy(b.s).multiplyScalar(Math.max(f,1e-4)));mapleIM.setMatrixAt(i,_vm);mapleIM.setColorAt(i,_vc.copy(b.dc).lerp(b.c,clamp(v,0,1)))}
  const n=m.f1-m.f0;mapleIM.instanceMatrix.addUpdateRange(m.f0*16,n*16);mapleIM.instanceColor.addUpdateRange(m.f0*3,n*3);
  mapleIM.instanceMatrix.needsUpdate=true;mapleIM.instanceColor.needsUpdate=true}
MAPLES.forEach((m,i)=>setMaple(i,MV[i].v));
function reviveMaple(m){const i=MAPLES.indexOf(m);if(i<0)return;MV[i].boost=Math.min(.8,MV[i].boost+.4);seedLife(m.x,m.z,1.3,.85)}

/* ---------- ferns and moss cushions, grown by hand ---------- */
const FERN_TEX=canvasTex(128,256,(x,w,h)=>{x.clearRect(0,0,w,h);x.lineCap='round';
  const stem=t=>[w/2+Math.sin(t*2.2)*10*t,h-t*h*.96];
  x.strokeStyle='#4d6a2c';x.lineWidth=3;x.beginPath();for(let t=0;t<=1;t+=.02){const [a,b]=stem(t);t?x.lineTo(a,b):x.moveTo(a,b)}x.stroke();
  for(let k=1;k<26;k++){const t=k/26,[a,b]=stem(t),len=(1-t)*44+6;
    for(const sd of [-1,1]){x.fillStyle=`hsl(${84+t*16},${48+t*14}%,${30+t*16}%)`;x.beginPath();x.ellipse(a+sd*len*.5,b-len*.12,len*.5,Math.max(2,len*.17),sd*-.35,0,6.283);x.fill()}}});
const fernM=sway(new THREE.MeshStandardMaterial({map:FERN_TEX,alphaTest:.4,side:THREE.DoubleSide,roughness:.8}),.08,.6,1.3);
// seven fronds arching out from the crown, each bent in two so it curves over
const FERN_GEO=(()=>{const g=[];for(let k=0;k<7;k++){const lean=-.7-rand(0,.3),ry=k*Math.PI*2/7+rand(-.25,.25),len=rand(.8,1);
  g.push(new THREE.PlaneGeometry(.42,.5*len).translate(0,.25*len,0).rotateX(lean).rotateY(ry));
  const tip=new THREE.PlaneGeometry(.42,.5*len).translate(0,.25*len,0).rotateX(lean-.7);const base=new THREE.Vector3(0,.5*len,0).applyAxisAngle(new THREE.Vector3(1,0,0),lean);tip.translate(base.x,base.y,base.z).rotateY(ry);
  // the upper half reuses the top of the frond picture
  const uv=tip.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,.5+uv.getY(i)*.5);const uv0=g[g.length-1].attributes.uv;for(let i=0;i<uv0.count;i++)uv0.setY(i,uv0.getY(i)*.5);g.push(tip)}
  return mergeGeometries(g)})();
const FERN_MAX=160,fernIM=IM(FERN_GEO,fernM,FERN_MAX),mossIM=IM(new THREE.SphereGeometry(1,10,6),MAT(0x5c7d2e,.95),FERN_MAX);
fernIM.count=mossIM.count=0;fernIM.castShadow=true;mossIM.receiveShadow=true;scene.add(fernIM);scene.add(mossIM);
const FERNS=[];
// where something may be grown: bare moss inside the fence, off the paths, gravel, water and buildings
function canGrow(x,z){if(Math.hypot(x-SITE.x,z-SITE.z)>SITE.r-.4||inGravel(x,z,.15)||pondQ(x,z)<1.15||onBridge(x,z)||distPath(x,z)<.32)return false;
  const [tl,tz]=teaLocal(x,z);if(teaPlatform(tl,tz)!==null||Math.abs(tl)<1.9&&Math.abs(tz)<1.9)return false;const b=gardenBlocked(x,z);return b===false}
function plantFern(x,z){if(FERNS.length>=FERN_MAX||!canGrow(x,z))return false;for(const f of FERNS)if(Math.hypot(f.p.x-x,f.p.z-z)<.24)return false;
  const p=V3(x,groundBase(x,z),z);FERNS.push({p,ry:rand(0,6.3),sz:rand(.32,.5),t:0});fernIM.count=mossIM.count=FERNS.length;seedLife(x,z,1.1,1);boostLife(x,z,.55,.85);growSound(p.clone().setY(p.y+.2));return true}
// grow at the point, or else at the first free place in rings around it: holding still fills a small patch
function plantNear(x,z){if(plantFern(x,z))return true;for(const r of [.28,.5])for(let k=0;k<9;k++){const a=k*2.2+rand(0,.5);if(plantFern(x+Math.cos(a)*r,z+Math.sin(a)*r))return true}return false}
function updateFerns(dt){let dirty=false;
  FERNS.forEach((f,i)=>{if(f.t>1.6)return;f.t+=dt;dirty=true;const g=Math.min(1.04,smooth(0,1.1,f.t)*1.04-Math.max(0,f.t-1.1)*.08);
    _vm.compose(f.p,_vq.setFromEuler(_ve.set(0,f.ry,0)),_vs.set(f.sz*(.25+.75*g),f.sz*g,f.sz*(.25+.75*g)));fernIM.setMatrixAt(i,_vm);
    _vm.compose(f.p,_vq,_vs.set(f.sz*.55*g,f.sz*.16*g,f.sz*.5*g));mossIM.setMatrixAt(i,_vm)});
  if(dirty){fernIM.instanceMatrix.needsUpdate=mossIM.instanceMatrix.needsUpdate=true}}

const GLINTS=[0,1,2,3,4,5].map(()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:SOFT,color:0xc9f08a,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,toneMapped:false}));
  s.scale.setScalar(.16);s.visible=false;scene.add(s);return {s,p:new THREE.Vector3(),a:0,life:0,ph:Math.random()*6}});
let glintT=0;const _gl=new THREE.Vector3(),_gd=new THREE.Vector3();
function updateGlints(dt,t){const on=renderer.xr.isPresenting&&!playerInside&&tutAllows('rake')&&!tutorialOn()&&lifeMean<.6;
  if(on&&(glintT-=dt)<=0){glintT=.9;const g=GLINTS.find(g=>g.life<=0);
    if(g){const c=renderer.xr.getCamera();c.getWorldPosition(_gl);c.getWorldDirection(_gd);_gd.y=0;_gd.normalize();
      for(let k=0;k<14;k++){const a=Math.atan2(_gd.x,_gd.z)+rand(-1,1),r=rand(1.3,4.2),x=_gl.x+Math.sin(a)*r,z=_gl.z+Math.cos(a)*r;
        if(canGrow(x,z)&&lifeHere(x,z)<.45&&!FERNS.some(f=>Math.hypot(f.p.x-x,f.p.z-z)<.6)){g.p.set(x,groundBase(x,z)+.18,z);g.life=rand(5,8);g.a=0;break}}}}
  for(const g of GLINTS){if(g.life>0){g.life-=dt;if(!on||FERNS.some(f=>f.t<.3&&Math.hypot(f.p.x-g.p.x,f.p.z-g.p.z)<.5))g.life=Math.min(g.life,.6)}
    const want=g.life>.6?1:0;g.a+=(want-g.a)*Math.min(1,dt*(want?1.5:2.5));g.s.visible=g.a>.02;
    if(g.s.visible){g.s.material.opacity=g.a*(.55+.25*Math.sin(t*2.3+g.ph));g.s.position.copy(g.p).setY(g.p.y+.05*Math.sin(t*1.4+g.ph));g.s.scale.setScalar(.13+.03*Math.sin(t*2.3+g.ph))}}}

/* ---------- the whole revival, run a few times a second ---------- */
let reviveT=0,lifeFloorT=.08;
function updateRevival(dt){
  // the slow parts first: pond clearing, bamboo freshening, the garden's own floor of green
  clarity+=((flowT>.5?1:0)-clarity)*Math.min(1,dt*.07);
  waterMat.color.lerp(MURK,1-clarity);waterMat.opacity=lerp(.96,.8,clarity);
  LILY_IM.material.color.setRGB(lerp(.8,1,clarity),lerp(.68,1,clarity),lerp(.42,1,clarity));
  bambooF+=((flowT>.5?1:0)-bambooF)*Math.min(1,dt*.05);
  culmM.color.setRGB(1,lerp(.9,1,bambooF),lerp(.58,1,bambooF));bLeafM.color.setRGB(lerp(1.05,1,bambooF),lerp(.86,1,bambooF),lerp(.5,1,bambooF));
  const gp=gardenProgress();lifeFloorT=.08+.58*gp+(bellRung?.3:0);lifeU.uLifeFloor.value+=(lifeFloorT-lifeU.uLifeFloor.value)*Math.min(1,dt*.05);
  updateFlowers(dt);updateFerns(dt);
  if((reviveT-=dt)>0)return;const step=.2-reviveT;reviveT=.2;
  // the maples fill a little at a time, a few times a second
  for(let i=0;i<MAPLES.length;i++){const m=MV[i],want=clamp(.2+.55*gp+(bellRung?.2:0)+m.boost,0,1);m.v+=(want-m.v)*Math.min(1,step*.18);if(Math.abs(m.v-m.shown)>.02){m.shown=m.v;setMaple(i,m.v)}}
  // the life map: feed it, then let it spread
  for(let c=0;c<CW*CH;c++)if(covered[c]===1&&GR_LIFE[c]>=0)lifeSrc[GR_LIFE[c]]=Math.max(lifeSrc[GR_LIFE[c]],.95);
  if(flowT>.5)for(const k of BANK)lifeSrc[k]=Math.max(lifeSrc[k],.9*flowT);
  for(const L of LANTERNS)if(L.lit)seedLife(L.foot.x,L.foot.z,.9,.6);
  lifeMean=stepLife();sweepLitter()}
