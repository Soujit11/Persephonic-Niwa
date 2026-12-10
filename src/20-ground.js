const OUTDOOR_FROM=scene.children.length;   // everything added from here until the tea house is the garden outside

/* ---------- the layout (metres; the visitor starts at the origin, looking toward -z and the pagoda) ---------- */
const SITE={x:-.5,z:-2.2,r:10};                         // the walkable garden inside the bamboo fence
const GRAVEL={x0:-6.4,x1:-.6,z0:-8.2,z1:-3.0};           // the raked gravel field (karesansui)
const POND={x:4.3,z:-3.6,rx:2.5,rz:1.75},WATER_Y=-.1;
const BRIDGE={x:3.85,z0:-5.7,z1:-1.5,hw:.34,y:.13};      // one long granite slab across the pond
const TEA={x:-5.4,z:2.6,ry:2.84,floor:.42};              // the tea house; its open side (local +z) faces the garden and the pagoda
const BELL={x:-7.3,z:-6.4,ry:.6};                        // the bell pavilion
const PAGODA={x:1.0,z:-17.5};
const TC=Math.cos(TEA.ry),TS=Math.sin(TEA.ry);
const teaLocal=(x,z)=>{const dx=x-TEA.x,dz=z-TEA.z;return [dx*TC-dz*TS,dx*TS+dz*TC]};
const BC=Math.cos(BELL.ry),BS=Math.sin(BELL.ry);
const bellLocal=(x,z)=>{const dx=x-BELL.x,dz=z-BELL.z;return [dx*BC-dz*BS,dx*BS+dz*BC]};
function pondQ(x,z){const dx=(x-POND.x)/POND.rx,dz=(z-POND.z)/POND.rz,a=Math.atan2(dz,dx),w=1+.12*Math.sin(3*a+.6)+.07*Math.sin(5*a-1.1);return (dx*dx+dz*dz)/(w*w)}
const inPond=(x,z)=>pondQ(x,z)<1;
const onBridge=(x,z)=>Math.abs(x-BRIDGE.x)<BRIDGE.hw&&z>BRIDGE.z0&&z<BRIDGE.z1;
const inGravel=(x,z,m=0)=>x>GRAVEL.x0-m&&x<GRAVEL.x1+m&&z>GRAVEL.z0-m&&z<GRAVEL.z1+m;
const inSite=(x,z)=>Math.hypot(x-SITE.x,z-SITE.z)<SITE.r;
// the tea house floor (.42), its veranda (.40) and the stepping stone in front (.2), in local coordinates
function teaPlatform(lx,lz){
  if(Math.abs(lx)<1.5&&Math.abs(lz)<1.5)return TEA.floor;
  if(Math.abs(lx)<1.78&&lz>=1.5&&lz<2.32)return .40;
  if(Math.abs(lx)<.42&&lz>=2.32&&lz<2.8)return .2;
  return null}
const MOUNDS=[{x:1.5,z:-3.0,r:1.5,h:.2},{x:-8.1,z:.2,r:2.2,h:.32},{x:7.8,z:-.8,r:1.9,h:.28},{x:6.9,z:-7.6,r:1.6,h:.3},{x:-2.4,z:-10.3,r:2.2,h:.24},{x:2.8,z:3.3,r:1.6,h:.16}];
function groundBase(x,z){
  let h=(fbm(x*.35,z*.35)-.5)*.07;
  for(const m of MOUNDS){const d2=((x-m.x)**2+(z-m.z)**2)/(m.r*m.r);if(d2<4)h+=m.h*Math.exp(-d2*2)}
  const r=Math.hypot(x-SITE.x,z-SITE.z);if(r>SITE.r-1.4)h+=(r-(SITE.r-1.4))*.26;
  if(inGravel(x,z,.35))h*=.15;
  const q=pondQ(x,z);if(q<1.3)h=lerp(-.46*(1-Math.min(1,q))**.6,h,smooth(.62,1.3,q));
  const [tl,tz]=teaLocal(x,z);if(Math.abs(tl)<2.2&&Math.abs(tz)<3)h*=.2;
  const [bl,bz]=bellLocal(x,z);if(Math.abs(bl)<1.4&&Math.abs(bz)<1.4)h*=.2;
  return h}
