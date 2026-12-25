# Rivers and canals

The map carries 3,600 km of rivers, mountain streams and canals: the Adda, Mera, Ticino, Brembo, Serio, Lambro, Seveso, Olona, the streams that fall to the lakes, and the canals of Milan. `src/rivers.js` reads them from the generated `src/rivers-data.js`.

## Sources

- Courses, widths and banks © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), through the Overpass API in December 2026. `src/rivers-data.js` is a derived database under the same licence.
- Inside the 1898 survey limit of Milan the courses come from [milan/water.json](milan/water.json). This includes the Cerchia dei Navigli, the inner canal ring that passed a few hundred metres from the Duomo until it was covered in 1929–30, with the Martesana, San Marco, the Conca di Viarenna, the Darsena, the Naviglio Grande and the Naviglio Pavese.
- Water levels use the Regione Lombardia [DTM 5X5](https://www.cartografia.servizirl.it/) (CC BY 4.0), and Skadi tiles outside Lombardy. See the [elevation credits](../public/elevation-credits.txt).

## Choices

- Canals built in the twentieth century are left out. Reaches that are culverted today run open. Other modern changes to the rivers remain, so the courses are not a survey of 1898.
- Levels only ever fall downstream and meet the lakes at the game's lake level. The 5 m model sets the river levels, except along the Swiss border, where it holds false heights and the game's own grid is used. Where the two disagree the river cuts through a rise and is not carried over a dip. The land keeps its 50 m grid, with each channel cut into it.
- A river does not stop in open country. Where its name or tag ends, it follows whatever water the map shows next, ditches included. Where the map shows none, `scripts/river_network.py` finds the way down over the elevation model to the next river, canal or lake. On the plain these links follow the general fall of the land. They are plausible courses, not surveyed ones. Named fragments that belong to no river are left out.
- The game's shoreline is simplified. River mouths curve on from the mapped end to meet it squarely. Only rivers at lake level start from a lake. Brooks that rise beside one do not.
- Reaches are joined through culverts and run as one line from source to confluence. Hairpins and square corners are rounded, and ruled channels are given a slow wander of up to about 40 m. Rivers with mapped banks, canals and the reaches in towns stay where they are.
- Rivers inside town footprints and the Milan limit are copied unchanged from the committed `src/rivers-data.js`, with their levels, so that buildings and quays still fit. To redraw one, change that file or `keep` in the build script.
- Widths come from the map where it has them. Elsewhere they grow with the length of river upstream.
- A canal stops short on both sides of a river that it crosses at another level. The siphons and aqueducts are not modelled. In Milan the Vettabbia and Redefossi begin where the 1898 atlas first shows them.
- Rivers take precedence over buildings. `src/towns/riverside.js` trims town blocks, moves houses and churches to the nearest free ground and opens the quays at river mouths, with an arch for the promenade.

## Barges

One canal barge, `src/bargeModel.js`, serves the whole map. It is 30 m long and carries sand, timber, stone or nothing. Its shape and the choice of cargoes are representative and do not follow a surveyed boat.

- `waterways` in `src/barges.js` lists the canals and rivers with barges: the Naviglio Grande, Pavese, Bereguardo and Martesana, the Villoresi, and stretches of the Adda, Mera and Ticino. To add one, give two points on its course.
- Barges keep to reaches where the hull has water on every side and the level is nearly flat, so they stop at locks, weirs and narrows. On reaches of 1.5 km or more some drift downstream and return to the head of the reach at its end. Others are moored near a bank. There are no towed barges going upstream.
- Positions depend only on the map and the flight time, so everyone in a crew sees the same boats.
- Inside the Milan limit barges are district features with the model `genova/barge`, moored clear of the bridges.
- The Muzza, the Vacchelli and the Adda gorge at Paderno have none.

## Rebuild

`python3 scripts/build-rivers.py WORK --fetch` downloads about 360 MB into `WORK` and writes `src/rivers-data.js`. It needs Node, numpy, scipy, shapely 2 and Pillow, and takes about two minutes and 2 GB of memory once the downloads are in place.

After editing `milan/water.json`, run `python3 scripts/build-milan-water.py --write`. It needs no download. It rebuilds every course inside the city limit except the measured inner ring, keeps the water at least 2.1 m below the street, falls all the way downstream and ends everything that enters the Darsena at one level pool. It eases the reaches that join the city from outside over 4 km. Set the half width of a course with `half`. Without `--write` it only prints the levels. Beside city canals the bank never rises above the natural ground, so it cannot push through the paving.

To change the inner ring itself, rebuild the whole region with `--city` and run `python3 scripts/splice-milan-rivers.py BEFORE NEW`, where BEFORE is the committed `src/rivers-data.js` and NEW is the rebuilt one. Then run `build-milan-water.py --write` again.
