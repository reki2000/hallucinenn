# How it fits together

## The field

The game is played on a flat field with two axes: `f` (forward) and `l` (lateral), plus a height `h` that only affects
drawing. `W3(f, l, h)` in `js/game/field.js` maps it into the 3D world. `view.th` rolls the field around the forward
axis: at 0 it lies flat and is seen from above, at π/2 it stands upright and is seen from the side. Vertical and
horizontal scrolling are therefore the same game, and a view change is an interpolation.

`VIEW` holds the six cameras: `V` overhead, `C` pursuit, `B` high behind, `H` broadside, `Q` quarter, and `A`, low behind,
for flying up to something. Input is mapped through the
camera (`screenAxes`), so a drag always moves the ship the way the finger went.

Craft are always drawn with their belly towards the ground. In the side view you see their flank.

## A frame

`frame` (`js/app/main.js`) runs the simulation in fixed 1/60 s steps (`simFrame`), then `draw` once. During play the step
also moves the altitude (`updRelief`), the view (`updView`) and the journey (`stepJourney`), because they decide where
things are, how they arrive and what is hit.
`draw` then does the following:

1. `drawJourney` puts the journey into the shaders and draws what belongs to it.
2. Player, enemies, boss, effects and scenery push matrices into instanced batches (`pushRaw`).
3. `renderFrame` draws shadows, the scene, bloom, ambient occlusion, depth of field and the final grade.

Drawing code that throws out particles every frame must use `often(p)` and `times(n)` (`js/fx/particles.js`), never a bare
`rnd() < p`: they follow the time that passed, so the amount is the same at any frame rate and zero while paused.

`SIM.on` switches off everything visual. The autopilot test relies on it.

## Drawing

- **Models** are vertex lists with a colour and a material number per vertex. `js/models/kit.js` builds them from
  primitives; `js/models/baked.bin` holds meshes exported from sculta. One shader (`js/engine/shaders.js`) draws every
  material.
- **Batches** (`js/engine/batches.js`): one instanced draw call per model. Shared vertices are welded at load, and large
  scenery gets a coarse copy (`name~`) used when it is small on screen.
- **Damage** is one number per instance. Between 0 and 1 the shader burns holes into the hull; from 2 to 3 it draws the
  teleport build-up.
- **Shadows** come from one orthographic pass over the same batches, drawn with a shader that keeps depth alone
  (`mechMat().shade`); the ground stays on its own shader and leaves it early (`uPass` = 1). Whatever moves a vertex in
  `VS_MECH` must also happen under `SHADOW`.
- **Quality** steps down through `quality.steps` when the median frame is over 19.5 ms, skipping steps that would not be
  enough. `uLo` switches the shaders to cheaper surfaces. The step reached is stored; the next visit starts one above it.
- **Ground height** is worked out once per point. `updHeightMap` keeps the rows of the ground mesh in a texture and adds
  only those that scroll into view; `askHeights` reads back the height under each piece of scenery for a new chunk.
- **Overlap**: scenery first lays down its depth alone (`layDepth`), so that a pixel is shaded once however many buildings
  stand behind each other. This runs from about 1080p upwards. What `FS_MECH` discards for scenery must be discarded in
  `FS_SHADE` under `DEPTH` too; both use `GLSL_CLIP`.

## Narration

Everything the pilot says during play is in `LINES` (`js/app/lines.js`), called with `say(key)` and shown as a subtitle. To
give a line a voice, add `audio/<key>.mp3`.
See [pilot radio settings](NARRATION.md) for the voice source and mastering procedure.

## Stages

`STAGES` (`js/stages/stages.js`) lists palette, light, view changes, altitude plan and every other plain value that
differs between stages; add new ones there, not in an array of their own. `layout.js` places scenery in
40-unit chunks from a seeded generator, so a stage is the same every time.

A stage is a list of **districts** (`districts([[chunks, builder], ...])`), passed in order, the last one repeating for the
boss. Each has its own density, skyline and one or two landmarks that appear nowhere else; the city, for instance, runs
port, old town, canal, financial canyon, park, midtown, river, arena. A builder gets a kit: `put` one thing, `wood` for
growth that thickens and clears with noise, `clump` for clusters, `rocks`. Prefer a new district to more props in an old one.

The ground is a height function written twice,
in GLSL (`GLSL_HEIGHT`) and in JavaScript (`HT`, `H1`, `walls`, `land`); **change both together**, or wreckage will land in mid-air.

`journey.js` handles stages that begin somewhere else: the climb to orbit, the descent to the moon, and the two
approaches. `JOURNEY` holds their distances and what the pilot says on the way (`cues`). They are driven by distance, so stopping the scroll holds them too. No approach cuts:

- **Moon**: the globe is painted in the sky shader (`moonNow`); the terrain is blended into it per pixel.
- **Stronghold**: a gate, a lock of real geometry with closed doors, and the port, which exists only once the camera is inside.
- **Ark**: `uPort` is a round window. Sky, ground and scenery of the inner world are drawn only along lines of sight that
  pass through the ring, until the camera has gone through it.

Hold the land flat (`AMPK`) while a stage passes through something built.

## Enemies

Waves are one string per stage in `js/game/waves.js`: `time kind count interval path lateral drop`. Medium craft go
through `js/game/arrivals.js`, which picks a way to come on stage: a silo in the ground, a fly-past, a drop, the horizon,
a teleport, the sea. `craft.js` poses each craft and its moving parts. When one is destroyed, `wreckage.js` throws its
pieces, which fall to the ground, explode there and leave a scar.

Bosses (`js/boss/bosses.js`) are sets of destructible parts. `put` places a part on the hull, tilts it with the hull and
projects it back onto the field, so what you see is what you hit. The scroll stops for a boss entrance and resumes for
the fight. Nothing arrives by growing: hulls fly in at full size and `dock` brings their parts to them.

## Rebuilding the models

```sh
cd tools
npm install
npm run models
```

This evaluates `tools/models/*.sculta` and rewrites `js/models/baked.bin` (raise its `?v=` in
`js/models/baked.js`). After adding a model, use it through
`m.bake('name')` in `js/models`.
