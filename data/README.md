# Lake Como map sources

The 80 × 80 km region is centered at 45.899° N, 9.218° E. Coordinates in the game are metres east and north of a survey origin at 45.945° N, 9.218° E near the departure latitude. Elevations are relative to Lake Como at 198 m above sea level. See [elevation credits](../public/elevation-credits.txt) for the modern 50 m grid and rebuild command.

[population.csv](population.csv) contains selected municipal population series for 1911 in Italy and 1910 in Switzerland. The source URL for each row points to the demographic history used. Italian series come from the census graphs on Italian Wikipedia. Lugano and Bellinzona use the Historical Dictionary of Switzerland. Municipal boundaries may reflect later mergers. Numbers represent municipalities, not individual built-up centers. The file includes one place outside the flight boundary.

The in-game selection in src/settlements.js uses approximate modern town centers, preferring nearby OpenStreetMap place labels. Small clusters of existing models represent relative size, with a cap on large towns. Individual buildings, docks, routes and street layouts are illustrative.

Shorelines and place points © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), via [OpenFreeMap](https://openfreemap.org/) planet 20261214_190122_pt. The derived map data in src/lakes.js and src/settlements.js is available under ODbL 1.0. The water polygons combine zoom 11 tiles x 1073–1079 and y 726–732, clipped to 40.1 km from the survey origin along each axis. A 65 m morphological opening separates rivers and narrow channels, and 12 m simplification reduces shoreline detail. Small water bodies are omitted. Secondary lake levels are approximate.

## Villas and castles

Sixteen standalone sites appear on the navigation chart as small terracotta houses. Zoom to 3× or closer to see names. Each site is available in the navigator’s sight list, the town survey and the building index. Villa Olmo and Villa d’Este remain part of Como and Cernobbio respectively.

The modelling notes link to photographs, postcards and prints for the [western shore](estates-west.md), [central lake](estates-central.md) and [eastern and northern shores](estates-east.md). Positions follow the simplified shoreline and leave room for nearby town models. Where a plan starts at the quay, its local `marker` coordinates place the chart symbol and bearing target on the building.

## Como waterfront

The stylized city compresses the old town around Piazza Cavour and places Villa Olmo across the bay. The four quay edges in src/towns/como.js refine the raster shoreline. The receiving pier remains the flight destination. The cathedral, Broletto, Torre civica, Teatro Sociale, San Fedele, Porta Torre, Hotel Metropole Suisse, Hotel Barchetta, Palace Hotel and Villa Olmo are original low-poly interpretations.

Visual references include [period postcards of Como](https://www.dercomersee.com/comopostkarten.htm), [a modern view of the cathedral from the lake](https://passagemcomprada.com.br/wp-content/uploads/2022/12/Catedral-de-Como-1024x768.jpg) and [Lombardy’s architectural record for the Broletto](https://www.lombardiabeniculturali.it/architetture/schede/CO180-00002/). The game uses no photographs as textures.

## Southwest branch

The plans cover both shores from Como to Griante and Bellagio. Separate clusters of houses mark inland centres where the shore and the settlement point are far apart, particularly at Faggeto Lario, Ossuccio and Lenno. The models use original geometry and colours. The photographs and postcards below are references only.

### Moltrasio, Cernobbio and the mouth of the branch

- **Moltrasio** follows the stepped houses in the [modern lake view](https://www.kayak.co.uk/Moltrasio.46138.guide). The upper parish tower is brought down the hillside and the hotel terrace shortened. The [1905 postcard listing](https://icharta.com/1905-moltrasio-lago-di-como-panorama-del-lungolago-cartolina-fp-vg/) documents the waterfront, though the available [tower view](https://allegro.pl/produkt/wlochy-moltrasio-panorama-miasta-kosciol-wieza-obieg-1967-r-lonbardia-como-5f9d60bb-43da-4251-a80b-3e1d651eefb5) is later.
- **Cernobbio** takes its broad open landing and isolated San Vincenzo tower from [period postcards](https://www.comoanditslake.com/cernobbiopostcards.htm) and the [modern town view](https://www.citalia.com/holidays/italy/lombardy/lake-como/cernobbio/). Villa d’Este is moved closer to the pier across a garden break.
- **Griante** includes the Cadenabbia waterfront. The [historic panorama](https://villamirabella.com/lake-como-period-villa-hotel/) and [modern ferry approach](https://www.explorelakecomo.com/go/cadenabbia) informed the long hotel frontage and the slim spire among cypresses. The upper village sits on a shorter slope.
- **Bellagio** uses the pale hotel wing and denser ochre houses in the [lake view](https://www.tripadvisor.com/Hotel_Review-g187834-d17353164-Reviews-Domus_Bellagio-Bellagio_Lake_Como_Lombardy.html) and the narrow developed strip in a [1916 postcard](https://www.ebay.com/itm/186833997742). The central waterfront is straightened and the ferry landing is offset north of the receiving pier.

### Western shore from Argegno to Carate Urio

- **Argegno.** The [1907 Photoglob-Wehrli panorama](https://commons.wikimedia.org/wiki/File:CH-NB_Photoglob-Wehrli_EAD-WEHR-6324-B.tif), [postcard of the Telo crossing](https://storage.googleapis.com/hippostcard/p/a0861f3cef3a09482f7af7aadd5ce206-800.jpg) and [modern waterfront](https://www.fotopaises.com/Fotos-Paises/t1024/2017/3/27/1045_1490459125.jpg) inform the split waterfront. The old parish church remains inside the village. The [municipality dates the replacement's consecration to 1929](https://www.comune.argegno.co.it/vivere_il_comune/territorio/territorio_2.html). The Telo is shortened to a narrow inlet, bringing the single arch into sight from the steamer landing.
- **Brienno.** The [local postcard archive](https://www.visitbrienno.it/it/scatti-con-i-ricordi-dei-cittadini), [village guide](https://www.visitbrienno.it/it/colpo-d-occhio-sul-borgo) and [lake view](https://giteinlombardia.it/wp-content/uploads/2020/10/brienno.jpg) suggest a thin strip backed by a steep rise. Shallow upper rows leave the parish tower visible. The long silk mill, chimney and landing are grouped on a short terrace.
- **Laglio.** The [vintage postcard](https://www.hippostcard.com/listing/laglio-lake-como-lakeside-village-italy-postcard-posted-to-rotterdam-netherlands/64472187), [San Giorgio waterfront](https://www.explorelakecomo.com/assets/uploads/card-assets/Italy/CO/Laglio/san-giorgio-laglio/Untitled_10.jpg) and [local landmarks](https://visitlario.com/en/towns/laglio/) inform the open square and garden breaks. The Frank pyramid sits closer to the villas for visibility. The postcard date is uncertain.
- **Carate Urio.** The [Carate steamer view](https://digital.fondazionecarisbo.it/artwork/lago-di-como-carate-vista-dal-battello-21273-2021-07-22t07-47-29-194z), [modern lakeside view](https://commons.wikimedia.org/wiki/File:Carate_Urio,_visto_dal_lago.jpg) and [regional inventory](https://www.lombardiabeniculturali.it/architetture/schede-complete/CO260-00117/) guide the projecting church terrace, bell tower and bridge. Carate and Urio share a compressed waterfront with two distinct church groups.

### Inner shore from Blevio to Lezzeno

- [Blevio from the ferry](https://commons.wikimedia.org/wiki/File:Blevio_from_Lake_Como_ferry.jpg) and [the old parish](https://visitlario.com/it/cosa-vedere/chiesa-dei-santi-gordiano-ed-epimaco-blevio/) informed the pale garden villa, detached belfry and warmer waterfront houses. The upper hamlets are compressed into two terraces with a wooded gap.
- [Torno postcard](https://lagodicomo.com/torno-postcard/) and [Torno views](https://commons.wikimedia.org/wiki/Category:Torno_(Italy)) informed the pale villa, recessed landing and low-capped Santa Tecla tower. The harbour is widened to make the steps and boats legible.
- [Riva from the ferry](https://commons.wikimedia.org/wiki/File:Central_Faggeto_Lario_from_Lake_Como_ferry.jpg) and [Lemna postcard](https://lagodicomo.com/lemna-postcard/) informed Faggeto Lario. The village is centred on the lakeside San Giuseppe group instead of the inland municipal point. The higher hamlets form separate groups above the green slope and around the inland settlement point.
- [Sommariva panorama](https://www.lombardiabeniculturali.it/fotografie/schede/IMM-2y010-0000486/) and [Pognana parish from the ferry](https://commons.wikimedia.org/wiki/File:Parrochia_di_Pognana_from_Lake_Como_ferry.jpg) informed the small landing and ochre church above three retaining walls. The shared church model places the belfry on the right.
- [Lezzeno waterfront](https://commons.wikimedia.org/wiki/File:Lezzeno.jpg) and [municipal history](https://www.comune.lezzeno.co.it/vivere_il_comune/territorio/territorio_1.html) informed the long low frontage. The plan concentrates on the parish and adjacent clusters with a break in the quay.

The postcards and historic views are regional references. Matching early 1900s views were not verified for every landing. Pier lengths, terraces and moorings are interpretive.

### Colonno to Tremezzo

- **Colonno** — [Sommariva’s 1916–20 houses](https://www.lombardiabeniculturali.it/fotografie/schede/IMM-2y010-0007293/) and [lake view](https://commons.wikimedia.org/wiki/File:Colonno_-_Vista_dal_Lago_di_Como.JPG). Short terraces rise behind the close-set pastel fronts. The open steps and San Michele break the row.
- **Sala Comacina** — [1910s island panorama](https://www.hippostcard.com/listing/vintage-postcard-1910s-lago-di-como-veduta-generale-del-lago-dell-isola-milan/46416356) and [ferry view](https://commons.wikimedia.org/wiki/File:Sala_Comacina_church_tower_and_wooded_mountainside_from_Lake_Como_ferry.jpg). The stepped fishing cove and its little boats sit beside a projecting landing below San Bartolomeo.
- **Ossuccio** — [Mandelli’s tower photograph](https://www.lombardiabeniculturali.it/fotografie/schede/IMM-3a130-0070352/) and [waterfront](https://commons.wikimedia.org/wiki/File:Ossuccio_veduta.jpg). The open bell stage and low nave stand in a garden gap. The view starts inside the island channel.
- **Lenno** — [Sommariva’s landscape](https://www.lombardiabeniculturali.it/fotografie/schede/IMM-2y040-0000172/) and [shore views](https://levik.blog/772480.html). The curved promenade is reduced to five spans, with the octagonal baptistery forward of Santo Stefano and the steamer at the northern end.
- **Tremezzo** — [period postcards](https://www.comoanditslake.com/tremezzopostcards.htm) and [Greenway photographs](https://greenwaylagodicomo.com/it/luoghi/tremezzo/). The twin wings of the Grand Hotel and San Lorenzo bracket a compressed stretch of villas and gardens. The modern floating pool is omitted.

Ossuccio and Lenno use the nearest mapped lakeshore, about 420 m from their inland settlement points. The landing sizes, quay steps, boats and house lots are interpretive. The archival views vary in date and bearing.

## Lake Como coverage

The [town checklist](town-coverage.md) records which mapped settlements have individual plans within 10 km of the three arms of Lake Como. See the notes on [central and upper Lario](lario.md), [the northern shore](north.md), [the Lecco arm](lecco.md) and [the surrounding valleys](inland.md) for references and simplifications.

## Railways

The colored sections on the supplied opening-year diagram determine the network. The [Lecco railway history](https://www.universitaleccoadultiterzaeta.it/wp-content/uploads/2016/07/Scotti-31.01.2019.pdf#page=86) dates Lecco–Bellano to 1892 and Bellano–Colico to 1894. [TRAIL Lombardia](https://lombardia.portale-infrastrutture.it/infrastruttura.php?id=1444) dates Varese–Porto Ceresio to 1894. [Museo virtuale Ferrovie Nord](https://museo.ferrovienord.it/en/header/railway-network-lines/saronno-como/) describes the conversion of Saronno–Como from steam tramway to railway operation in 1898.

The centerlines in src/railways.js are hand drawn for the game's towns and elevation grid. The 16 stops represent towns along the routes in the game. Station sites, track curvature, tunnel lengths, bridge spans and timetables are illustrative. Near the track the terrain mesh subdivides to form a narrow shelf. The line holds its grade through rock and crosses hollows on walls or masonry arches. The [Alinari view of the Malpensata viaduct and Morcate tunnel](https://www.mediastorehouse.com/alinari/view-malpensata-viaduct-lecco-entrance-morcate-33288128.html) informed the pale arch rings, parapets and portal on the Varenna–Bellano stretch.

The station models draw on the platform canopies in a [Bellano postcard](https://www.comoanditslake.com/img/postcards/bellano1.jpg) and a [photograph of Varenna](https://commons.wikimedia.org/wiki/File:Varenna_train_station_-_panoramio.jpg). The tank locomotive takes its short wheelbase, side tanks and twin lamps from [FNM 200-05](https://museo.ferrovienord.it/en/header/railway-vehicles/origins-fnm/200-05/). Photos of a [restored coach](https://delta-november.it/treni/torino_smistamento/porte_aperte_2013/img/cz37411_1.jpg) and [covered freight van](https://www.bahnbilder.de/bilder/gs-83-120-5-444-0-154077.jpg) informed the two-tone window band, curved roofs and bracing. These later vehicles supplied visual details for stylized short cars. All models use original geometry and colors.
