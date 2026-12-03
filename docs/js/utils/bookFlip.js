// Interactive Realistic Open-Book Corner Curl & Swipe Flip Controller

export function isSpreadViewport() {
  return typeof window !== 'undefined' && window.matchMedia('(min-width: 960px)').matches;
}

/**
 * Computes the exposed under-page clip polygon and the folded-over backside flap polygon + angle
 * using exact 2D reflection across a diagonal fold crease.
 * Works for both 'next' (bottom-right peel) and 'prev' (bottom-left peel).
 */
function computeCurlGeometry(w, h, dir, progress) {
  const p = Math.max(0.001, Math.min(1, progress));
  const fullReachX = w * 2.05;
  const reachX = p * fullReachX;
  const reachY = reachX * Math.max(1.25, (h / Math.max(w, 1)) * 1.18);

  // Compute on canonical bottom-right coordinate frame [0..w] x [0..h], then mirror X for 'prev'
  const mirrorX = (pt) => (dir === 'prev' ? { x: w - pt.x, y: pt.y } : pt);

  const reflectPoint = (A, B, P) => {
    const dx = B.x - A.x;
    const dy = B.y - A.y;
    const len2 = dx * dx + dy * dy || 1;
    const t = ((P.x - A.x) * dx + (P.y - A.y) * dy) / len2;
    const mx = A.x + t * dx;
    const my = A.y + t * dy;
    return { x: 2 * mx - P.x, y: 2 * my - P.y };
  };

  // Line equation in (u, v) from corner (w, h): u/reachX + v/reachY = 1
  // Intersections with leaf rect [0..w] x [0..h]:
  // Bottom edge (Y = h => v = 0): u = reachX => x = w - reachX
  // Left edge (X = 0 => u = w): v = reachY * (1 - w / reachX) => y = h - v
  // Right edge (X = w => u = 0): v = reachY => y = h - reachY
  // Top edge (Y = 0 => v = h): u = reachX * (1 - h / reachY) => x = w - u

  const creaseLower =
    reachX <= w
      ? { x: w - reachX, y: h }
      : { x: 0, y: Math.max(0, h - reachY * (1 - w / reachX)) };

  const creaseUpper =
    reachY <= h
      ? { x: w, y: h - reachY }
      : { x: Math.max(0, w - reachX * (1 - h / reachY)), y: 0 };

  // Build exposed region under the curled corner (in canonical bottom-right coords)
  const exposed = [];
  exposed.push(creaseLower);
  if (reachX > w) {
    exposed.push({ x: 0, y: h });
  }
  exposed.push({ x: w, y: h });
  if (reachY <= h) {
    exposed.push(creaseUpper);
  } else {
    exposed.push({ x: w, y: 0 });
    exposed.push(creaseUpper);
  }

  // Build folded-back paper flap polygon by reflecting peeled corner(s) across creaseLower -> creaseUpper
  const flap = [];
  flap.push(creaseLower);
  if (reachX > w) {
    flap.push(reflectPoint(creaseLower, creaseUpper, { x: 0, y: h }));
  }
  flap.push(reflectPoint(creaseLower, creaseUpper, { x: w, y: h }));
  if (reachY > h) {
    flap.push(reflectPoint(creaseLower, creaseUpper, { x: w, y: 0 }));
  }
  flap.push(creaseUpper);

  const mExposed = exposed.map(mirrorX);
  const mFlap = flap.map(mirrorX);

  const cA = mirrorX(creaseLower);
  const cB = mirrorX(creaseUpper);
  // Gradient angle pointing inward away from the crease into the curled flap
  const angleRad = Math.atan2(cB.y - cA.y, cB.x - cA.x);
  const angleDeg = (angleRad * 180) / Math.PI;

  const toPoly = (pts) =>
    `polygon(${pts.map((pt) => `${pt.x.toFixed(1)}px ${pt.y.toFixed(1)}px`).join(', ')})`;

  return {
    exposedClip: toPoly(mExposed),
    flapClip: toPoly(mFlap),
    angleDeg,
    creaseMidX: (cA.x + cB.x) / 2,
    creaseMidY: (cA.y + cB.y) / 2
  };
}

let activeCleanup = null;

