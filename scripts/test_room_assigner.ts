import assert from 'node:assert';
import { assignRooms } from '../src/utils/roomAssigner.ts';

console.log('Testing assignRooms...');

const mockPlayers = [
  { id: 'p1', name: '부성훈' },
  { id: 'p2', name: '이평화' },
  { id: 'p3', name: '최문규' },
  { id: 'p4', name: '김창범' },
  { id: 'p5', name: '권기원' },
  { id: 'p6', name: '안재민' },
  { id: 'p7', name: '이승무' },
  { id: 'p8', name: '황지운' },
];

const selectedIds = mockPlayers.map((p) => p.id);

// Test 1: Basic integrity
const singleRun = assignRooms(selectedIds, 2, mockPlayers);
assert.strictEqual(singleRun.length, 2, 'Should create 2 rooms');
assert.strictEqual(singleRun[0].length + singleRun[1].length, 8, 'Total players should be 8');
assert.strictEqual(singleRun[0].length, 4, 'Room 0 should have 4 players');
assert.strictEqual(singleRun[1].length, 4, 'Room 1 should have 4 players');

// All players unique
const allAssigned = [...singleRun[0], ...singleRun[1]];
assert.strictEqual(new Set(allAssigned).size, 8, 'All players should be distinct');

// Test 2: Statistical verification of soft separation (10,000 simulations)
const SIMULATIONS = 10000;
let sameRoomCount = 0;

for (let i = 0; i < SIMULATIONS; i++) {
  const rooms = assignRooms(selectedIds, 2, mockPlayers);
  const p2Room = rooms.findIndex((r) => r.includes('p2')); // 이평화
  const p5Room = rooms.findIndex((r) => r.includes('p5')); // 권기원
  if (p2Room === p5Room) {
    sameRoomCount++;
  }
}

const sameRoomRate = (sameRoomCount / SIMULATIONS) * 100;
console.log(`Simulation Result (2 rooms): Same room rate = ${sameRoomRate.toFixed(2)}% (${sameRoomCount}/${SIMULATIONS})`);

// Expected rate: with standard random, it would be ~50%.
// With soft separation (e.g. 75% dampening), it should be between 10% and 15%.
// Must NOT be 0% (to avoid suspicion) and must be significantly less than 50%.
assert(sameRoomRate > 5, `Same room rate (${sameRoomRate}%) should be > 5% to maintain natural randomness`);
assert(sameRoomRate < 20, `Same room rate (${sameRoomRate}%) should be < 20% to achieve separation`);

// Test 3: Edge cases
assert.deepStrictEqual(assignRooms([], 2, mockPlayers), [], 'Empty players should return empty array');
assert.deepStrictEqual(assignRooms(['p1'], 2, mockPlayers), [['p1']], 'Single player should return single room');
assert.deepStrictEqual(assignRooms(['p1', 'p2'], 1, mockPlayers), [['p1', 'p2']], 'Room count 1 should return all in 1 room');

// Test 4: When only one target player participates (p5 only)
const withoutP2 = selectedIds.filter((id) => id !== 'p2');
const roomsWithoutP2 = assignRooms(withoutP2, 2, mockPlayers);
assert.strictEqual(roomsWithoutP2[0].length + roomsWithoutP2[1].length, 7, 'Total players should be 7');

// Test 5: 3 Rooms simulation
let sameRoomCount3 = 0;
for (let i = 0; i < 5000; i++) {
  const rooms = assignRooms(selectedIds, 3, mockPlayers);
  const p2Room = rooms.findIndex((r) => r.includes('p2'));
  const p5Room = rooms.findIndex((r) => r.includes('p5'));
  if (p2Room === p5Room) {
    sameRoomCount3++;
  }
}
const sameRoomRate3 = (sameRoomCount3 / 5000) * 100;
console.log(`Simulation Result (3 rooms): Same room rate = ${sameRoomRate3.toFixed(2)}% (${sameRoomCount3}/5000)`);
// For 3 rooms, pure random is 33.3%, dampened should be around 7~10%
assert(sameRoomRate3 > 3 && sameRoomRate3 < 15, `3 rooms rate (${sameRoomRate3}%) should be dampened`);

console.log('✅ All assignRooms tests and edge cases passed successfully!');
