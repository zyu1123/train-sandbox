# How the models, lights and sounds are made

A guide for changing things later. It covers the locomotives (with the Baden IV h as the worked example), the buildings, the lighting, day and night, and the sounds. Places in the code are given by function and constant name, because line numbers move.

## 1. The short answer: shapes described in code

There are no 3D model files. Nothing was made in Blender, and nobody typed in lists of vertices. Each model is a TypeScript function that says things like "a cylinder of radius 5.95 along x, 64.6 long, painted blue":

```ts
kit.add(blue, rod(BARREL, 64.6, 'x', at(36.4), AXIS, 0, 48));
```

When the page needs the model, that function runs and three.js turns each shape into triangles. So the graphics card does get polygons in the end, but we only edit the description. To make the boiler fatter, change `BARREL`; everything laid against it with `on(...)` moves too.

The IV h at full detail:

| | separate shapes | triangles |
|---|---|---|
| Engine, with wheels and rods | 2,035 | about 84,100 |
| Tender | 734 | about 20,500 |
| Carrying wheels and their frames | | about 29,000 |
| **Together** | | **about 133,500** |

The measurements came from published dimensions (wheel diameters, wheelbases) and from your photographs. They are estimates read off pictures, not factory drawings.

### From a function to the screen

1. `ivh(livery)` in `src/scene/trains/europe/ivh.ts` calls `boiler()`, `face()`, `cab()` and so on. Each adds painted shapes to a `Car`.
2. `Car.body()` merges everything that does not move into **one mesh**. Lamps and moving parts stay separate, 31 meshes in all for the engine.
3. Simpler versions are worked out automatically for when the model is further away. The engine's main mesh goes from 64,504 triangles to 284 in nine steps.
4. This runs in a web worker (`src/scene/fleet/maker.ts`), so the page does not freeze.
5. The renderer draws the meshes and applies the light (section 6).

## 2. Coordinates and units

- One unit is **1 mm of the model**. The IV h is 1:160, so divide real millimetres by 160. The 2,100 mm driving wheels are 13.12 across, which gives the radius 6.56.
- **x** runs forwards, **y** up from the top of the rail, **z** sideways. +z is the right-hand side for somebody facing forwards.
- `side` is `1` for right and `-1` for left. `for (const side of SIDES)` builds both.
- On the engine, lengths were measured backwards from the front bogie's first axle, called `d`. `at(d)` turns that into x. The tender uses `aft(d)`.
- Buildings (1:150) also have y up, but their front faces −z.

Main sizes of the IV h, near the top of `ivh.ts`:

| Name | Value | Meaning |
|---|---|---|
| `AXIS`, `BARREL` | 18.6, 5.95 | height of the boiler's centre line, and its radius |
| `BOARD`, `EDGE` | 13.6, 9.55 | height of the running board, and half the width across both |
| `CAB` | 9.5 | half the width of the cab |
| `WORKS` | | wheels, cranks, rods and cylinders |

## 3. The shapes

Basic ones, in `src/scene/drawing/build.ts`:

| Helper | Makes |
|---|---|
| `box(sx, sy, sz, x, y, z)` | a box, placed by its centre |
| `rod(r, length, 'x'\|'y'\|'z', x, y, z, sides, rFar)` | a cylinder, tapered if `rFar` is given |
| `bar(from, to, thickness)` | a square bar between two points |

For steam engines, in `src/scene/trains/engines.ts`:

| Helper | Makes |
|---|---|
| `stick(from, to, r)` | a round bar between two points |
| `pipe(r, ...points)` | a pipe with sharp corners |
| `bent(r, bend, ...points)` | a pipe with rounded corners |
| `lathed(points, x, z)` | a shape turned about an upright line: chimney, valve, dome |
| `turned(points, y, z)` | the same about a line along the engine: smokebox door |
| `drawn(outline, x0, x1)` | a (z, y) outline stretched along the engine |
| `pierced(outline, holes, half, z)` | an upright plate with holes, such as the frame |
| `strip(points, high, z0, z1)` | a bent strip across the engine |
| `button(at, out, r, thick)` | a small disc on a surface: rivets, caps |
| `cladding(axis, r).on(x, y, side, off)` | not a shape: a point on the boiler's skin |