// where feet and pointing rays meet: the water surface over the pond, floors and slabs where they stand
function groundH(x,z){
  if(onBridge(x,z))return BRIDGE.y;
  const [tl,tz]=teaLocal(x,z),tp=teaPlatform(tl,tz);if(tp!==null)return tp;
  const [bl,bz]=bellLocal(x,z);if(Math.abs(bl)<.95&&Math.abs(bz)<.95)return .12;
  if(inPond(x,z))return WATER_Y;
  if(inGravel(x,z))return .022;
  return groundBase(x,z)}

/* ---------- paths: stepping stones (tobi-ishi) linking the garden's places ---------- */
const PATHS=[
  [[.2,2.6],[-.8,1.7],[-2.2,1.2],[-3.3,1.5],[-4.1,1.9]],                     // the start to the tea house step
  [[.2,1.5],[1.2,.5],[2.4,-.6],[3.5,-1.0],[3.85,-1.45]],                     // to the bridge
  [[3.85,-5.75],[3.1,-6.7],[1.6,-7.6],[.2,-8.8],[-1.8,-9.2],[-3.8,-9.0],[-5.6,-8.4],[-6.6,-7.4]],  // around the back to the bell
  [[-4.7,.9],[-6.0,-.4],[-7.1,-1.9],[-7.4,-3.6],[-7.3,-5.2]],                // the west edge, tea house to bell
  [[2.4,-.6],[2.0,-2.1],[2.1,-3.6],[2.3,-5.0]]                               // along the pond's west bank to the big lantern
];
const STONES=[];
for(const P of PATHS){for(let i=0;i<P.length-1;i++){const [ax,az]=P[i],[bx_,bz_]=P[i+1],L=Math.hypot(bx_-ax,bz_-az),n=Math.max(1,Math.round(L/.62));
  for(let k=(i?1:0);k<=n;k++){const t=k/n,x=lerp(ax,bx_,t)+sr(-.08,.08),z=lerp(az,bz_,t)+sr(-.08,.08);
    if(inPond(x,z)||onBridge(x,z)||inGravel(x,z,.15))continue;if(STONES.some(s=>Math.hypot(s.x-x,s.z-z)<.4))continue;
    STONES.push({x,z,r:sr(.2,.28),ry:sr(0,6)})}}}
function distPath(x,z){let best=9;for(const P of PATHS)for(let i=0;i<P.length-1;i++){const [ax,az]=P[i],[bx_,bz_]=P[i+1],vx=bx_-ax,vz=bz_-az,t=clamp(((x-ax)*vx+(z-az)*vz)/(vx*vx+vz*vz),0,1);best=Math.min(best,Math.hypot(x-ax-vx*t,z-az-vz*t))}return best}
const onStone=(x,z)=>STONES.some(s=>Math.hypot(s.x-x,s.z-z)<s.r+.05);

