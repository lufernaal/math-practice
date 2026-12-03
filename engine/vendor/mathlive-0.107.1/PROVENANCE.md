# MathLive 0.107.1 — vendored assets

- Source: https://registry.npmjs.org/mathlive/-/mathlive-0.107.1.tgz (npm pack mathlive@0.107.1, 2026-12-03, by Claude)
- npm dist.integrity: sha512-CaE2eTwXLGXyOu1d+dIv10Vx98qNfHv9g4pBmqOtDJRPyELxbk9RZ2pT69cTRmOk7Yai/mpSBXQT2HwD/S32uQ==
- Independently recomputed over the downloaded tarball: identical.
- License: MIT (LICENSE.txt retained unmodified; package.json retained for metadata).
- Files copied unmodified from the tarball's package/: mathlive.min.js, fonts/*.woff2 (20 KaTeX fonts, layout preserved relative to mathlive.min.js), LICENSE.txt, package.json.
- Not copied: mathlive.js, *.mjs, SSR build, CSS files, README (unused by the engine).
- SHA256SUMS lists every vendored file. Verify with: (cd engine/vendor/mathlive-0.107.1 && sha256sum -c SHA256SUMS)
- Font notice: the 20 KaTeX_*.woff2 files come from the KaTeX fonts project (MIT, Copyright (c) 2018 Khan Academy). The MathLive tarball carries no separate font license, so `fonts/LICENSE-KaTeX-fonts.txt` was added (2026-12-03) with that project's MIT notice. It is the only file here that is not from the tarball.