`src/scene/trains/kit/` has the parts shared by all rolling stock, such as `slab`, `loft`, bogies and wheels.

### Rules that save trouble

- **`sides`** is how round something is. Use 6–8 for wires, 12–20 for fittings, 48 for a boiler.
- **Let parts overlap slightly.** Push each part 0.1 or so into what carries it. Otherwise it floats.
- **Two surfaces must not lie in exactly the same plane**, or they flicker. Put one 0.05 in front.
- Wrap rows of tiny things in `kit.afar(size, fine, plain)`, so they are left out from a distance.
- A bevelled `ExtrudeGeometry` from three.js must be copied into a plain `BufferGeometry` first, or the automatic simplifying fails.

## 4. Colours, lettering and lamps

**Paint.** `paint('#b23c2e', 'bare')` is a colour and a *mark*. The mark selects a surface pattern or says that the surface shines at night:

| Mark | For |
|---|---|
| `plain`, `bare` | no pattern; `bare` is meant for glass, metal and dark gear |
| `bricks`, `tiles`, `planks`, `boards`, `ribs`, … | a pattern drawn by the shader |
| `window`, `blind` | glass and curtains, which may be lit at night |
| `cloth` | the curtains inside a coach: the shader weaves the pattern and the folds (`inkCloth`), so they need no picture and hardly any faces |
| `lamp` | always lit at night |
| `inner` | the windows of temples, pagodas and buses: always lit at night, and lighting the ground in front of them. |
| `flood`, `floodbricks` | a wall, plain or of bricks, with lamps at its foot that shine up it at night. Never painted by hand: `Site.floodlit()` in `kit/site.ts` goes over a finished building and says for every corner how much light gets there. Pagodas, temples, shrines, torii and the Chinese gates have it |
| `water` | water: no snow stays on it, and there are rings on it in the rain (`RINGS` in `drawing/fall.ts`) |
| `head`, `tail` | the lamps of road vehicles. Both glow at night; `head` lights the road ahead, `tail` throws red behind. A car made with `parked: true` stays dark |

All marks are listed in `MARKS` in `src/scene/drawing/ink.ts`.

**Lettering and plates** are small drawings pasted on: `kit.sign(...)` or `plate(...)` with a `pen` that has `fill` and `text`.

**Coach windows** are painted on in the same way for most trains. `pane()`, `glazed()`, `sashes()` and `milky()` in `trains/kit/pen.ts` also leave the glass half transparent in the drawing, which tells the shader in `ink.ts` where light shines at night (`uCabin`). Colour and strength for each type are in `src/data/trains/light.ts`.

**The Rheingold** (`trains/europe/rheingold.ts`) is what both IV h engines pull; `RHEINGOLD` in `data/trains/europe/index.ts` is the order of its coaches. It has real openings instead (`wallPiece` in `kit/body.ts` cuts them), and furnished rooms behind every one of them (`car.room()`): saloons, kitchen, pantry, washrooms, cloakroom, and the luggage in the van. `COACHES` says where the windows and the walls between the rooms are, and one function draws each kind of room. `lamp()` is the table lamp, `chair()` the wing chair, `ROOMS` the colours of the two classes. The rooms are lit by their own lamps in the shader (`inkRoom`, `inkShade`), up to 40 to a coach (`LAMPS` in `ink.ts`, `lampsIn` here), among them the bulbs under the ceiling of the saloons, which are weaker than those on the tables (`BULB` in `kit/car.ts`), so they do not count towards the limit on moving lights. Only the lamps over the doors outside do. An Orient Express can use the same parts: give `lampsOfRoom()` the places of its lamps, and draw another shade.

**The coaches behind the Chinese engines** have real openings and furnished rooms too: `china/insides.ts` furnishes hard seat, sleeper, soft sleeper and dining car with washrooms, vestibules and the door in the end wall, from the layout that `china/coaches.ts` works out. Vehicles that are alike share one model, so a second coach of a kind costs work for the graphics card but no memory. About two in seven seats are taken (`isTaken` in `data/trains/hardseat.ts`; `inkSeats` has the same rule written out, so change both).

