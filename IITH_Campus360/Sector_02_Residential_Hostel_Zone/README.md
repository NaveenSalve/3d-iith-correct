# IITH Campus360 — Sector 02: Residential & Hostel Zone

Geographically aligned 3D reconstruction of the Indian Institute of Technology Hyderabad (Kandi, Sangareddy) hostel zone.

- **Coordinate Datum**: Origin `17.5922973° N, 78.1237173° E` (`+X` East, `+Y` Up, `-Z` North).
- **Official PDF Map Note**: Official schematic PDF map has North pointing RIGHT; all vectors here are registered true North-Up (`-Z`).
- **Primary Geometry**: Live OpenStreetMap Overpass footprints (25 buildings, 78 roads/paths, 14 benches, 46 walk graph nodes/edges).
- **HCU Inventory Discrepancy**: Official homepage states *"23 hostel blocks (16 boys and 6 girls)"* (sum = 22, not 23). Detailed list contains 8 girls + 16 boys entries with `KAPILA` listed in both (23 unique names / 24 list entries).
- **OSM Data Quirks**:
  1. New Hostel ways `1270804253–1270804260` share copy-pasted tag `addr:housename="Gargi"`.
  2. `Ramanuja Hostel` appears twice (`way/1270804258` 10F leaf vs `way/1021365358` east box, marked `PENDING_VERIFICATION`).
  3. Old Hostel Blocks C, D, F, G lack scholar names in OSM (`PARTIALLY_VERIFIED`).
- **Architectural Separation**:
  - **New Hostels (8 × 10F GMP)**: White-plastered leaf shells + signature rust-red 45° precast vertical louvers.
  - **Old Hostels (8 × 6F)**: Fair-faced board-formed concrete with continuous horizontal sun-breakers.
  - **Old Girls Hostels (Maitreyi & Gargi, 2 × 6F)**: Curved warm plaster shells.
  - **Wet Canteen & NESCAFÉ**: Schematic kiosks clearly marked `PENDING_VERIFICATION`.
- **Missing Input Archives**: `IITH_Campus360_Buildings.glb` and `IITH_Campus360_First_Asset_Collection.zip` are not present in this workspace.
- **Sector 01 Status**: On hold and untouched.
