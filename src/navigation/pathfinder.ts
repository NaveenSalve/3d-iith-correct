import { CampusWalkGraph, ComputedRoute, RouteStep, WalkNode } from '../types/campus';
import { groundHeightAt } from '../geography/coords';

function dist2D(a: WalkNode, b: WalkNode): number {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dz * dz);
}

function compassBearing(dx: number, dz: number): string {
  // In local ENU: +X = East, -Z = North, +Z = South
  const angle = (Math.atan2(dx, -dz) * 180) / Math.PI;
  const norm = (angle + 360) % 360;
  if (norm < 22.5 || norm >= 337.5) return 'north';
  if (norm < 67.5) return 'northeast';
  if (norm < 112.5) return 'east';
  if (norm < 157.5) return 'southeast';
  if (norm < 202.5) return 'south';
  if (norm < 247.5) return 'southwest';
  if (norm < 292.5) return 'west';
  return 'northwest';
}

function surfaceLabel(surface: string): string {
  switch (surface) {
    case 'covered_spine':
      return 'covered pedestrian spine';
    case 'plaza':
      return 'courtyard plaza';
    case 'road_sidewalk':
      return 'avenue sidewalk';
    default:
      return 'paved walkway';
  }
}

/**
 * Computes shortest accessible pedestrian path using A* over campus_walk_graph.json.
 * Returns null if no valid connected path exists (never fabricates straight-line paths).
 */
export function findPedestrianRoute(
  graph: CampusWalkGraph,
  startNodeId: string,
  endNodeId: string
): ComputedRoute | null {
  if (!startNodeId || !endNodeId) return null;

  const nodeMap = new Map<string, WalkNode>();
  for (const n of graph.nodes) nodeMap.set(n.id, n);

  const start = nodeMap.get(startNodeId);
  const goal = nodeMap.get(endNodeId);
  if (!start || !goal) return null;

  if (startNodeId === endNodeId) {
    return {
      fromId: start.id,
      toId: goal.id,
      fromLabel: start.label,
      toLabel: goal.label,
      nodeIds: [start.id],
      points: [{ x: start.x, y: groundHeightAt(start.x, start.z) + 0.5, z: start.z }],
      distanceM: 0,
      durationSec: 0,
      steps: [
        {
          instruction: `You are already at ${goal.label}.`,
          distanceM: 0,
          nodeId: goal.id,
          surface: 'plaza',
        },
      ],
    };
  }

  // Build undirected adjacency list for accessible edges only
  const adj = new Map<string, { to: string; weight: number; surface: string }[]>();
  for (const n of graph.nodes) adj.set(n.id, []);
  for (const e of graph.edges) {
    if (!e.accessible) continue;
    const a = nodeMap.get(e.from);
    const b = nodeMap.get(e.to);
    if (!a || !b) continue;
    const d = dist2D(a, b);
    adj.get(e.from)!.push({ to: e.to, weight: d, surface: e.surface });
    adj.get(e.to)!.push({ to: e.from, weight: d, surface: e.surface });
  }

  const openSet = new Set<string>([startNodeId]);
  const cameFrom = new Map<string, { prev: string; surface: string }>();
  const gScore = new Map<string, number>();
  const fScore = new Map<string, number>();

  for (const n of graph.nodes) {
    gScore.set(n.id, Infinity);
    fScore.set(n.id, Infinity);
  }
  gScore.set(startNodeId, 0);
  fScore.set(startNodeId, dist2D(start, goal));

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

    if (current === endNodeId) {
      // Reconstruct path
      const nodeIds: string[] = [current];
      const surfaces: string[] = [];
      while (cameFrom.has(current)) {
        const step = cameFrom.get(current)!;
        surfaces.unshift(step.surface);
        current = step.prev;
        nodeIds.unshift(current);
      }

      let totalDist = 0;
      const steps: RouteStep[] = [];
      const points: { x: number; y: number; z: number }[] = [];

      for (let i = 0; i < nodeIds.length; i++) {
        const n = nodeMap.get(nodeIds[i])!;
        points.push({ x: n.x, y: groundHeightAt(n.x, n.z) + 0.55, z: n.z });
      }

      for (let i = 0; i < nodeIds.length - 1; i++) {
        const a = nodeMap.get(nodeIds[i])!;
        const b = nodeMap.get(nodeIds[i + 1])!;
        const segD = dist2D(a, b);
        totalDist += segD;
        const surf = surfaces[i] || 'paved_walkway';
        const dir = compassBearing(b.x - a.x, b.z - a.z);

        let turnPrefix = `Head ${dir}`;
        if (i > 0) {
          const prev = nodeMap.get(nodeIds[i - 1])!;
          const v1x = a.x - prev.x;
          const v1z = a.z - prev.z;
          const v2x = b.x - a.x;
          const v2z = b.z - a.z;
          const len1 = Math.hypot(v1x, v1z) || 1;
          const len2 = Math.hypot(v2x, v2z) || 1;
          const dot = (v1x * v2x + v1z * v2z) / (len1 * len2);
          const cross = (v1x * v2z - v1z * v2x) / (len1 * len2);
          if (dot > 0.85) turnPrefix = `Continue ${dir}`;
          else if (cross > 0.25) turnPrefix = `Turn right ${dir}`;
          else if (cross < -0.25) turnPrefix = `Turn left ${dir}`;
          else turnPrefix = `Bear ${dir}`;
        }

        const isLast = i === nodeIds.length - 2;
        const instruction = isLast
          ? `${turnPrefix} via ${surfaceLabel(surf)} to arrive at ${b.label}.`
          : `${turnPrefix} along ${surfaceLabel(surf)} toward ${b.label}.`;

        steps.push({
          instruction,
          distanceM: Math.round(segD),
          nodeId: b.id,
          surface: surf,
        });
      }

      const speed = graph.metadata.walkingSpeedMps || 1.35;
      return {
        fromId: start.id,
        toId: goal.id,
        fromLabel: start.label,
        toLabel: goal.label,
        nodeIds,
        points,
        distanceM: Math.round(totalDist),
        durationSec: Math.max(10, Math.round(totalDist / speed)),
        steps,
      };
    }

    openSet.delete(current);
    const currNode = nodeMap.get(current)!;
    const neighbors = adj.get(current) || [];
    for (const edge of neighbors) {
      const tentativeG = (gScore.get(current) ?? Infinity) + edge.weight;
      if (tentativeG < (gScore.get(edge.to) ?? Infinity)) {
        cameFrom.set(edge.to, { prev: current, surface: edge.surface });
        gScore.set(edge.to, tentativeG);
        const nb = nodeMap.get(edge.to)!;
        fScore.set(edge.to, tentativeG + dist2D(nb, goal));
        openSet.add(edge.to);
      }
    }
  }

  return null;
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds} sec`;
  const mins = Math.round(seconds / 60);
  return `${mins} min`;
}
