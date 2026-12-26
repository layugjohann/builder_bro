import type { ReferenceImage } from "@/project-store";

/** A Project's Reference Image, with its source and licence when known. */
export function ReferenceImageView({ image, alt }: { image: ReferenceImage; alt: string }) {
  return (
    <figure className="photo">
      {/* A plain img: Reference Images may be user photos stored as data URLs, which next/image can't optimise. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image.src} alt={alt} />
      {(image.sourceUrl || image.licence) && (
        <figcaption>
          {image.sourceUrl && (
            <a href={image.sourceUrl} target="_blank" rel="noreferrer">
              Photo source
            </a>
          )}
          {image.sourceUrl && image.licence && " · "}
          {image.licence}
        </figcaption>
      )}
    </figure>
  );
}

/** A small Reference Image thumbnail for a list, or nothing when the Project has none. */
export function ReferenceImageThumbnail({ image }: { image: ReferenceImage | null }) {
  if (!image) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={image.src} alt="" width={72} height={72} />;
}
