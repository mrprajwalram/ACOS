# Assets

**ACOS Documentation Assets**

---

## Purpose

This directory contains shared assets used across ACOS documentation: diagrams, images, logos, icons, chart templates, and reusable visual elements that maintain visual consistency across all documentation surfaces.

## Scope

Assets covers: architectural diagram source files, exported image assets (PNG, SVG), brand elements, icon libraries, and diagram templates used in ACOS documentation.

## Contents

Assets will be added to this directory as documentation is produced. Standard conventions:

- Diagrams: use descriptive filenames, e.g., `acos-system-topology.svg`
- Source files: store Excalidraw, Draw.io, or Mermaid source alongside exported images
- Images: prefer SVG for diagrams (scalable); PNG for screenshots
- Organise by section if the asset count grows: `assets/architecture/`, `assets/product/`, etc.

## Navigation

- **Parent:** [Documentation Root](../README.md)

## Asset Conventions

| Type | Format | Naming |
|------|--------|--------|
| Architecture diagrams | SVG / PNG | `{section}-{topic}-diagram.svg` |
| Screenshots | PNG | `{feature}-screenshot.png` |
| Brand assets | SVG | `acos-{asset-name}.svg` |
| Diagram sources | `.excalidraw` / `.drawio` | Same base name as exported file |
