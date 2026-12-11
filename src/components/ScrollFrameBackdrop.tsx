import { useEffect, useRef } from 'react';

const TOTAL_FRAMES = 240;
const CONCURRENCY = 12;
const DAMPING = 14;
const BG_COLOR = '#020609';

function frameUrl(index: number): string {
  const num = String(index + 1).padStart(4, '0');
  return `/frames/frame_${num}.jpg`;
}

export function ScrollFrameBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const frames: Array<HTMLImageElement | null> = new Array(TOTAL_FRAMES).fill(null);
    const loaded: boolean[] = new Array(TOTAL_FRAMES).fill(false);
    const loading: boolean[] = new Array(TOTAL_FRAMES).fill(false);

    let width = 0;
    let height = 0;
    let dpr = 1;
    let targetFrame = 0;
    let currentFrame = 0;
    let lastDrawnIndex = -1;
    let rafId = 0;
    let lastTime = 0;
    let activeLoads = 0;
    let disposed = false;

    const getScrollProgress = () => {
      const viewportH = height || window.innerHeight;
      const maxScroll = document.documentElement.scrollHeight - viewportH;
      if (maxScroll <= 0) return 0;
      const p = window.scrollY / maxScroll;
      return Math.min(1, Math.max(0, p));
    };

    const findNearestLoaded = (index: number) => {
      if (loaded[index]) return index;
      for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
        const forward = index + offset;
        if (forward < TOTAL_FRAMES && loaded[forward]) return forward;
        const backward = index - offset;
        if (backward >= 0 && loaded[backward]) return backward;
      }
      return -1;
    };

    const renderFrame = (index: number) => {
      const idx = findNearestLoaded(index);
      if (idx === -1 || idx === lastDrawnIndex) return;

      const img = frames[idx];
      if (!img || !img.naturalWidth) return;

      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const scale = Math.max(width / iw, height / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (width - dw) * 0.5;
      const dy = (height - dh) * 0.5;

      ctx.fillStyle = BG_COLOR;
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, dx, dy, dw, dh);
      lastDrawnIndex = idx;
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      width = rect.width || document.documentElement.clientWidth || window.innerWidth;
      height = rect.height || window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      lastDrawnIndex = -1;
      renderFrame(Math.round(currentFrame));
    };

    const tick = (now: number) => {
      if (disposed) return;
      if (!lastTime) lastTime = now;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const diff = targetFrame - currentFrame;
      if (Math.abs(diff) < 0.01) {
        currentFrame = targetFrame;
        renderFrame(Math.round(currentFrame));
        rafId = 0;
        lastTime = 0;
        return;
      }

      const alpha = 1 - Math.exp(-DAMPING * dt);
      currentFrame += diff * alpha;
      renderFrame(Math.round(currentFrame));
      rafId = requestAnimationFrame(tick);
    };

    const scheduleRender = () => {
      if (!rafId && !disposed) {
        lastTime = 0;
        rafId = requestAnimationFrame(tick);
      }
    };

    const syncTargetToScroll = () => {
      targetFrame = getScrollProgress() * (TOTAL_FRAMES - 1);
      scheduleRender();
    };

    const pickNextFrameIndex = () => {
      const anchor = Math.min(TOTAL_FRAMES - 1, Math.max(0, Math.round(targetFrame)));
      if (!loaded[anchor] && !loading[anchor]) return anchor;

      let bestLocal = -1;
      let bestLocalDist = Infinity;
      const localStart = Math.max(0, anchor - 12);
      const localEnd = Math.min(TOTAL_FRAMES - 1, anchor + 12);
      for (let i = localStart; i <= localEnd; i++) {
        if (!loaded[i] && !loading[i]) {
          const dist = Math.abs(i - anchor);
          if (dist < bestLocalDist) {
            bestLocalDist = dist;
            bestLocal = i;
          }
        }
      }
      if (bestLocal !== -1) return bestLocal;

      let bestKey = -1;
      let bestKeyDist = Infinity;
      for (let i = 0; i < TOTAL_FRAMES; i += 16) {
        if (!loaded[i] && !loading[i]) {
          const dist = Math.abs(i - anchor);
          if (dist < bestKeyDist) {
            bestKeyDist = dist;
            bestKey = i;
          }
        }
      }
      if (!loaded[TOTAL_FRAMES - 1] && !loading[TOTAL_FRAMES - 1]) {
        const dist = Math.abs(TOTAL_FRAMES - 1 - anchor);
        if (dist < bestKeyDist) bestKey = TOTAL_FRAMES - 1;
      }
      if (bestKey !== -1) return bestKey;

      let best = -1;
      let bestDist = Infinity;
      for (let i = 0; i < TOTAL_FRAMES; i++) {
        if (!loaded[i] && !loading[i]) {
          const dist = Math.abs(i - anchor);
          if (dist < bestDist) {
            bestDist = dist;
            best = i;
          }
        }
      }
      return best;
    };

    const pumpQueue = () => {
      if (disposed) return;
      while (activeLoads < CONCURRENCY) {
        const idx = pickNextFrameIndex();
        if (idx === -1) break;
        loadFrame(idx);
      }
    };

    const loadFrame = (idx: number) => {
      loading[idx] = true;
      activeLoads++;

      const img = new Image();
      img.decoding = 'async';
      img.src = frameUrl(idx);

      const markReady = () => {
        if (disposed) return;
        frames[idx] = img;
        loaded[idx] = true;
        loading[idx] = false;
        activeLoads--;

        if (Math.abs(idx - Math.round(currentFrame)) <= 2 || lastDrawnIndex === -1) {
          lastDrawnIndex = -1;
          renderFrame(Math.round(currentFrame));
        }
        pumpQueue();
      };

      const markFailed = () => {
        if (disposed) return;
        loading[idx] = false;
        activeLoads--;
        pumpQueue();
      };

      img.onload = () => {
        if (typeof img.decode === 'function') {
          img.decode().then(markReady, markReady);
        } else {
          markReady();
        }
      };
      img.onerror = markFailed;
    };

    const handleResize = () => {
      resize();
      syncTargetToScroll();
    };

    window.addEventListener('scroll', syncTargetToScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    window.visualViewport?.addEventListener('resize', handleResize, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      syncTargetToScroll();
    });
    resizeObserver.observe(document.body);

    resize();
    targetFrame = getScrollProgress() * (TOTAL_FRAMES - 1);
    currentFrame = targetFrame;
    pumpQueue();

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', syncTargetToScroll);
      window.removeEventListener('resize', handleResize);
      window.visualViewport?.removeEventListener('resize', handleResize);
      resizeObserver.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 block h-dvh w-full pointer-events-none bg-[#020609]"
    />
  );
}
