# IITH Campus360 — Sector 01: Central Academic Core

Standalone architectural 3D reconstruction and geospatial package for **Indian Institute of Technology Hyderabad (IITH), Kandi, Sangareddy, Telangana 502284, India**.

## Scope (5 Buildings Only — Sector 02 Not Started)

| ID | Building | OSM Way | Footprint Area | Status | GLB Output |
|---|---|---|---|---|---|
| `IITH-AC-001` | Admin Block / Hall of Fame | `way/1249792332` | 1,724.2 m² (12 verts) | `PARTIALLY_VERIFIED` | `models/admin_block.glb` |
| `IITH-AC-002` | Knowledge Resource Centre (KRC) | `way/1249792333` | 3,565.3 m² (4 verts; 9,325.61 m² built-up) | `VERIFIED` | `models/krc.glb` |
| `IITH-AC-003` | Lecture Hall Complex (LHC) | `way/1249792334` | 8,308.6 m² (37 verts; 15,763 m² built-up) | `VERIFIED` | `models/lecture_hall_complex.glb` |
| `IITH-AC-004` | Department of Design (DoD) | `way/1252801129` | 4,104.5 m² (7 verts, 4F) | `PARTIALLY_VERIFIED` | `models/department_of_design.glb` |
| `IITH-AC-005` | Research Centre / Research Complex | `way/1110938613` | 3,103.6 m² (10 verts) | `PENDING_VERIFICATION` | `models/research_centre.glb` |

Combined package export: **`models/IITH_Sector_01_Academic_Core.glb`** (also mirrored at project root `/IITH_Sector_01_Academic_Core.glb`). The full-campus scene and data remain untouched and accessible via the **Full Campus** toggle in the application.

## Input Archive Disclosure (Honest Audit)
The following archives referenced in the brief were **not present** in the workspace (`/app/applet`) and could not be directly inspected:
- `IITH_Campus360_Buildings.glb`
- `IITH_Campus360_First_Asset_Collection.zip`

All coordinates, polygons, roads, and nearby POIs in this package were reconstructed deterministically from **live OpenStreetMap Overpass API vector geometry** (`© OpenStreetMap contributors, ODbL 1.0`) centered at `17.5922973° N, 78.1237173° E` (`way/305851274`).

## Spatial Mismatch Findings vs Briefing Notes
Surveyed OpenStreetMap coordinates differ from several compass directions listed in the briefing notes. Surveyed GIS positions were **preserved** rather than altered:
- **Admin Block vs DoD:** 110.0 m **East** (95.6°) of DoD *(briefing stated southwest)*.
- **KRC vs Admin Block:** 78.1 m **North** (355.0°) of Admin *(briefing stated southeast)*.
- **LHC vs DoD:** 111.8 m **North-Northwest** (329.8°) of DoD *(briefing stated east)*.
- **Research Centre vs KRC:** 253.3 m **North** (354.7°) of KRC — separated by Dept. of Math/Physics/LA `way/1270800308` *(briefing stated east)*.

## Screenshots Note
Headless WebGL screenshot capture is unavailable in the build container. Use the live interactive browser viewport (`Core Overview`, `All 5 Sites`, `North-Up GIS`, `Plaza Eye-Level`) to inspect and capture views.

## Package Contents
- `models/` — 5 standalone `.glb` building files + combined `IITH_Sector_01_Academic_Core.glb`
- `data/` — `sector_01_buildings.json`, `sector_01_locations.json`, `sector_01_roads.geojson`, `sector_01_context.json`, `image_manifest.json`
- `references/` — Per-building research reports and source-only `image_manifest.json` (no copyrighted photos bundled or used as textures)
- `Sector01Scene.tsx` — Reference copy of the interactive Three.js Sector 01 scene component

## Licensing & Attribution
- Geospatial vectors: `© OpenStreetMap contributors` under **ODbL 1.0**.
- Architectural photos: Referenced by URL/credit only (e.g., CCBA Designs, ArchDaily `/1027596` photographers Ramprasad Akkisetti, Ashish Bhonde, Achyuth Rb, Venessa Thomas Image, IITH Brochure 2026). All 3D PBR textures are procedurally synthesized on HTML5 Canvas.
