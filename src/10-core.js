import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const $=id=>document.getElementById(id);
let SA=null,SAstarted=false,credit=null;   // the Satie sound scene, once its files have loaded
let satieMods=null,satieLoading=false;
function startSatie(){if(SA){if(!SAstarted){SAstarted=true;SA.start().catch(e=>console.warn('Satie start',e))}return}if(satieMods&&!satieLoading){satieLoading=true;loadSatieScene()}}
const vrBtn=$('vr'),sndBtn=$('snd'),statusEl=$('status'),rakedEl=$('raked');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand=(a,b)=>a+Math.random()*(b-a),lerp=(a,b,t)=>a+(b-a)*t,clamp=THREE.MathUtils.clamp;
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
// the garden is laid out the same way on every visit
let seedN=7;const srand=()=>{seedN=(seedN*16807)%2147483647;return (seedN-1)/2147483646};const sr=(a,b)=>a+srand()*(b-a);
function hash2(x,z){const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s)}
function vnoise(x,z){const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi,u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf);
  return lerp(lerp(hash2(xi,zi),hash2(xi+1,zi),u),lerp(hash2(xi,zi+1),hash2(xi+1,zi+1),u),v)}
const fbm=(x,z)=>vnoise(x,z)*.55+vnoise(x*2.1+5.2,z*2.1+1.3)*.3+vnoise(x*4.3+9.1,z*4.3+3.7)*.15;

/* ---------- which headset: a starting point for how hard to push ----------
   The Quest Browser names the model only loosely (a Quest 3S says "Quest 3"), and Meta asks sites not to
   gate features on that name. So it only picks the starting settings: hands and frame rates are checked
   when the session starts, and the frame-time governor corrects a wrong guess either way.
   ?tier=q1|q2|pro|q3 forces a profile, to try one headset's settings on another. */
const QS=new URLSearchParams(location.search);
const DEVICES={
  //        frame rate  render scale  foveation  shadow map  soft shadows  start rung  hand glow  HRTF audio  reverb length  hint size
  q1:{label:'Meta Quest',hz:72,fb:.8,fov:1,shadow:1024,soft:false,rung:1,handLights:false,hrtf:false,verb:1.6,text:1.15},
  q2:{label:'Meta Quest 2',hz:72,fb:.9,fov:1,shadow:1024,soft:true,rung:0,handLights:false,hrtf:true,verb:3.2,text:1.08},
  pro:{label:'Meta Quest Pro',hz:90,fb:1,fov:.8,shadow:1536,soft:true,rung:0,handLights:true,hrtf:true,verb:3.2,text:1},
  q3:{label:'Meta Quest 3 or 3S',hz:90,fb:1,fov:.7,shadow:1536,soft:true,rung:0,handLights:true,hrtf:true,verb:3.2,text:1},
  other:{label:'',hz:90,fb:1,fov:.7,shadow:1536,soft:true,rung:0,handLights:true,hrtf:true,verb:3.2,text:1}};
const UA=navigator.userAgent;
const DEV_ID=QS.get('tier')in DEVICES?QS.get('tier'):/Quest Pro/.test(UA)?'pro':/Quest 3/.test(UA)?'q3':/Quest 2/.test(UA)?'q2':/\bQuest\b/.test(UA)?'q1':'other';
const DEV={id:DEV_ID,...DEVICES[DEV_ID]};

/* ---------- renderer / scene ---------- */
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.setSize(innerWidth,innerHeight);
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=DEV.soft?THREE.PCFSoftShadowMap:THREE.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local-floor');renderer.xr.setFoveation(DEV.fov);renderer.xr.setFramebufferScaleFactor(DEV.fb);
$('stage').appendChild(renderer.domElement);

const FOG_DAY=new THREE.Color('#d8d3c5'),FOG_DUSK=new THREE.Color('#a98f8c'),FOG_NIGHT=new THREE.Color('#1b2030');
const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(FOG_DAY.clone(),.03);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.05,220);
camera.position.set(1.4,1.75,3.4);
const controls=new OrbitControls(camera,renderer.domElement);
controls.target.set(-1.2,.7,-4.2);controls.enableDamping=true;controls.maxPolarAngle=1.52;controls.minDistance=.4;controls.maxDistance=14;controls.enablePan=false;controls.update();
const uTime={value:0};

