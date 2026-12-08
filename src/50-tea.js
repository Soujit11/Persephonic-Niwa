const OUTDOOR_TO=scene.children.length;

/* ---------- the tea house (chashitsu): four and a half tatami, a sunken hearth, shoji open to the garden ---------- */
const tea=group(TEA.x,0,TEA.z,TEA.ry);tea.name="tea house";
const F=TEA.floor,IRORI={x:-.55,z:-.2},CUP_L=V3(-.1,F+.005,-.28),ZABU={x:.15,z:-.62};
const L2W=(x,y,z)=>{tea.updateMatrixWorld(true);return tea.localToWorld(V3(x,y,z))};
const TATAMI_TEX=canvasTex(768,768,(x,w)=>{const u=w/2.84,U=.91*u,o=(2.84-2.73)/2*u;x.fillStyle='#3b3a2c';x.fillRect(0,0,w,w);
  const mat=(c0,r0,cw,rh,horiz)=>{const X=o+c0*U,Y=o+r0*U,W=cw*U,H=rh*U;x.fillStyle='#c9bb88';x.fillRect(X+1,Y+1,W-2,H-2);
    x.strokeStyle='rgba(120,105,60,.35)';x.lineWidth=1;for(let k=4;k<(horiz?H:W);k+=4){x.beginPath();if(horiz){x.moveTo(X,Y+k);x.lineTo(X+W,Y+k)}else{x.moveTo(X+k,Y);x.lineTo(X+k,Y+H)}x.stroke()}
    x.fillStyle='#252a22';const b=.028*u;if(horiz){x.fillRect(X,Y,W,b);x.fillRect(X,Y+H-b,W,b)}else{x.fillRect(X,Y,b,H);x.fillRect(X+W-b,Y,b,H)}};
  mat(0,0,2,1,true);mat(2,0,1,2,false);mat(1,2,2,1,true);mat(0,1,1,2,false);mat(1,1,1,1,true);
  // the hearth, cut into the floor: ash inside a lacquered frame
  const hx=(IRORI.x+1.42)*u,hz=(IRORI.z+1.42)*u,hw=.36*u;x.fillStyle='#2a1d17';x.fillRect(hx-hw,hz-hw,hw*2,hw*2);x.fillStyle='#8d8a82';x.fillRect(hx-hw*.78,hz-hw*.78,hw*1.56,hw*1.56);
  for(let k=0;k<300;k++){x.fillStyle=`rgba(${rand(90,170)|0},${rand(90,165)|0},${rand(85,160)|0},.5)`;x.fillRect(hx-hw*.78+Math.random()*hw*1.56,hz-hw*.78+Math.random()*hw*1.56,2,2)}});
const SHOJI_TEX=canvasTex(256,512,(x,w,h)=>{x.fillStyle='#f3eee2';x.fillRect(0,0,w,h);for(let k=0;k<500;k++){x.fillStyle=`rgba(200,190,170,${rand(.05,.12)})`;x.fillRect(Math.random()*w,Math.random()*h,rand(2,8),1)}
  x.fillStyle='#6a4f37';const kh=h*.17;x.fillRect(0,h-kh,w,kh);x.fillRect(0,0,w,10);x.fillRect(0,0,10,h);x.fillRect(w-10,0,10,h);
  for(let i=1;i<3;i++)x.fillRect(i*w/3-2,0,4,h-kh);for(let j=1;j<6;j++)x.fillRect(0,j*(h-kh)/6-2,w,4)});
const ENSO_TEX=canvasTex(256,640,(x,w,h)=>{x.fillStyle='#5b5f61';x.fillRect(0,0,w,h);x.fillStyle='#c8b994';x.fillRect(14,70,w-28,h-140);x.fillStyle='#efe6d1';x.fillRect(24,96,w-48,h-192);
  x.fillStyle='#3c3d3e';x.fillRect(0,0,w,18);x.fillRect(0,h-26,w,26);
  const cx=w/2,cy=h*.44,R=76;x.lineCap='round';for(let k=0;k<26;k++){x.strokeStyle=`rgba(24,22,20,${rand(.25,.5)})`;x.lineWidth=rand(4,14)*(1-k/40);
    x.beginPath();const a0=-1.25+rand(-.05,.05),a1=a0+5.65+rand(-.1,.05);for(let a=a0;a<=a1;a+=.05){const rr=R+Math.sin(a*3+k)*1.8+rand(-1.2,1.2);x.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr)}x.stroke()}
  x.fillStyle='#b23a2a';x.fillRect(cx+34,cy+118,20,20)});
