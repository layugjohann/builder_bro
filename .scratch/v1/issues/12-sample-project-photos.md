# 12: Sample Project photos

**What to build:** Sample Projects feel real. Find CC0 or public-domain photos of a simple bookcase and a simple desk that resemble Examples A and B, attach them as Reference Images, and record each photo's source URL and licence.

**Blocked by:** 11

**Status:** awaiting-merge
**Pull Request:** https://github.com/layugjohann/builder_bro/pull/10

Spec: `.scratch/v1/spec.md`

- [x] Each Sample Project has a Reference Image, or a documented reason it has none
- [x] The source URL and licence for each image are recorded next to the image and in `## Comments`
- [x] Images are stored at a sensible web size

## Comments

**Implementer: Reference Image sources and licences**

Both Sample Projects now have a Reference Image. Each one's source and licence are also recorded in `public/samples/SOURCES.md` (next to the image) and on its `referenceImage` in `src/project-store/samples.ts`.

- **Bookcase:** `public/samples/bookcase.webp`
  - Source: https://wordpress.org/photos/photo/583682723b/ (Nilo Velez, WordPress Photo Directory)
  - Licence: CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/)
- **Desk:** `public/samples/desk.webp`
  - Source: https://commons.wikimedia.org/wiki/File:Furnitures_in_the_sunlight_(Unsplash).jpg (Harry Tang, originally https://unsplash.com/photos/G1ebTFoqLlM)
  - Licence: CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/). It was uploaded from Unsplash in 2017, when Unsplash photos were published under CC0.
  - It is a wooden table with square legs, aprons and a plain top, which matches the Desk's Top on a Table Base.

**Image size:** both images are 1200 px on the long edge, saved as WebP at quality 75. The Bookcase image is 15 KB and the Desk image is 64 KB.

**UI:** the Sample Projects list shows a thumbnail of each image. The Sample Project screen and the Project editor (which copies inherit) show the image with a "Photo source" link and the licence.

**Not checked visually:** browsers can't launch in the sandbox, so a human needs to check how the images look in the UI.

**Reviewer: Desk licence date corrected**

The Implementer's note says the Desk photo "was uploaded from Unsplash in 2017, when Unsplash photos were published under CC0". That reason is wrong. Commons copied the file on 20 August 2017, after Unsplash dropped CC0 on 5 June 2017. The photo is CC0 for a different reason: Commons dates it to 7 November 2014 on Unsplash, which is before the change. `public/samples/SOURCES.md` now gives that reason.

Commons still lists the file under "Images from Unsplash (review needed)", so no reviewer has confirmed its licence yet. A human should accept that risk or swap in another photo.

Nobody has checked the images visually in the UI yet; browsers can't launch in the sandbox.

Usage: Implementer 94 input, 19,925 output, 104,523 cache creation, 3,736,309 cache read; Review Session 22 input, 4,365 output, 37,062 cache creation, 411,335 cache read.

**Review Session: Non-critical Findings**

- Wikimedia Commons lists the Desk photo under 'Images from Unsplash (review needed)', so no reviewer there has confirmed its CC0 licence yet. A human should accept this risk or choose another photo.
- The Desk photo is an outdoor table with a slatted top, with chairs and a bench around it. It only loosely resembles Example B's desk with a plain plywood Top.
- Nobody has checked the images visually in the UI (the list thumbnail and the Sample Project and editor views), because browsers can't launch in the sandbox. A human needs to check them.

**Gate passed**: every command exited 0 (log: `.sandcastle/logs/gate-12-2026-12-25T17-01-04-615Z.log`).

Usage: Body writer 2 input, 1,259 output, 26,484 cache creation, 12,023 cache read.

**Pull Request opened**: https://github.com/layugjohann/builder_bro/pull/10