/* ---------- the ground: moss, earth along the paths, dark wet banks ---------- */
const groundMesh=(()=>{
  const G=new THREE.PlaneGeometry(40,40,180,180).rotateX(-Math.PI/2);G.translate(SITE.x,0,SITE.z);
  const p=G.attributes.position,col=new Float32Array(p.count*3),c=new THREE.Color(),c2=new THREE.Color();
  const mossA=new THREE.Color('#34421f'),mossB=new THREE.Color('#56632f'),earth=new THREE.Color('#5a4e3a'),bank=new THREE.Color('#3a3626'),
    bed=new THREE.Color('#2a2a22'),field=new THREE.Color('#6b6a43'),leafy=new THREE.Color('#6a3f22');
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,groundBase(x,z));
    const n=fbm(x*.9,z*.9),n2=vnoise(x*3.1,z*3.1);c.copy(mossA).lerp(mossB,n*.9+n2*.2);
    const r=Math.hypot(x-SITE.x,z-SITE.z);if(r>SITE.r)c.lerp(field,smooth(SITE.r,SITE.r+3,r)*.8);
    const dp=distPath(x,z);if(dp<.7)c.lerp(earth,(1-smooth(.15,.7,dp))*.55);
    if(vnoise(x*1.7+40,z*1.7)>.7)c.lerp(leafy,.3);                         // fallen leaves have browned the moss here and there
    const q=pondQ(x,z);if(q<1.35)c.lerp(bank,1-smooth(.95,1.35,q));if(q<.95)c.copy(bed).lerp(c2.set('#3b3d2c'),n);
    col.set([c.r,c.g,c.b],i*3)}
  for(let i=0;i<col.length;i++)col[i]*=1.14;
  G.setAttribute('color',new THREE.BufferAttribute(col,3));G.computeVertexNormals();
  const MOSS_TEX=canvasTex(256,256,(x,w,h)=>{x.fillStyle='rgb(222,222,222)';x.fillRect(0,0,w,h);
    for(let i=0;i<2600;i++){const v=rand(150,255)|0;x.fillStyle=`rgba(${v},${v},${v},${rand(.3,.8)})`;const r=rand(.6,2.2);x.beginPath();x.arc(Math.random()*w,Math.random()*h,r,0,6.283);x.fill()}
    for(let i=0;i<40;i++){const v=rand(170,235)|0;x.fillStyle=`rgba(${v},${v},${v},.35)`;x.beginPath();x.ellipse(Math.random()*w,Math.random()*h,rand(6,18),rand(4,12),rand(0,3),0,6.283);x.fill()}});
  MOSS_TEX.wrapS=MOSS_TEX.wrapT=THREE.RepeatWrapping;MOSS_TEX.repeat.set(60,60);
  const m=new THREE.Mesh(G,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,map:MOSS_TEX}));m.receiveShadow=true;scene.add(m);return m})();

/* ---------- the raked gravel: a canvas for colour and one for height; the rake draws into both ---------- */
const GW=600,GH=Math.round(600*(GRAVEL.z1-GRAVEL.z0)/(GRAVEL.x1-GRAVEL.x0));
const gCol=document.createElement('canvas'),gBump=document.createElement('canvas');gCol.width=gBump.width=GW;gCol.height=gBump.height=GH;
const gcx=gCol.getContext('2d'),gbx=gBump.getContext('2d');
const speckle=(()=>{const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d');x.fillStyle='#cdc7ba';x.fillRect(0,0,96,96);
  for(let i=0;i<1600;i++){const v=150+Math.random()*95|0;x.fillStyle=`rgb(${v},${v-4},${v-12})`;x.fillRect(Math.random()*96,Math.random()*96,1+Math.random()*1.6,1+Math.random()*1.6)}return gcx.createPattern(c,'repeat')})();
const bumpSpeck=(()=>{const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d');x.fillStyle='#808080';x.fillRect(0,0,96,96);
  for(let i=0;i<1400;i++){const v=110+Math.random()*50|0;x.fillStyle=`rgb(${v},${v},${v})`;x.fillRect(Math.random()*96,Math.random()*96,1.4,1.4)}return gbx.createPattern(c,'repeat')})();
gcx.fillStyle=speckle;gcx.fillRect(0,0,GW,GH);gbx.fillStyle=bumpSpeck;gbx.fillRect(0,0,GW,GH);
// the gravel has gone untended: faint old lines, scuffs and fallen leaves
for(let k=0;k<14;k++){let x=Math.random()*GW,y=Math.random()*GH,a=Math.random()*6.28;gbx.strokeStyle='rgba(70,70,70,.35)';gbx.lineWidth=2;gbx.beginPath();gbx.moveTo(x,y);
  for(let s=0;s<20;s++){a+=rand(-.3,.3);x+=Math.cos(a)*9;y+=Math.sin(a)*9;gbx.lineTo(x,y)}gbx.stroke()}
for(let k=0;k<40;k++){const x=Math.random()*GW,y=Math.random()*GH,r=rand(6,22);gbx.fillStyle=`rgba(${rand(60,180)|0},${rand(60,180)|0},${rand(60,180)|0},.25)`;gbx.beginPath();gbx.ellipse(x,y,r,r*rand(.4,.9),rand(0,3),0,6.28);gbx.fill();
  gcx.fillStyle=`rgba(120,110,95,${rand(.08,.2)})`;gcx.beginPath();gcx.ellipse(x,y,r*.8,r*.6,rand(0,3),0,6.28);gcx.fill()}