const PLANK_TEX=canvasTex(256,256,(x,w,h)=>{for(let i=0;i<8;i++){const v=200+Math.random()*30|0;x.fillStyle=`rgb(${v},${v-28},${v-62})`;x.fillRect(0,i*32,w,32);x.fillStyle='rgba(80,60,40,.5)';x.fillRect(0,i*32,w,2);
  for(let k=0;k<30;k++){x.fillStyle=`rgba(120,90,60,${rand(.05,.15)})`;x.fillRect(Math.random()*w,i*32+Math.random()*30,rand(20,80),1)}}});
PLANK_TEX.wrapS=PLANK_TEX.wrapT=THREE.RepeatWrapping;
const shojiM=new THREE.MeshStandardMaterial({map:SHOJI_TEX,roughness:.92,emissive:0xffc27a,emissiveMap:SHOJI_TEX,emissiveIntensity:0});
{const b=new Baker();
  b.add(new THREE.BoxGeometry(3.0,.4,3.0),M.woodDark,V3(0,F-.2,0));
  for(const sx of [-1,1])for(const sz of [-1,1])b.add(new THREE.BoxGeometry(.24,.12,.24),M.granite,V3(sx*1.45,.03,sz*1.45));
  const eng=MAT(0xffffff,.6,0,{map:PLANK_TEX});b.add(new THREE.BoxGeometry(3.56,.05,.82),eng,V3(0,.375,1.91));
  for(const x of [-1.6,0,1.6])b.add(new THREE.BoxGeometry(.1,.35,.1),M.woodDark,V3(x,.175,2.2));
  const post=new THREE.CylinderGeometry(.058,.062,2.2,10);
  for(const [x,z] of [[-1.45,-1.45],[1.45,-1.45],[-1.45,1.45],[1.45,1.45],[0,-1.45],[-1.45,0],[1.45,0]])b.add(post,M.woodDark,V3(x,F+1.1,z));
  for(const x of [-1.72,1.72])b.add(new THREE.CylinderGeometry(.055,.06,2.62,10),M.woodDark,V3(x,1.31,2.28));
  for(const s of [-1,1]){b.add(new THREE.BoxGeometry(3.1,.14,.12),M.woodDark,V3(0,2.56,s*1.45));b.add(new THREE.BoxGeometry(.12,.14,3.1),M.woodDark,V3(s*1.45,2.56,0))}
  b.add(new THREE.BoxGeometry(3.6,.12,.12),M.woodDark,V3(0,2.58,2.28));
  // walls: dark wood below, plaster above
  b.add(new THREE.BoxGeometry(2.9,.53,.05),M.woodMid,V3(0,F+.265,-1.47));b.add(new THREE.BoxGeometry(2.9,1.6,.06),M.plaster,V3(0,F+1.33,-1.47));
  for(const s of [-1,1]){b.add(new THREE.BoxGeometry(.05,.53,2.9),M.woodMid,V3(s*1.47,F+.265,0));b.add(new THREE.BoxGeometry(.06,1.6,2.9),M.plaster,V3(s*1.47,F+1.33,0))}
  b.add(new THREE.BoxGeometry(2.9,.24,.06),M.plaster,V3(0,2.44,1.47));b.add(new THREE.BoxGeometry(2.92,.06,.08),M.woodDark,V3(0,2.32,1.47));b.add(new THREE.BoxGeometry(2.92,.03,.1),M.woodDark,V3(0,F+.015,1.47));
  // the alcove (tokonoma): a raised lacquer step, a natural post, a short hanging wall
  b.add(new THREE.BoxGeometry(1.05,.12,.5),M.lacquer,V3(.875,F+.06,-1.2));b.add(new THREE.CylinderGeometry(.045,.05,2.14,9),M.woodLight,V3(.35,F+1.07,-.95));
  b.add(new THREE.BoxGeometry(1.05,.28,.04),M.plaster,V3(.875,2.4,-.95));b.add(new THREE.BoxGeometry(1.05,.04,.05),M.woodLight,V3(.875,2.26,-.95));
  // the hearth frame
  for(const [dx,dz,w,d] of [[0,-.33,.72,.06],[0,.33,.72,.06],[-.33,0,.06,.6],[.33,0,.06,.6]])b.add(new THREE.BoxGeometry(w,.03,d),M.lacquer,V3(IRORI.x+dx,F+.012,IRORI.z+dz));
  b.bake(tea)}
{const t=new THREE.Mesh(new THREE.PlaneGeometry(2.84,2.84).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:TATAMI_TEX,roughness:.9,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));t.position.y=F+.006;t.receiveShadow=true;tea.add(t);
  const ceil=new THREE.Mesh(new THREE.PlaneGeometry(2.9,2.9).rotateX(Math.PI/2),MAT(0xffffff,.7,0,{map:PLANK_TEX}));ceil.position.y=2.5;tea.add(ceil);
  const roof=new THREE.Mesh(roofGeo(4.5,5.0,.52,.2,18),M.tile);roof.position.set(0,2.62,.42);roof.castShadow=true;tea.add(roof);
  const soffit=new THREE.Mesh(roofGeo(4.5,5.0,.52,.2,18),MAT(0x6d5440,.8,0,{side:THREE.BackSide}));soffit.position.set(0,2.575,.42);tea.add(soffit);
  bx(.12,.1,.62,0,2.62+2.25*.52+.02,.42,M.tile,tea);
  // a round window on the side wall, and a low one opposite
  const disk=new THREE.Mesh(new THREE.CircleGeometry(.42,40),shojiM);disk.position.set(-1.428,1.5,.3);disk.rotation.y=Math.PI/2;tea.add(disk);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.43,.025,8,48),M.woodDark);ring.position.copy(disk.position);ring.position.x+=.004;ring.rotation.y=Math.PI/2;tea.add(ring);
  const low=new THREE.Mesh(new THREE.PlaneGeometry(.9,.5),shojiM);low.position.set(1.428,1.05,.55);low.rotation.y=-Math.PI/2;tea.add(low);
  const scroll=new THREE.Mesh(new THREE.PlaneGeometry(.42,1.1),new THREE.MeshStandardMaterial({map:ENSO_TEX,roughness:.9}));scroll.position.set(.875,1.5,-1.428);tea.add(scroll);
  const step=new THREE.Mesh(ROCK_GEOS[1],M.granite);step.position.set(0,.06,2.56);step.scale.set(.44,.15,.3);step.castShadow=true;tea.add(step);
  for(const s of [-1,1]){bx(.09,.025,.22,s*.07,.205,2.56,M.woodLight,tea);bx(.005,.03,.005,s*.07,.225,2.6,M.rope,tea,false)}}
