import { assetPath } from "@/lib/assets";
import imageSizes from "@/lib/image-sizes.json";
import { useEffect, useState, type ImgHTMLAttributes } from "react";

type PhotoProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "srcSet" | "src"> & {
  src: string;
  alt: string;
  hero?: boolean;
};

// Keep the photo's intrinsic dimensions in the static HTML, even without JavaScript.
export function FieldImage({ src, alt, hero, sizes, loading, ...props }: PhotoProps) {
  const key = src.replace(/^\/+/, "") as keyof typeof imageSizes;
  const photo = imageSizes[key];
  if (!photo) throw new Error("Missing photo variant. Run scripts/media/encode.cjs for " + key);
  const variant = (size: number | "portrait") =>
    assetPath("images/" + key.replace(/\.jpg$/, "-" + size + ".webp"));
  const avif = (size: number | "portrait") => variant(size).replace(/\.webp$/, ".avif");
  const image = (
    <img
      src={variant(800)}
      width={photo.width}
      height={photo.height}
      srcSet={photo.widths.map(w => variant(w) + " " + w + "w").join(", ")}
      sizes={sizes ?? (hero ? "100vw" : "(max-width: 760px) 94vw, (max-width: 1100px) 60vw, 480px")}
      loading={loading ?? (hero ? "eager" : "lazy")}
      decoding="async"
      alt={alt}
      {...props}
    />
  );
  if (!hero) return image;
  return (
    <picture>
      <source media="(max-width: 640px) and (orientation: portrait)" srcSet={avif("portrait")} type="image/avif" />
      <source
        media="(max-width: 640px) and (orientation: portrait)"
        srcSet={variant("portrait")}
        type="image/webp"
      />
      <source
        media="(min-width: 801px)"
        srcSet={photo.widths
          .filter(w => w >= 1120)
          .map(w => avif(w) + " " + w + "w")
          .join(", ")}
        sizes="100vw"
        type="image/avif"
      />
      {image}
    </picture>
  );
}

// Render just the primary image at first. Prepare the next frame before autoplay.
// A hand-picked frame is requested immediately, even with reduced motion or Data Saver.
export function usePreparedSlides(index: number, count: number, playing: boolean) {
  const [prepared, setPrepared] = useState<number[]>([0]);
  useEffect(() => {
    const prepare = (i: number) => setPrepared(old => (old.includes(i) ? old : [...old, i]));
    prepare(index);
    if (!playing || document.hidden) return;
    const next = window.setTimeout(() => prepare((index + 1) % count), 3900);
    return () => window.clearTimeout(next);
  }, [index, count, playing]);
  return (i: number) => i === index || prepared.includes(i);
}

export function usePlaybackPreference() {
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const network = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const preference = () => setPaused(reduced.matches || Boolean(network?.saveData));
    const visibility = () => setVisible(!document.hidden);
    preference();
    visibility();
    reduced.addEventListener("change", preference);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      reduced.removeEventListener("change", preference);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  return { paused, setPaused, visible };
}
