import {createGeneratedMapV15} from '../src/world/generation/createGeneratedMap.js';
import {addSeededRiver} from '../src/world/generation/addSeededRiver.js';
import {seedStream} from '../src/world/generation/seed.js';

const counts = {attempted:0, accepted:0, intendedPond:0, intendedDry:0, fallbackPond:0, fallbackDry:0, failed:0};
const rejects = {}, fallbackRejects = {}, rows = [];
const start = Number(process.argv[2] ?? 0), count = Number(process.argv[3] ?? 24);
for (let seed=start; seed<start+count; seed++) {
  const profile = seedStream(seed,'river-profile-v1')();
  let map;
  const reasons = {};
  try {
    const base = createGeneratedMapV15(seed);
    if (profile<.7) counts.attempted++;
    map = addSeededRiver(base, {legacy:process.argv.includes('--legacy'),onRejection:reason=>{
      reasons[reason]=(reasons[reason]??0)+1;
      rejects[reason]=(rejects[reason]??0)+1;
    }});
  } catch(error) {
    counts.failed++;
    rows.push({seed,error:error.message,cause:error.cause?.message});
    continue;
  }
  const kind = map.water?.river ? 'river' : map.water?.basin ? 'pond' : 'dry';
  const bucket = kind==='river' ? 'accepted' : profile<.7
    ? (kind==='pond' ? 'fallbackPond' : 'fallbackDry') : (profile>=.9 ? 'intendedDry' : 'intendedPond');
  counts[bucket]++;
  if (bucket.startsWith('fallback')) for (const [reason,n] of Object.entries(reasons)) {
    fallbackRejects[reason]=(fallbackRejects[reason]??0)+n;
  }
  rows.push({seed,kind,bucket,reasons});
}
console.log(JSON.stringify({start,count,counts,rejects,fallbackRejects,rows}, null, 2));
