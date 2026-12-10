import { seedStream } from '../world/generation/seed.js';
import { isObservedNow } from './observeHazards.js';
import { sampleTerrainHeight } from '../world/terrain.js';

export function characterFor(seed,id) {
  const random = seedStream(seed,'agent-character-v65',id);
  return { pace:.88+.24*random(), risk:random() };
}
const reactions = {
  waiting: ['Ready','Waiting with my group.'],
  moving: ['Focused','Keep moving toward safety.'],
  danger: ['Alarmed','The fire is getting closer.','Flames up ahead. I need some space.','That fire is too close.'],
  blocked: ['Concerned','I cannot get through here.','This way is blocked.','I need to find a way around.'],
  full: ['Concerned','They are full.','There is no room left here.','This shelter is at capacity.'],
  fullReroute: ['Determined','They are full. I will try the other shelter.','This one is full. I have a route to the other one.','No room here. I will head for the other shelter.'],
  trapped: ['Concerned','Where is a safe way through?','I cannot see a safe route yet.','I need a safe way out.'],
  rerouted: ['Determined','I will try another way to safety.'],
  cooling: ['Alert','I need to get away from this heat.'],
  witnessed: ['Distressed','I just saw someone die.','They went down right in front of me.','I saw them fall. They are not getting up.'],
  safe: ['Relieved','I made it to shelter.'],
  lost: ['Lost',''],
};
export function noteAgentEvent(agent,event,time) {
  if (!agent.character || agent.reaction?.event === event) return;
  const [expression,...lines] = reactions[event];
  const choices=lines.filter(line=>line!==agent.lastThoughtByEvent?.[event] && line!==agent.reaction?.thought);
  const count=agent.thoughtCount ?? 0;
  const roll=seedStream(agent.thoughtSeed ?? 0,'agent-thought:'+agent.id,count)();
  const thought=choices[Math.floor(roll*choices.length)] ?? lines[0];
  agent.thoughtCount=count+1;
  agent.lastThoughtByEvent ??= {};
  agent.lastThoughtByEvent[event]=thought;
  agent.reaction = {event,time,expression,thought};
}
export function canWitnessLoss(map,observer,lost,radius) {
  if (observer === lost || observer.campHidden || observer.state === 'lost' ||
      observer.originExit || lost.originExit || !isObservedNow(observer,map,lost.cell,radius)) return false;
  const sight = Math.hypot(lost.x-observer.x,lost.z-observer.z);
  const a = sampleTerrainHeight(map,observer.x,observer.z)+.43;
  const b = sampleTerrainHeight(map,lost.x,lost.z)+.30;
  for(let i=1,steps=Math.ceil(sight*3);i<steps;i++){
    const t=i/steps, x=observer.x+(lost.x-observer.x)*t, z=observer.z+(lost.z-observer.z)*t;
    if(map.cells[Math.floor(z)*map.width+Math.floor(x)]?.terrain==='building' ||
        sampleTerrainHeight(map,x,z)>a+(b-a)*t) return false;
  }
  return true;
}
