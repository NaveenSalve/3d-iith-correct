import {
  resolveSector03Endpoint,
  SECTOR_03_WALK_EDGES,
  SECTOR_03_WALK_NODES,
} from './sector03Data';
import type { RouteAttemptResult, RouteStep, WalkNode } from './types';

function compassBearing(dx: number, dz: number): string {
  // +X East, -Z North
  const angle = (Math.atan2(dx, -dz) * 180) / Math.PI;
  const norm = (angle + 360) % 360;
  const dirs = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  return dirs[Math.round(norm / 45) % 8];
}

function buildTurnByTurn(nodes: WalkNode[], destName: string): RouteStep[] {
  const merged: Array<{ bearing: string; distanceM: number }> = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    const a = nodes[i];
    const b = nodes[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.5) continue;
    const bearing = compassBearing(dx, dz);
    if (merged.length > 0 && merged[merged.length - 1].bearing === bearing) {
      merged[merged.length - 1].distanceM += d;
    } else {
      merged.push({ bearing, distanceM: d });
    }
  }
  return merged.map((seg, idx) => {
    const m = Math.round(seg.distanceM);
    const verb = idx === 0 ? 'Head' : 'Continue';
    const tail = idx === merged.length - 1 ? ` to ${destName}` : '';
    return {
      instruction: `${verb} ${seg.bearing} ${m} m${tail}`,
      bearing: seg.bearing,
      distanceM: m,
    };
  });
}

export function findSector03RouteAttempt(fromInput: string, toInput: string): RouteAttemptResult {
  const startRes = resolveSector03Endpoint(fromInput);
  if (startRes.status !== 'RESOLVED' || !startRes.nodeId) {
    return {
      status: startRes.status,
      message: startRes.message || `Start unavailable (${startRes.status}).`,
      route: null,
    };
  }
  const endRes = resolveSector03Endpoint(toInput);
  if (endRes.status !== 'RESOLVED' || !endRes.nodeId) {
    return {
      status: endRes.status,
      message: endRes.message || `Destination unavailable (${endRes.status}).`,
      route: null,
    };
  }

  const nodeMap = new Map(SECTOR_03_WALK_NODES.map((n) => [n.id, n]));
  const adj = new Map<string, Array<{ to: string; w: number }>>();
  for (const n of SECTOR_03_WALK_NODES) adj.set(n.id, []);
  for (const e of SECTOR_03_WALK_EDGES) {
    adj.get(e.from)?.push({ to: e.to, w: e.weight });
    adj.get(e.to)?.push({ to: e.from, w: e.weight });
  }

  const startId = startRes.nodeId;
  const endId = endRes.nodeId;
  const goal = nodeMap.get(endId)!;

  const h = (id: string) => {
    const n = nodeMap.get(id)!;
    return Math.hypot(n.x - goal.x, n.z - goal.z);
  };

  const open = new Set<string>([startId]);
  const cameFrom = new Map<string, string>();
  const gScore = new Map<string, number>([[startId, 0]]);
  const fScore = new Map<string, number>([[startId, h(startId)]]);

  while (open.size > 0) {
    let current = '';
    let bestF = Infinity;
    for (const id of open) {
      const f = fScore.get(id) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        current = id;
      }
    }
    if (current === endId) {
      const pathIds: string[] = [current];
      while (cameFrom.has(current)) {
        current = cameFrom.get(current)!;
        pathIds.unshift(current);
      }
      const pathNodes = pathIds.map((id) => nodeMap.get(id)!);
      const distanceM = Math.round(gScore.get(endId) ?? 0);
      return {
        status: 'RESOLVED',
        message: `Verified public exterior route (${distanceM} m, excludes TiHAN restricted tracks & sports pitches).`,
        route: {
          fromId: startId,
          toId: endId,
          fromName: startRes.label,
          toName: endRes.label,
          distanceM,
          estimatedMinutes: Math.max(1, Math.round(distanceM / 80)),
          points: pathNodes.map((n) => ({ x: n.x, z: n.z })),
          turnByTurn: buildTurnByTurn(pathNodes, endRes.label),
        },
      };
    }

    open.delete(current);
    for (const edge of adj.get(current) || []) {
      const tentative = (gScore.get(current) ?? Infinity) + edge.w;
      if (tentative < (gScore.get(edge.to) ?? Infinity)) {
        cameFrom.set(edge.to, current);
        gScore.set(edge.to, tentative);
        fScore.set(edge.to, tentative + h(edge.to));
        open.add(edge.to);
      }
    }
  }

  return {
    status: 'NO_WALKABLE_PATH',
    message: `No connected public pedestrian path between ${startRes.label} and ${endRes.label}.`,
    route: null,
  };
}
