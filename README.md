# CRUX · Metallography Lab

A browser-based workbench for exploring grain-like regions and dark features in micrographs. Research preview 1.0. The bundled ferrite illustration demonstrates the controls. It is not a measured specimen.

## Explore the workbench

![CRUX showing the original ferrite illustration alongside a branching blue grain boundary trace](screenshots/workbench.jpg)

Click a boundary to start the trace there. The filmstrip lets you compare the source, contrast, edges and segmented regions.

| Region measurements | Defect review |
| --- | --- |
| [![Diameter histogram, area versus elongation plot and region table](screenshots/measurements.jpg)](screenshots/measurements.jpg) | [![Red rings flag dark features for review alongside the original illustration](screenshots/review.jpg)](screenshots/review.jpg) |
| Select a point to locate a region. Exclude a region to recalculate the distribution. | Inspect flagged spots against the source before deciding whether to keep them for review. |

The screenshots use the built-in demonstration image. Red rings indicate candidates only. [Read the measurement methods and limitations](METHODS.md).

## Run locally

On Windows with Python installed, double-click Preview.cmd and keep the terminal open. Open http://127.0.0.1:8511 if the browser does not start. Ctrl+C stops the server. Alternatively run `python -m http.server 8511 --bind 127.0.0.1 --directory docs` from the repository root. Use HTTP for the split files. The separate CRUX-Web.html download works directly from disk.

## Publish as a separate static website

1. Create an empty GitHub repository named CRUX-Web. Choose visibility deliberately. Review the included demo artwork for redistribution rights. Keep specimen images, notes and credentials out of the repository.
2. Open PowerShell inside the extracted CRUX-Web directory. Replace YOUR-ACCOUNT below. Review the staged file list before committing.

```powershell
git init -b main
git add -- docs tests .github .gitignore README.md METHODS.md Preview.cmd
git diff --cached --stat
git commit -m "Add CRUX browser metallography workbench"
git remote add origin https://github.com/YOUR-ACCOUNT/CRUX-Web.git
git push -u origin main
```

3. In repository Settings → Pages select GitHub Actions as the publishing source. Under Actions select Test and publish → Run workflow on main. A successful test precedes publication. Subsequent main pushes run the same workflow. Review the URL shown in the deployment job. Treat published assets as public.
4. For another static host, serve the contents of docs together. No build step, database, API key or server-side runtime is required. This package does not replace the Streamlit app or include its Gemini service.

## First analysis

1. Import a cropped PNG, JPEG or WebP. Use an opaque, lossless image where possible. Remove labels, borders and scale bars from the analysis field. Record the calibration before cropping without resizing.
2. Enter µm per original pixel. Alternatively use Measure scale bar, enter its known length and click both ends on Source. This tool does not mask the scale bar. Copy the scale to a clean crop before reporting.
3. Inspect each filmstrip view. Adjust contrast and polarity before exclusions or review. Click the trace to choose a new origin. The loupe shows three display pixels per analysis pixel.
4. Inspect region IDs or scatter points. Exclude obvious errors and document why. Review candidates separately. Use Project to enter notes and pin summaries. Pins are temporary. Save before switching images or closing the tab. Open a project through Project → Open project.
5. Report & images produces a print view and PNGs. The overlay captures the current playback position. Finish playback first for the entire network. The mask always contains the full skeleton. Use the two CSVs for numerical work. Print to PDF through the browser.
6. See METHODS.md and the searchable field key for interpretation.

## Checks

Python 3.12 with Playwright is only required for automated testing. In a clean environment run

```powershell
py -3.12 -m pip install playwright==1.56.0
py -3.12 -m playwright install chromium
py -3.12 tests/browser.py
```

The test starts its own loopback server. The site has no external script, analytics or image-upload service. Files downloaded by users may contain identifying details. Project JSON includes the analysis-resolution PNG and records, not the original high-resolution image. Open only trusted files. Browser decoding and processing use local memory and may block the interface on dense fields.
