import { useEffect } from 'react';
import * as THREE from 'three';
import { Sector01MaterialSet } from './sector01Materials';
import { buildEnvironmentLandscaping } from './environment/landscapingBuilder';
import { buildEnvironmentInfrastructure } from './environment/infrastructureBuilder';

export function Sector01Landscape({
  parent,
  materials,
  showLandscaping = true,
  showInfrastructure = true,
}: {
  parent: THREE.Group | null;
  materials: Sector01MaterialSet | null;
  showLandscaping?: boolean;
  showInfrastructure?: boolean;
}) {
  useEffect(() => {
    if (!parent || !materials) return;
    const land = buildEnvironmentLandscaping(materials);
    const infra = buildEnvironmentInfrastructure(materials);
    land.visible = showLandscaping;
    infra.visible = showInfrastructure;
    parent.add(land, infra);
    return () => {
      parent.remove(land, infra);
      land.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) (c as THREE.Mesh).geometry?.dispose();
      });
      infra.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) (c as THREE.Mesh).geometry?.dispose();
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parent, materials]);

  useEffect(() => {
    if (!parent) return;
    const l = parent.getObjectByName('Sector01_Environment_Landscaping');
    const i = parent.getObjectByName('Sector01_Environment_Infrastructure');
    if (l) l.visible = showLandscaping;
    if (i) i.visible = showInfrastructure;
  }, [parent, showLandscaping, showInfrastructure]);

  return null;
}