**Any coach behind any engine of its country.** `data/trains/china/coaches.ts` and `japan/coaches.ts` list the sets; each engine names the set that it comes with. A model is called `set-kind` (`white25-sleeper`), the last of a train `…-last`, and the same without its interior `…-drawn`. Coaches of one kind in a train get different numbers (`nth`).

**The other Chinese fast trains.** `china/rooms.ts` furnishes them all, CR200J included, and needs no list of windows: the pen that draws a side notes down every pane (`panes` and `pierce` in `kit/pen.ts`), and `withRooms` in `kit/hull.ts` has these cut out. `planOf` then puts rows of seats where there are wide windows, 3 + 2 in second class and 2 + 2 in first, and walls next to the doors. `STYLES` has the colours, taken from photographs, which kinds are first class, and where the bar is. `rooms.test.ts` makes sure that nothing in there stands out through the body.

**CR400AF.** `china/express.ts` furnishes a fast train (rows of 3 + 2, the lounge) inside the hull of `china/cr400af.ts`; `openings` in `buildStreamliner` cuts the windows and the windscreen. Its lamp is `lampHouse`: `LIGHTS` are the rows of the E, `BULBS` the two headlights.

**Back faces.** An engine whose cab is open is drawn from both sides between y 8.5 and 26.5 (`OPEN` in `drawing/ink.ts`). Two faces back to back in one place flicker there; `models.test.ts` looks for them.

**A saloon that is only seen** costs hardly any faces: `inkSeats` in `drawing/seats.ts` works out for every dot of a window which seat, table, rack or passenger one would see through it. Those coaches have it in the grade 流畅, whether chosen or come to by 自动: `thrifty` in `drawing/pacing.ts` says when, and `drawn()` of a `Stock` which kind is used instead. Whoever sits in a train always gets the furnished ones.

**Pantographs** have joints. `car.arm(way, joints, metal, draw)` takes the places of shaft, knee and tip while it is up, where the tip is when it is down (`downOf` works that out), and draws lower arm, upper arm and head as meshes of their own. `Arms` in `kit/moving.ts` moves them: when the train turns back, the one rises (`UP`, seconds) while the other comes down (`DOWN`). `WIRE` in `china/shaoshan.ts` is the height of the wire for the engines, 6 m; the high speed trains have theirs at about 5.3 m. Those of the BR 103, the Glacier Express, the GG1 and the crocodile move as well. Those of the CR400, CRH5A, the metro and the Japanese trains do not.

**Wipers** are all in one table, `WIPERS` in `trains/wipers.ts`: how each lies, as its driver sees it. `trains/fittings.ts` puts them on the glass outside and finds out there how far they can sweep; `cabs.ts` lays the same ones on the windscreen of whoever sits inside. The two on a fast train stay parallel (`twice`), and a blade that is made with `level` always stays parallel to how it lies at rest. They go in rain and snow as long as 车灯 is on. `SWEEP` and `REST` in `kit/moving.ts` are their times. `fittings.ts` also hangs the bulbs of 检修灯 under every engine that has none of its own.

**Numbers of coaches and wagons** are not in the drawing, as all of a kind share that. `pen.number(...)` says where one goes, and `kit/figures.ts` lays its figures on each vehicle, a little further on for every one (`placeOf`).

**What can be written on a train** (车次, stations, number, depot) is in `data/trains/worded.ts`; what is there without it is in the liveries of `data/trains/china/`.

**The lamps of the CRH380A** are behind a clear cover in a real hole in the nose: `pits` in `buildStreamliner` cuts it (`cutOut`), and `lampHouse()` in `crh380a.ts` makes three plates with five corners that look ahead, with a lamp in each, and the floor between them. `redLamp()` fills the corner behind them. Its tail lights are many small ones (`dots` in the type), which shine less so that they can be told apart, and throw their light from beyond the nose, as nothing would keep it out of the housings of the headlights. The headlights light up those housings with a small light of their own (`HOUSED` in `drawing/beams.ts`).

