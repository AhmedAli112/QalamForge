# QalamForge — Arabic Calligraphy Brush Simulator

A high-performance web app for realistic Arabic calligraphy painting with pressure-sensitive brush dynamics, wet ink simulation, stroke smoothing, and a professional art workflow.

## Features

- **Realistic qalam-style brush simulation**
  - Pressure, velocity, and angle-driven nib footprint
  - Elliptical nib model with directional deformation
  - Ink loading + gradual depletion and refill
  - Wetness, flow, edge darkening, and subtle fiber/noise texture
- **Professional painting experience**
  - Large performance-optimized canvas
  - Smoothing and interpolation for clean curves
  - Undo/redo stack
  - Layer-like paper/ink controls
  - Export to PNG
- **Top-tier performance architecture**
  - Main-thread input handling + batched rendering
  - Offscreen render targets and incremental composition
  - Typed-array backed brush masks (cached by size/angle bucket)
  - Adaptive stamp spacing to balance quality and FPS

## Getting Started

This project is dependency-free and runs directly in the browser.

1. Open `index.html` in a modern Chromium/Firefox browser.
2. Prefer a pen tablet for pressure support via Pointer Events (`pressure`, `tiltX`, `tiltY`).
3. Start painting.

## Controls

- **Draw:** Pen / mouse drag
- **Undo:** `Ctrl+Z`
- **Redo:** `Ctrl+Shift+Z` or `Ctrl+Y`
- **Clear:** Toolbar button
- **Export PNG:** Toolbar button

## Project Structure

- `index.html` — App shell + UI controls
- `styles.css` — Professional UI and responsive layout
- `src/app.js` — Simulation engine, rendering loop, and interaction logic

## Technical Notes

The simulator uses a *stamp-based physically-inspired brush model*:

- Point stream from pointer movement is smoothed (1€-style low-pass + interpolation).
- Continuous stroke is reconstructed by spacing stamps relative to nib size and velocity.
- Each stamp's opacity and spread are computed from pressure, speed, wetness, and ink level.
- Edge-darkening approximates capillary absorption behavior on paper.
- Paper grain modulation is precomputed and sampled at stamp placement.

## Roadmap

- [ ] WebGL/WebGPU path for even larger canvases and multi-layer blending
- [ ] Replayable vector stroke model with editable control points
- [ ] Custom brush presets and import/export
- [ ] Arabic script guideline overlays (naskh/thuluth proportions)

