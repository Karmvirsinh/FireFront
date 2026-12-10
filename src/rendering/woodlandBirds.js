import { DoubleSide, Group, Mesh, MeshBasicMaterial, Shape, ShapeGeometry } from 'three';
import { seedStream } from '../world/generation/seed.js';

const silhouettes = [
  { name:'forktail', color:0x35404c, night:0x9ba9bd,
    body:[[0,.58],[-.12,.21],[-.10,-.27],[-.19,-.58],[0,-.43],[.19,-.58],[.10,-.27],[.12,.21]],
    wing:[[0,.25],[.29,.30],[.91,.12],[.67,-.03],[.42,-.14],[0,-.13]] },
  { name:'broadwing', color:0x493c33, night:0xb9afaa,
    body:[[0,.65],[-.17,.38],[-.20,-.10],[-.13,-.34],[-.25,-.55],[-.14,-.66],[.14,-.66],[.25,-.55],[.13,-.34],[.20,-.10],[.17,.38]],
    wing:[[0,.34],[.46,.48],[.86,.44],[1.21,.25],[1.20,.11],[1.30,-.02],[1.13,-.08],[1.16,-.20],[.96,-.20],[.96,-.32],[.64,-.35],[0,-.22]] },
];

function profile(points, mirror=1) {
  const shape=new Shape();
  points.forEach(([x,z],i)=>i?shape.lineTo(x*mirror,z):shape.moveTo(x*mirror,z));
  shape.closePath();
  return new ShapeGeometry(shape).rotateX(Math.PI/2);
}

export function createWoodlandBirds(map,scene) {
  const seed=map.generation.seed;
  const flightRandom=seedStream(seed,'bird-flights-v65');
  const random=seedStream(seed,'bird-formation-v65');
  const group=new Group();
  group.name='woodland-birds';
  group.visible=false;
  scene.add(group);
  const models=silhouettes.map(model=>({...model,
    shapes:[profile(model.body),profile(model.wing),profile(model.wing,-1)],
    material:new MeshBasicMaterial({color:model.color,side:DoubleSide,toneMapped:false}),
  }));
  const flock=Array.from({length:9},(_,i)=>{
    const model=models[i%models.length];
    const body=new Group();
    body.name=model.name;
    const [core,left,right]=model.shapes.map(shape=>new Mesh(shape,model.material));
    body.add(core,left,right);
    group.add(body);
    body.scale.setScalar(.89+.21*random());
    body.rotation.y=(random()-.5)*.14;
    return {body,left,right,pace:5+3*random(),phase:6.28*random(),
      trail:(Math.floor(i/3)*2.7)+(random()-.5)*1.8,
      across:(i%3-1)*2.2+(random()-.5)*1.4,
      height:(random()-.5)*1.4};
  });
  const span=Math.hypot(map.width,map.height)*map.cellSize*.53+4;
  const height=(map.elevation?.cornerHeights?.reduce((max,value)=>Math.max(max,value),0) ?? 0)+4;
  let time=0,last=null,start=4,heading=flightRandom()*Math.PI*2,offset=0;
  function update(now,paused,night) {
    if(!paused&&last!==null)time+=Math.max(0,Math.min(.1,now-last));
    last=now;
    const progress=(time-start)*6/(2*span);
    if(progress>1){
      start=time+11+flightRandom()*10;
      heading+=1.1+flightRandom()*4.05;
      offset=(flightRandom()-.5)*span*.6;
      group.visible=false;
      return;
    }
    group.visible=!paused&&progress>=0;
    if(!group.visible)return;
    for(const model of models)model.material.color.setHex(night?model.night:model.color);
    const dx=Math.cos(heading),dz=Math.sin(heading);
    group.rotation.y=Math.atan2(dx,dz);
    const distance=(progress*2-1)*span;
    group.position.set(distance*dx-offset*dz,height,distance*dz+offset*dx);
    for(const bird of flock){
      const phase=time*bird.pace+bird.phase;
      const wing=.65*Math.sin(phase)+.12;
      bird.body.position.set(bird.across+.22*Math.sin(phase*.4),bird.height+.12*Math.sin(phase),-bird.trail);
      bird.left.rotation.z=wing;
      bird.right.rotation.z=-wing;
    }
  }
  return {update,dispose(){scene.remove(group);for(const model of models){
    model.shapes.forEach(shape=>shape.dispose());model.material.dispose();
  }}};
}