**Nothing may float.** `trains/holding.ts` goes from one solid to the next and finds those that touch nothing. `europe/rheingold.test.ts` runs it on every coach and on the bogie, so a handle without a foot makes the tests fail, and the message says where it is.

**People** are in `trains/people.ts`. `car.folk()` seats those who go when the switch 人物 is off, and what they have put up in the nets over the windows goes with them (`belongings` in `rheingold.ts`), `car.mate()` those on the engine who stay when you take the driver's seat.

**Tail lanterns** are hung on the last coach with `car.lanterns()`, and `setLamps()` shows them only there.

**The cutaway** of the IV h (内缸) is no second model. The camera stands beside the engine, and its near plane is set so that everything on this side of the middle is not drawn: see `cutOpen` in `camera/CameraRig.tsx`. A type has that view if it says where its `works` are. 随车 is the same camera without the cut (`standBy`), beside any vehicle of any train.

**The light in a cab** is a lamp of its own in the IV h and the Big Boy. Every other type has a cab behind its windows as well (`OPEN_CABS` in `data/trains/light.ts`): `CABINS` in `trains/driving.ts` says where the windscreen, the seats and the rear wall are, `FOOTPLATES` in `trains/footplates.ts` the same for steam engines. The driver and the lamp are in the cab that leads (`lamps()` in `trainModel.ts`). Instruments are painted `inner`, which shines as long as 车灯 is on. Nothing in there comes through the nose, as `roomIn()` measures that and `within()` presses everything back into it.

**Glass is left out** in one of three ways. Where it is drawn, the shader leaves it out as far as the cab reaches (`OPEN` in `ink.ts`); if a window stays closed, whoever draws it has to call `pen.lit()` or `pen.seenThrough()` after the glass. Where it is a pane on the body, its colour goes into `glass` in `CABINS`, and it is cut out with all that lies behind it (`openUp` in `kit/car.ts`). Behind the side windows of a steam engine the wall is cut away (`openWall`).

**The panorama coaches of the Glacier Express** are furnished by `west/switzerland/glacier-inside.ts`, after the operator's plan of the seats. `PANES` there says which windows are holes in the side; `PLACES`, `HALF` and `isTaken` are the seats and who sits in them. The glass over the shoulder follows `SECTION`, the cross-section of the body. The doors at the ends have glass as well (`DOOR_PANE`). Its engine has a second livery, 647; `diodes` in a livery gives an engine of an older type white headlights.

**Day and night.** All that changes between them follows the same number, `uNight`, and lamps of the town are as bright as they get at dusk (`FULL` in `drawing/outdoors.ts`). Nothing may ask only whether it is dark, or it would be switched in a single picture.

**Tinted panes.** All glass is tinted: a little on most vehicles, and much on fast trains, where cab and coaches have the same (`BY_DAY` and `LIT_BEHIND` in `drawing/ink.ts`): little is to be seen behind it by day, and more at night. Where a cab is open the ink leaves out the glass that is drawn there, and `panes()` in `drawing/ink.ts` lays it on the same model once more; glass that is a solid of its own is a `pane` or a `tint` in `kit/car.ts` (`glazing()`). What is in the cab of a fast train gets no sun (`SHADED`). Fast trains since 1995 have one seat in the middle and a desk that goes round it (`roundDesk` in `cabs.ts`, `furnishRound` in `driving.ts`), after photographs of a CRH380A.

**Lamps indoors add light.** What shines in a cab or a coach at night is written down by itself (`adds` in `ink.ts`, the third part of `inkChanges`) and put on top of the light from outside, so a lamp on its way on or off never makes anything darker, or brighter than it will be. In a cab it is as strong by day as at night (`IN_CAB`), and behind other windows it changes as slowly as the day goes (`INDOORS`). `shady`, the fourth part, is how much of the light of day does not get in through dark glass. The instruments that somebody sits in front of (`dial`) are always as bright. The CR and CRH trains have warm white light inside.

