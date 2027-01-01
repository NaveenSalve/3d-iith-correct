import {
  resolveWalkEndpoint,
  SECTOR_02_WALK_EDGES,
  SECTOR_02_WALK_NODES,
} from './sector02Data';
import type { RouteAttemptResult, WalkGraphNode } from './types';

interface AdjEntry {
  to: string;
  weight: number;
  surface: string;
}

const nodeMap = new Map<string, WalkGraphNode>();
const adjMap = new Map<string, AdjEntry[]>();

for (const n of SECTOR_02_WALK_NODES) {
  nodeMap.set(n.id, n);
  adjMap.set(n.id, []);
}

for (const e of SECTOR_02_WALK_EDGES) {
  const a = nodeMap.get(e.from);
  const b = nodeMap.get(e.to);
  if (!a || !b) continue;
  const dist = Math.hypot(b.x - a.x, b.z - a.z);
  adjMap.get(e.from)!.push({ to: e.to, weight: dist, surface: e.surface });
  adjMap.get(e.to)!.push({ to: e.from, weight: dist, surface: e.surface });
}

function heuristic(a: WalkGraphNode, b: WalkGraphNode): number {
  return Math.hypot(b.x - a.x, b.z - a.z);
}

function compassBearing(dx: number, dz: number): string {
  // ENU: +X East, -Z North, +Z South
  const deg = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
  const dirs = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  return dirs[Math.round(deg / 45) % 8];
}

/**
 * Strict A* pedestrian pathfinder with explicit error states (NEVER silently substitutes Hostel Circle).
 */
export function findSector02RouteAttempt(rawFrom: string, rawTo: string): RouteAttemptResult {
  const srcRes = resolveWalkEndpoint(rawFrom);
  if (srcRes.status !== 'RESOLVED' || !srcRes.nodeId) {
    return {
      status: srcRes.status,
      route: null,
      message: `Start unavailable (${srcRes.status}): ${srcRes.reason ?? 'Unknown origin.'}`,
    };
  }

  const dstRes = resolveWalkEndpoint(rawTo);
  if (dstRes.status !== 'RESOLVED' || !dstRes.nodeId) {
    return {
      status: dstRes.status,
      route: null,
      message: `Destination unavailable (${dstRes.status}): ${dstRes.reason ?? 'Unknown destination.'}`,
    };
  }

  const startId = srcRes.nodeId;
  const goalId = dstRes.nodeId;
  const start = nodeMap.get(startId);
  const goal = nodeMap.get(goalId);
  if (!start || !goal) {
    return {
      status: 'INVALID_LOCATION',
      route: null,
      message: 'One or both resolved nodes are missing from the walk graph.',
    };
  }
  if (startId === goalId) {
    return {
      status: 'INVALID_LOCATION',
      route: null,
      message: 'Origin and destination are the same entrance.',
    };
  }

  const openSet = new Set<string>([startId]);
  const cameFrom = new Map<string, { prev: string; surface: string; dist: number }>();
  const gScore = new Map<string, number>([[startId, 0]]);
  const fScore = new Map<string, number>([[startId, heuristic(start, goal)]]);

  while (openSet.size > 0) {
    let current = '';
    let bestF = Infinity;
    for (const id of openSet) {
      const f = fScore.get(id) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        current = id;
      }
    }

    if (current === goalId) {
      const nodes: WalkGraphNode[] = [];
      const segments: {
        fromLabel: string;
        toLabel: string;
        distanceM: number;
        surface: string;
        bearing: string;
      }[] = [];
      let total = 0;
      let cursor = current;
      while (cursor !== startId) {
        const cn = nodeMap.get(cursor)!;
        nodes.push(cn);
        const step = cameFrom.get(cursor)!;
        const pn = nodeMap.get(step.prev)!;
        segments.push({
          fromLabel: pn.label,
          toLabel: cn.label,
          distanceM: Math.round(step.dist),
          surface: step.surface,
          bearing: compassBearing(cn.x - pn.x, cn.z - pn.z),
        });
        total += step.dist;
        cursor = step.prev;
      }
      nodes.push(start);
      nodes.reverse();
      segments.reverse();

      // Merge consecutive segments with identical bearing into clean human turn-by-turn steps
      const turnByTurn: string[] = [];
      let runBearing = '';
      let runDist = 0;
      let runStart = true;
      for (const seg of segments) {
        if (seg.bearing === runBearing) {
          runDist += seg.distanceM;
        } else {
          if (runBearing) {
            turnByTurn.push(
              `${runStart ? 'Head' : 'Continue'} ${runBearing} ${runDist} m`
            );
            runStart = false;
          }
          runBearing = seg.bearing;
          runDist = seg.distanceM;
        }
      }
      if (runBearing) {
        turnByTurn.push(`${runStart ? 'Head' : 'Continue'} ${runBearing} ${runDist} m to ${goal.label}`);
      }

      return {
        status: 'RESOLVED',
        route: {
          nodes,
          distanceM: Math.round(total),
          estimatedMinutes: Math.max(1, Math.round(total / 80)),
          segments,
          turnByTurn,
        },
        message: `Verified exterior route (${Math.round(total)} m, zero building crossings).`,
      };
    }

    openSet.delete(current);
    for (const edge of adjMap.get(current) ?? []) {
      const tentativeG = (gScore.get(current) ?? Infinity) + edge.weight;
      if (tentativeG < (gScore.get(edge.to) ?? Infinity)) {
        cameFrom.set(edge.to, { prev: current, surface: edge.surface, dist: edge.weight });
        gScore.set(edge.to, tentativeG);
        const targetNode = nodeMap.get(edge.to)!;
        fScore.set(edge.to, tentativeG + heuristic(targetNode, goal));
        openSet.add(edge.to);
      }
    }
  }

  return {
    status: 'NO_WALKABLE_PATH',
    route: null,
    message: `No collision-free pedestrian path found between ${start.label} and ${goal.label}.`,
  };
}
