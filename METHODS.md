# Analysis record and limits

## Implemented

- Local import, illustration, image scale entry and two-point ruler, contrast and polarity adjustment, branching trace with seed selection, playback and reduced-motion support, filmstrip, pointer loupe.
- Region and candidate overlays, linked data tables, manual exclusions, candidate review states, diameter histogram, elongation scatter, summary statistics, percentiles and searchable key.
- Project notes, in-tab field comparison, JSON save and restore, CSV tables, mask and view PNGs, printable report, responsive styling, test script and static deployment workflow.

## Measurement model

The browser decodes the source, composites transparency over white and limits the longest analysis dimension to 1,200 pixels. Input limit is 24,000,000 bytes, 40 million pixels, at least 64 pixels per side and at most 40:1 aspect ratio. This is an 8-bit display workflow. Grayscale uses rounded 0.299 R + 0.587 G + 0.114 B.

A local 21 × 21 mean, clipped at the edges, supplies a signed intensity threshold. Short eight-connected edge components below max(26, 0.06 × analysis width) pixels are removed. Four-connected interiors of at least 20 pixels that avoid the frame are measured before thinning. The thinned mask supplies an eight-neighbor breadth-first playback. Disconnected components have separate starts. Animation timing is illustrative.

For square source pixels with scale s, analysis area per pixel is s² × (source width / preview width) × (source height / preview height). Without calibration use s = 1 in source pixels. The equivalent circle diameter is 2√(area / π). Average diameters individually. Axis ratio is the square root of the covariance eigenvalue ratio with pixel footprint correction. Coordinates start at the upper left. Sample SD divides squared deviations by n − 1. CV is 100 × SD / mean. Percentiles interpolate sorted diameters at index (n − 1)p. A dash means unavailable. The small sample prompt below 30 is a UI reminder only.

Dark features require intensity below 108 and more than 58 levels below local mean. Eight-connected objects must contain at least six pixels and at most 0.6% of the field, avoid a three-pixel margin and fill at least 43% of their bounding box. Box ratios below 1.8 indicate roundish candidates. Ratios at least 3 with at least 12 pixels indicate linear candidates. This is orientation sensitive. Review decisions do not change raw flags. A candidate is not evidence of a confirmed pore, crack or dislocation.

## Verification and remaining work

A synthetic 40 × 40 pixel interior at 0.5 µm per pixel gives area 400 µm², diameter 40 / √π µm and axis ratio 1. The browser test also exercises the interface. It does not validate segmentation on experimental images.

Before quantitative laboratory use, acquire representative labeled fields, record preparation and instrument calibration, compare with independent manual counts, quantify split and merge errors, assess threshold sensitivity and repeatability across operators, and document uncertainty. Frame exclusion biases size estimates. Do not claim ASTM compliance, true porosity, phase identity, dislocation detection or mechanical properties. No external AI inference is performed.

Future extensions requiring additional work include native calibrated microscopy TIFF and metadata, full-resolution tiled analysis, manual split and merge edits, batch statistics across independently sampled fields, and cross-browser, accessibility and performance audits. No production certification is implied.
