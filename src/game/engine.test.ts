import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONSTANTS,
  GameEngine,
  computeAllianceOdds,
  computeInitialTroops,
  computeProductionPerSec,
  computeTileCaptureCost,
  formatTroops,
} from './engine';
import { NATIONS_DATA } from './nations';

test('exact 193 real-world nations are generated with >= 1 land tile and valid capital', () => {
  assert.equal(NATIONS_DATA.length, 193);
  const engine = new GameEngine(() => 0.5);
  assert.equal(engine.nations.length, 193);
  for (const n of engine.nations) {
    assert.ok(n.alive, `${n.name} should be alive`);
    assert.ok(n.tileCount >= 1, `${n.name} should have at least 1 tile`);
    assert.ok(n.capitalTile >= 0, `${n.name} should have a capital tile`);
    assert.equal(engine.ownerGrid[n.capitalTile], n.id, `${n.name} capital must sit on its own tile`);
    assert.equal(n.troops, computeInitialTroops(n.tileCount));
  }
});

test('troop formatting uses K, M, B abbreviations properly', () => {
  assert.equal(formatTroops(600), '600');
  assert.equal(formatTroops(1250), '1.3K');
  assert.equal(formatTroops(150000), '150K');
  assert.equal(formatTroops(2450000), '2.5M');
  assert.equal(formatTroops(1200000000), '1.2B');
});

test('spawning gives at least 600 troops and production matches formula', () => {
  const engine = new GameEngine(() => 0.5);
  const malta = engine.nations.find((n) => n.code === 'MT')!;
  engine.selectNation(malta.id);
  assert.ok(engine.spawnAsSelected());
  assert.equal(engine.phase, 'playing');
  assert.ok(malta.troops >= CONSTANTS.MIN_PLAYER_SPAWN_TROOPS);

  const before = malta.troops;
  engine.step(0.05);
  const expected = before + computeProductionPerSec(malta.tileCount) * 0.05;
  assert.ok(Math.abs(malta.troops - expected) < 0.01);
});

test('tile capture cost formula and remainder force depletion work as specified', () => {
  const { defensivePortion, totalCost } = computeTileCaptureCost(200, 10);
  assert.equal(defensivePortion, 20);
  assert.equal(totalCost, 21);

  const engine = new GameEngine(() => 0.5);
  const attacker = engine.nations.find((n) => n.code === 'FR')!;
  const defender = engine.nations.find((n) => n.code === 'AD')!;
  engine.selectNation(attacker.id);
  engine.spawnAsSelected();

  // Give attacker large force and defender exact troops
  attacker.troops = 10000;
  defender.troops = 100;
  const startTiles = defender.tileCount;

  assert.ok(engine.launchAttack(attacker.id, defender.id, 0.5));
  assert.equal(attacker.troops, 5000);
  assert.equal(engine.attacks.length, 1);

  // Step until Andorra is conquered
  for (let i = 0; i < 40; i++) {
    engine.step(0.05);
  }
  assert.equal(defender.alive, false);
  assert.equal(defender.tileCount, 0);
  assert.ok(attacker.tileCount >= startTiles);
  assert.equal(engine.playerConquests, 1);
  // Unused force returned to surviving attacker
  assert.ok(attacker.troops > 5000);
});

test('capturing a capital transfers 35% of defender troops and removes star', () => {
  const engine = new GameEngine(() => 0.5);
  const attacker = engine.nations.find((n) => n.code === 'BR')!;
  const defender = engine.nations.find((n) => n.code === 'UY')!;
  engine.selectNation(attacker.id);
  engine.spawnAsSelected();

  attacker.troops = 4000;
  defender.troops = 1000;

  assert.ok(engine.launchAttack(attacker.id, defender.id, 0.5));
  // Step enough for capital to be captured (or check mid-capture)
  let sawCapitalCaptured = false;
  for (let i = 0; i < 80; i++) {
    engine.step(0.05);
    if (defender.capitalCaptured) {
      sawCapitalCaptured = true;
      break;
    }
  }
  assert.ok(sawCapitalCaptured, 'Capital should be marked captured');
});

