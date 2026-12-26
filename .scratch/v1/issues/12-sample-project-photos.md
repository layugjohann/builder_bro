# 12: Sample Project photos

**What to build:** Sample Projects feel real. Find CC0 or public-domain photos of a simple bookcase and a simple desk that resemble Examples A and B, attach them as Reference Images, and record each photo's source URL and licence.

**Blocked by:** 11

**Status:** done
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

**Merge Verdict: escalate** for Pull Request #10 at head commit `c079017d4ef7357dddd0d9e0745a48a35270e365`

- The Desk photo's CC0 licence hasn't been confirmed. Wikimedia Commons still lists it under 'Images from Unsplash (review needed)'. The only case for CC0 is that the photo appeared on Unsplash on 7 November 2014, before Unsplash dropped CC0. The Implementer's own reason in the Comments was wrong and the Reviewer had to correct it. Publishing a photo whose licence may be wrong in a public portfolio app can't easily be undone, and the Finding itself says a human should accept the risk or choose another photo. _Basis: Spec › Implementation Decisions › Sample Projects ("a CC0/public-domain Reference Image whose source and licence are recorded, or no image"); Review Session Non-critical Finding 1_
- The Issue asks for photos that resemble Examples A and B. The Review Session says the Desk photo is an outdoor table with a slatted top, with chairs and a bench around it, so it only loosely resembles Example B's plain plywood Top on a Table Base. Yet public/samples/SOURCES.md and the Implementer's comment call it 'a plain top' with aprons, which contradicts the Finding. So the recorded note may be wrong and the 'resembles' part of the Issue may not be met. _Basis: Issue 12 'What to build' (photos 'that resemble Examples A and B'); glossary: Reference Image ('a photo of an existing piece of furniture the user wants to build something like'); Review Session Non-critical Finding 2_
- Nobody has seen the images in the UI: the list thumbnail, the Sample Project screen and the editor. Browsers can't launch in the sandbox. That check alone wouldn't block a merge, but the human looking at the Desk photo can do it at the same time. _Basis: Review Session Non-critical Finding 3; .scratch/v1/ui-design-brief.md (Sample Projects list shows '[photo] Bookcase · …  [photo] Desk · …')_
- Everything else conforms. The Bookcase photo is CC0 from the WordPress Photo Directory, with its source and licence recorded both in public/samples/SOURCES.md and on its referenceImage. Both images are stored locally at 1200 px WebP (15 KB and 64 KB), so nothing is hotlinked and nothing costs money. The UI uses the term 'Reference Image' correctly. The list thumbnail matches the UI brief. And copies of Sample Projects keep their image through the existing duplicate path. _Basis: Issue 12 acceptance criteria; ADR-0003 (zero-cost, client-side app); glossary: Reference Image, Sample Project; Spec › Project Store (Sample Projects are read-only, editing duplicates)_

**2026-12-26: Owner decision.** The Desk photo was removed rather than accepted at risk: Wikimedia Commons still marks its CC0 licence review as pending, and the app is public. No CC0 photo of a plain Top on four legs with aprons turned up in the WordPress Photo Directory or among own-work CC0 photos on Commons, so the Desk Sample has no Reference Image. Its card shows its line drawing instead, and `public/samples/SOURCES.md` records why, as this Issue's first criterion allows.