// shoji: four panels; the middle two slide behind the outer ones
const shoji=[-1.0875,-.3625,.3625,1.0875].map((x,i)=>{const m=bx(.725,1.9,.03,x,F+.95,(i===1||i===2)?1.43:1.475,shojiM,tea);return {m,x0:x,x1:i===1?-1.06:i===2?1.06:x}});
let shojiOpen=0,shojiTarget=0;

// the sunken hearth: charcoal under an iron kettle on a bamboo pot-hook
const charM=MAT(0x141110,.95,0,{emissive:0xc8400e,emissiveIntensity:0});
const hearth=group(IRORI.x,F+.01,IRORI.z,0,tea);
for(let k=0;k<9;k++){const c=bx(rand(.04,.07),.025,rand(.03,.045),rand(-.11,.11),.015,rand(-.11,.11),charM,hearth,false);c.rotation.y=rand(0,3)}
const fireLight=new THREE.PointLight(0xff8a3a,0,3.2,1.6);fireLight.position.set(0,.25,0);hearth.add(fireLight);
const fireGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:SOFT,color:0xff7a30,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));fireGlow.position.y=.08;fireGlow.scale.set(.5,.25,1);hearth.add(fireGlow);
cyl(.016,.016,1.52,IRORI.x,F+1.32,IRORI.z,M.bambooDry,8,tea,false);
bx(.24,.07,.03,IRORI.x,F+1.0,IRORI.z,M.woodMid,tea).rotation.y=.3;
const KETTLE_HOME_L=V3(IRORI.x,F+.42,IRORI.z);
const kettle=group(KETTLE_HOME_L.x,KETTLE_HOME_L.y,KETTLE_HOME_L.z,0,tea);
{ball(.12,0,0,0,M.iron,kettle,1,.78,1);cyl(.055,.06,.03,0,.09,0,M.iron,14,kettle);ball(.018,0,.115,0,M.bronze,kettle);
  const sp=cyl(.012,.02,.11,.135,.02,0,M.iron,8,kettle);sp.rotation.z=-1.0;
  const h=new THREE.Mesh(new THREE.TorusGeometry(.1,.008,6,20,Math.PI),M.iron);h.position.y=.08;kettle.add(h)}
