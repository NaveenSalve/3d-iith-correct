import {
  resolveWalkNodeId,
  SECTOR_02_WALK_EDGES,
  SECTOR_02_WALK_NODES,
} from './sector02Data';
import type { RouteResult, WalkGraphNode } from './types';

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

/**
 * A* pedestrian pathfinder strictly constrained to verified Sector 02 walkable edges.
 */
export function findSector02Route(rawFrom: string, rawTo: string): RouteResult | null {
  const startId = resolveWalkNodeId(rawFrom);
  const goalId = resolveWalkNodeId(rawTo);
  const start = nodeMap.get(startId);
  const goal = nodeMap.get(goalId);
  if (!start || !goal || startId === goalId) return null;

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
      const segments: RouteResult['segments'] = [];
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
        });
        total += step.dist;
        cursor = step.prev;
      }
      nodes.push(start);
      nodes.reverse();
      segments.reverse();
      return {
        nodes,
        distanceM: Math.round(total),
        estimatedMinutes: Math.max(1, Math.round(total / 80)), // ~4.8 km/h brisk campus walk
        segments,
      };
    }

    openSet.delete(current);
    const currNode = nodeMap.get(current)!;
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
    void currNode;
  }

  return null;
}
