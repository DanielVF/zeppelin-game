# Rivers and canals

The map carries 3,600 km of rivers, mountain streams and canals: the Adda, Mera, Ticino, Brembo, Serio, Lambro, Seveso, Olona, the streams that fall to the lakes, and the canals of Milan. `src/rivers.js` reads them from the generated `src/rivers-data.js`.

## Sources

- Courses, widths and banks © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), through the Overpass API in December 2026. `src/rivers-data.js` is a derived database under the same licence.
- Inside the 1898 survey limit of Milan the courses come from [milan/water.json](milan/water.json). This includes the Cerchia dei Navigli, the inner canal ring that passed a few hundred metres from the Duomo until it was covered in 1929–30, with the Martesana, San Marco, the Conca di Viarenna, the Darsena, the Naviglio Grande and the Naviglio Pavese.
- Water levels use the Regione Lombardia [DTM 5X5](https://www.cartografia.servizirl.it/) (CC BY 4.0), and Skadi tiles outside Lombardy. See the [elevation credits](../public/elevation-credits.txt).

## Choices

- Canals built in the twentieth century are left out. Reaches that are culverted today run open. Other modern changes to the rivers remain, so the courses are not a survey of 1898.
- Levels only ever fall downstream and meet the lakes at the game's lake level. The 5 m model sets the river levels. The land keeps its 50 m grid, with each channel cut into it.
- The game's shoreline is simplified. River mouths are carried on in a straight line to reach it.
- Widths come from the map where it has them. Elsewhere they grow with the length of river upstream.
- A canal stops short on both sides of a river that it crosses at another level. The siphons and aqueducts are not modelled. In Milan the Vettabbia and Redefossi begin where the 1898 atlas first shows them.
- Rivers take precedence over buildings. `src/towns/riverside.js` trims town blocks, moves houses and churches to the nearest free ground and opens the quays at river mouths, with an arch for the promenade.

## Rebuild

`python3 scripts/build-rivers.py WORK --fetch` downloads about 330 MB into `WORK` and writes `src/rivers-data.js`. It needs numpy, scipy, shapely 2 and Pillow, and takes under a minute once the downloads are in place.

After editing `milan/water.json`, run `python3 scripts/build-milan-water.py --write`. It needs no download. It rebuilds every course inside the city limit except the measured inner ring, keeps the water at least 2.1 m below the street, falls all the way downstream and ends everything that enters the Darsena at one level pool. It eases the reaches that join the city from outside over 4 km. Set the half width of a course with `half`. Without `--write` it only prints the levels. Beside city canals the bank never rises above the natural ground, so it cannot push through the paving.

To change the inner ring itself, rebuild the whole region and run `python3 scripts/splice-milan-rivers.py BEFORE NEW`, where BEFORE is the committed `src/rivers-data.js` and NEW is the rebuilt one. Then run `build-milan-water.py --write` again.
