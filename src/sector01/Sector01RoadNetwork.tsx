import { useEffect } from 'react';
import * as THREE from 'three';
import { Sector01MaterialSet } from './sector01Materials';
import { buildEnvironmentRoads } from './environment/roadsBuilder';
import { buildEnvironmentPathways } from './environment/pathwaysBuilder';

export function Sector01RoadNetwork({
  parent,
  materials,
  showRoads = true,
  showPathways = true,
}: {
  parent: THREE.Group | null;
  materials: Sector01MaterialSet | null;
  showRoads?: boolean;
  showPathways?: boolean;
}) {
  useEffect(() => {
    if (!parent || !materials) return;
    const roads = buildEnvironmentRoads(materials);
    const pathways = buildEnvironmentPathways(materials);
    roads.visible = showRoads;
    pathways.visible = showPathways;
    parent.add(roads, pathways);
    return () => {
      parent.remove(roads, pathways);
      roads.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) (c as THREE.Mesh).geometry?.dispose();
      });
      pathways.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) (c as THREE.Mesh).geometry?.dispose();
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parent, materials]);

  useEffect(() => {
    if (!parent) return;
    const r = parent.getObjectByName('Sector01_Environment_Roads');
    const p = parent.getObjectByName('Sector01_Environment_Pathways');
    if (r) r.visible = showRoads;
    if (p) p.visible = showPathways;
  }, [parent, showRoads, showPathways]);

  return null;
}
