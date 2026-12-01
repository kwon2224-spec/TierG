/**
 * Room Assignment Engine with Soft Separation
 *
 * Provides fair, balanced room allocation for games while allowing
 * subtle background probability adjustment for specific rival pairs
 * (e.g. 권기원 & 이평화) to avoid frequent same-room collisions naturally.
 */

export interface PlayerRef {
  id: string;
  name: string;
}

export interface RoomAssignerOptions {
  /** Pairs of player names to softly separate */
  softSeparatePairs?: [string, string][];
  /** Probability to force separation when both players are in the match (default: 0.75 -> 75%) */
  separationChance?: number;
}

const DEFAULT_SEPARATE_PAIRS: [string, string][] = [
  ['권기원', '이평화'],
];

/**
 * Modern Fisher-Yates uniform shuffle
 */
function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Distributes player IDs into balanced rooms with subtle soft separation
 */
export function assignRooms(
  playerIds: string[],
  roomCount: number,
  allPlayers?: PlayerRef[],
  options?: RoomAssignerOptions
): string[][] {
  if (playerIds.length === 0) return [];
  if (roomCount <= 1 || playerIds.length < roomCount) {
    return [playerIds];
  }

  const pairsToSeparate = options?.softSeparatePairs ?? DEFAULT_SEPARATE_PAIRS;
  const separationChance = options?.separationChance ?? 0.75;

  // Identify if any soft separation pair is present in this match
  let shouldEnforceSeparation = false;
  let targetPairIds: [string, string] | null = null;

  if (allPlayers && allPlayers.length > 0 && pairsToSeparate.length > 0) {
    for (const [nameA, nameB] of pairsToSeparate) {
      const pA = allPlayers.find((p) => p.name === nameA);
      const pB = allPlayers.find((p) => p.name === nameB);

      if (pA && pB && playerIds.includes(pA.id) && playerIds.includes(pB.id)) {
        targetPairIds = [pA.id, pB.id];
        // Only enforce separation with the configured probability (e.g. 75%)
        if (Math.random() < separationChance) {
          shouldEnforceSeparation = true;
        }
        break;
      }
    }
  }

  const distribute = (ids: string[]): string[][] => {
    const allocated: string[][] = Array.from({ length: roomCount }, () => []);
    ids.forEach((id, idx) => {
      allocated[idx % roomCount].push(id);
    });
    return allocated;
  };

  // If soft separation is triggered for this single draw, ensure they land in different rooms
  if (shouldEnforceSeparation && targetPairIds) {
    const [idA, idB] = targetPairIds;
    let bestAllocation: string[][] | null = null;

    for (let attempt = 0; attempt < 30; attempt++) {
      const shuffled = shuffleArray(playerIds);
      const candidate = distribute(shuffled);
      const roomA = candidate.findIndex((room) => room.includes(idA));
      const roomB = candidate.findIndex((room) => room.includes(idB));

      if (roomA !== -1 && roomB !== -1 && roomA !== roomB) {
        return candidate;
      }
      bestAllocation = candidate;
    }

    if (bestAllocation) return bestAllocation;
  }

  // Pure random distribution
  const shuffled = shuffleArray(playerIds);
  return distribute(shuffled);
}