**Side lamps** of the Chinese coaches are at two corners across from each other: `sideLamps()` in `china/coaches.ts`. Only the last coach has them lit, at both of these corners, red and towards the rear (`tail`). Real ones are white forwards as well, which was too much on a model.

**The passage beside a diesel** (机械间灯) is not modelled. `inkHall()` in `ink.ts` works out for each pixel of the glass what one would see behind it: covers, cupboards, gauges, pipes and lamps. `HALL_LIGHT` in `data/trains/light.ts` is its colour and strength, and `hasHall()` says which engines have one.

**Lamps** are added with `kit.lens(name, shape)`. The name decides what controls them:

| Name | Controlled by |
|---|---|
| `head`, `tail`, `rear-head`, `rear-tail` | direction of travel (`setLamps`) |
| `head`, `tail`, and who drives, and the instruments | the switch 车灯 |
| `fire`, `cab`, `gear` | the switches 炉火, 司机室灯, 检修灯 |

The switching, colours, strengths and ranges are in `src/scene/trains/kit/car.ts`.

## 5. The IV h, part by part

All in `src/scene/trains/europe/ivh.ts`:

| To change | Look in |
|---|---|
| Boiler, bands, chimney, safety valves, whistle | `boiler()` |
| Thin pipes along the boiler | `wires()` |
| Sand box and steam dome | `cover()` |
| Smokebox door, hinges, square sockets, chimney number | `face()`; the door's curve is `DOOR` |
| Running boards, gear lamps | `boards()` |
| Air pump, feed pump and heater on the left | `pumps()` |
| Cylinders | `cylinders()` |
| Frame, springs, brakes | `frame()` |
| Pipes below the cab | `underCab()` |
| Buffer beam, front deck, lamps | `front()`, `buffers()`, `lantern()` |
| Cab, and the boiler's rear wall inside it | `cab()`, `hearth()` |
| Inner cylinders' rods and cranked axle | `innards()` |
| Tender body, coal, level indicator | `tank()`, `heap()`, `gauge()` |
| Tender underside and rear | `sole()`, `rear()` |
| Tender and carrying wheels | `LEADING`, `TRAILING`, `FRONT`, `REAR` at the end |
| Differences between 1013 and 1002 | `lookOf()` |

**Movement.** `src/scene/trains/rods.ts` works out every wheel and rod from the distance travelled. It finds parts by name (`wheel:0:1`, `main:-1`), so do not rename those. Wheel size, crank throw and rod lengths are in `WORKS`. `cylinder`, `bore`, `rod` and `link` depend on each other: if one changes a lot, run the train and watch a full turn.

**What the app knows about the train** is separate from its shape: name, year, top speed, lengths, liveries and switches are in `src/data/trains/europe/index.ts`; the sort of sound is in `drives.ts` beside it.

## 6. Light

The scene is drawn in two steps. First each surface writes down its colour, direction, shadow and own glow. Then one shader, `DRAW` in `src/scene/drawing/draughtsman.ts`, turns that into the final picture. Most changes of mood are made there.

### Numbers to turn

Colours of light are red, green, blue, and may exceed 1.

| Constant in `draughtsman.ts` | Effect |
|---|---|
| `SUNLIGHT`, `SKYLIGHT`, `BOUNCED` | sun, blue fill from above, warm fill from the ground |
| `LAMPS` | strength of lamps by day |
| `MOONLIGHT` | direct moonlight, which has shadows |
| `MOONGLOW` | soft moonlight that wraps round the shaded side, without shadows |
| `NIGHT_SKY`, `NIGHT_GROUND` | the darkest the night gets |
| `NIGHT_LAMPS` | strength of lamps at night |
| `DUSK` | what the night leaves of the colours in the sketch style |
| `SHARP`, `SOFT` | blur of shadow edges by day and by night |

- **Darker night:** scale `MOONLIGHT`, `MOONGLOW` and `NIGHT_SKY` down together.
- **Cooler moon:** raise the third number, or lower the first.
- **Direction** of both sun and moon: `FROM` in `sun.ts`.

### Lamps and windows