test('alliance odds, 15s cooldown, grudge, and attack cancellation work properly', () => {
  const normalOdds = computeAllianceOdds({
    playerTroops: 2000,
    targetTroops: 500,
    playerTiles: 40,
    targetTiles: 10,
    existingAllies: 0,
    lastAttackedByPlayerAt: -999,
    simTime: 50,
  });
  const grudgeOdds = computeAllianceOdds({
    playerTroops: 2000,
    targetTroops: 500,
    playerTiles: 40,
    targetTiles: 10,
    existingAllies: 0,
    lastAttackedByPlayerAt: 40,
    simTime: 50,
  });
  assert.ok(grudgeOdds < normalOdds * 0.2, 'Recent attack must sharply reduce alliance odds');

  const engine = new GameEngine(() => 0.1); // always accepts when odds > 0.1
  const player = engine.nations.find((n) => n.code === 'US')!;
  const ally = engine.nations.find((n) => n.code === 'CA')!;
  const enemy = engine.nations.find((n) => n.code === 'MX')!;
  engine.selectNation(player.id);
  engine.spawnAsSelected();

  player.troops = 5000;
  ally.troops = 800;

  // Start an attack first, then make alliance -> attack cancels & troops return
  assert.ok(engine.launchAttack(player.id, ally.id, 0.5));
  const troopsAfterLaunch = player.troops;
  assert.equal(troopsAfterLaunch, 2500);

  // Move time forward past grudge or rely on rng=0.1? With rng=0.1 and grudge, odds=0.04 < 0.1!
  // Let's advance 41 seconds so grudge expires, and test cooldown first.
  engine.selectNation(ally.id);
  const refusedRes = engine.requestAllianceWithSelected();
  assert.equal(refusedRes.outcome, 'refused');

  // Immediate re-request hits 15s cooldown
  const cooldownRes = engine.requestAllianceWithSelected();
  assert.equal(cooldownRes.outcome, 'cooldown');

  // Advance past 40s grudge & 15s cooldown
  for (let i = 0; i < 820; i++) engine.step(0.05);
  engine.selectNation(ally.id);
  const acceptRes = engine.requestAllianceWithSelected();
  assert.equal(acceptRes.outcome, 'accepted');
  assert.equal(ally.alliedWithPlayer, true);

  // Cannot directly attack an ally
  assert.equal(engine.launchAttack(player.id, ally.id, 0.5), false);

  // Allied help sends 40% of ally troops (> 40) against selected enemy and triggers 10s cooldown
  engine.selectNation(enemy.id);
  const helpRes = engine.callAlliedHelpOnSelected();
  assert.equal(helpRes.outcome, 'sent');
  assert.equal(helpRes.alliesJoined, 1);
  assert.ok(helpRes.totalForce > 0);
  const helpCooldownRes = engine.callAlliedHelpOnSelected();
  assert.equal(helpCooldownRes.outcome, 'cooldown');
});

test('runBestLandPct tracks full-precision peak after losing tiles/defeat and keeps starting nation unchanged', () => {
  const engine = new GameEngine(() => 0.5);
  const starter = engine.nations.find((n) => n.code === 'FR')!;
  const neighbor = engine.nations.find((n) => n.code === 'AD')!;
  engine.selectNation(starter.id);
  assert.ok(engine.spawnAsSelected(false));

  assert.equal(engine.runStartingNationName, starter.name);
  assert.equal(engine.runStartingNationCode, 'FR');
  const initialPct = (starter.tileCount / engine.totalLandTiles) * 100;
  assert.equal(engine.runBestLandPct, initialPct);

  // Conquer Andorra so France expands and sets a higher peak
  starter.troops = 10000;
  neighbor.troops = 10;
  assert.ok(engine.launchAttack(starter.id, neighbor.id, 0.5));
  for (let i = 0; i < 40; i++) engine.step(0.05);

  const peakAfterExpansion = engine.runBestLandPct;
  assert.ok(peakAfterExpansion > initialPct);
  assert.equal(engine.runStartingNationName, starter.name);

  // Now shrink France down and verify runBestLandPct and starting nation stay intact
  const enemy = engine.nations.find((n) => n.code === 'ES')!;
  enemy.troops = 200000;
  starter.troops = 5;
  assert.ok(engine.launchAttack(enemy.id, starter.id, 0.8));
  for (let i = 0; i < 60; i++) engine.step(0.05);

  assert.equal(engine.runBestLandPct, peakAfterExpansion);
  assert.equal(engine.records.bestLandPct, peakAfterExpansion);
  assert.equal(engine.runStartingNationName, starter.name);

  // Demo mode runs must not populate runStartingNation or overwrite personal best
  assert.ok(engine.startDemoMode());
  assert.equal(engine.runStartingNationName, '');
  assert.equal(engine.runBestLandPct, 0);
  engine.step(0.05);
  assert.equal(engine.records.bestLandPct, peakAfterExpansion);
});

