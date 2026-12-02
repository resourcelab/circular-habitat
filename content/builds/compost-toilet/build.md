---
title: "Mobile compost toilet"
slug: compost-toilet
language: en
building_type: bathroom
style: stick-framing   # light timber frame with bolted board panels, as described by the source
materials:
  - timber
  - reclaimed-pallet-timber
  - plywood
  - corrugated-pe-sheet
footprint:
  as_stated_in_source: "Not stated as a footprint. Panel widths printed on the drawings: front/back 80 cm, side panels 100 cm."
  source: not_stated
size_class: under_20m2   # derived only from the panel sizes above; no footprint is stated
difficulty: null   # [Not in source]; to be assigned in pipeline review
plan_files:
  - {path: "plans/180218_CB Anleitung Kompost-Toiletten.pdf", kind: guide, title: "Original guide (German, 16 pages)"}
  - {path: "plans/180218_CB Anleitung Kompost-Toiletten.odt", kind: guide_source, title: "Editable guide (LibreOffice, German)"}
  - {path: "plans/drawings/Front.png", kind: part_drawing, title: "Front panel"}
  - {path: "plans/drawings/Rücken.png", kind: part_drawing, title: "Back panel"}
  - {path: "plans/drawings/Seitenteil.png", kind: part_drawing, title: "Side panel"}
  - {path: "plans/drawings/Mittelteil.png", kind: part_drawing, title: "Middle insert"}
  - {path: "plans/drawings/Boden.png", kind: part_drawing, title: "Floor plate"}
  - {path: "plans/drawings/Sitzplatte.png", kind: part_drawing, title: "Seat plate"}
  - {path: "plans/drawings/Dach.png", kind: part_drawing, title: "Roof"}
  - {path: "plans/drawings/Türe.png", kind: part_drawing, title: "Door"}
  - {path: "plans/drawings/", kind: editable_drawings, title: "Editable drawings (.odg, LibreOffice Draw)"}
materials_list: materials.csv
tools_list: tools.csv
manual: manual.md
safety_note_id: standard-v1
our_content_license: cc0-1.0
source_url: "https://github.com/stianchris/Mobile-Kompoletten"
original_author: "GitHub user stianchris (PDF author field: christian)"
source_license: cc0-1.0
required_attribution: ""
adaptation_notes: "Faithful English translation of the German guide v0.1; drawing dimensions transcribed; gaps and source inconsistencies flagged; nothing added to the design."
gaps_flagged:
  - {field: operation, note: "Compost toilet operation and composting: not in source (source refers to KanTe webinar)"}
  - {field: materials_list, note: "Duplicate 200x10-20x2 board row; total quantity not in source"}
  - {field: materials_list, note: "Unit of plywood thickness (printed 15) not in source"}
  - {field: manual_steps, note: "Door text says 2.30 m side boards; drawing shows 180 cm door; not resolved in source"}
  - {field: manual_steps, note: "Hinge screws printed 'at least 60 cm'; likely mm, not confirmed in source"}
  - {field: manual_steps, note: "Ground preparation, anchoring, ventilation, bolt tightening: not in source"}
  - {field: difficulty, note: "not in source"}
pipeline_status: under_review
pipeline_log_status: "manual drafted (2 Dec 2026)"
---

# Mobile compost toilet

> **Safety note:** Check your own local building rules before you start — for example BR18 in Denmark — and consult a qualified builder.

A mobile, urine-diverting dry toilet hut that bolts together from seven parts: front (with door), back, two side panels, a middle insert, a floor plate, a seat plate and a loose roof of transparent corrugated sheet. It goes up and comes down without tools, using bolts and wing nuts, and neighbouring toilets can share a side panel. The source designed it around materials that are easy to get for free, such as pallet timber.

Inside, a urine separator under the seat drains through a hose to a 50 l canister, and solids collect in a 60 l drum loaded from the back. The floor sits at 60 cm, so you need pallet steps.

- **Source:** *Mobile Kompost-Toilette – Eine Open-Source-Anleitung, Version 0.1* by GitHub user stianchris, from a workshop at the Pflanzstelle in Köln-Kalk.
- **License:** the source is CC0 1.0 and so is our translation.
- **What's in this package:** the English manual (`manual.md`), the materials (`materials.csv`) and tools (`tools.csv`) lists, the provenance (`provenance.md`), and the original German guide and drawings in `plans/`.
- **Main gaps:** the source doesn't explain how to run a compost toilet, and it has a few inconsistencies (door height, a duplicated board row, hinge screw length). All of them are flagged in the manual.
