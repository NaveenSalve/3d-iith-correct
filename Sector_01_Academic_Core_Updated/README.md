# IIT Hyderabad Campus360 — Sector 01 Academic Core (Updated Package)

Upgraded architectural digital twin, separated environment layers, geospatial validation, and reference catalog for **Sector 01 — Central Academic Core** at **Indian Institute of Technology Hyderabad (IITH), Kandi, Sangareddy, Telangana 502284, India**.

**Original GLB Preserved Intact:**
- Original file untouched: `/IITH_Sector_01_Academic_Core.glb`
- Safe backup copy: `/IITH_Campus360/backups/IITH_Sector_01_Academic_Core_BACKUP.glb`
- Upgraded combined export: `IITH_Sector_01_Academic_Core_Updated.glb`

## Before / After Architectural Upgrade Summary

| Building ID | Asset | Before (Tris) | Key v2 Refinements Added | Status |
|---|---|---|---|---|
| `IITH-AC-001` | `models/admin_block.glb` | 1,972 | Framed Hall of Fame double-door glass portal, canopy soffit downlights, dark anodized parapet coping, reflecting pool planters & step handrails | `PARTIALLY_VERIFIED` |
| `IITH-AC-002` | `models/krc.glb` | 9,316 | Preserved parabolic arches, stone cladding & 4 hypar shells; added **uniquely angled vertical shading fins**, horizontal glass transoms, **rooftop PV solar arrays**, rain-gutter rim, entrance portals, and **adjacent Japanese garden courtyard** (per *IITH Brochure 2026* / Yoshiyuki Kawazoe) | `VERIFIED` |
| `IITH-AC-003` | `models/lecture_hall_complex.glb` | 16,884 | Preserved all 15 auditorium pods & central spine; added curved fascia rims, spine lobby door portals, brushed-steel bridge/ramp safety handrails & east gateway threshold steps | `VERIFIED` |
| `IITH-AC-004` | `models/department_of_design.glb` | 2,168 | Preserved 7-vertex 4F L-plan; added north studio glass portal, terrace glass/steel balustrades, exterior stair handrail, skylight mullions & rooftop solar PV | `PARTIALLY_VERIFIED` |
| `IITH-AC-005` | `models/research_centre.glb` | 496 | Verified **RCC (Research Centers Complex)** identity via OSM `Road to RCC` (`way/1215695221` terminating directly at east flank `x=100.08, z=-235.87`); added east arrival canopy, parapet coping & restrained PV rack without fabricating unsupported facade ornament | `PENDING_VERIFICATION` |

## Separate Environment Modules (`environment/`)
- **`roads.glb`** — Clipped OSM vehicular roads (`Main road IITH`, `service`, `Road to RCC`), shoulders, curbs, dashed lane centerlines, and zebra pedestrian crosswalks.
- **`pathways.glb`** — Clipped OSM footways/pedestrian corridors, central granite arrival plaza, and explicit entrance connectors linking every building door to walkways.
- **`landscaping.glb`** — Deccan ground surface, curbed lawns, shrub hedge strips, canopy trees strictly cleared of roads/buildings, and OSM `#NoStoneUnturned` granite boulders.
- **`infrastructure.glb`** — Curved-arm luminaire poles, low illuminated plaza bollards, drainage grate strips, timber-and-steel benches at OSM bench nodes, KRC Food Court pavilion (`node/11813562072`), and wayfinding totems at OSM guidepost nodes.

## Screenshots & Limitations (Honest Audit)
- **`screenshots/masterplan_comparison.png`** — Generated programmatically as a true **1200×1000 North-Up raster** plotting exact surveyed OSM footprints, roads, pathways, context buildings, compass arrow, scale bar, and verification swatches.
- **No headless Chromium/Playwright binary exists** inside this container, so live WebGL 3D PNG renders (`aerial_view.png`, `top_view.png`, etc.) were **not** auto-captured here. Use the live interactive viewer's **`PNG`** button and **6 camera presets** (`Aerial`, `Top-Down`, `Front`, `Ground`, `Rear`, `Side`) to export full-resolution canvas screenshots directly in your browser.
- **Textures:** All PBR textures are synthesized procedurally on HTML5 Canvas in the browser viewer (no copyrighted photography bundled). Headless Node GLB exports encode clean PBR metallic/roughness/color factors.

## Licensing & Attribution
- Geospatial vectors: `© OpenStreetMap contributors` (**ODbL 1.0**).
- Architectural references: Cataloged by URL & credit only in `data/image_manifest.json` and `references/`.
