# Graphter artwork

The built-in Imagegen tool made two original landscape backgrounds. The shipped images use WebP compression. Paths are relative to the repository root.

## Daylight

`public/day.webp`

> Use case: illustration-story. Asset type: full bleed illustrated background for a friendly geography puzzle game, landscape 16:10. Create a charming, highly polished, graphic, flat color national park travel-poster illustration of an Alpine lake under a vast very pale clear aqua sky. Wide vista from a high vantage. Crisp clean stylized vector-like cut paper shapes, sophisticated large areas of flat color with very restrained paper grain, delightfully playful. Composition is CRITICAL: all important visual elements at the far left and right edges, the middle 70 percent will be covered by a game board. Top 55% mostly empty powdery pale mint-blue sky with a few understated simple wispy ivory clouds near side edges. A single small clearly drawn vintage coral-orange and creamy yellow vertically striped hot-air balloon with a basket is flying close to the LEFT edge of the frame, centered at x=8%, y=24%, balloon width 6% of the image. Near the RIGHT edge, tiny flock of three flying birds above a round buttery apricot sun and a dramatic slightly snowy mountain peak. Layers of muted glacier-blue and teal mountains on the sides start halfway down, lower in the center. Fresh light green rolling hills, with groups of tapered deep teal pine trees framing both bottom corners. Turquoise blue lake emerges in the lower quarter with just a few thin cream ripples, a tiny white sailboat near the RIGHT edge. Bright soft daylight, ample breathing room, cheerful and serene, spring jade greens, seafoam and turquoise and distant airy haze, restrained contrast. Full bleed. No letters, no typography, no UI, no people, no borders or frame, no polygons in the sky, no rectangular overlay, no icons, no outlines, no photorealism.

## Night

`public/night.webp`, using the daylight image as the edit source.

> Keep this illustration's exact framing, size, style and composition, but change it to tranquil, enchanting nighttime in deep navy and dark teal with a sprinkling of small warm white stars and a delicate golden crescent moon in place of the sun. Deep dark teal trees and blue mountains, lake catching a little moonlight, warm glow in the orange hot air balloon and small stars. No other changes, no text.

## Other assets

The theme switcher uses small SVG illustrations drawn in `src/appearance.ts`. Its palettes share the game's color variables from `src/themes.css`. Studio uses `public/studio.svg` and `public/contours.svg`. Alpine uses `public/globe.svg` and the landscapes above. Field Notes uses `public/compass.svg`. Orbit uses `public/planet.svg` and `public/stars.svg`.

Geist and Nunito are self-hosted variable fonts. Their licenses are in `public/credits.txt`.
The maps and chart are rendered from data. The Sound tool made two original game effects, encoded as mono MP3 for playback on demand. The source acknowledgments for other assets are in `public/credits.txt`.
