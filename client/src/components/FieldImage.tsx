import { assetPath } from "@/lib/assets";
import imageSizes from "@/lib/image-sizes.json";
import { useEffect, useRef, useState, type ImgHTMLAttributes } from "react";

type PhotoProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "srcSet" | "src"> & {
  src: string;
  alt: string;
  hero?: boolean;
  previewFirst?: boolean;
};

// Keep the photo's intrinsic dimensions in the static HTML, even without JavaScript.
export function FieldImage({ src, alt, hero, sizes, loading, previewFirst, ...props }: PhotoProps) {
  const key = src.replace(/^\/+/, "") as keyof typeof imageSizes;
  const photo = imageSizes[key];
  if (!photo) throw new Error("Missing photo variant. Run scripts/media/encode.cjs for " + key);
  const variant = (size: number | "portrait") =>
    assetPath("images/" + key.replace(/\.jpg$/, "-" + size + ".webp"));
  const avif = (size: number | "portrait") => variant(size).replace(/\.webp$/, ".avif");
  const ref = useRef<HTMLImageElement>(null);
  const [failure, setFailure] = useState<{ src: string; webp?: number }>();
  const retry = failure?.src === src ? failure : undefined;
  const recover = (node: HTMLImageElement) => {
    if (!node.currentSrc || !node.complete || node.naturalWidth || retry?.webp) return;
    if (node.currentSrc.endsWith(".avif")) {
      if (!retry) setFailure({ src });
    } else {
      // An HTTP failure does not trigger the browser's picture format fallback.
      setFailure({ src, webp: node.currentSrc.endsWith("-480.webp") ? 800 : 480 });
    }
  };
  useEffect(() => {
    // The first image may already have failed before React hydrated.
    if (ref.current) recover(ref.current);
  }, [src, retry]);
  // Browsers without native lazy loading fetch every srcset at page load.
  // Keep a real, small image in HTML for readers without scripts.
  const [nearby, setNearby] = useState(false);
  const preview = previewFirst && !hero && loading !== "eager" && !nearby && !retry;
  useEffect(() => {
    const node = ref.current;
    if (!preview || !node) return;
    if ("loading" in HTMLImageElement.prototype || !window.IntersectionObserver) {
      setNearby(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        setNearby(true);
      }
    }, { rootMargin: "900px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [preview]);
  const image = (
    <img
      ref={ref}
      key={retry?.webp}
      onError={(event) => recover(event.currentTarget)}
      src={variant(retry?.webp ?? (preview ? 480 : 800))}
      width={photo.width}
      height={photo.height}
      srcSet={preview || retry?.webp ? undefined : photo.widths.map(w => variant(w) + " " + w + "w").join(", ")}
      sizes={preview ? undefined : sizes ?? (hero ? "100vw" : "(max-width: 760px) 94vw, (max-width: 1100px) 60vw, 480px")}
      fetchPriority={previewFirst ? "low" : undefined}
      loading={loading ?? (hero ? "eager" : "lazy")}
      decoding="async"
      alt={alt}
      {...props}
    />
  );
  if (!hero || retry?.webp) return image;
  return (
    <picture key={retry ? "webp" : "auto"}>
      {!retry && <source media="(max-width: 640px) and (orientation: portrait)" srcSet={avif("portrait")} type="image/avif" />}
      <source
        media="(max-width: 640px) and (orientation: portrait)"
        srcSet={variant("portrait")}
        type="image/webp"
      />
      {!retry && <source
        media="(min-width: 801px)"
        srcSet={photo.widths
          .filter(w => w >= 1120)
          .map(w => avif(w) + " " + w + "w")
          .join(", ")}
        sizes="100vw"
        type="image/avif"
      />}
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
