# Sector 02 Remediation Summary

- **FIX 01 (NESCAFÉ)**: Replaced misplaced kiosk (179.1 m error) with real OSM building `way/743234721`.
- **FIX 02 (OLD GYM & HCU)**: Added `way/742764810` independently and relocated HCU Pavilion to `(332, -579.5)` with **zero overlap**.
- **PHASE 2 (Navigation)**: Rebuilt exterior walk graph (**182 nodes / 573 edges**): **0 nodes inside buildings**, **0 wall crossings**, **406/406 all-pairs resolved**, **zero silent fallbacks**.
- **PHASE 7 (Benches)**: Relocated **2** benches outside building polygons (**0** benches inside buildings).
- **PHASE 8 (Materials & Cleanup)**: Named **45/45** materials in master GLB, eliminated undefined `map` warnings, disposed all `BufferGeometry` buffers on unmount, added 3D selection ring & label overlap culling.