for(let k=0;k<60;k++){gcx.fillStyle=`hsla(${rand(5,35)|0},65%,${rand(30,45)|0}%,.85)`;const x=Math.random()*GW,y=Math.random()*GH;gcx.save();gcx.translate(x,y);gcx.rotate(rand(0,6.3));gcx.beginPath();
  for(let j=0;j<10;j++){const a=j/10*6.283,rr=j%2?2.6:6;gcx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr)}gcx.fill();gcx.restore()}
const gColTex=new THREE.CanvasTexture(gCol);gColTex.colorSpace=THREE.SRGBColorSpace;gColTex.anisotropy=8;
const gBumpTex=new THREE.CanvasTexture(gBump);gBumpTex.anisotropy=8;
const gravelMesh=new THREE.Mesh(new THREE.PlaneGeometry(GRAVEL.x1-GRAVEL.x0,GRAVEL.z1-GRAVEL.z0).rotateX(-Math.PI/2),
  new THREE.MeshStandardMaterial({map:gColTex,bumpMap:gBumpTex,bumpScale:2.2,roughness:.96}));
gravelMesh.position.set((GRAVEL.x0+GRAVEL.x1)/2,.022,(GRAVEL.z0+GRAVEL.z1)/2);gravelMesh.receiveShadow=true;scene.add(gravelMesh);
// a dark stone kerb around the field
{const b=new Baker(),w=GRAVEL.x1-GRAVEL.x0,d=GRAVEL.z1-GRAVEL.z0,cx=(GRAVEL.x0+GRAVEL.x1)/2,cz=(GRAVEL.z0+GRAVEL.z1)/2,box=new THREE.BoxGeometry(1,1,1);
  b.add(box,M.stoneDark,V3(cx,.03,GRAVEL.z0-.05),null,V3(w+.2,.09,.1));b.add(box,M.stoneDark,V3(cx,.03,GRAVEL.z1+.05),null,V3(w+.2,.09,.1));
  b.add(box,M.stoneDark,V3(GRAVEL.x0-.05,.03,cz),null,V3(.1,.09,d));b.add(box,M.stoneDark,V3(GRAVEL.x1+.05,.03,cz),null,V3(.1,.09,d));b.bake(scene,false)}

// rocks in the gravel on moss islands: a group of three, a pair, and a single low stone
function rockGeo(seedv,detail=2){const g=new THREE.IcosahedronGeometry(1,detail),p=g.attributes.position,v=new THREE.Vector3();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=vnoise(v.x*1.7+seedv,v.y*1.7+v.z*1.3+seedv*.7)*.45+vnoise(v.x*4+seedv,v.z*4)*.12;v.multiplyScalar(.8+n);if(v.y<-.2)v.y=-.2-(v.y+.2)*.3;p.setXYZ(i,v.x,v.y,v.z)}
  g.computeVertexNormals();return g}
const ROCK_GEOS=[1,7,13,21,34].map(s=>rockGeo(s));
const ISLANDS=[{x:-4.5,z:-5.4,r:1.0,rocks:[[0,0,.55,.95,.45,0],[.5,.25,.32,.5,.3,1],[-.45,.3,.28,.42,.26,2]]},
  {x:-1.9,z:-6.7,r:.7,rocks:[[0,0,.38,.55,.32,3],[.35,-.1,.22,.25,.2,4]]},
  {x:-2.7,z:-4.0,r:.5,rocks:[[0,0,.34,.16,.3,1]]}];
{const b=new Baker(),dome=new THREE.SphereGeometry(1,28,8,0,Math.PI*2,0,Math.PI/2);
  for(const is of ISLANDS){b.add(dome,M.moss,V3(is.x,.0,is.z),null,V3(is.r,.09,is.r*.92));
    for(const [ox,oz,sx,sy,sz,gi] of is.rocks){const m=new THREE.Mesh(ROCK_GEOS[gi],M.stone);m.position.set(is.x+ox,sy*.32,is.z+oz);m.scale.set(sx,sy,sz);m.rotation.y=sr(0,6);b.addMesh(m)}}
  b.bake()}
