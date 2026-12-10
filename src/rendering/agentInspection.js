import { BufferAttribute, BufferGeometry, Line, LineBasicMaterial, Raycaster, Vector3 } from 'three';
import { sampleAgentHeight } from '../agents/originEgress.js';

export function createAgentInspection(canvas,map,agents,camera,pointerInput,occluders,scene) {
  const owner=canvas.ownerDocument;
  const panel=owner.querySelector('#agent-inspection');
  const select=panel.querySelector('select');
  const thought=panel.querySelector('output');
  const night=owner.querySelector('#night-mode-row');
  panel.hidden=false;
  night.hidden=false;
  for(const agent of agents.agents) select.add(new Option(`Agent ${agent.id+1}`,agent.id));
  const geometry=new BufferGeometry();
  const route=new Line(geometry,new LineBasicMaterial({color:0x9efaff,toneMapped:false}));
  route.name='selected-agent-route';
  route.frustumCulled=false;
  scene.add(route);
  const point=new Vector3(), eye=new Vector3(), ray=new Raycaster();
  let enabled=true, records=agents.agents, lastText='';
  function position(agent,target) {
    return target.set((agent.x-map.width/2)*map.cellSize,
      sampleAgentHeight(map,agent,agent.x,agent.z)+.30,(agent.z-map.height/2)*map.cellSize);
  }
  function pick(event) {
    if (!enabled || canvas.classList.contains('placing-ignition')) return;
    const rect=canvas.getBoundingClientRect(), coordinates={x:event.clientX-rect.left,y:event.clientY-rect.top};
    const picks=[];
    camera.updateMatrixWorld();
    for(const agent of agents.agents) {
      if(agent.campHidden||agent.state==='lost') continue;
      position(agent,point).project(camera);
      if(point.z < -1 || point.z > 1) continue;
      const distance=Math.hypot((point.x+1)*rect.width/2-coordinates.x,(1-point.y)*rect.height/2-coordinates.y);
      if(distance <= (event.pointerType==='touch'?18:11)) picks.push({agent,distance});
    }
    picks.sort((a,b)=>a.distance-b.distance);
    eye.setFromMatrixPosition(camera.matrixWorld);
    for(const {agent} of picks){
      position(agent,point).sub(eye);
      ray.far=Math.max(0,point.length()-.06);
      ray.set(eye,point.normalize());
      if(ray.intersectObjects(occluders,false).length)continue;
      select.value=agent.id;
      break;
    }
  }
  const unlisten=pointerInput.listen(pick);
  function update(){
    if(records!==agents.agents){records=agents.agents;select.value='';}
    const agent=select.value===''?null:agents.agents[Number(select.value)];
    const reaction=agent?.reaction;
    const text=reaction?`${reaction.expression}${reaction.thought?' · '+reaction.thought:''}`:'';
    if(text!==lastText){thought.textContent=text;lastText=text;}
    const points=agent?agents.remainingRoute(agent):[];
    route.visible=points.length>1;
    if(!route.visible)return;
    let attribute=geometry.getAttribute('position');
    if(!attribute || attribute.count<points.length) {
      if(attribute)geometry.dispose();
      attribute=new BufferAttribute(new Float32Array(3*2**Math.ceil(Math.log2(points.length))),3);
      geometry.setAttribute('position',attribute);
    }
    points.forEach(({x,z},i)=>attribute.setXYZ(i,(x-map.width/2)*map.cellSize,
      sampleAgentHeight(map,i===0?agent:{},x,z)+.09,(z-map.height/2)*map.cellSize));
    attribute.needsUpdate=true;
    geometry.setDrawRange(0,points.length);
  }
  return {update,setEnabled(value){enabled=value;},dispose(){
    unlisten();panel.hidden=true;night.hidden=true;select.options.length=1;select.value='';thought.textContent='';
    scene.remove(route);geometry.dispose();route.material.dispose();
  }};
}
