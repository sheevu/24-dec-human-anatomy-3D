# Model changes and attribution

The web atlas includes adapted Z-Anatomy meshes from [sheevu/human-anatomy-3d](https://github.com/sheevu/human-anatomy-3d/tree/115173ddb553939f93f086a95756b97d42e33aaf/Copy%20project/public/models/atlas), commit 115173ddb553939f93f086a95756b97d42e33aaf. The visceral atlas manifest credits [Z-Anatomy](https://github.com/Z-Anatomy/Models-of-human-anatomy), licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Derived models are distributed under CC BY-SA 4.0. BodyParts3D, Copyright 2008 Life Science Integrated Database Center, licensed under [CC BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/). See LICENSE-MODELS.md and THIRD_PARTY_NOTICES.md for underlying credits.

These twelve primitives from viscera.glb replace lower triangle count surfaces in the digestive, respiratory and urogenital GLBs. Their atlas identifiers are recorded in node extras. Coordinates were scaled and translated into the host frame, with original structure names preserved. Each bounding-box center and extent was checked against the host mesh within 0.5 and 1 mm respectively. This is geometric registration, not independent clinical validation. The donor repository's application code, patient features and authentication were not imported.

Structure / original triangles / upgraded triangles

- Sigmoid colon 1248 1665
- Duodenum 636 1750
- Tongue 248 682
- Uvula of palate 546 1502
- Pancreas 1900 4000
- Epiglottis 1228 3376
- Trachea 1730 4000
- Gallbladder 262 722
- Adenohypophysis 247 680
- Pineal gland 230 634
- Corpus cavernosum of penis 468 1288
- Glans penis 505 1391

To reproduce from the unmodified Human Almanac 3D model files at 59384e8, install NumPy and run python3 tool/import_sheevu.py /path/to/viscera.glb /path/to/manifest.json from the project root. The importer checks the GLB against the manifest. The web package is already built.