const onIsland=(x,z,m=0)=>ISLANDS.some(is=>Math.hypot(x-is.x,z-is.z)<is.r+m);

// raking: 5 tines draw grooves along the stroke and lift the gravel between them; a grid keeps track of how much is done
const CW=58,CH=52,covered=new Uint8Array(CW*CH);let coverTotal=0,coverDone=0;
for(let j=0;j<CH;j++)for(let i=0;i<CW;i++){const x=lerp(GRAVEL.x0,GRAVEL.x1,(i+.5)/CW),z=lerp(GRAVEL.z0,GRAVEL.z1,(j+.5)/CH);if(onIsland(x,z,.05))covered[j*CW+i]=2;else coverTotal++}
const toG=(x,z)=>[(x-GRAVEL.x0)/(GRAVEL.x1-GRAVEL.x0)*GW,(z-GRAVEL.z0)/(GRAVEL.z1-GRAVEL.z0)*GH];
const PXM=GW/(GRAVEL.x1-GRAVEL.x0);       // canvas pixels per metre
let gDirty=false,gUpT=0,raked=0;
for(const is of ISLANDS){const [cx,cy]=toG(is.x,is.z),r0=(is.r+.05)*PXM;
  for(const [ctx,fill] of [[gcx,speckle],[gbx,bumpSpeck]]){ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(cx,cy,r0+.36*PXM,(r0+.36*PXM)*.92,0,0,6.283);ctx.fill()}
  for(let k=0;k<5;k++){const r=r0+(.035+k*.065)*PXM;gbx.lineCap='round';gbx.lineWidth=3.2;gbx.strokeStyle='#363636';gbx.beginPath();gbx.ellipse(cx,cy,r,r*.92,0,0,6.283);gbx.stroke();
    gcx.lineWidth=2.6;gcx.strokeStyle='rgba(98,90,78,.62)';gcx.beginPath();gcx.ellipse(cx,cy,r,r*.92,0,0,6.283);gcx.stroke();
    if(k<4){const r2=r+.0325*PXM;gbx.lineWidth=2.6;gbx.strokeStyle='#c4c4c4';gbx.beginPath();gbx.ellipse(cx,cy,r2,r2*.92,0,0,6.283);gbx.stroke();
      gcx.lineWidth=2;gcx.strokeStyle='rgba(236,232,222,.5)';gcx.beginPath();gcx.ellipse(cx,cy,r2,r2*.92,0,0,6.283);gcx.stroke()}}}
function rakeStroke(ax,az,bx_,bz_,flat=false){
  const dx=bx_-ax,dz=bz_-az,L=Math.hypot(dx,dz);if(L<.004)return 0;
  const ux=dx/L,uz=dz/L,px=-uz,pz=ux,half=flat?.21:.15;
  const [a0,a1]=toG(ax,az),[b0,b1]=toG(bx_,bz_);
  for(const [ctx,fill] of [[gcx,speckle],[gbx,bumpSpeck]]){ctx.lineCap='butt';ctx.strokeStyle=fill;ctx.lineWidth=half*2*PXM+3;ctx.beginPath();ctx.moveTo(a0,a1);ctx.lineTo(b0,b1);ctx.stroke()}
  for(let k=-2;k<=2&&!flat;k++){const o=k*.065;
    const [g0,g1]=toG(ax+px*o,az+pz*o),[h0,h1]=toG(bx_+px*o,bz_+pz*o);
    gbx.lineCap='round';gbx.lineWidth=3.2;gbx.strokeStyle='#363636';gbx.beginPath();gbx.moveTo(g0,g1);gbx.lineTo(h0,h1);gbx.stroke();
    gcx.lineWidth=2.6;gcx.strokeStyle='rgba(98,90,78,.62)';gcx.beginPath();gcx.moveTo(g0,g1);gcx.lineTo(h0,h1);gcx.stroke();
    if(k<2){const o2=o+.0325,[r0,r1]=toG(ax+px*o2,az+pz*o2),[s0,s1]=toG(bx_+px*o2,bz_+pz*o2);
      gbx.lineWidth=2.6;gbx.strokeStyle='#c4c4c4';gbx.beginPath();gbx.moveTo(r0,r1);gbx.lineTo(s0,s1);gbx.stroke();
      gcx.lineWidth=2;gcx.strokeStyle='rgba(236,232,222,.5)';gcx.beginPath();gcx.moveTo(r0,r1);gcx.lineTo(s0,s1);gcx.stroke()}}
  // mark the cells under the rake head along the stroke
  let fresh=0;const steps=Math.ceil(L/.05);
  for(let s=0;s<=steps;s++){const cx=ax+dx*s/steps,cz=az+dz*s/steps;
    for(let k=flat?-4:-3;k<=(flat?4:3);k++){const x=cx+px*k*.05,z=cz+pz*k*.05,i=Math.floor((x-GRAVEL.x0)/(GRAVEL.x1-GRAVEL.x0)*CW),j=Math.floor((z-GRAVEL.z0)/(GRAVEL.z1-GRAVEL.z0)*CH);
      if(i>=0&&i<CW&&j>=0&&j<CH&&covered[j*CW+i]===0){covered[j*CW+i]=1;coverDone++;fresh++}}}
  raked=coverDone/coverTotal;gDirty=true;return fresh}