- **Halos**: `halo.ts` puts a soft light round whatever glows at night, and leaves a little of the light of every street lamp in the air round it. How much of that there is, each model says itself with `shine()` in `scenery/kit/site.ts`. It is worked out on a page an eighth as wide and high as the drawing, and not at all by day. What glows within a few centimetres of the camera has none, so that one can look out of a lit cab.
- **Signs in the street** are lit at night without being told to: whatever `ground()` of a `SignPen` has painted, as long as it does not lie flat. `bright` in `drawn()` makes one as strong as a lamp.
- **Moving lamps** (trains, signals) are in `beams.ts`. At most 32 throw light and 64 glow in one picture, and the nearest win; up to 24 of the glows may be lamps of road vehicles (`shineOn` in `town.ts` gathers those), and the bulbs inside the coaches only glow with what the lamps of trains and signals leave over. They cast no shadows. Each part of the picture asks only the lamps that reach it (`tiles.ts`), which is what keeps the graphics chip cool.
- **Windows** are far too many for that. `town.ts` draws the light from all of them once onto a map of the table seen from above, and again only when scenery changes. `WINDOW` is their strength and `REACH` how far it goes. This light does not stop at walls either.
- **How many windows are lit:** `LIT` in `ink.ts`, out of 64. Now 42.
- **Colour of lit rooms:** `shining()` in `draughtsman.ts`. Colour of the light on the street: the end of `TOWNLIGHT` in `town.ts`.

To make a new building's window glow, paint it with the mark `window`. The helpers `sash()`, `ribbon()` and `slidingDoors()` already do.

Lighting style (`lighting` in `src/app/taste.ts`) is `studio`, which the settings call 手绘, a sketch in pen and wash and the default, or `real`. The season, the hour and the weather are kept apart from it in `src/app/air.ts` (`useAir`), so every one of them can be had in both styles. They are chosen in `src/ui/Weather.tsx`, and `N` is a short cut for day and night. The lamps are the same in both styles: see `beams.ts` and `town.ts`.

### Weather

`weather` in `src/app/air.ts` is `fair`, `cloudy`, `rain`, `snow` or `fog`. What falls is drawn by `Fall` in both styles.

| Where | What |
|---|---|
| `RAIN_SKY`, `CLOUDED` in `draughtsman.ts` | how dull the light gets in the rain. By day it snows in the sun |
| `SCATTERED`, `SCATTER` in `draughtsman.ts` | how faint the shadows are when it snows by day |
| `RAIN_HAZE`, `SNOW_HAZE`, `WET` in `draughtsman.ts` | mist, and how dark wet things are |
| `uSnow` in `ink.ts` | snow on everything level; `uRoof` keeps it on the roofs of vehicles only |
| `fall.ts` | the drops and flakes. `LIT` is how many there are in front of each headlight at night |
| `RAIN`, `ON_THE_ROOF` in `src/sound/ambience.ts` | how loud the rain is outside, and on the roof over somebody who sits in a train |
| `core/terrain/roofed.ts` | where tunnels are: nothing falls in there, no snow lies there (`roofed` in `drawing/roofs.ts`, for the shaders), and it is not heard. 随车 and 内缸 look through the hill at a train in a tunnel, and then nothing falls in front of it either (`roofs.dry`) |

While nothing but the weather moves, the last picture is kept and only the drops are drawn again over it.

### How often it is drawn

`pace.ts` decides that. It never draws more than 60 to 72 pictures a second, also on a faster screen, except while somebody moves the view, and none at all while nothing moves.

A new lighting style needs an entry in `LIGHTINGS` (`src/app/taste.ts`), a name in `LIGHTS` (`src/ui/Settings.tsx`) and its case in `draughtsman.ts`.

## 7. Buildings

Each kind is a function in `src/scene/scenery/models/`, using a `Site` (`kit/site.ts`). You face a wall with `facing(...)`, then work on it with u to the right, v up and w towards you: `b.block(...)`, `b.rect(...)`, `sash(b, u, v, width, height)`. Shared details are in `kit/parts.ts` and `kit/shell.ts`. `looks.ts` lists which function makes which kind.

