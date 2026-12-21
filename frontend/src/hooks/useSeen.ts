import { useEffect, useRef, useState } from "react";

/**
 * Whether the element has scrolled into view; once true it stays true.
 * null until the browser has checked, so the page shows everything before its script runs.
 */
export function useSeen<T extends Element>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState<boolean | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || seen) return;
    // Seen once it is in view or already scrolled past (as after a reload mid-page); never hidden again.
    const observer = new IntersectionObserver(([entry]) => {
      const reached = entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight;
      setSeen((before) => before || reached);
    }, { rootMargin: "0px 0px -12% 0px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, [seen]);

  return [ref, seen] as const;
}
