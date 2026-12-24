# Homepage bar model

- `layout.js`: positions of everything on the example station, in metres. The figures quoted on the page (9 and 7 stops, about 40 and 7 feet, 3 ft reach) are measured from this file.
- `station.src.js`: the interactive model (Three.js). It loads `../model/`.
- `render/lib.py`: the bar, its materials and lights in Blender 5.3 (Python module `bpy`).
- `render/room.py`: the hotel bar rendering. `render/lab.py`: the prep lab rendering.
- `render/model.py`: bakes the daylight into textures and exports the mesh. `render/pack.py` turns that into `../model/`.

Rebuild the script after a change to `layout.js` or `station.src.js`:

```
npm i three@0.188.0 esbuild
npx esbuild assets/home/src/station.src.js --bundle --format=esm --minify --target=es2021 --legal-comments=eof --outfile=assets/home/station.min.js
```

`../img/station-0.webp` to `station-6.webp` are stills of the same model, shown on phones, with reduced motion, without WebGL and without JavaScript.
