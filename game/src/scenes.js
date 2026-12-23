// Staged scenes for the dossier screenshots: ?shot=play|end puts the world into a chosen moment
// (some lanterns lit, the clock part-spent) so a screenshot shows the game at its best.

export function applyShot(name, { traveler, quests, terrain }) {
  const place = (markId, dx = 0, dy = 0) => {
    const m = terrain.markById.get(markId);
    traveler.state.x = m.x * 32 + 16 + dx;
    traveler.state.y = m.y * 32 + 16 + dy;
  };
  if (name === 'play') {
    for (const id of ['harbor', 'market', 'bridge']) quests.state.lit.add(id);
    quests.state.time = 205;
    quests.state.score = 300;
    place('bridge', 60, 40);
    traveler.state.mode = 0;
    traveler.state.shells = 4;
    quests.say('lantern lit (3/6)');
  } else if (name === 'end') {
    for (const id of ['harbor', 'market', 'bridge', 'lighthouse', 'ruins', 'orchard']) quests.state.lit.add(id);
    quests.state.time = 64;
    quests.state.score = 700;
    quests.state.status = 1;
    place('lighthouse', -40, 30);
    traveler.state.shells = 11;
  }
}