## 8. Sound

- Most sounds are computed in code, in `src/sound/recipes/` and `src/sound/voices/`.
- The IV h plays the recordings in `sound/ivh/` instead: `whistle`, `whistle-end` (how it ends when the cord is let go, with its change of tone), `boiler`, `brake` and `conductor` (used by every steam engine), and `chuff-1` to `chuff-12`. They are not in git, because they belong to ESU. The Big Boy has its own in `sound/bigboy/`: `chuff-1` to `chuff-16`, `boiler` and `conductor`; its whistle is the common one, a little deeper. Which engine has which folder is in `FOLDERS` in `src/sound/recordings.ts`. Without them the computed sounds are used. At speed the beats come so fast that they would fuse into a tone that rises like an electric motor, so they stray from their time and a roar of steam takes over (`mergedAt` in `voices/steam.ts`).
- Light switches play `src/sound/recorded/switch-on.wav` and `switch-off.wav`, which are CC0 and in git. A button does so if it has the attribute `data-switch`.
- The wheels knock on the joints with the recordings `joint-1` to `joint-7`, one after the other at random. `KNOCK` in `src/sound/index.ts` is how loud they are and `PITCH` how much deeper a frog or a bridge sounds. `MOST_KNOCKS` and `LOST` are how many of them are heard at a time; `APART` in `voices/train.ts` is how much the nearest joint stands out. Fast trains run on welded rails and make none.
- All steam engines share the recording of one whistle with four notes, each at a pitch of its own: `WHISTLE` and `OF` in `src/sound/recordings.ts`. Where it comes from, and under which licence, is in `src/sound/recorded/README.md`.
- There are four chuffs to each turn of the driving wheels, set by the last lines of `ivh.ts`.
- The conductor whistles when a steam train leaves a platform after standing for a while, and the engine answers `ANSWER` seconds later (`voices/train.ts`). The button 发车哨 and the key `C` do it at any time.
- The brake screech of all steam engines is `voices/screech.ts`. `BITES` is how hard the braking must be before it starts (0.55 of the hardest), `HARDEST` where it is loudest, `LOUD` its volume. Its pitches stay the same at any speed, or it would sound like an electric motor. Without a recording, the loop `squeal` in `recipes/loops.ts` is used.

## 9. Recipes

**Add a fitting to the IV h**
1. Measure it in a photograph against something known. A driving wheel is 13.1 mm across.
2. Find its `d` (distance behind the first axle), height y and sideways z.
3. Add it in the matching function, for example a small box on the right-hand running board: `kit.add(look.fit, box(2, 1, 1.5, at(30), BOARD + 0.5, 8));`
4. Save, and look at it from several sides, close up.

**Add a colour variant.** Add an entry in `src/data/trains/europe/index.ts`. If more than the body colour differs, extend `lookOf()`.

**Add a new engine**
1. Describe it in `src/data/trains/<region>/index.ts`, and its sound in `drives.ts`.
2. Write its model file with a `Stock`, like `IVH` at the end of `ivh.ts`.
3. Register it under the same id in `src/scene/trains/<region>/index.ts`.

**Add a switchable light.** Add its name to `EXTRAS` (`src/data/trains/kinds.ts`) and to the train's `extras`; a lens with that name in the model; a setter in `kit/car.ts` and its call in `TrainModel.extras`; its label in `EXTRA` (`src/ui/Controller.tsx`).

## 10. Trying and checking changes

Node 22 or newer is needed.

| Command | For |
|---|---|
| `npm run dev` | the app at http://localhost:5173, updated as you save |
| `npm run typecheck` | finds typing mistakes |
| `npm test` | all tests |
| `npm run lang` | after adding or changing text on the screen |
| `npm run pack` | builds the desktop app |

One test, `src/app/kept.test.ts` ("is still there the next time"), fails in this time zone. It did so before any of these changes.

In the browser's console, `sandbox` gives access to the running app in development, for example `sandbox.useStore.getState().loadSample('town')`.

When asking for a change to a model, it helps to give a photograph, which side it shows, and the part's name from section 5.
