import { useEffect, useRef, useState } from 'react';

interface LoveCursorProps {
  onTrailPoint: (x: number, y: number) => void;
  onTouchBurst: (x: number, y: number) => void;
}

/**
 * Custom smooth pink heart-shaped cursor for desktop fine pointers.
 * On mobile / touch devices, stays hidden and triggers touch heart particle bursts instead.
 */
export function LoveCursor({ onTrailPoint, onTouchBurst }: LoveCursorProps) {
  const [enabled, setEnabled] = useState(false);
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const haloRef = useRef<HTMLDivElement | null>(null);
  const callbacksRef = useRef({ onTrailPoint, onTouchBurst });

  useEffect(() => {
    callbacksRef.current = { onTrailPoint, onTouchBurst };
  }, [onTrailPoint, onTouchBurst]);

  useEffect(() => {
    const finePointer =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (!finePointer || reduced) {
      setEnabled(false);
      // Touch heart particle bursts on mobile
      const onTouchStart = (e: TouchEvent) => {
        const t = e.touches[0];
        if (t) callbacksRef.current.onTouchBurst(t.clientX, t.clientY);
      };
      let lastTouchMove = 0;
      const onTouchMove = (e: TouchEvent) => {
        const now = performance.now();
        if (now - lastTouchMove < 55) return;
        lastTouchMove = now;
        const t = e.touches[0];
        if (t) callbacksRef.current.onTrailPoint(t.clientX, t.clientY);
      };
      window.addEventListener('touchstart', onTouchStart, { passive: true });
      window.addEventListener('touchmove', onTouchMove, { passive: true });
      return () => {
        window.removeEventListener('touchstart', onTouchStart);
        window.removeEventListener('touchmove', onTouchMove);
      };
    }

    setEnabled(true);
    document.documentElement.classList.add('love-cursor-active');

    let targetX = -100;
    let targetY = -100;
    let curX = -100;
    let curY = -100;
    let haloX = -100;
    let haloY = -100;
    let hovering = false;
    let visible = false;
    let lastTrailDistX = -100;
    let lastTrailDistY = -100;
    let lastTrailTime = 0;
    let rafId = 0;

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        callbacksRef.current.onTrailPoint(e.clientX, e.clientY);
        return;
      }
      targetX = e.clientX;
      targetY = e.clientY;
      if (!visible) {
        curX = targetX;
        curY = targetY;
        haloX = targetX;
        haloY = targetY;
        visible = true;
      }

      const targetEl = e.target as HTMLElement | null;
      hovering = Boolean(targetEl?.closest('button, a, [role="button"]'));

      const now = performance.now();
      const dist = Math.hypot(targetX - lastTrailDistX, targetY - lastTrailDistY);
      if (dist > 16 && now - lastTrailTime > 38) {
        lastTrailDistX = targetX;
        lastTrailDistY = targetY;
        lastTrailTime = now;
        callbacksRef.current.onTrailPoint(targetX, targetY);
      }
    };

    const onPointerLeave = () => {
      visible = false;
      if (cursorRef.current) cursorRef.current.style.opacity = '0';
      if (haloRef.current) haloRef.current.style.opacity = '0';
    };

    const onTouchStart = (e: TouchEvent) => {
      document.documentElement.classList.remove('love-cursor-active');
      visible = false;
      const t = e.touches[0];
      if (t) callbacksRef.current.onTouchBurst(t.clientX, t.clientY);
    };

    const animate = () => {
      curX += (targetX - curX) * 0.34;
      curY += (targetY - curY) * 0.34;
      haloX += (targetX - haloX) * 0.16;
      haloY += (targetY - haloY) * 0.16;

      if (cursorRef.current) {
        const scale = hovering ? 1.28 : 1.0;
        cursorRef.current.style.opacity = visible ? '1' : '0';
        cursorRef.current.style.transform = `translate3d(${curX - 13}px, ${curY - 12}px, 0) scale(${scale})`;
      }
      if (haloRef.current) {
        const hScale = hovering ? 1.55 : 1.0;
        haloRef.current.style.opacity = visible ? (hovering ? '0.78' : '0.42') : '0';
        haloRef.current.style.transform = `translate3d(${haloX - 20}px, ${haloY - 20}px, 0) scale(${hScale})`;
      }
      rafId = requestAnimationFrame(animate);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      document.documentElement.classList.remove('love-cursor-active');
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
      window.removeEventListener('touchstart', onTouchStart);
    };
  }, []);

  if (!enabled) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
      {/* Soft glowing follower halo */}
      <div
        ref={haloRef}
        className="fixed top-0 left-0 h-10 w-10 rounded-full opacity-0 transition-opacity duration-200"
        style={{
          background:
            'radial-gradient(circle, rgba(255,42,133,0.45) 0%, rgba(255,133,192,0.22) 55%, rgba(255,133,192,0) 76%)',
        }}
      />
      {/* Crisp glossy pink heart cursor */}
      <div
        ref={cursorRef}
        className="fixed top-0 left-0 h-6 w-6 opacity-0 transition-opacity duration-150"
        style={{
          filter: 'drop-shadow(0 3px 8px rgba(225, 29, 116, 0.55))',
        }}
      >
        <svg viewBox="0 0 28 28" className="h-full w-full" fill="none">
          <defs>
            <linearGradient id="loveCursorGrad" x1="4" y1="3" x2="24" y2="25" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ff75b5" />
              <stop offset="50%" stopColor="#ff1e7a" />
              <stop offset="100%" stopColor="#c2185b" />
            </linearGradient>
          </defs>
          <path
            d="M14 24.5C14 24.5 3.5 17.6 3.5 10.2C3.5 6.5 6.4 3.8 9.8 3.8C11.9 3.8 13.3 4.9 14 6.2C14.7 4.9 16.1 3.8 18.2 3.8C21.6 3.8 24.5 6.5 24.5 10.2C24.5 17.6 14 24.5 14 24.5Z"
            fill="url(#loveCursorGrad)"
            stroke="#ffffff"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <ellipse cx="9.6" cy="8.4" rx="2.1" ry="1.2" transform="rotate(-30 9.6 8.4)" fill="#ffffff" fillOpacity="0.65" />
        </svg>
      </div>
    </div>
  );
}