export function attachBookFlipInteractions({ hasPrev, hasNext, onCommitFlip }) {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }

  const desk = document.getElementById('book-desk');
  const flipTarget = document.getElementById('book-flip-target');
  const underSheet = document.getElementById('book-under-sheet');
  const curlFlap = document.getElementById('book-curl-flap');
  const curlShadow = document.getElementById('book-curl-shadow');
  const nextTrigger = document.getElementById('book-corner-next');
  const prevTrigger = document.getElementById('book-corner-prev');

  if (!desk || !flipTarget || !underSheet || !curlFlap) return;

  let activeDir = null;
  let currentProgress = 0;
  let rafId = null;
  let isAnimating = false;
  let isDragging = false;
  let startX = 0;
  let startY = 0;
  let dragCommitted = false;

  const stopAnim = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  const applyFrame = (dir, p) => {
    currentProgress = p;
    if (p <= 0.002) {
      underSheet.style.opacity = '0';
      underSheet.style.clipPath = '';
      curlFlap.style.opacity = '0';
      curlFlap.style.clipPath = '';
      if (curlShadow) {
        curlShadow.style.opacity = '0';
        curlShadow.style.clipPath = '';
      }
      return;
    }

    const rect = flipTarget.getBoundingClientRect();
    const w = Math.max(rect.width, 160);
    const h = Math.max(rect.height, 200);
    const geom = computeCurlGeometry(w, h, dir, p);

    // Toggle matching preview half inside underSheet if spread mode
    const underNext = underSheet.querySelector('[data-under-dir="next"]');
    const underPrev = underSheet.querySelector('[data-under-dir="prev"]');
    if (underNext) underNext.hidden = dir !== 'next';
    if (underPrev) underPrev.hidden = dir !== 'prev';

    // Align underSheet over the turning side (on desktop spread, Next curls Right leaf, Prev curls Left leaf)
    underSheet.classList.toggle('align-right', dir === 'next');
    underSheet.classList.toggle('align-left', dir === 'prev');
    curlFlap.classList.toggle('align-right', dir === 'next');
    curlFlap.classList.toggle('align-left', dir === 'prev');
    if (curlShadow) {
      curlShadow.classList.toggle('align-right', dir === 'next');
      curlShadow.classList.toggle('align-left', dir === 'prev');
    }

    underSheet.style.opacity = '1';
    underSheet.style.clipPath = geom.exposedClip;

    curlFlap.style.opacity = '1';
    curlFlap.style.clipPath = geom.flapClip;
    const gradDir = dir === 'next' ? geom.angleDeg - 90 : geom.angleDeg + 90;
    curlFlap.style.setProperty('--curl-grad-angle', `${gradDir.toFixed(1)}deg`);

    if (curlShadow) {
      curlShadow.style.opacity = String(Math.min(0.88, Math.sin(Math.min(1, p) * Math.PI) * 0.85 + 0.15));
      curlShadow.style.clipPath = geom.exposedClip;
    }
  };

  const animateProgress = (dir, fromP, toP, durationMs, done) => {
    stopAnim();
    isAnimating = true;
    const startTime = performance.now();

    const tick = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // Smooth easeOutCubic
      const eased = 1 - Math.pow(1 - t, 3);
      const val = fromP + (toP - fromP) * eased;
      applyFrame(dir, val);

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        isAnimating = false;
        rafId = null;
        if (done) done();
      }
    };

    rafId = requestAnimationFrame(tick);
  };

  const triggerTurn = (dir, startFrom = 0.04) => {
    if (isAnimating) return;
    if (dir === 'next' && !hasNext) return;
    if (dir === 'prev' && !hasPrev) return;

    activeDir = dir;
    animateProgress(dir, startFrom, 1, 460, () => {
      applyFrame(dir, 0);
      activeDir = null;
      onCommitFlip(dir);
    });
  };

  // Expose public trigger for Prev/Next buttons, pills, and arrow keys
  desk._triggerBookTurn = (dir) => {
    triggerTurn(dir, Math.max(currentProgress, 0.05));
  };

  // Subtle corner curl peek on hover
  const onCornerEnter = (dir) => {
    if (isDragging || isAnimating) return;
    activeDir = dir;
    animateProgress(dir, currentProgress, 0.095, 180);
  };

  const onCornerLeave = (dir) => {
    if (isDragging || isAnimating || activeDir !== dir) return;
    animateProgress(dir, currentProgress, 0, 180, () => {
      activeDir = null;
    });
  };

  const bindCorner = (el, dir) => {
    if (!el) return;
    const enter = () => onCornerEnter(dir);
    const leave = () => onCornerLeave(dir);
    const down = (e) => {
      if (isAnimating) return;
      e.preventDefault();
      e.stopPropagation();
      isDragging = true;
      dragCommitted = false;
      activeDir = dir;
      startX = e.clientX;
      startY = e.clientY;
      el.setPointerCapture?.(e.pointerId);
    };
    const move = (e) => {
      if (!isDragging || activeDir !== dir) return;
      const rect = flipTarget.getBoundingClientRect();
      const dx = dir === 'next' ? startX - e.clientX : e.clientX - startX;
      const dy = Math.max(0, startY - e.clientY) * 0.35;
      if (Math.abs(dx) > 5 || dy > 5) dragCommitted = true;
      const norm = Math.max(0.06, Math.min(0.95, (dx + dy) / Math.max(rect.width * 1.15, 180)));
      applyFrame(dir, norm);
    };
    const up = (e) => {
      if (!isDragging || activeDir !== dir) return;
      isDragging = false;
      el.releasePointerCapture?.(e.pointerId);
      const dx = Math.abs(e.clientX - startX);
      const dy = Math.abs(e.clientY - startY);
      // Treat click (small movement) or > 20% peel as a full page flip
      if ((dx < 8 && dy < 8) || currentProgress >= 0.2) {
        triggerTurn(dir, Math.max(currentProgress, 0.06));
      } else {
        animateProgress(dir, currentProgress, 0, 220, () => {
          activeDir = null;
        });
      }
    };

    el.addEventListener('mouseenter', enter);
    el.addEventListener('mouseleave', leave);
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  };

  bindCorner(nextTrigger, 'next');
  bindCorner(prevTrigger, 'prev');

  // Touch / pen horizontal swipe anywhere across the book desk (without blocking vertical scroll or code scroll!)
  let touchStartX = 0;
  let touchStartY = 0;
  let touchDir = null;
  let touchTracking = false;

  const onTouchStart = (e) => {
    if (isAnimating || isDragging || e.touches.length !== 1) return;
    // Do not hijack swipe inside horizontally scrollable code windows or inputs
    if (e.target.closest('.mac-code-pre, input, button, a')) return;
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
    touchDir = null;
    touchTracking = true;
  };

  const onTouchMove = (e) => {
    if (!touchTracking || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - touchStartX;
    const dy = e.touches[0].clientY - touchStartY;

    if (!touchDir) {
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 10) {
        // User is scrolling vertically; yield immediately
        touchTracking = false;
        return;
      }
      if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        touchDir = dx < 0 ? 'next' : 'prev';
        if ((touchDir === 'next' && !hasNext) || (touchDir === 'prev' && !hasPrev)) {
          touchTracking = false;
          touchDir = null;
          return;
        }
        activeDir = touchDir;
      }
    }

    if (touchDir) {
      const rect = flipTarget.getBoundingClientRect();
      const dist = touchDir === 'next' ? Math.max(0, -dx) : Math.max(0, dx);
      const p = Math.max(0.04, Math.min(0.92, dist / Math.max(rect.width * 0.85, 160)));
      applyFrame(touchDir, p);
    }
  };

  const onTouchEnd = () => {
    if (!touchTracking || !touchDir) {
      touchTracking = false;
      touchDir = null;
      return;
    }
    const dir = touchDir;
    touchTracking = false;
    touchDir = null;
    if (currentProgress >= 0.16) {
      triggerTurn(dir, currentProgress);
    } else {
      animateProgress(dir, currentProgress, 0, 200, () => {
        activeDir = null;
      });
    }
  };

  desk.addEventListener('touchstart', onTouchStart, { passive: true });
  desk.addEventListener('touchmove', onTouchMove, { passive: true });
  desk.addEventListener('touchend', onTouchEnd, { passive: true });

  activeCleanup = () => {
    stopAnim();
    desk.removeEventListener('touchstart', onTouchStart);
    desk.removeEventListener('touchmove', onTouchMove);
    desk.removeEventListener('touchend', onTouchEnd);
    delete desk._triggerBookTurn;
  };
}
