import { type RefObject, useEffect, useRef, useState } from "react";

/**
 * A picture that loads once it is near the visible part of its list. The
 * browser's own loading="lazy" reaches so far that it loads the whole list.
 */
export function LazyPicture({ src, list }: { src: string; list: RefObject<HTMLElement | null> }) {
  const image = useRef<HTMLImageElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    if (near || !image.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setNear(true);
      },
      { root: list.current, rootMargin: "150px 0px" },
    );
    observer.observe(image.current);
    return () => observer.disconnect();
  }, [near, list]);

  return (
    <img ref={image} src={near ? src : undefined} alt="" decoding="async" className="h-20 w-full object-contain" />
  );
}