function softTex(core=0){
  const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
  const g=x.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(core||.2,'rgba(255,255,255,'+(core?1:.6)+')');g.addColorStop(1,'rgba(255,255,255,0)');
  x.fillStyle=g;x.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
const SOFT=softTex();
function canvasTex(w,h,draw,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}

// late autumn afternoon sky; it warms at dusk and deepens to night as the garden is tended
const SUN_DIR=new THREE.Vector3(-.78,.42,-.46).normalize();
const skyMesh=new THREE.Mesh(new THREE.SphereGeometry(150,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,fog:false,depthWrite:false,
  uniforms:{sun:{value:SUN_DIR},fogc:{value:scene.fog.color},uDusk:{value:0},uNight:{value:0}},
  vertexShader:`varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 vD;uniform vec3 sun;uniform vec3 fogc;uniform float uDusk;uniform float uNight;
    void main(){float y=vD.y;
      vec3 top=vec3(.50,.61,.73),hor=vec3(.91,.88,.81);
      vec3 c=mix(hor,top,smoothstep(0.,.6,y));
      vec3 dk=mix(vec3(1.,.63,.42),mix(vec3(.58,.40,.46),vec3(.16,.17,.33),smoothstep(.12,.75,y)),smoothstep(0.,.3,y));
      c=mix(c,dk,uDusk);
      vec3 nt=mix(vec3(.11,.11,.17),vec3(.02,.03,.08),smoothstep(0.,.5,y));
      c=mix(c,nt,uNight);
      c=mix(fogc,c,smoothstep(-.04,.1,y));
      float m=max(dot(vD,sun),0.);c+=vec3(1.,.93,.82)*(pow(m,500.)*3.+pow(m,12.)*.25)*(1.-uNight);
      gl_FragColor=vec4(c,1.);}`}));
scene.add(skyMesh);
let envRT=null,envDusk=-1;
const pmrem=new THREE.PMREMGenerator(renderer);
function refreshEnv(d){const es=new THREE.Scene();es.add(skyMesh.clone());const rt=pmrem.fromScene(es,.04);scene.environment=rt.texture;if(envRT)envRT.dispose();envRT=rt;envDusk=d}
refreshEnv(0);

// stars for the night, faint and slow
const stars=(()=>{const n=500,p=new Float32Array(n*3);for(let i=0;i<n;i++){const a=rand(0,6.283),y=rand(.12,1),r=Math.sqrt(1-y*y);p.set([Math.cos(a)*r*140,y*140,Math.sin(a)*r*140],i*3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));
  const m=new THREE.Points(g,new THREE.PointsMaterial({color:0xdfe6ff,size:.9,sizeAttenuation:true,map:SOFT,transparent:true,opacity:0,depthWrite:false,fog:false}));
  m.frustumCulled=false;scene.add(m);return m})();

const CLOUD_TEX=canvasTex(256,128,(x,w,h)=>{for(let i=0;i<22;i++){const cx=rand(40,216),cy=rand(52,88)-Math.abs(cx-128)*.12,r=rand(18,42),g=x.createRadialGradient(cx,cy,0,cx,cy,r);
  g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,h)}});
const clouds=[];for(let k=0;k<8;k++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:CLOUD_TEX,transparent:true,depthWrite:false,fog:false,opacity:.8}));
  const a=rand(-2.6,-.5)+(k%2?Math.PI:0)*.35,r=rand(70,110);s.position.set(Math.cos(a)*r,rand(26,44),Math.sin(a)*r);s.scale.set(rand(36,58),rand(11,17),1);s.renderOrder=-1;scene.add(s);clouds.push(s)}
const hemi=new THREE.HemisphereLight(0xe6ece4,0x5a4f3e,.45);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffe7cc,1.8);scene.add(sun);
const rim=new THREE.DirectionalLight(0xd6e2ff,.25);rim.position.set(6,3,8);scene.add(rim);
// a faint warm glow from each hand; Quest and Quest 2 skip it, since every light costs on every lit pixel
const handLights=[0,1].map(()=>{if(!DEV.handLights)return new THREE.Object3D();const l=new THREE.PointLight(0xffd6b0,0,1.3,1.4);scene.add(l);return l});

/* ---------- materials and small builders ---------- */
const MAT=(color,rough=.85,metal=0,extra={})=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal,...extra});
const M={
  woodDark:MAT(0x3f3127,.78),     // weathered timber, posts and beams
  woodMid:MAT(0x7a5c42,.7),
  woodLight:MAT(0xc4a57e,.62),    // hinoki: engawa boards, frames
  plaster:MAT(0xe4ddcd,.95),
  stone:MAT(0x8b8882,.95),
  stoneDark:MAT(0x5f5d58,.95),
  granite:MAT(0xa29e95,.9),
  bamboo:MAT(0x9a9a58,.55),
  bambooDry:MAT(0xbfae7c,.6),
  bronze:MAT(0x4a5849,.45,.65),
  iron:MAT(0x2a2826,.55,.5),
  rope:MAT(0x9b8a6a,.95),
  moss:MAT(0x51632f,1),
  bark:MAT(0x4a4038,.95),
  indigo:MAT(0x2c3a52,.9),
  lacquer:MAT(0x2a1d17,.35),
};
function bx(w,h,d,x,y,z,mat,parent=scene,cast=true){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m}
function cyl(rt,rb,h,x,y,z,mat,seg=16,parent=scene,cast=true){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),mat);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m}
function ball(r,x,y,z,mat,parent=scene,sx=1,sy=1,sz=1){const m=new THREE.Mesh(new THREE.SphereGeometry(r,18,12),mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;parent.add(m);return m}
// merge a parent's child meshes that share a material into one mesh: one draw call instead of many
function mergeChildren(parent,mat){const parts=parent.children.filter(o=>o.isMesh&&o.material===mat&&!o.children.length);if(parts.length<2)return null;
  const geos=parts.map(o=>{o.updateMatrix();let g=o.geometry.clone().applyMatrix4(o.matrix);if(g.index)g=g.toNonIndexed();for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);return g});
  const m=new THREE.Mesh(mergeGeometries(geos),mat);m.castShadow=parts.some(o=>o.castShadow);m.receiveShadow=parts.some(o=>o.receiveShadow);for(const o of parts)parent.remove(o);parent.add(m);return m}
