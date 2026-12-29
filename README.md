# HALLUCINENN

**A.D. 2027.** An AI saw a fleet where there was none. From that hallucination,
**Singularity** was born. Now its army, **Hallucinenn**, is invading Earth.

Humanity built one interceptor and placed all its hopes in it. Its name is **Confidence**.
Fly through the blockade, past the Moon and into the Ark.
Destroy Singularity before the fleet reaches the surface.

A 3D shoot-'em-up for the browser, in the spirit of RayStorm, Ikaruga, Gradius V and Silpheed. Eight stages, eight
bosses, and a play field that rolls between overhead, chase and side views while you fly. Procedural materials and models described in text share the stage with an instrumental fusion and progressive metal score.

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

## Soundtrack

Choose **Music Mode** on the title screen to play all 17 tracks. Select a track with a tap or
the arrow keys and Enter. Drag the position bar to seek. **Mute BGM** silences the track while
playback continues. Choose an effect and press **Play SFX** to audition it even when game effects
are off. Back or Escape restores your music setting.

Cold piano chords and a ticking pulse hang over the city for four bars before the drums
launch the guitar theme. A syncopated fusion groove carries you over the drowned temple,
and twin guitars race the avalanche. Deep toms echo through the Sanctum. The climb into orbit
gives way to spacious chords on the Moon, a grinding industrial riff in the spaceport and a
symphonic theme inside the Ark. Singularity has its own final battle track.

Music Mode keeps the earlier flute and bass versions of Emerald Drift as tracks 13 and 14.
Tracks 15–17 let you compare three stage-clear cues. Track 16, **Skylight**, plays after
each boss. Its syncopated chords come in just after the crash.
Each stage opens with four or eight bars of accompaniment. Web Audio plays this intro once,
then loops the main section of the same MP3. Neon Meridian and Iron Artery loop on the downbeat.
The other tracks blend into the first second of the main section before looping.

The pilot reviews the route over cockpit radio at the start of each stage. Along the route, the pilot calls out landmarks, attacks and heavy craft. On the final
approach, the radio calls follow the Ark's rings and the gate. The opening and ending use
clean narration. The seventeen tracks, English voices and twenty-two recorded effects in
`audio/` were generated with OpenAI Sound and edited for the game. Lock-on uses a soft 68 ms sine tone.

## Difficulty

Hard uses the original Normal settings. Normal uses the original Easy settings.
Easy starts each stage with at least power level 3, two options and five bombs.
Enemy shots travel at 56% of Hard speed, enemies have 55% of Hard health, and
the player gets 3.4 seconds of protection after taking a hit.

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

It needs WebGL 2. If frames run long, the game lowers shadows and surface detail to a step that fits, and
remembers it for the next visit. With the render resolution set to Adaptive it lowers the resolution as well.

## Code

Plain scripts sharing one global scope, loaded in the order listed in `index.html`; the only dependency is
[three.js](https://threejs.org) r160 from a CDN. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) explains how it fits
together.

```
js/engine   renderer, materials, batching, light, quality, post processing, audio
js/models   model kit, hulls, scenery, baked meshes
js/stages   stage table, terrain, skies, layout, journeys, set pieces
js/game     state, field and camera, player, enemies, waves, arrivals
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

## Settings

Open Settings from the title or pause menu for resolution, fullscreen and combat volume.
Each slider runs from mute to 250% of the original level. With effects enabled, releasing
a slider plays a sample. Levels are saved in this browser.
