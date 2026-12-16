# Lake Como map sources

The 80 × 80 km region is centered at 45.899° N, 9.218° E. Coordinates in the game are metres east and north of a survey origin at 45.945° N, 9.218° E near the departure latitude. Elevations are relative to Lake Como at 198 m above sea level. See [elevation credits](../public/elevation-credits.txt) for the modern 50 m grid and rebuild command.

[population.csv](population.csv) contains selected municipal population series for 1911 in Italy and 1910 in Switzerland. The source URL for each row points to the demographic history used. Italian series come from the census graphs on Italian Wikipedia. Lugano and Bellinzona use the Historical Dictionary of Switzerland. Municipal boundaries may reflect later mergers. Numbers represent municipalities, not individual built-up centers. The file includes one place outside the flight boundary.

The in-game selection in src/settlements.js uses approximate modern town centers, preferring nearby OpenStreetMap place labels. Small clusters of existing models represent relative size, with a cap on large towns. Individual buildings, docks, routes and street layouts are illustrative.

Shorelines and place points © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), via [OpenFreeMap](https://openfreemap.org/) planet 20261214_190122_pt. The derived map data in src/lakes.js and src/settlements.js is available under ODbL 1.0. The water polygons combine zoom 11 tiles x 1073–1079 and y 726–732, clipped to 40.1 km from the survey origin along each axis. A 65 m morphological opening separates rivers and narrow channels, and 12 m simplification reduces shoreline detail. Small water bodies are omitted. Secondary lake levels are approximate.
