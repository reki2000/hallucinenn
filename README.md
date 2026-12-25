# HALLUCINENN

*Generated with confidence.*

A 3D shoot-'em-up for the browser, in the spirit of RayStorm, Ikaruga, Gradius V and Silpheed. Eight stages, eight
bosses, and a play field that rolls between overhead, chase and side views while you fly. Everything you see and hear is
made by code: procedural materials, models described in text, synthesised music.

**Play: https://reki2000.github.io/hallucinenn/**

![Through the financial district](docs/city.jpg)
![The climb along the orbital tether](docs/tether.jpg)
![The colossus of the temple valley](docs/colossus.jpg)
![The Moon Walker on its foot jets](docs/moon-walker.jpg)
![The first ring of the Ark, and the world inside it](docs/ring.jpg)

## Stages

| # | Place | On the way | Boss |
|---|---|---|---|
| 1 | Neon Meridian | Container port, canal, a canyon of towers, the park, up through the clouds | GARGANTUA, Sky Fortress |
| 2 | Emerald Drift | Fishing villages, a wind farm, oil rigs, a drowned temple | LEVIATHAN, Abyssal Serpent |
| 3 | Ridge of Embers | Avalanches, a dam, a train that races you | ROC, Storm Raptor |
| 4 | Sanctum of Ahau | Ruins, toppling columns | AHAU, Stone Idol |
| 5 | High Orbit | A climb along a space elevator, out of the atmosphere | BASTION, Dreadnought |
| 6 | Mare Silentii | The whole moon ahead, then a descent to its foundry | SELENE, Moon Walker |
| 7 | Iron Artery | A sixty-degree turn, through the gate and the lock, into the enemy spaceport | CORE ENGINE, Iron Heart |
| 8 | The Last Ark | Through the first of its rings, into the world inside | SINGULARITY, The Eye |

## Controls

Shots fire by themselves.

| | Touch | Keyboard | Gamepad |
|---|---|---|---|
| Move | Drag anywhere | Arrows / WASD | Stick / D-pad |
| Lock-on lasers (hold, release) | LOCK | Space, Z or J | Button 0 |
| Shot or laser | SHOT / LASER | X or K | Button 2 |
| Option formation | TRAIL / WING / ORBIT | C or L | Button 3 |
| Bomb | BOMB | V or B | Button 1 |
| Pause | II | Esc or P | Start |

## Run it locally

There is no build step. Serve the folder with any static server:

```sh
python3 -m http.server
```

It needs WebGL 2. If frames run long, the game lowers resolution, shadows and surface detail to a step that
fits, and remembers it for the next visit.

## Code

Plain scripts sharing one global scope, loaded in the order listed in `index.html`; the only dependency is
[three.js](https://threejs.org) r160 from a CDN. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) explains how it fits
together.

```
js/engine   renderer, materials, batching, post processing, audio
js/models   model kit, hulls, scenery, baked meshes
js/stages   stage table, terrain, skies, layout, journeys, set pieces
js/game     field and camera, player, enemies, waves, arrivals
js/boss     bosses, their entrances and break-up
js/fx       particles, wreckage, avalanche
js/app      films, flow, HUD, input, frame loop
tools       model sources and build script, autoplay test
```

## Credits

Written with Claude. Larger hulls and structures are modelled in
[sculta](https://github.com/wrong-nebula/sculta); the sources are in `tools/models`. The typeface is Chakra Petch.

## License

[MIT](LICENSE)
