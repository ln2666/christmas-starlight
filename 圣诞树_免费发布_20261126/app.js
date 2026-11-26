import * as THREE from './assets/three.module.js';
import {createCharacterOrnaments} from './character-ornaments.mjs?v=7';
import {sampleNebula} from './nebula.mjs?v=5';
import {createHandControl} from './hand-control.js?v=6';
const $=id=>document.getElementById(id), reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(40,innerWidth/innerHeight,.1,100);
let renderer;try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});}catch(e){$('loading').textContent='请使用支持 WebGL 的浏览器打开';throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.setSize(innerWidth,innerHeight);renderer.setClearColor(0x0b080a,0);renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;$('stage').append(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xffe5cf,0x54291d,2.7));
const key=new THREE.DirectionalLight(0xffe3a9,4.5);key.position.set(4,7,5);scene.add(key);
const pinkLight=new THREE.PointLight(0xffa2b0,38,20);pinkLight.position.set(-4,2,4);scene.add(pinkLight);
const backLight=new THREE.PointLight(0xffcb78,55,18);backLight.position.set(2,3,-4);scene.add(backLight);
const root=new THREE.Group();scene.add(root);root.position.y=-.35;
let seed=1704;function rand(){seed=seed*16807%2147483647;return (seed-1)/2147483646;}
const gold=new THREE.Color(0xffd28a), pink=new THREE.Color(0xff9eb4);
function radius(t){return Math.pow(1-t,.88)*2.38*(.88+.12*Math.pow(Math.cos(t*Math.PI*9),2));}
function glowTexture(star=false){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'white');g.addColorStop(.08,'rgba(255,255,255,.95)');g.addColorStop(.2,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);if(star){x.fillStyle='#ffffff';x.beginPath();x.moveTo(64,5);x.quadraticCurveTo(67,60,123,64);x.quadraticCurveTo(67,68,64,123);x.quadraticCurveTo(60,68,5,64);x.quadraticCurveTo(60,60,64,5);x.fill();}return new THREE.CanvasTexture(c);}
const glow=glowTexture(),sparkTexture=glowTexture(true), mobile=innerWidth<650;
const count=mobile?21000:35000, home=new Float32Array(count*3),away=new Float32Array(count*3),pos=new Float32Array(count*3),cols=new Float32Array(count*3),sizes=new Float32Array(count),phases=new Float32Array(count);
for(let i=0;i<count;i++){const t=Math.pow(rand(),1.35),a=rand()*Math.PI*2,branch=.8+.2*Math.cos(a*11+t*70),r=radius(t)*(.2+.8*Math.sqrt(rand()))*branch;home.set([Math.cos(a)*r,t*6.3-3,Math.sin(a)*r],i*3);away.set(sampleNebula(rand),i*3);const c=(i%5===0?gold:pink).clone().multiplyScalar(.65+rand()*.5);cols.set([c.r,c.g,c.b],i*3);sizes[i]=i%13===0?.075:.018+rand()*.025;phases[i]=rand()*6.28;}
pos.set(home);const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pos,3));pg.setAttribute('color',new THREE.BufferAttribute(cols,3));pg.setAttribute('size',new THREE.BufferAttribute(sizes,1));pg.setAttribute('phase',new THREE.BufferAttribute(phases,1));
const pm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexColors:true,blending:THREE.AdditiveBlending,uniforms:{time:{value:0},pixelRatio:{value:renderer.getPixelRatio()},tex:{value:glow}},vertexShader:`
attribute float size;attribute float phase;uniform float time;uniform float pixelRatio;varying vec3 vColor;varying float vAlpha;
void main(){vColor=color;vAlpha=.6+.4*sin(time*1.6+phase);vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(size*700.*pixelRatio/-mv.z,1.,24.);}`,fragmentShader:`
uniform sampler2D tex;varying vec3 vColor;varying float vAlpha;void main(){float a=texture2D(tex,gl_PointCoord).a;if(a<.01)discard;gl_FragColor=vec4(vColor,a*(.65+.35*vAlpha));}`});
const points=new THREE.Points(pg,pm);root.add(points);
// Thousands of separate pink and gold faceted ornaments make a rich, solid silhouette.
const ballGroup=new THREE.Group();root.add(ballGroup);const matrix=new THREE.Object3D();
const ballGeo=new THREE.IcosahedronGeometry(1,1);
for(let type=0;type<3;type++){const number=type===2?360:820,mat=new THREE.MeshStandardMaterial({color:[0xf4b758,0xf48eab,0xffd6bc][type],metalness:type===1?.42:.82,roughness:type===1?.32:.21,emissive:[0x7a4113,0x652333,0x77411e][type],emissiveIntensity:.23});const mesh=new THREE.InstancedMesh(ballGeo,mat,number);for(let i=0;i<number;i++){const t=Math.pow(rand(),1.35),a=rand()*Math.PI*2,r=radius(t)*(.74+.29*rand());matrix.position.set(Math.cos(a)*r,t*6.3-3,Math.sin(a)*r);matrix.rotation.set(rand()*3,rand()*3,rand()*3);matrix.scale.setScalar((i%19===0?.09:.025)+rand()*(i%19===0?.035:.025));matrix.updateMatrix();mesh.setMatrixAt(i,matrix.matrix);}const original=new Float32Array(number*3),destination=new Float32Array(number*3),temp=new THREE.Matrix4();for(let j=0;j<number;j++){mesh.getMatrixAt(j,temp);original.set([temp.elements[12],temp.elements[13],temp.elements[14]],j*3);destination.set(sampleNebula(rand),j*3);}mesh.userData.original=original;mesh.userData.destination=destination;mesh.frustumCulled=false;ballGroup.add(mesh);}
// Several fine golden garlands, pearl chains and a flowing pink ribbon.
const garlands=new THREE.Group();root.add(garlands);
for(let k=0;k<3;k++){const path=[];for(let i=0;i<=600;i++){const t=i/600,a=t*Math.PI*11+k*2.094,r=radius(t)+.07;path.push(new THREE.Vector3(Math.cos(a)*r,t*6.3-3,Math.sin(a)*r));}
const curve=new THREE.CatmullRomCurve3(path);
garlands.add(new THREE.Mesh(new THREE.TubeGeometry(curve,600,k===0?.026:.01,5,false),new THREE.MeshStandardMaterial({color:k===0?0xf5a9b9:0xf7c572,metalness:.75,roughness:.25,emissive:k===0?0x8b3c4b:0x8e611f,emissiveIntensity:.65})));
const pearl=new THREE.InstancedMesh(new THREE.SphereGeometry(.022,6,5),new THREE.MeshBasicMaterial({color:0xffe1a2}),150);
for(let i=0;i<150;i++){matrix.position.copy(curve.getPoint(i/149));matrix.scale.setScalar(i%4===0?1.7:1);matrix.rotation.set(0,0,0);matrix.updateMatrix();pearl.setMatrixAt(i,matrix.matrix);}garlands.add(pearl);}
function starShape(r){const s=new THREE.Shape();for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,rr=i%2?r*.43:r;i?s.lineTo(Math.cos(a)*rr,Math.sin(a)*rr):s.moveTo(Math.cos(a)*rr,Math.sin(a)*rr);}s.closePath();return s;}
const star=new THREE.Mesh(new THREE.ExtrudeGeometry(starShape(.38),{depth:.085,bevelEnabled:true,bevelSize:.025,bevelThickness:.02,bevelSegments:2,steps:1}),new THREE.MeshStandardMaterial({color:0xffd78a,metalness:.8,roughness:.16,emissive:0xffb951,emissiveIntensity:1.2}));star.position.y=3.7;root.add(star);
const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:sparkTexture,color:0xffc875,transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false}));halo.position.y=3.72;halo.scale.setScalar(1.1);root.add(halo);
const miniStars=new THREE.Group();root.add(miniStars);
for(let i=0;i<26;i++){const t=.12+rand()*.73,a=i*2.4,r=radius(t)+.1,s=new THREE.Mesh(new THREE.ExtrudeGeometry(starShape(.055+rand()*.055),{depth:.025,bevelEnabled:false}),new THREE.MeshStandardMaterial({color:i%2?0xffce7b:0xffbed0,metalness:.65,roughness:.25,emissive:0x9d6326,emissiveIntensity:.5}));s.position.set(Math.cos(a)*r,t*6.3-3,Math.sin(a)*r);s.rotation.y=a;miniStars.add(s);}
const sparkles=new THREE.Group();root.add(sparkles);
for(let i=0;i<95;i++){const t=rand(),a=rand()*6.28,r=radius(t)+rand()*.3;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:sparkTexture,color:i%3===0?0xffacc1:0xffdc94,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.85}));s.position.set(Math.cos(a)*r,t*6.3-3,Math.sin(a)*r);s.scale.setScalar(.09+rand()*.15);sparkles.add(s);}
// A champagne plinth, luminous dust, and wrapped presents ground the tree.
const floor=new THREE.Group();floor.position.y=-3.14;scene.add(floor);
const pedestal=new THREE.Mesh(new THREE.CylinderGeometry(2.65,2.72,.16,96),new THREE.MeshStandardMaterial({color:0x5d342a,metalness:.65,roughness:.3}));floor.add(pedestal);
for(let k=0;k<2;k++){const ring=new THREE.Mesh(new THREE.TorusGeometry(2.69,.012,6,180),new THREE.MeshBasicMaterial({color:0xecc17d}));ring.rotation.x=Math.PI/2;ring.position.y=k===0?.075:-.075;floor.add(ring);}
const presents=new THREE.Group();floor.add(presents);
function gift(x,z,size,col){const g=new THREE.Group();g.position.set(x,.12+size*.5,z);const box=new THREE.Mesh(new THREE.BoxGeometry(size,size*.85,size*.85),new THREE.MeshStandardMaterial({color:col,metalness:.3,roughness:.35}));g.add(box);const ribbonMat=new THREE.MeshStandardMaterial({color:0xf1c273,metalness:.7,roughness:.23});g.add(new THREE.Mesh(new THREE.BoxGeometry(size*1.015,size*.87,.09),ribbonMat));g.add(new THREE.Mesh(new THREE.BoxGeometry(.09,size*.87,size*.87),ribbonMat));for(let k=0;k<2;k++){const bow=new THREE.Mesh(new THREE.TorusGeometry(size*.13,.025,5,24),ribbonMat);bow.position.set(k?size*.11:-size*.11,size*.48,0);bow.scale.set(1.35,.65,1);bow.rotation.z=k?-.3:.3;g.add(bow);}g.rotation.y=rand()*.8;presents.add(g);}
gift(-1.6,1.0,.55,0xe593a9);gift(-2,0,.4,0xd9a966);gift(1.6,1.1,.65,0xf4b6c5);gift(2,.2,.38,0xe1bb79);gift(.85,1.9,.35,0xcf758f);
const dustGeo=new THREE.BufferGeometry(),dust=new Float32Array(1600*3);for(let i=0;i<1600;i++){const a=rand()*6.28,r=1.4+rand()*2.7;dust.set([Math.cos(a)*r,-3.1+rand()*.14,Math.sin(a)*r],i*3);}dustGeo.setAttribute('position',new THREE.BufferAttribute(dust,3));scene.add(new THREE.Points(dustGeo,new THREE.PointsMaterial({color:0xffcf85,map:glow,size:.05,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})));
const sn=750,sp=new Float32Array(sn*3);for(let i=0;i<sn;i++)sp.set([(rand()-.5)*22,(rand()-.5)*17,(rand()-.5)*15],i*3);const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));scene.add(new THREE.Points(sg,new THREE.PointsMaterial({size:.035,map:glow,color:0xffe8c7,transparent:true,opacity:.6,depthWrite:false,blending:THREE.AdditiveBlending})));
const photoGroup=new THREE.Group();root.add(photoGroup);
const photos=(window.TREE_PHOTOS||[]).slice(0,24),photoMeshes=[],photoHolders=[];let loaded=0;
photos.forEach((item,i)=>{const holder=new THREE.Group(),t=.12+(i/Math.max(1,photos.length-1))*.69,a=i*2.39996+.5,r=radius(t)+.18;
holder.userData.home=new THREE.Vector3(Math.sin(a)*r,t*6.3-2.9,Math.cos(a)*r);holder.position.copy(holder.userData.home);
const w=.42,h=.51,goldMat=new THREE.MeshStandardMaterial({color:0xf1c374,metalness:.78,roughness:.2});
for(const [bw,bh,x,y] of [[w+.08,.025,0,h/2+.025],[w+.08,.025,0,-h/2-.025],[.025,h+.05,-w/2-.025,0],[.025,h+.05,w/2+.025,0]]){const bar=new THREE.Mesh(new THREE.BoxGeometry(bw,bh,.035),goldMat);bar.position.set(x,y,0);holder.add(bar);}
const back=new THREE.Mesh(new THREE.PlaneGeometry(w+.025,h+.025),new THREE.MeshBasicMaterial({color:0xf8e3c8}));back.position.z=-.005;holder.add(back);
const texture=new THREE.TextureLoader().load(item.thumb||item.url,tex=>{const ratio=tex.image.width/tex.image.height,frame=w/h;tex.center.set(.5,.5);tex.repeat.set(ratio>frame?frame/ratio:1,ratio>frame?1:ratio/frame);loaded++;$('photoNote').textContent='已挂上 '+loaded+' / '+photos.length+' 张回忆 · 每一张，都关于你';},undefined,()=>{console.warn('照片加载失败',i);});texture.colorSpace=THREE.SRGBColorSpace;
const image=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:texture}));image.position.z=.025;image.userData.index=i;holder.add(image);
const chain=new THREE.Mesh(new THREE.CylinderGeometry(.005,.005,.18,5),goldMat);chain.position.y=h/2+.11;holder.add(chain);
const charm=new THREE.Mesh(new THREE.SphereGeometry(.027,8,6),goldMat);charm.position.y=h/2+.21;holder.add(charm);
holder.userData.frameMaterial=goldMat;photoGroup.add(holder);photoMeshes.push(image);photoHolders.push(holder);});
if(!photos.length)$('photoNote').textContent='还没有照片';
const characterOrnaments=createCharacterOrnaments({parent:root,random:rand,radius,count:mobile?28:40,photoPositions:photoHolders.map(h=>h.userData.home)});
let auto=!reduced,scatter=false,spread=0,yaw=0,tilt=-.035,targetDistance=fitDistance(),distance=targetDistance;
function fitDistance(){return Math.max(15.7,3.15/(Math.tan(20*Math.PI/180)*camera.aspect));}
const ray=new THREE.Raycaster(),pointer=new THREE.Vector2(),touches=new Map();let down=null,moved=false,pinch=0,current=0;
let hoveredPhoto=-1;
function openPhoto(index,x=innerWidth/2,y=innerHeight/2){if(!photos.length)return;current=(index+photos.length)%photos.length;const item=photos[current];$('largePhoto').onerror=()=>{$('largePhoto').onerror=null;$('largePhoto').src=item.thumb;};$('largePhoto').src=item.url;$('largePhoto').alt='我们的第 '+(current+1)+' 张回忆';$('viewer').style.setProperty('--from-x',(x-innerWidth/2)+'px');$('viewer').style.setProperty('--from-y',(y-innerHeight/2)+'px');if(!$('viewer').open)$('viewer').showModal();}
function pick(e){pointer.set(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1);ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects(photoMeshes)[0];if(hit)openPhoto(hit.object.userData.index,e.clientX,e.clientY);}
const canvas=renderer.domElement;canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touches.size===1){down={x:e.clientX,y:e.clientY};moved=false;}else{const a=[...touches.values()];pinch=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);moved=true;}});
canvas.addEventListener('pointermove',e=>{if(!touches.has(e.pointerId)){pointer.set(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1);ray.setFromCamera(pointer,camera);canvas.style.cursor=ray.intersectObjects(photoMeshes).length?'pointer':'grab';return;}const prev=touches.get(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touches.size>=2){const a=[...touches.values()],d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(pinch&&d>5)targetDistance=THREE.MathUtils.clamp(targetDistance*pinch/d,7,38);pinch=d;moved=true;}else{yaw-=(e.clientX-prev.x)*.007;tilt-=(e.clientY-prev.y)*.006;if(down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>5)moved=true;}});
canvas.addEventListener('pointerup',e=>{const single=touches.size===1;touches.delete(e.pointerId);if(single&&!moved)pick(e);pinch=0;down=null;});canvas.addEventListener('pointercancel',e=>{touches.delete(e.pointerId);moved=true;down=null;pinch=0;});
canvas.addEventListener('wheel',e=>{e.preventDefault();targetDistance=THREE.MathUtils.clamp(targetDistance+e.deltaY*.012,7,38);},{passive:false});
$('rotate').textContent=auto?'暂停旋转':'开始旋转';$('rotate').setAttribute('aria-pressed',String(auto));$('rotate').onclick=()=>{auto=!auto;$('rotate').textContent=auto?'暂停旋转':'开始旋转';$('rotate').setAttribute('aria-pressed',String(auto));};
function setScatter(value){scatter=value;$('scatter').textContent=scatter?'聚成圣诞树':'星光散开';$('scatter').setAttribute('aria-pressed',String(scatter));}
$('scatter').onclick=()=>setScatter(!scatter);
$('reset').onclick=()=>{yaw=0;tilt=-.035;targetDistance=fitDistance();};
$('album').onclick=()=>openPhoto(0);$('closePhoto').onclick=()=>$('viewer').close();
$('viewer').onclick=e=>{if(e.target===$('viewer'))$('viewer').close();};$('viewer').addEventListener('keydown',e=>{if(e.key==='ArrowRight')openPhoto(current+1);if(e.key==='ArrowLeft')openPhoto(current-1);});
$('fullscreen').onclick=async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen();}catch{$('toast').textContent='当前浏览器不支持全屏';$('toast').style.display='block';setTimeout(()=>$('toast').style.display='none',3000);}};
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);targetDistance=fitDistance();});
const photoPoint=new THREE.Vector3();let autoBeforeHand=null;
function findPhoto(point,maxDistance=100){let nearest=-1,best=maxDistance*maxDistance;photoHolders.forEach((h,i)=>{h.getWorldPosition(photoPoint).project(camera);if(photoPoint.z< -1||photoPoint.z>1)return;const x=(photoPoint.x+1)*innerWidth/2,y=(1-photoPoint.y)*innerHeight/2,d=(x-point.x)**2+(y-point.y)**2;if(d<best){best=d;nearest=i;}});return nearest;}
const handControl=createHandControl({scatter:setScatter,aim(point){hoveredPhoto=point?findPhoto(point):-1;return hoveredPhoto>=0;},select(point){if(!scatter)return;const i=hoveredPhoto>=0?hoveredPhoto:findPhoto(point,Infinity);if(i>=0)openPhoto(i,point.x,point.y);},photoOpen:()=>$('viewer').open,isScattered:()=>scatter&&spread>.55,orbit(delta){yaw-=delta.x*4.6;tilt-=delta.y*3.6;},close:()=>$('viewer').close(),active(enabled){if(enabled){autoBeforeHand=auto;auto=false;}else if(autoBeforeHand!==null){auto=autoBeforeHand;autoBeforeHand=null;}$('rotate').textContent=auto?'暂停旋转':'开始旋转';$('rotate').setAttribute('aria-pressed',String(auto));}});
const instanceTransform=new THREE.Matrix4();const clock=new THREE.Clock();let elapsed=0,lastSpread=-1;
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);elapsed+=dt;const time=elapsed;
if(auto&&!touches.size&&!$('viewer').open)yaw+=dt*.085;root.rotation.set(0,0,0);distance+=(targetDistance-distance)*Math.min(1,dt*6);camera.quaternion.setFromEuler(new THREE.Euler(tilt,yaw,0,'YXZ'));camera.position.set(0,0,distance).applyQuaternion(camera.quaternion).add(new THREE.Vector3(0,.15,0));
spread+=((scatter?1:0)-spread)*Math.min(1,dt*2.6);
if(Math.abs(spread-lastSpread)>.0001){for(let i=0;i<pos.length;i++)pos[i]=home[i]+(away[i]-home[i])*spread;pg.attributes.position.needsUpdate=true;for(const mesh of ballGroup.children){const a=mesh.userData.original,b=mesh.userData.destination;for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,instanceTransform);for(let axis=0;axis<3;axis++)instanceTransform.elements[12+axis]=a[i*3+axis]+(b[i*3+axis]-a[i*3+axis])*spread;mesh.setMatrixAt(i,instanceTransform);}mesh.instanceMatrix.needsUpdate=true;}lastSpread=spread;}
pm.uniforms.time.value=reduced?0:time;garlands.scale.setScalar(1-spread*.85);garlands.visible=spread<.98;miniStars.visible=spread<.55;sparkles.visible=spread<.55;
star.rotation.y=Math.sin(time*.45)*.4;halo.material.opacity=.4+Math.sin(time*2)*.1;sparkles.children.forEach((s,i)=>s.material.opacity=.25+Math.pow((Math.sin(time*1.9+i*7)+1)/2,4)*.75);
root.updateMatrixWorld(true);const inverse=root.quaternion.clone().invert();
photoHolders.forEach((h,i)=>{const a=i/photos.length*Math.PI*2;h.position.copy(h.userData.home).lerp(new THREE.Vector3(Math.sin(a)*4.9,Math.sin(a*2)*2,Math.cos(a)*4.9),spread);h.position.y+=reduced?0:Math.sin(time*.8+i)*.035;h.quaternion.copy(inverse).multiply(camera.quaternion);h.rotateZ(reduced?0:Math.sin(time*.7+i)*.035);h.userData.frameMaterial.emissive.setHex(i===hoveredPhoto?0xb56f2f:0x000000);const world=h.getWorldPosition(new THREE.Vector3());h.scale.setScalar(THREE.MathUtils.mapLinear(THREE.MathUtils.clamp(world.z,-2.5,2.5),-2.5,2.5,.73,1));});
if(!reduced){for(let i=0;i<sn;i++){sp[i*3+1]-=dt*(.12+i%5*.04);if(sp[i*3+1]<-7)sp[i*3+1]=9;}sg.attributes.position.needsUpdate=true;}
characterOrnaments.update(spread,time,camera.quaternion,reduced);
renderer.render(scene,camera);}
$('loading').remove();animate();window.treeReady=true;
