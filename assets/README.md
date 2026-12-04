# Adding real assets to Bay City

Everything here is optional. Any slot you leave empty keeps the game's built-in look.

## Two ways to add files

1. **Try them in your browser first.** In the game, press Esc, then **ASSET STUDIO**, and drop files onto the panel. You see the result right away, but the files are saved in that browser only.
2. **Add them to the game for everyone.** Upload the files into this repo's `models/`, `textures/` or `hdri/` folders, then list them in `assets/manifest.json` (example below). Then redeploy the site from its Render page (Manual Deploy), or ask Claude to.

## Slots

### Models (`.glb` only)

A `.gltf` that comes with separate `.bin` and texture files won't load. Download the GLB version, or convert it first.

| Slot | Used for | Keep it under |
| --- | --- | --- |
| `sonata` | Your Blue Sonata | 80k triangles |
| `convertible` | The red convertible | 80k |
| `supercar` | Supercars | 80k |
| `sedan` | Traffic sedans **and** every parked street car | 40k |
| `taxi` | Taxis | 60k |
| `police` | Tampa PD cruisers | 60k |
| `suv` | SUVs | 60k |
| `pickup` | Pickups | 60k |
| `car` | Fallback for any car slot left empty | 40k |
| `palm` | Every palm tree in the city (hundreds of copies) | 6k |

- **Facing:** the front of a car should face +Z, which is the glTF standard. If a car drives backwards or sideways, add `"turn": 90`, `180` or `270`.
- **Wheels:** wheel parts whose names contain wheel, tire, tyre or rim spin and steer with the car.
- **Paint:** the game repaints the body (the material named paint/body, or the largest one) in each car's color. To keep the model's own paint job, add `"recolor": false`.
- **Fallbacks:** taxis and police use the `sedan` model if they have none of their own, then `car`.

### Textures (2K JPG)

Each set needs an albedo (`diff`), a normal map (`nor_gl`) and a roughness map (`rough`). An `arm` map can stand in for roughness. You don't need displacement or AO maps.

| Slot | Surfaces |
| --- | --- |
| `road` | Roads |
| `sidewalk` | Sidewalks and parking lots |
| `pavers` | Ybor's brick streets and plazas |
| `sand` | Beaches |
| `wood` | Boardwalks and decks |
| `brick` | Brick walls |
| `facade` | Building walls. Normal and roughness only, so the painted windows stay. |

`size` is the real-world width of one tile in metres. Poly Haven lists it as the asset's dimensions, for example 2000 × 2000 mm = 2.

### HDRIs (`.hdr`, 2K is plenty)

| Slot | When it's used |
| --- | --- |
| `day` | Sun well above the horizon |
| `golden` | Sunrise and sunset. Falls back to `day`. |
| `night` | After dark |

An HDRI lights the world and shows in reflections while you're outdoors and the sky isn't overcast or raining. The visible sky stays the game's live sky, so clouds, weather and time of day keep working. The HDRI's sun is turned to match the game's sun automatically.

## `manifest.json` example

```json
{
  "models": {
    "sedan": { "file": "models/sedan.glb" },
    "police": { "file": "models/police.glb", "turn": 180 },
    "palm": "models/palm.glb"
  },
  "textures": {
    "road": { "albedo": "textures/road/clean_asphalt_diff_2k.jpg", "normal": "textures/road/clean_asphalt_nor_gl_2k.jpg", "roughness": "textures/road/clean_asphalt_rough_2k.jpg", "size": 2.1 }
  },
  "hdri": {
    "day": "hdri/blue_lagoon_2k.hdr",
    "golden": "hdri/blouberg_sunrise_2_2k.hdr",
    "night": "hdri/blue_lagoon_night_2k.hdr"
  }
}
```

## Suggested free downloads (Poly Haven, CC0, no credit required)

On each asset's page, choose **2K**. For textures choose **JPG** and download the Diffuse, Normal (GL) and Rough maps. For HDRIs choose **HDR**.

| Slot | Poly Haven asset | Tile size |
| --- | --- | --- |
| road | clean_asphalt | 2.1 m |
| sidewalk | concrete_pavement | 1.8 m |
| pavers | herringbone_brick | 1.8 m |
| sand | coast_sand_03 | 3 m |
| wood | old_planks_02 | 2 m |
| brick | red_bricks_04 | 2.5 m |
| facade | painted_plaster_wall | 2 m |
| hdri day | blue_lagoon | — |
| hdri golden | blouberg_sunrise_2 | — |
| hdri night | blue_lagoon_night | — |

For cars and palms, Sketchfab's free downloadable models (filter by license and download as GLB), Meshy or Tripo all work. Check each model's license: CC-BY models need a credit line, so add one to `CREDITS.md`. Characters are still the game's own; Mixamo characters aren't supported yet.
