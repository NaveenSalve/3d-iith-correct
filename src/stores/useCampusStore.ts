import { create } from 'zustand';
import {
  BuildingCategory,
  CameraPreset,
  CampusBuilding,
  ComputedRoute,
  TimeOfDay,
} from '../types/campus';
import { CAMPUS_BUILDINGS, CAMPUS_WALK_GRAPH } from '../data/campusData';
import { findPedestrianRoute } from '../navigation/pathfinder';

export interface CampusState {
  buildings: CampusBuilding[];
  selectedBuildingId: string | null;
  hoveredBuildingId: string | null;
  searchQuery: string;
  activeCategory: BuildingCategory | 'All';
  timeOfDay: TimeOfDay;
  cameraPreset: CameraPreset;
  cameraVersion: number;
  showLabels: boolean;
  dockCollapsed: boolean;
  showDataModal: boolean;
  showGisModal: boolean;

  navStartId: string;
  navEndId: string | null;
  activeRoute: ComputedRoute | null;
  routeError: string | null;
  isNavigating: boolean;
  isRoutePlaying: boolean;
  routeProgress: number;

  exportSignal: { type: 'glb' | 'geojson' | 'json'; nonce: number } | null;

  selectBuilding: (id: string | null, focus?: boolean) => void;
  setHoveredBuilding: (id: string | null) => void;
  setSearchQuery: (q: string) => void;
  setCategory: (cat: BuildingCategory | 'All') => void;
  setTimeOfDay: (mode: TimeOfDay) => void;
  setCameraPreset: (preset: CameraPreset) => void;
  resetCamera: () => void;
  toggleLabels: () => void;
  setDockCollapsed: (collapsed: boolean) => void;
  setShowDataModal: (open: boolean) => void;
  setShowGisModal: (open: boolean) => void;
  setNavStartId: (nodeId: string) => void;
  navigateToBuilding: (buildingId: string) => void;
  clearRoute: () => void;
  setRoutePlaying: (playing: boolean) => void;
  setRouteProgress: (progress: number) => void;
  triggerExport: (type: 'glb' | 'geojson' | 'json') => void;
}

const DEFAULT_GATE_NODE = 'ENT-IITH-NODE-GATE';

export const useCampusStore = create<CampusState>((set, get) => ({
  buildings: CAMPUS_BUILDINGS,
  selectedBuildingId: null,
  hoveredBuildingId: null,
  searchQuery: '',
  activeCategory: 'All',
  timeOfDay: 'day',
  cameraPreset: 'aerial',
  cameraVersion: 0,
  showLabels: true,
  dockCollapsed: false,
  showDataModal: false,
  showGisModal: false,

  navStartId: DEFAULT_GATE_NODE,
  navEndId: null,
  activeRoute: null,
  routeError: null,
  isNavigating: false,
  isRoutePlaying: false,
  routeProgress: 0,

  exportSignal: null,

  selectBuilding: (id, focus = true) =>
    set((s) => ({
      selectedBuildingId: id,
      cameraVersion: focus && id ? s.cameraVersion + 1 : s.cameraVersion,
    })),

  setHoveredBuilding: (id) => set({ hoveredBuildingId: id }),

  setSearchQuery: (q) => set({ searchQuery: q }),

  setCategory: (cat) => set({ activeCategory: cat }),

  setTimeOfDay: (mode) => set({ timeOfDay: mode }),

  setCameraPreset: (preset) =>
    set((s) => ({
      cameraPreset: preset,
      selectedBuildingId: null,
      cameraVersion: s.cameraVersion + 1,
    })),

  resetCamera: () =>
    set((s) => ({
      cameraPreset: 'aerial',
      selectedBuildingId: null,
      cameraVersion: s.cameraVersion + 1,
    })),

  toggleLabels: () => set((s) => ({ showLabels: !s.showLabels })),

  setDockCollapsed: (collapsed) => set({ dockCollapsed: collapsed }),

  setShowDataModal: (open) => set({ showDataModal: open }),

  setShowGisModal: (open) => set({ showGisModal: open }),

  setNavStartId: (nodeId) => {
    const endBuildingId = get().navEndId;
    if (endBuildingId) {
      const target = get().buildings.find((b) => b.id === endBuildingId);
      if (target) {
        const route = findPedestrianRoute(CAMPUS_WALK_GRAPH, nodeId, target.entranceNodeId);
        set({
          navStartId: nodeId,
          activeRoute: route,
          routeError: route ? null : 'No verified accessible route between the selected nodes.',
          routeProgress: 0,
          isRoutePlaying: Boolean(route),
        });
        return;
      }
    }
    set({ navStartId: nodeId });
  },

  navigateToBuilding: (buildingId) => {
    const target = get().buildings.find((b) => b.id === buildingId);
    if (!target) return;
    if (target.status === 'PROPOSED') {
      set({
        navEndId: buildingId,
        activeRoute: null,
        routeError: 'This building is marked PROPOSED and is not yet operational. Navigation is unavailable.',
        isNavigating: true,
        isRoutePlaying: false,
      });
      return;
    }
    const route = findPedestrianRoute(
      CAMPUS_WALK_GRAPH,
      get().navStartId,
      target.entranceNodeId
    );
    set({
      selectedBuildingId: buildingId,
      navEndId: buildingId,
      activeRoute: route,
      routeError: route ? null : 'No verified accessible pedestrian route is available.',
      isNavigating: true,
      isRoutePlaying: Boolean(route),
      routeProgress: 0,
    });
  },

  clearRoute: () =>
    set({
      navEndId: null,
      activeRoute: null,
      routeError: null,
      isNavigating: false,
      isRoutePlaying: false,
      routeProgress: 0,
    }),

  setRoutePlaying: (playing) => set({ isRoutePlaying: playing }),

  setRouteProgress: (progress) => set({ routeProgress: Math.min(1, Math.max(0, progress)) }),

  triggerExport: (type) => set({ exportSignal: { type, nonce: Date.now() } }),
}));