function flushGravel(){if(gDirty&&performance.now()-gUpT>70){gColTex.needsUpdate=gBumpTex.needsUpdate=true;gDirty=false;gUpT=performance.now()}}
const RAKE_GOAL=.3;                       // a third of the field raked is enough to call the garden tended

/* ---------- stepping stones, moss cushions, the bamboo fence ---------- */
{const g=new THREE.CylinderGeometry(1,1.04,1,20);const p=g.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),r=1+.07*Math.sin(a*2+1)+.05*Math.sin(a*3+2)+.03*Math.sin(a*5);if(Math.abs(p.getX(i))+Math.abs(p.getZ(i))>.01){p.setX(i,p.getX(i)*r);p.setZ(i,p.getZ(i)*r)}}g.computeVertexNormals();
  const im=IM(g,MAT(0xffffff,.92),STONES.length),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),c=new THREE.Color();
  STONES.forEach((s,i)=>{const y=groundBase(s.x,s.z);m4.compose(V3(s.x,y-.012,s.z),q.setFromEuler(new THREE.Euler(sr(-.02,.02),s.ry,sr(-.02,.02))),V3(s.r,.05,s.r*sr(.8,.95)));im.setMatrixAt(i,m4);
    im.setColorAt(i,c.setHSL(.08,sr(.03,.06),sr(.28,.38)))});im.receiveShadow=true;im.castShadow=false;scene.add(im)}
// yotsume-gaki: posts with three bamboo rails, a low open fence around the garden
{const R=SITE.r+.35,N=Math.round(2*Math.PI*R/1.5),posts=IM(new THREE.CylinderGeometry(1,1,1,7),M.bambooDry,N),rails=IM(new THREE.CylinderGeometry(1,1,1,6),M.bambooDry,N*3);
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),Y=V3(0,1,0),pts=[];
  for(let i=0;i<N;i++){const a=i/N*6.2832,x=SITE.x+Math.cos(a)*R,z=SITE.z+Math.sin(a)*R,y=groundBase(x,z);pts.push(V3(x,y,z));posts.setMatrixAt(i,m4.compose(V3(x,y+.5,z),q.identity(),V3(.035,1.02,.035)))}
  let k=0;for(let i=0;i<N;i++){const A=pts[i],B=pts[(i+1)%N];for(const h of [.34,.6,.86]){const a=A.clone().setY(A.y+h),b=B.clone().setY(B.y+h),d=b.clone().sub(a),L=d.length();
    rails.setMatrixAt(k++,m4.compose(a.clone().addScaledVector(d,.5),q.setFromUnitVectors(Y,d.normalize()),V3(.017,L+.05,.017)))}}
  posts.castShadow=rails.castShadow=true;scene.add(posts,rails)}
