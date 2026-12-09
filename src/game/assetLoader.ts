/**
 * Priority-tiered image preloader and bitmap decoder.
 * Retains decoded Image instances so active portraits and intro cutscenes stay warm
 * without blocking initial render or spiking frame times.
 */

const decodedImagePool = new Map<string, HTMLImageElement>();
const inflightLoads = new Map<string, Promise<HTMLImageElement | null>>();

export function preloadImage(
  src: string,
  priority: 'high' | 'low' = 'low'
): Promise<HTMLImageElement | null> {
  if (!src || typeof Image === 'undefined') {
    return Promise.resolve(null);
  }

  const cached = decodedImagePool.get(src);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }

  const pending = inflightLoads.get(src);
  if (pending) {
    return pending;
  }

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    if ('fetchPriority' in img) {
      (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority = priority;
    }

    const finalize = () => {
      decodedImagePool.set(src, img);
      inflightLoads.delete(src);
      resolve(img);
    };

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(finalize, finalize);
      } else {
        finalize();
      }
    };
    img.onerror = () => {
      inflightLoads.delete(src);
      resolve(null);
    };
    img.src = src;
  });

  inflightLoads.set(src, promise);
  return promise;
}

export function scheduleIdleTask(fn: () => void, fallbackDelayMs = 150): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  if (typeof win.requestIdleCallback === 'function') {
    const id = win.requestIdleCallback(fn, { timeout: 1200 });
    return () => win.cancelIdleCallback?.(id);
  }
  const timer = window.setTimeout(fn, fallbackDelayMs);
  return () => window.clearTimeout(timer);
}

/**
 * Preloads critical assets immediately at high priority, then sequentially warms
 * secondary assets during browser idle slices so frame rate stays smooth.
 */
export function runTieredAssetPreload(
  criticalSrcs: readonly string[],
  idleSrcs: readonly string[],
  idleCallbacks: readonly (() => Promise<unknown> | void)[] = []
): () => void {
  let cancelled = false;
  let cancelIdle: (() => void) | null = null;

  for (const src of criticalSrcs) {
    void preloadImage(src, 'high');
  }

  const uniqueIdleSrcs = idleSrcs.filter(
    (s) => Boolean(s) && !criticalSrcs.includes(s)
  );
  let idx = 0;
  let cbIdx = 0;

  const stepIdle = () => {
    if (cancelled) return;
    if (idx < uniqueIdleSrcs.length) {
      const nextSrc = uniqueIdleSrcs[idx++];
      void preloadImage(nextSrc, 'low').then(() => {
        if (!cancelled) {
          cancelIdle = scheduleIdleTask(stepIdle, 180);
        }
      });
      return;
    }
    if (cbIdx < idleCallbacks.length) {
      const cb = idleCallbacks[cbIdx++];
      Promise.resolve(cb()).finally(() => {
        if (!cancelled) {
          cancelIdle = scheduleIdleTask(stepIdle, 180);
        }
      });
    }
  };

  cancelIdle = scheduleIdleTask(stepIdle, 250);

  return () => {
    cancelled = true;
    cancelIdle?.();
  };
}
