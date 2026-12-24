# VELORA | Fashion commerce & AI styling studio

A responsive, AI-assisted fashion storefront portfolio project with an interactive 360-listing fictional catalogue, shopping workflows, and two real AI styling modes.

**Live storefront:** [Open VELORA](https://velora-fashion-studio.amit-9369.chatgpt.site)  
**GitHub Pages:** [Open the deployed source demo](https://priyanshuk9849.github.io/velora-fashion/)

## Features

- 360 illustrative listings: 36 design families × 9 colourways, 12 initial editorials, and 24 distinct campaign looks.
- Search, filters, category navigation, product details, variants, wishlist, cart, discount calculation, validated **demo** checkout and browser-local order history.
- Real generative garment try-on using [FASHN VTON 1.5](https://huggingface.co/fashn-ai/fashn-vton-1-5), with explicit photo-sharing consent, before/after preview and download. Uses the model author's free public GPU Space; availability and quota vary. Tops, bottoms and one-pieces supported, not actual fit or size prediction.
- Local MoveNet pose estimation (17 keypoints) through ONNX Runtime Web for accessory/2D outfit alignment, with adjustable layers.
- Responsive HTML/CSS/JavaScript; no framework build or secret key needed.

The product illustrations and sample person are generated for a fictional project. No actual orders, payments, inventory reservation, emails or shipping. Local order history contains simulated data. Photo generation only sends an image to the external model service after the visitor consents; the external service may retain uploads. Local 2D styling stays on the device.

## Run locally

Download the already-public, versioned demo artwork and model assets from the original VELORA deployment using the integrity-checked preparation script. No personal photos or credentials are included.

The assets are fetched on demand rather than stored as huge binary files in Git. The SHA-256 manifest pins the original asset bytes.

```sh
python prepare_assets.py
python -m http.server 8000
```

Open http://localhost:8000. The model weights and runtime load from the included assets. No Hugging Face token or paid API is bundled.

## Quality checks

```sh
node catalog.test.cjs
python prepare_assets.py
python verify_assets.py
```

The GitHub Actions workflow checks JavaScript parsing, catalog invariants, all public asset SHA-256 hashes and model checksums, then deploys only the web application files to GitHub Pages. [Development and actual verification history](DEVELOPMENT.md) includes prior browser tests and a real generated sample, not mocked generation. For live GPU generation, availability is controlled by Hugging Face.

## Model and asset attribution

- [MoveNet ONNX conversion](https://huggingface.co/Xenova/movenet-singlepose-lightning), pinned revision `1baf53634ad1a1b18749fd8ae205e6265c6077af`, Apache-2.0.
- ONNX Runtime Web 1.22.0, MIT; license and third-party notices downloaded into `assets/ai/`.
- FASHN VTON 1.5, Apache-2.0; invoked through its [official public demo Space](https://huggingface.co/spaces/fashn-ai/fashn-vton-1-5), not bundled or represented as an owned model.

An AI-assisted portfolio prototype for Priyanshu Shukla. This is not a production marketplace or a claim of professional client work.