const SPOUT_L=V3(.18,.06,0),KETTLE=new THREE.Vector3(),KSPOUT=new THREE.Vector3(),KETTLE_HOOK=L2W(KETTLE_HOME_L.x,KETTLE_HOME_L.y,KETTLE_HOME_L.z);
// a tea bowl (chawan) on the tatami
const bowlPts=[[0,0],[.035,0],[.04,.005],[.05,.012],[.062,.04],[.066,.072],[.06,.072],[.055,.04],[.04,.012],[0,.012]].map(([r,y])=>new THREE.Vector2(r,y));
const chawan=new THREE.Mesh(new THREE.LatheGeometry(bowlPts,24),MAT(0x3e463c,.35));chawan.position.copy(CUP_L);chawan.castShadow=true;tea.add(chawan);
const teaSurf=new THREE.Mesh(new THREE.CircleGeometry(.052,20).rotateX(-Math.PI/2),MAT(0x8c9a4a,.2));teaSurf.position.copy(CUP_L);teaSurf.visible=false;tea.add(teaSurf);
const pourLine=new THREE.Mesh(new THREE.CylinderGeometry(.006,.008,1,6).translate(0,-.5,0),waterLine);pourLine.visible=false;tea.add(pourLine);
// a cushion to kneel on, facing the open shoji
const zabuton=bx(.56,.07,.6,ZABU.x,F+.035,ZABU.z,M.indigo,tea);
// the alcove: a small bell bowl (rin) and a maple branch in a vase
const rinBowl=new THREE.Mesh(new THREE.LatheGeometry([[0,0],[.045,0],[.065,.02],[.07,.05],[.064,.05],[.058,.022],[0,.006]].map(([r,y])=>new THREE.Vector2(r,y)),24),M.bronze);
rinBowl.position.set(.62,F+.15,-1.2);tea.add(rinBowl);bx(.16,.03,.16,.62,F+.135,-1.2,MAT(0x7a2a2a,.9),tea,false);
const ikebana=group(1.15,F+.12,-1.22,0,tea);
{cyl(.045,.06,.2,0,.1,0,MAT(0x56604f,.3),16,ikebana);for(const [rz,ry,l] of [[.35,0,.5],[-.5,.8,.38],[.15,2.2,.3]]){const st=cyl(.005,.007,l,0,.2+l/2,0,M.bark,5,ikebana,false);st.rotation.set(0,ry,rz);st.position.x=-Math.sin(rz)*l/2;st.position.y=.2+Math.cos(rz)*l/2}
  for(let k=0;k<7;k++){const lm=new THREE.Mesh(new THREE.PlaneGeometry(.07,.07),leafM.clone());lm.material.color.setHSL(...MAPLE_HUES[k%3]);lm.position.set(rand(-.2,.12),rand(.42,.68),rand(-.08,.08));lm.rotation.set(rand(-1,1),rand(0,3),rand(-1,1));ikebana.add(lm)}}
