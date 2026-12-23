# DataFlux AI | Interactive analytics studio

## Run locally

On Windows install 64-bit Python 3.11 or 3.12 with Python on PATH, extract the archive and double-click start.bat. The launcher creates a local virtual environment and installs dependencies. Allow time and internet access on first launch. Keep the terminal open, then visit http://127.0.0.1:8000. Press Ctrl+C to stop.

The demo login page accepts username `analyst@dataos.ai` and password `analyst123`.

For macOS or Linux run these commands in the extracted directory.

    python3 -m venv .venv
    source .venv/bin/activate
    python -m pip install -r requirements.txt
    python run_platform.py

Run tests with python -m unittest discover -s tests. The web interface loads its main libraries locally. Third-party notices are in frontend/js/vendor.

## Three-minute demo

1. Open ecommerce_sales. Drag the 3D surface or focus it and use left/right arrow keys. Switch to 2D for individual points. Change Y to Quantity. The 3D surface uses a 48-interval grid, Gaussian smoothing and square-root scaled relative density. Height shows clustering, not profit. Each axis spans its own observed range. Missing pairs are omitted.
2. Change Breakdown to Region. Search Mumbai in the table and export CSV. Search and sorting affect only the table and export. Export includes all matching pages. Formula-like text is prefixed with an apostrophe. Sparklines show totals in consecutive row groups.
3. Open What-if lab and select Sales. Adjust the per-unit and volume changes. The model multiplies the observed sum by both factors. Use additive measures only. This is a scenario calculation, not a forecast.
4. Switch to Data quality for nulls, exact duplicate rows, distinct values and numeric ranges. Use the existing ETL studio for transformations.
5. Upload a trusted local CSV, JSON, XLSX or Parquet file. The overview, quality report and lab use the first 10,000 rows and 100 columns. The backend reads the entire file into memory. Uploaded CSV copies remain in storage/datasets after shutdown. The live catalog resets on restart.

## Project layout

The FastAPI routes are in backend/server/app.py. Frontend changes are in frontend/index.html, css/studio.css and js/app.js, studio.js and surface.js. The demo HTML is a separate, sample-only edition of the three new views.

This is a local student prototype. Use sample or non-sensitive data. Existing payment, security and AI modules are demonstration features. Do not expose the server publicly or use real card details. Deployment templates from the original project have not been tested.
