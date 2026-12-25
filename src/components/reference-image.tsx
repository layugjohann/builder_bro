import type { ReferenceImage } from "@/project-store";

/** A Project's Reference Image, with its source and licence when known. */
export function ReferenceImageView({ image, alt }: { image: ReferenceImage; alt: string }) {
  return (
    <figure style={{ margin: 0, maxWidth: 480 }}>
      {/* A plain img: Reference Images may be user photos stored as data URLs, which next/image can't optimise. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image.src} alt={alt} style={{ width: "100%", height: "auto", display: "block" }} />
      {(image.sourceUrl || image.licence) && (
        <figcaption>
          <small>
            {image.sourceUrl && (
              <a href={image.sourceUrl} target="_blank" rel="noreferrer">
                Photo source
              </a>
            )}
            {image.sourceUrl && image.licence && " · "}
            {image.licence}
          </small>
        </figcaption>
      )}
    </figure>
  );
}

/** A small Reference Image thumbnail for a list, or nothing when the Project has none. */
export function ReferenceImageThumbnail({ image }: { image: ReferenceImage | null }) {
  if (!image) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={image.src}
      alt=""
      width={64}
      height={43}
      style={{ objectFit: "cover", verticalAlign: "middle", marginRight: 8 }}
    />
  );
}
