# Lake Como field guide · data and methods

The [field guide](../fog_and_clould.md) uses two different kinds of numbers. These notes separate published regional observations from calculations made on the flight map. The [print edition](../fog_and_clould.pdf) fixes the pagination at 20 A4 pages. Relative project links are available in Markdown.

## Regional observations

[Regional comparisons](lugano.csv) cover January, April, July and October at Lugano–Agno (LSZA), Switzerland. Source courtesy of C. Schmutz, D. Schmuki, P. Ambrosetti, M. Gaia and S. Rohling, [MeteoSwiss working report 205, *Aeronautical Climatological Information Lugano LSZA* (2004)](https://www.meteoswiss.admin.ch/dam/jcr:a272635f-9a34-4db5-b575-b3f444019e0f/aeronauticalclimatologicalinformationluganolsza.pdf). Check the printed pages below. The PDF page index runs two ahead.

- The sample consists of half-hourly aerodrome reports over 1993–2002. See p. 4 for observation gaps. Percentages use available observations in the stated interval. Zeroes retain the source rounding. Unavailability varies by field.
- Fog columns come from §6.7 on p. 79. They exclude shallow and vicinity fog. Times are UTC. The last interval ends at 15 UTC. The table on page 3 of the guide gives missing fractions by time across months.
- Whole-month visibility below 5 km comes from §3.1.2 on p. 49. Rain, snow and haze can contribute. Whole-month broken or overcast ceiling below 1,000 ft above the airfield comes from §3.2.2 on p. 56. The two NA columns give missing percentages for those categories.
- These selected statistics serve as a historical comparison. They cannot estimate the probability for a specific day, represent an overnight census, establish a trend or describe the water surface at Como. The percentage of reports differs from the percentage of days with any fog.

For the Italian side, [PLINIUS, §2.2](https://diazilla.com/doc/327696/progetto-plinius-lago-di-como) reports the Blevio and Argegno water profiles and the [province climate study, §6.4](https://manualzilla.com/doc/6109706/studio-climatologico-della-provincia-di-como) describes the winds. These links are searchable transcriptions. The [University of Western Australia thesis record](https://research-repository.uwa.edu.au/en/publications/physical-and-cultural-flows-of-lake-como-italy-cross-current-stud/) identifies the wind roses, water measurements and study methods cited in the text. [The PNAS paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC3340102/) links the measurements to local knowledge.

## Reproducing the map calculations

From the repository root with Node.js 22, run `node docs/fog_cloulds_wind/sample.mjs`. This regenerates [sun.csv](sun.csv) and [sections.csv](sections.csv) from the checked-out terrain, tracks and solar code. Changes to those inputs can change the results. The illustrations and printed tables are snapshots.

- Eight origins use metres east and north of the [survey origin](../../data/README.md). Seven are on the two flight tracks. The upper lake comparison is at (9000, 22000). All heights refer to the 198 m lake datum.
- The section profiles run west to east from −8 km to +8 km at 50 m intervals. [Brienno](brienno.png) shows the inner ±3.5 km. For the distances on page 10, start at offset zero and find the first terrain **greater than** each layer boundary in each direction. The line joining samples is for legibility. The example cloud is hypothetical.
- Sun samples start at the project's approximate flat-horizon dawn, at one-minute intervals through dusk. The point is 2 m above the water. Each ray uses the unit solar direction from the game. Terrain blocks the centre of the sun when any sampled ground exceeds ray height within 15 km. Times are displayed to the minute in Europe/Rome and include the effect of summer time. Lit minutes count unobstructed samples even with intervening shade.
- [The map](lario.png) covers a 49 km wide window. The shading combines elevation and a diagonal gradient for readability. Gold lines join the project track points. Water and town locations © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via OpenFreeMap, ODbL 1.0. See [project map sources](../../data/README.md) and [Mapzen, EU-DEM and other elevation credits](../../public/elevation-credits.txt).

## Photographs

[photos.csv](photos.csv) maps each 250-pixel Wikimedia Commons thumbnail to the full file title, author, original file page and selected Creative Commons license. The JPEGs are the supplied Commons thumbnails, with no cropping, recolouring or compositing. Licenses apply to the individual photographs. Dates in captions come from the file records. A view identifies visible form and geometry. It cannot alone establish wind, optical range, droplet size or formation mechanism.