// a paper floor lamp (andon)
const andonG=group(1.1,F,.98,0,tea);
for(const sx of [-1,1])for(const sz of [-1,1])bx(.02,.66,.02,sx*.12,.33,sz*.12,M.woodDark,andonG,false);
const andonPaper=new THREE.MeshStandardMaterial({color:0xf1e7d0,roughness:.9,emissive:0xffbf70,emissiveIntensity:0,transparent:true,opacity:.92});
bx(.22,.36,.22,0,.42,0,andonPaper,andonG,false);
const andonLight=new THREE.PointLight(0xffbe78,0,4.2,1.5);andonLight.position.y=.42;andonG.add(andonLight);
const teaFill=new THREE.PointLight(0xfff0dc,.5,5,1.2);teaFill.position.set(0,2.1,.2);tea.add(teaFill);
// a glass wind bell (fūrin) under the eave, its paper strip catching the breeze
const furinG=group(1.3,2.5,2.3,0,tea);
{cyl(.002,.002,.08,0,-.04,0,M.rope,4,furinG,false);const gl=new THREE.Mesh(new THREE.SphereGeometry(.045,16,10,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0xcfe6ea,roughness:.08,transparent:true,opacity:.6,side:THREE.DoubleSide}));gl.position.y=-.1;furinG.add(gl)}
const furinStrip=group(0,-.12,0,0,furinG);cyl(.0015,.0015,.14,0,-.07,0,M.rope,4,furinStrip,false);bx(.035,.16,.002,0,-.22,0,MAT(0x3a5170,.9),furinStrip,false);
// the cat, asleep on the veranda
const cat=group(-1.05,.40,1.86,.4,tea);
const catM=MAT(0xd8cfc2,1),catDark=MAT(0x6d6156,1);
const catBody=ball(.12,0,.06,0,catM,cat,1.4,.65,1);
const catHead=group(.15,.07,.04,0,cat);ball(.07,0,0,0,catM,catHead,1,.9,1);
for(const z of [-.035,.035]){const e=new THREE.Mesh(new THREE.ConeGeometry(.022,.045,4),catDark);e.position.set(.01,.06,z);catHead.add(e)}
const catTail=new THREE.Mesh(new THREE.TorusGeometry(.12,.022,8,20,Math.PI*1.1),catDark);catTail.rotation.set(Math.PI/2,0,Math.PI*.6);catTail.position.set(-.04,.02,0);cat.add(catTail);
tea.updateMatrixWorld(true);
const CUP=L2W(CUP_L.x,CUP_L.y+.05,CUP_L.z),SEAT=L2W(ZABU.x,F+.82,ZABU.z),SEAT_LOOK=L2W(ZABU.x,F+.7,6),STAND=L2W(.15,F,.25),ENGAWA=L2W(0,.4,1.95);
const ZABU_P=L2W(ZABU.x,F+.1,ZABU.z),HEARTH=L2W(IRORI.x,F+.08,IRORI.z),RIN=L2W(.62,F+.2,-1.2),IKEBANA=L2W(1.15,F+.55,-1.22),ANDON=L2W(1.1,F+.45,.98);
const SHOJI_OUT=L2W(0,F+.9,1.62),SHOJI_IN=L2W(0,F+.9,1.28),FURIN=new THREE.Vector3(),CAT=new THREE.Vector3();
furinG.getWorldPosition(FURIN);FURIN.y-=.1;
const inRoom=P=>{const [lx,lz]=teaLocal(P.x,P.z);return Math.abs(lx)<1.44&&Math.abs(lz)<1.44&&P.y>F-.25&&P.y<F+2.7};
const ROOM_IN={x:1.34,z:1.34};
