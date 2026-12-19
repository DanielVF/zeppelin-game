# Nesso terrain trial

Open `/towns.html?town=Nesso` in the development server. Switch between Water level, Gondola and Aerial to inspect the arch and the ravine. Press H to hide the controls.

## Source and checks

The [Regione Lombardia 2015 DTM](https://geodati.gov.it/geoportale/visualizzazione-metadati/scheda-metadati?metadataid=r_lombar%3Adfc98d60-5f02-4a2b-8113-5ad24cc53a9c) is a terrain product with 5 m cells. See [credits and changes](../public/elevation-credits.txt). The local grid spans 600 m from east −5125 to −4525 and north −4115 to −3515. It includes an 85 m transition to the regional map. The horizontal datum follows the game's projection and lake level is 198 m above sea level.

To rebuild, extract [DTM5_RL.zip](https://www.cartografia.servizirl.it/download/DTM5_RL.zip) with its IMG and IGE files together. Install numpy, scipy, pyproj and rasterio for the offline build and run

```sh
python3 scripts/build-nesso.py /path/to/DTM5_RL.img
node --test test/nesso.test.js
```

The script reports anomalies before filtering. In the 127 × 127 samples including the halo, 71 were more than 3 m above the median of a 5 × 5 neighbourhood. Only three local maxima in the inset were both above 201 m and more than 1 m above the median. Their surrounding samples showed rounded rises without abrupt roof edges. The filter caps departures at ±3 m and applies a Gaussian with a 3.25 m standard deviation before quantization. Broad artificial terraces can survive this check. The modern survey cannot establish the exact 1911 topography.

The 121 × 121 quarter-metre grid uses 29,282 bytes decoded. Each sample stores its difference from the plane predicted by the west, south and southwest samples. A unary magnitude and optional sign take 5,788 bytes after Base64 encoding. A synchronous decoder runs once per JS context without a network request or a decompression library.

## Reconstruction

[Ponte della Civera](https://commons.wikimedia.org/wiki/Category:Ponte_della_Civera) anchors the local axes. The regional survey resolves the valley but smooths the narrow channel. The inlet, stepped stream bed, waterfall, bridge, houses and waterfront terraces are artistic approximations. The water ribbon is static. The stream bed and bank are shared by the terrain mesh and flight sampler. The bridge and buildings use the game's separate scenery system. Subdivision down to 1.6 m along the ravine represents the reconstructed shape, without implying that level of survey accuracy.
