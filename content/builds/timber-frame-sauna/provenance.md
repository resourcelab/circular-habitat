# Provenance: Timber frame sauna (adapted shell)

> **Safety note:** Check your own local building rules before you start — for example BR18 in Denmark — and consult a qualified builder.

| Field | Value |
|---|---|
| Shell source | Guest Studio (240 sf) |
| Source URL | https://www.openbuildinginstitute.org/portfolio/studio-12x16/ (read 2 Dec 2026) |
| Module pages used | /portfolio/wall-insulated-4ft/, /portfolio/wall-glazed-4ft/, /portfolio/door-double/, /portfolio/door/, /portfolio/window/, /portfolio/roof-insulated/, /portfolio/stemwall/ (all under https://www.openbuildinginstitute.org) |
| Author | Catarina Mota ("Designed by"), Open Building Institute |
| License | Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0) |
| License link | https://creativecommons.org/licenses/by-sa/4.0/ |
| Where the license is stated | Footer widget on every OBI page, including the Guest Studio page: "Content by Open Building Institute is licensed under a Creative Commons Attribution-ShareAlike 4.0 International License" (rel="license" link to creativecommons.org/licenses/by-sa/4.0/). The license page (https://www.openbuildinginstitute.org/license/) says: "All module and structure designs on this website, as well as instructionals, are publicly available under a CC-BY-SA license" and "The Open Building Institute reserves, however, the use of its name and logo to authorized agents." |
| Required attribution | Guest Studio (240 sf), designed by Catarina Mota, Open Building Institute, CC BY-SA 4.0, with a link to the source and the license, and a note of changes |
| Our license for this build | **CC BY-SA 4.0** (share-alike). Not CC0 |

## Base selection

1. **WikiHouse Skylark (checked first, not used).** https://github.com/wikihouseproject/Skylark (commit abaa9d9, 5 Nov 2026). The README License section says "This work is licensed under a Creative Commons Attribution-ShareAlike 4.0 International License", and Open Systems Lab maintains it. Verified. We didn't use it because the repository is a library of CNC block files (Skylark 150 floors, walls, roofs, openings, ties, and a design kit) with no stated building, shell, overall dimensions or assembly sequence. Making a sauna shell from it would mean choosing a block layout ourselves, which breaks the "use only the shell's stated dimensions and parts" rule.
   - License issue: every block folder also contains `wikihouse_terms_and_conditions.md`, which says "By using this information you agree to the full WikiHouse Terms of Use" (https://www.wikihouse.cc/terms). A WikiHouse community thread ("Revocable licence", May 2024) points out that those terms call the website licence revocable, and asks for the README to be clarified. The WikiHouse team replied that the CC license itself isn't revocable. The WikiHouse name is also reserved for approved manufacturers.
2. **OBI Guest Studio (used).** It's the most complete *defined* open timber shell in the pipeline log: a named building with a stated module list, module dimensions, tools and procedures. The pipeline log recorded its license as "CC BY-SA (version not stated)". The site footer states version 4.0, so the log entry has been corrected.

## What we changed

- Recorded the Guest Studio's stated module list, module dimensions (from the module pages), materials categories, tools, prototype and test status, and listed procedures in English, in the Circular Habitat build format.
- Re-labelled the shell as the base for a timber frame sauna. We didn't change the shell design.
- Marked every sauna-specific detail **[Not in source: sauna-specific]**: stove choice and clearances, heat and vapour barrier, insulation, ventilation, benches, chimney/flue, door, floor drainage, electrical, lining and room layout. We didn't invent any of them.
- Added the safety note, the license notice and gap markers. We noted the 240 sf title vs the "12x16" URL slug inconsistency.
- Downloaded the two render images unmodified, with their original filenames.

## Gaps in the source

- The Guest Studio 3D model link (Google Drive) returns 404, so there are no dimensioned drawings, module counts or layout.
- The module "Build Instructions" entries have no links, and the five procedures (Foundation, Sill Plate, Bond Beam, CEB Floor, Insulated Triangle Sections) aren't published as reachable pages.
- Most modules are marked "Prototyped: no / Tested: no".