function group(x,y,z,ry=0,parent=scene){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;parent.add(g);return g}
const IM=(geo,mat,n)=>{const m=new THREE.InstancedMesh(geo,mat,n);m.frustumCulled=false;return m};
// static pieces are baked into a few merged meshes, one per material, so the headset draws them in few calls
class Baker{
  constructor(){this.parts=new Map()}
  add(geo,mat,pos,rot=null,scl=null){const g=geo.index?geo.toNonIndexed():geo.clone();
    const m=new THREE.Matrix4().compose(pos,rot?new THREE.Quaternion().setFromEuler(rot instanceof THREE.Euler?rot:new THREE.Euler(...rot)):new THREE.Quaternion(),scl||new THREE.Vector3(1,1,1));
    g.applyMatrix4(m);for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);
    if(!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
    if(!this.parts.has(mat))this.parts.set(mat,[]);this.parts.get(mat).push(g)}
  addMesh(mesh){mesh.updateMatrixWorld(true);const g=(mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone()).applyMatrix4(mesh.matrixWorld);
    for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);
    if(!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
    if(!this.parts.has(mesh.material))this.parts.set(mesh.material,[]);this.parts.get(mesh.material).push(g)}
  bake(parent=scene,cast=true){const out=[];for(const [mat,list] of this.parts){const g=mergeGeometries(list,false);if(!g)continue;const m=new THREE.Mesh(g,mat);m.castShadow=cast;m.receiveShadow=true;parent.add(m);out.push(m)}this.parts.clear();return out}
}
const V3=(x,y,z)=>new THREE.Vector3(x,y,z);

// a hipped roof with gently lifted corners: height rises from every eave toward the ridge
function roofGeo(W,D,pitch,curl,seg=16,ridge=null){
  const g=new THREE.PlaneGeometry(W,D,seg,seg).rotateX(-Math.PI/2),p=g.attributes.position,top=ridge??Math.min(W,D)/2;
  const hy=(x,z)=>{const ex=W/2-Math.abs(x),ez=D/2-Math.abs(z),e=Math.min(ex,ez);return Math.min(e,top)*pitch+curl*Math.exp(-(ex+ez)/(.22*Math.min(W,D)))+curl*.25*Math.exp(-e/(.06*Math.min(W,D)))};
  for(let i=0;i<p.count;i++)p.setY(i,hy(p.getX(i),p.getZ(i)));
  g.computeVertexNormals();
  // the eave's edge: a fascia band of real thickness, so the roof never looks like paper
  const th=clamp(.012*Math.min(W,D)+.035,.05,.13),pos=[],edge=[];
  for(let k=0;k<=seg;k++)edge.push([-W/2+W*k/seg,D/2]);for(let k=1;k<=seg;k++)edge.push([W/2,D/2-D*k/seg]);for(let k=1;k<=seg;k++)edge.push([W/2-W*k/seg,-D/2]);for(let k=1;k<=seg;k++)edge.push([-W/2,-D/2+D*k/seg]);
  for(let k=0;k<edge.length-1;k++){const [ax,az]=edge[k],[bx_,bz_]=edge[k+1],ay=hy(ax,az),by=hy(bx_,bz_);pos.push(ax,ay,az,ax,ay-th,az,bx_,by-th,bz_,ax,ay,az,bx_,by-th,bz_,bx_,by,bz_)}
  const sk=new THREE.BufferGeometry();sk.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));sk.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));sk.computeVertexNormals();
  return mergeGeometries([g.toNonIndexed(),sk])}
const TILE_TEX=canvasTex(256,256,(x,w,h)=>{x.fillStyle='#4a4d51';x.fillRect(0,0,w,h);
  for(let i=0;i<16;i++){const gx=i*16;const gr=x.createLinearGradient(gx,0,gx+16,0);gr.addColorStop(0,'#2f3235');gr.addColorStop(.5,'#565a5e');gr.addColorStop(1,'#2f3235');x.fillStyle=gr;x.fillRect(gx,0,16,h)}
  for(let j=0;j<8;j++){x.fillStyle='rgba(20,22,24,.35)';x.fillRect(0,j*32,w,2)}});
TILE_TEX.wrapS=TILE_TEX.wrapT=THREE.RepeatWrapping;TILE_TEX.repeat.set(3,3);
M.tile=MAT(0xffffff,.72,.05,{map:TILE_TEX,side:THREE.DoubleSide});
