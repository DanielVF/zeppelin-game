# The plain around Milan

The southern part of the map, from about 37 km south of Argegno to the edge, holds Milan, thirty **two object towns** and the farmland between them.

## Two object towns

A two object town is a quick town. Its church and one other building are modelled from photographs. Every other building is a shared house or court block, packed tightly around those two by [compact.js](../src/towns/compact.js). Distances inside the town are compressed so that both objects stand close together. The house pattern, the lanes and the piazza do not follow the real street plan.

| Group | Towns | Notes |
| --- | --- | --- |
| West | Busto Arsizio, Legnano, Castano Primo, Cuggiono, Magenta, Trecate | [plain-west.md](plain-west.md) |
| Canals | Rho, Cusago, Gaggiano, Abbiategrasso, Corsico, Rozzano | [plain-canal.md](plain-canal.md) |
| North and east of Milan | Bollate, Cinisello Balsamo, Sesto San Giovanni, Cernusco sul Naviglio, Gorgonzola, Melzo | [plain-north.md](plain-north.md) |
| South | Chiaravalle Milanese, Opera, San Giuliano Milanese, Peschiera Borromeo, Paullo, Pandino | [plain-south.md](plain-south.md) |
| Adda | Trezzo sull'Adda, Cassano d'Adda, Rivolta d'Adda, Treviglio, Caravaggio, Urgnano | [plain-adda.md](plain-adda.md) |

The [town checklist](town-coverage.md#two-object-towns-30) names both objects in each town. Town positions are place nodes © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0, read in December 2026. Chiaravalle uses the position of its abbey.

Crema and Melegnano are left out because they lie on or just past the southern edge of the map.

### Add or change one

1. Append the town to `src/settlements.js`. Keep the order: saved flights refer to towns by number.
2. Add a `compact(name, {…})` entry to one of the `src/towns/plain-*.js` files, and a `{church, other}` pair of drawing functions to the matching `-details.js` file. Each model is drawn around its own centre with its front towards −z and its foundations taken down to `foot`.
3. Check it without a browser: `node scripts/town-render.mjs out.png "Town name" close,35,90,35`. The script lists the other views at the top. It draws no haze. In flight the blue air turns dark pinkish brick purple from about 1 km, so keep brick walls orange and fairly light, near `#c08355`.
4. Run `node scripts/town-coverage.js > data/town-coverage.md` and the tests. A town must stay under 33,000 vertices.

## Farmland

[landuse.js](../src/landuse.js) decides what grows where south of −32,500 m north. North of −35,500 m it blends into the older hill farms.

- **Source.** Regione Lombardia and ERSAF, [land use from the 1954 GAI air survey](https://www.cartografia.servizirl.it/arcgis1/rest/services/territorio/dusafgai/MapServer) (DUSAF GAI), read in December 2026. The region publishes [later editions](https://www.dati.lombardia.it/d/7rae-fng6) under CC BY 4.0. No separate licence statement was found for the 1954 edition. `scripts/build-landuse.py` reduces about 21,000 polygons to a 200 m grid.
- **Why 1954.** It is the oldest digital land use map found for the area. Of the area it covers here, 86% was arable and 1% each meadow and rice, while woods and scrub took about 4%, mostly along the Ticino and Adda and on the Groane heath. Forest on the open plain would be wrong for 1900 too.
- **Changes towards 1900.** Suburbs, factories and roads of 1954 take the use of the land next to them. Malpensa airfield becomes heath again.
- **Water meadows.** *Marcite* covered about 25,000 ha at the start of the twentieth century, half of them in the provinces of Milan and Lodi ([after Soresi, 1914](https://www.agrariansciences.it/2025/04/lingegno-dellacqua-le-marcite-lombarde.html)). The 1954 survey shows only 470 ha here. The game mixes them back in, most densely south of Milan.
- **Watered and dry land.** Below the belt of springs that crosses the plain just north of Milan, fields are larger and greener with poplars along the ditches. Above it they are small, with mulberries and more grain. The line of the belt, the crop shares and the tree species are approximate and not taken from a map.
- **West of the Ticino.** The survey stops at the Lombard border. Around Trecate the game assumes rice mixed with other crops.
- **Canal.** The [Villoresi canal](https://it.wikipedia.org/wiki/Canale_Villoresi) was finished by 1890. The land it watered still uses the dry pattern.

The 1911 *Catasto agrario* for Lombardy has crop areas from the period. Its publisher refused automated downloads, so it was not used.

Rebuild with `.venv/bin/python scripts/build-landuse.py WORK --fetch`. It takes under a minute.
