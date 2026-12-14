# The Two Towers poster map

A hand-drawn style map of Middle-earth with every place visited or told of in *The Two Towers*, the second volume of *The Lord of the Rings*, from Amon Hen to the tower of Cirith Ungol, plus the places the 2002 film adds: 35 in all.

![The lands of The Two Towers](renders/two-towers-lands.jpg)

## What it does

- **Pan and zoom** the whole of Middle-earth, from the Grey Havens to the Sea of Rhûn. It opens on the lands of the story: Rohan, Gondor, Ithilien and the edge of Mordor.
- **Tap a place** to read what happens there in the book, with the date from the Tale of Years and the chapter, and what the 2002 film does with it.
- **Follow a road.** Frodo and Sam, Aragorn, Legolas and Gimli, Merry and Pippin, and Gandalf each have a coloured route with direction arrows. Following one lists its stops in order, with previous and next buttons.
- **Book or film.** One filter shows only places in the book, another only places in the film. The film's own detours appear as dashed violet routes: Osgiliath, the Warg attack and Haldir's Elves.
- **Which two towers?** The note at the end of *The Fellowship of the Ring* names Orthanc and Minas Morgul. The film pairs Orthanc with Barad-dûr. All three are one click away.
- Links like `#helmsdeep` or `#henneth` open straight on a place.

## Run it

It is a single HTML file with no build step. Open `two-towers.html` in a browser, or serve the repository and visit `/middle-earth/two-towers.html`. (`/middle-earth/` itself is the 3D atlas.)

## How it is drawn

Everything is generated in code when the page loads. There are no image files:

- The coastline, rivers and lakes are hand-placed control points, smoothed with Catmull-Rom splines and roughened with fractal noise.
- The ripple lines in the sea are contours of a distance field from the coast (a Euclidean distance transform, then marching squares).
- Mountains, hills, forests, marsh tufts and ash stipple are thousands of small vector glyphs. They are scattered with seeded randomness and drawn north to south so nearer ones overlap farther ones.
- The watercolour washes, sea shading and paper stains are painted once into a canvas under the vector layer.
- Labels are laid out on every frame, so they avoid each other and the edges of the screen.

## Render the images

```sh
node middle-earth/render.js              # writes PNGs into middle-earth/renders/
```

It uses Playwright and needs the network for the Google Fonts (IM Fell English and EB Garamond). `two-towers.html?poster=tt` and `two-towers.html?poster=full` show the map without the side panel, with a title block and key.

## Notes

Positions are drawn freehand from the books and are approximate. Dates follow the Tale of Years in Appendix B of *The Return of the King*, in Shire Reckoning, where every month has 30 days (hence 30 February).

A fan-made tribute. Not affiliated with the Tolkien Estate, Middle-earth Enterprises or Warner Bros. The geography and lettering are an original rendering, not a copy of any published map.
