# Homepage bar station

- `layout.js`: positions of everything on the example station, in metres. The figures quoted on the page (9 and 7 stops, about 40 and 7 feet, 3 ft reach) are measured from this file.
- `station.src.js`: the Three.js model.
- `../station.min.js`: the bundle the page loads. Rebuild after a change:

```
npm i three@0.188.0 esbuild
npx esbuild assets/home/src/station.src.js --bundle --format=esm --minify --target=es2021 --legal-comments=eof --outfile=assets/home/station.min.js
```

- `../img/station-1.webp` to `station-6.webp`: stills of the same model, shown on phones, with reduced motion, without WebGL and without JavaScript.
