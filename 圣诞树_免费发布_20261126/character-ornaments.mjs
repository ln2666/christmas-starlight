import * as THREE from './assets/three.module.js';
import {sampleNebula} from './nebula.mjs?v=5';

export function createCharacterOrnaments({parent,random,radius,count=40,photoPositions=[]}){
  const group=new THREE.Group();group.name='Pig and Hello Kitty ornaments';parent.add(group);
  const sphere=new THREE.SphereGeometry(1,18,12),tube=new THREE.CylinderGeometry(1,1,1,6);
  const triangle=new THREE.Shape();triangle.moveTo(-.2,0);triangle.quadraticCurveTo(-.2,.15,0,.43);triangle.quadraticCurveTo(.2,.15,.2,0);triangle.closePath();
  const ear=new THREE.ExtrudeGeometry(triangle,{depth:.17,bevelEnabled:true,bevelSize:.045,bevelThickness:.045,bevelSegments:2,steps:1});ear.translate(0,0,-.085);
  const loop=new THREE.TorusGeometry(.075,.015,6,16);
  const material=(color,metalness=.08,roughness=.38)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
  const skin=material(0xf4a3b8),snout=material(0xf68eac),blush=material(0xf26a97),dark=material(0x3c202d),white=material(0xfff8ef),nose=material(0xffd26a,.35),bow=material(0xf1649d,.15),gold=material(0xf1c376,.75,.25);
  const object=new THREE.Object3D(),localObject=new THREE.Object3D(),matrix=new THREE.Matrix4();
  const items=Array.from({length:count},(_,i)=>{
    const t=.08+i/Math.max(1,count-1)*.77,r=radius(t)+.17,y=t*6.3-3;
    let a=i*2.399963+.35,home=new THREE.Vector3();
    for(let attempt=0;attempt<10;attempt++){home.set(Math.sin(a)*r,y,Math.cos(a)*r);if(photoPositions.every(p=>p.distanceTo(home)>.45))break;a+=.52;}
    return {kind:i%2,home,away:new THREE.Vector3(...sampleNebula(random)),angle:a,size:.26+random()*.075,phase:random()*Math.PI*2,matrix:new THREE.Matrix4()};
  });
  const parts=[];
  function part(kind,geometry,mat,position,scale=[1,1,1],rotation=[0,0,0]){
    const instances=items.filter(item=>item.kind===kind),mesh=new THREE.InstancedMesh(geometry,mat,instances.length);
    localObject.position.set(...position);localObject.scale.set(...scale);localObject.rotation.set(...rotation);localObject.updateMatrix();
    const transform=localObject.matrix.clone();mesh.frustumCulled=false;mesh.name=(kind===0?'Pig':'Hello Kitty')+' detail';group.add(mesh);parts.push({mesh,instances,transform});
  }
  // Pink pig: plump head, raised snout, two nostrils, tiny eye highlights and cheek blush.
  part(0,sphere,skin,[0,0,0],[.66,.59,.53]);
  for(const side of [-1,1]){
    part(0,ear,skin,[side*.43,.37,-.02],[.92,.85,.95],[0,0,-side*.32]);
    part(0,ear,blush,[side*.43,.4,.11],[.5,.52,.4],[0,0,-side*.32]);
    part(0,sphere,dark,[side*.245,.14,.483],[.05,.073,.035]);
    part(0,sphere,white,[side*.245-.014,.165,.512],[.016,.019,.008]);
    part(0,sphere,blush,[side*.41,-.09,.411],[.1,.055,.025]);
  }
  part(0,sphere,snout,[0,-.07,.49],[.29,.215,.155]);
  for(const side of [-1,1])part(0,sphere,dark,[side*.1,-.065,.634],[.036,.064,.018]);
  // Hello Kitty: white oval head, pointed ears, black eyes, golden nose and no mouth.
  part(1,sphere,white,[0,0,0],[.72,.55,.47]);
  for(const side of [-1,1]){
    part(1,ear,white,[side*.48,.32,-.015],[1,.9,1],[0,0,-side*.22]);
    part(1,sphere,dark,[side*.255,.035,.441],[.047,.074,.031]);
    part(1,sphere,blush,[side*.43,-.12,.378],[.075,.035,.014]);
    for(let row=-1;row<=1;row++){
      const start=new THREE.Vector3(side*.51,row*.105-.045,.383),end=new THREE.Vector3(side*.88,row*.165-.045,.39);
      const direction=end.clone().sub(start),center=start.clone().add(end).multiplyScalar(.5);
      localObject.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.clone().normalize());
      const rotation=new THREE.Euler().setFromQuaternion(localObject.quaternion);
      part(1,tube,dark,center.toArray(),[.013,direction.length(),.013],[rotation.x,rotation.y,rotation.z]);
    }
  }
  part(1,sphere,nose,[0,-.075,.47],[.083,.06,.043]);
  part(1,sphere,bow,[.385,.39,.31],[.21,.145,.11],[0,0,.25]);
  part(1,sphere,bow,[.69,.405,.24],[.19,.14,.1],[0,0,-.25]);
  part(1,sphere,bow,[.54,.405,.35],[.095,.1,.075]);
  // Small gold hanging loops make the characters read as ornaments.
  for(const kind of [0,1])part(kind,loop,gold,[0,.91,0]);
  function update(spread,time,cameraQuaternion,reduced=false){
    for(const item of items){
      object.position.copy(item.home).lerp(item.away,spread);object.position.y+=reduced?0:Math.sin(time*.8+item.phase)*.025;
      object.rotation.set(0,item.angle,0);object.quaternion.slerp(cameraQuaternion,spread*.94);object.rotateZ(reduced?0:Math.sin(time*.7+item.phase)*.065);
      object.scale.setScalar(item.size);object.updateMatrix();item.matrix.copy(object.matrix);
    }
    for(const {mesh,instances,transform} of parts){
      for(let i=0;i<instances.length;i++){matrix.multiplyMatrices(instances[i].matrix,transform);mesh.setMatrixAt(i,matrix);}
      mesh.instanceMatrix.needsUpdate=true;
    }
  }
  update(0,0,new THREE.Quaternion(),true);
  return {group,items,update};
}
