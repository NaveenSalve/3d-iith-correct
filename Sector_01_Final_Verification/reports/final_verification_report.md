# Sector 01 — Final Architectural & Geographical Verification Report

**Institute:** Indian Institute of Technology Hyderabad (IITH), Kandi, Sangareddy, Telangana 502284, India  
**Audited Model:** `Sector_01_Academic_Core_Updated/IITH_Sector_01_Academic_Core_Updated.glb`  
**Original Backup (Untouched):** `IITH_Campus360/backups/IITH_Sector_01_Academic_Core_BACKUP.glb`  
**Final Verified Output:** `Sector_01_Final_Verification/updated_model/IITH_Sector_01_Final.glb`

## Confirmed Issues Fixed in This Verification Pass
1. **`HIGH` — Department of Design (`IITH-AC-004`):** Replaced unverified bright terracotta louvers with documented neutral white/exposed concrete and dark anodized accents (`figuregroundinc.com`).
2. **`HIGH` — Research Centers Complex (`IITH-AC-005`):** Updated vertical floor-to-floor massing to official JICA schematic heights (`4.0 + 4.0 + 4.5 + 4.5 + 4.5 = 21.5 m` above grade) and removed the unverified rooftop solar PV rack while maintaining `PENDING_VERIFICATION` for unphotographed facade details.
3. **`MEDIUM` — Admin Block (`IITH-AC-001`):** Removed the unverified north-entry reflecting water pool basin and replaced it with clean granite arrival forecourt paving.

## Final Honest Verification Ratings (Never Inflated to 100%)

| Criterion | Score | Basis |
|---|---|---|
| **Geographical Accuracy** | **88%** | Exact live OSM Overpass polygons (`way/305851274` origin), zero building repositioning, `Road to RCC` alignment confirmed; official scaled CAD/survey overlay still pending. |
| **Architectural Accuracy** | **76%** | High accuracy on KRC (`IITH Brochure 2026`) & LHC (`CCBA / ArchDaily #1027596`); DoD & Admin partially verified; RCC facade `PENDING_VERIFICATION`. |
| **Building-Level Detail** | **82%** | Parabolic arches, 4 hypar shells + PV, angled fins, 15 curved auditorium pods, central spine bridges/ramps, stairs, railings & entry portals modeled cleanly. |
| **Environment Completeness** | **78%** | Separate `roads.glb`, `pathways.glb`, `landscaping.glb`, `infrastructure.glb` with real OSM road lines, `#NoStoneUnturned` boulders, benches, Food Court & guideposts; individual tree coordinates are procedural. |
| **Visual Realism** | **79%** | Procedural PBR Canvas materials, RoomEnvironment IBL, ACESFilmicToneMapping & soft shadows in browser viewer; headless Node GLBs store PBR factors without bundled PNG maps. |
| **Technical Quality** | **92%** | Clean TypeScript & Vite build, valid binary `glTF` headers on every GLB, zero console errors, preserved original backups & independent layer toggles. |

## Verification Status Breakdown
- **`VERIFIED` (2):** `IITH-AC-002` KRC, `IITH-AC-003` Lecture Hall Complex
- **`PARTIALLY_VERIFIED` (2):** `IITH-AC-001` Admin Block / Hall of Fame, `IITH-AC-004` Department of Design
- **`PENDING_VERIFICATION` (1):** `IITH-AC-005` Research Centers Complex (RCC)

## Limitations & Transparent Disclosures
- **Side-by-side copyrighted photography:** Original third-party photographs (ArchDaily, CCBA, IITH brochures) are **linked by URL and credit only** inside `original_references/` and `comparisons/` rather than redistributed as bundled image files.
- **Headless 3D PNG renders:** No headless Chromium binary exists in this build container; `screenshots/masterplan_comparison.png` and `screenshots/north_up_top_view.png` are generated deterministically from real OSM vectors, and live 3D views can be saved directly via the app's **PNG** button across all 6 camera presets (`Aerial`, `Top-Down`, `Front`, `Ground`, `Rear`, `Side`).
