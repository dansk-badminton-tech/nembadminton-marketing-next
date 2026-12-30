# PROTOTYPE: visual direction for the homepage

Throwaway. Answers [Which visual direction?](https://github.com/dansk-badminton-tech/nembadminton-marketing-next/issues/15). Never merge this branch.

Run `npm install && npm run design`, then open http://localhost:4415/?variant=A (also `B` and `C`; arrow keys switch).

- **A, Banen:** the page as a badminton court; screens lie on the mat.
- **B, Holdkortet:** a ruled team sheet; the app's red mark and green OK are the only colours.
- **C, Logoet:** the logo's thick black outlines and flat blue; screens in rounded frames, recording cropped.

C was chosen on 30 December 2026. Still open: its "Står alle på det rigtige hold?" section, at `?variant=C&check=1` (also `2` and `3`):

- **1, Skift:** one screen; the two captions are buttons that switch between before and after.
- **2, Tjekket:** the app's check panel side by side, "Fejl" and "OK".
- **3, Byttet:** only the two players' rows, crossing between the teams.

The club logos in C roll as a carousel, at the maintainer's request. It has a pause button and stays still when animations are turned off.
The player rows in 1 and 3 are enlarged from the recording; take sharp stills of them for the real page.

Club logos and the quote are not in the branch. The maintainer copies `prototype-material/logos/*` to `public/prototype-local/`,
and puts the quote in `public/prototype-local/quote.txt`. Without them the page shows no logos and no quote.
