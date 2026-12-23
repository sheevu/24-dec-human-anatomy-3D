# 24-dec-human-anatomy-3D
Interactive 3D human anatomy visualization web app featuring an immersive exploration style, organ highlighting, and authentic lab report viewing.

## Run the web app

Use Node.js 22 or 24 with npm.

```sh
npm ci
npm run build
npm start
```

Open http://127.0.0.1:3000/ for Lab explorer and http://127.0.0.1:3000/?atlas for the full atlas. Try the built-in fictional results or sample-report.csv. The build validates the static site, ten GLB models, local PDF and OCR resources, and report parsing. All browser libraries are vendored. There are no npm runtime dependencies, database credentials or environment variables.

## Deploy on Vercel

Import this repository with the repository root as the project directory, framework preset Other and the main branch for production. vercel.json selects npm run build and serves public/. No installation step is required on Vercel. The model importer is an optional offline developer tool and is not used by the build.

## Privacy and scope

Reports are read in browser memory. Do not commit real reports, patient details or API keys. Check all extracted results against the original document. For education only — not for clinical/diagnostic use.

See [lab workflow](LAB-EXPLORER.md), [verification and limitations](CHECKS.md), [model credits](LICENSE-MODELS.md) and [adapted surfaces](LICENSE-SHEEVU.md). Based on [Human Almanac 3D](https://github.com/Ahmetreis4666/human-almanac-3d) and [sheevu's anatomy repository](https://github.com/sheevu/human-anatomy-3d).
