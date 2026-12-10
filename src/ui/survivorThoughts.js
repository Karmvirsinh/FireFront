import alea from 'alea';

export const THOUGHTS = {
  general: [
    'I can finally catch my breath.',
    'I need a minute to sit.',
    'I hope the others find their way here.',
    'I wonder how far the next group is.',
    'I wish I had brought more water.',
    'I was scared. My hands are still shaking.',
    'I keep thinking about the way I came.',
    'I am glad I kept moving.',
    'I want to check on the people behind me.',
    'I wonder what we do next.',
    'I could use a quiet moment.',
    'I think my boots need a rest too.',
    'I can slow down now.',
    'I wish I knew who was still on the trail.',
    'I hope there is room for whoever comes next.',
    'I will keep the entrance clear.',
    'I can wait here for a while.',
    'I should take a few slow breaths.',
    'I will remember this place.',
    'I am still shaken. I need a moment.',
    'I could do with a sip of water.',
    'I hope the next person sees the safe sign.',
    'I want to know which way the others went.',
    'I need to stretch my legs later.',
    'I think I will stay close to camp.',
    'I am glad to have somewhere to stop.',
    'I will look for a place to rest.',
    'I feel relieved, and I am still worried.',
    'I am scared to think how close that felt.',
    'I hope the people still moving are doing all right.',
    'I might sit down once there is space.',
    'I will wait for more news here.',
    'I could not tell how long I had been walking.',
    'I wonder how long we will stay.',
    'I can take my eyes off the trail for a moment.',
    'I should leave the path open for the next arrivals.',
    'I would like something warm to drink.',
    'I wonder if I can help when someone else arrives.',
    'I feel steadier now.',
    'I am going to take this one minute at a time.',
    'I was afraid I would lose my nerve.',
    'I want to loosen my laces when I sit.',
    'I hope the next stretch is easier for the others.',
    'I did not expect to be this tired.',
    'I am glad I made it. I hope the others do too.',
    'I will stay where people can find me.',
  ],
  bridge: [
    'I am glad I made it across the bridge.',
    'I kept my eyes on the planks as I crossed.',
    'I was relieved to step off the deck.',
    'I can still picture the bridge behind me.',
    'I am glad the crossing held while I was on it.',
    'I was ready to be back on solid ground.',
    'I took the crossing one step at a time.',
  ],
  shelter: [
    'I am glad there is a table under cover.',
    'I could stay by this table for a while.',
    'I hope there is space under the roof for more people.',
    'I can rest here by the shelter.',
    'I am glad I found a spot at the table.',
    'I will make room here if someone needs it.',
    'I think I will stay close to the shelter.',
  ],
};

export function createSurvivorThoughts(map) {
  const bridges = new Map();
  for (const bridge of map.water?.bridges ?? []) {
    for (const cell of bridge.cells) bridges.set(cell, bridge);
  }
  const records = new Map();

  function observe(agents) {
    for (const [id, record] of records) if (agents[id] !== record.agent) records.delete(id);
    for (const agent of agents) {
      let record = records.get(agent.id);
      if (!record) {
        record = { agent, cell: agent.cell, random: alea(`thought:${map.generation?.seed ?? 0}:${agent.id}`),
          crossed: false, entry: null, last: null, used: new Set() };
        records.set(agent.id, record);
      }
      if (record.cell === agent.cell || record.crossed) continue;
      const before = bridges.get(record.cell);
      const now = bridges.get(agent.cell);
      if (before !== now) {
        if (before && record.entry?.bridge === before
          && before.banks.includes(agent.cell) && record.entry.bank !== agent.cell) record.crossed = true;
        record.entry = now?.banks.includes(record.cell) ? { bridge: now, bank: record.cell } : null;
      }
      record.cell = agent.cell;
    }
  }

  function read(agent, nearbyLines = []) {
    const record = records.get(agent.id);
    if (record?.agent !== agent || agent.state !== 'evacuated' || agent.campHidden) return null;
    const eventLines = [
      ...(record.crossed ? THOUGHTS.bridge : []),
      ...(agent.campDestination === 'table' && !agent.campWalking ? THOUGHTS.shelter : []),
    ];
    const available = [...THOUGHTS.general, ...eventLines];
    const eligible = new Set(available.filter(line => !nearbyLines.includes(line) && line !== record.last));
    if ([...eligible].every(line => record.used.has(line))) record.used.clear();
    const unused = lines => lines.filter(line => !record.used.has(line) && eligible.has(line));
    const contextual = unused(eventLines);
    const options = contextual.length && record.random() < .45 ? contextual : unused(available);
    const line = options[Math.floor(record.random() * options.length)];
    record.used.add(line);
    record.last = line;
    return line;
  }

  return { observe, read };
}
