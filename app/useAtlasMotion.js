import { useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";

const ease = (t) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};

// Exact critical damping step. Retargeting keeps the current velocity.
function advance(axis, dt, rate) {
  const delta = axis.value - axis.target;
  const decay = Math.exp(-rate * dt);
  const c = axis.speed + rate * delta;
  axis.value = axis.target + (delta + c * dt) * decay;
  axis.speed = (axis.speed - rate * c * dt) * decay;
}

export default function useAtlasMotion(
  box,
  { active, focus, zoom, manual, reduced, places, a, b, setZoom },
) {
  const camera = useRef(null);
  const pan = useRef({ x: 0, y: 0 }),
    api = useRef();
  useEffect(() => {
    const hero = box.current.closest("main"),
      touches = new Map();
    let last,
      velocity = [0, 0],
      coast;
    function position() {
      const [a, b] = [...touches.values()];
      return b
        ? [
            (a[0] + b[0]) / 2,
            (a[1] + b[1]) / 2,
            Math.hypot(a[0] - b[0], a[1] - b[1]),
          ]
        : a;
    }
    const ignore = (e) => e.target.closest("button,aside,footer,dialog");
    function down(e) {
      if (
        ignore(e) ||
        e.button !== 0 ||
        (api.current.zoom === 1 && e.pointerType === "mouse")
      )
        return;
      coast?.kill();
      touches.set(e.pointerId, [e.clientX, e.clientY]);
      last = position();
      velocity = [0, 0];
      hero.setPointerCapture(e.pointerId);
    }
    function move(e) {
      if (!touches.has(e.pointerId)) return;
      touches.set(e.pointerId, [e.clientX, e.clientY]);
      const [x, y, d] = position();
      if (d && last[2]) api.current.zoomAt(d / last[2], x, y);
      velocity = [x - last[0], y - last[1]];
      if (api.current.zoom > 1) api.current.move(...velocity);
      last = [x, y, d];
    }
    function up(e) {
      if (!touches.delete(e.pointerId)) return;
      if (touches.size) {
        last = position();
        return;
      }
      if (reduced || api.current.zoom <= 1 || e.type === "pointercancel")
        return;
      const v = { x: velocity[0], y: velocity[1] };
      coast = gsap.to(v, {
        x: 0,
        y: 0,
        duration: 0.18,
        ease: "power2.out",
        onUpdate: () =>
          api.current.move(
            v.x * gsap.ticker.deltaRatio(),
            v.y * gsap.ticker.deltaRatio(),
          ),
      });
    }
    function wheel(e) {
      if (ignore(e) || api.current.zoom <= 1 || e.ctrlKey) return;
      e.preventDefault();
      api.current.zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY);
    }
    function key(e) {
      const delta = {
        ArrowLeft: [40, 0],
        ArrowRight: [-40, 0],
        ArrowUp: [0, 40],
        ArrowDown: [0, -40],
      }[e.key];
      if (delta && api.current.zoom > 1 && !ignore(e)) {
        e.preventDefault();
        api.current.move(...delta);
      }
    }
    const events = {
      pointerdown: down,
      pointermove: move,
      pointerup: up,
      pointercancel: up,
      wheel,
      keydown: key,
    };
    for (const [name, fn] of Object.entries(events))
      hero.addEventListener(name, fn, { passive: false });
    return () => {
      coast?.kill();
      for (const [name, fn] of Object.entries(events))
        hero.removeEventListener(name, fn);
    };
  }, [active, focus, reduced]);

  useLayoutEffect(() => {
    const map = box.current;
    const hero = map.closest("main");
    const land = map.querySelector(".land");
    const title = hero.querySelector(".intro");
    const pins = Array.from(map.querySelectorAll(".pin,.geo"), (el) => ({
      el,
      x: parseFloat(el.style.left) / 100 - 0.5,
      y: parseFloat(el.style.top) / 100 - 0.5,
    }));
    const card = hero.querySelector("aside");
    const axes = (camera.current ??= [0, 0, 1, 0].map((value) => ({
      value,
      speed: 0,
    })));
    const target = [
      ((50 - a) * zoom) / 100,
      ((50 - b) * zoom) / 100,
      zoom,
      focus ? 1 : 0,
    ];
    axes.forEach((v, i) => (v.target = target[i]));
    let width, height, dx, dy, mobile;
    const offset = pan.current;
    if (!active || zoom === 1 || focus !== offset.focus) {
      offset.x = offset.y = 0;
      offset.focus = focus;
    }
    function limit() {
      const clamp = (v, n) => Math.max(-n, Math.min(v, n));
      offset.x = clamp(offset.x, width * (zoom - 1) * 0.52);
      offset.y = clamp(offset.y, height * (zoom - 1) * 0.52);
    }
    api.current = {
      zoom,
      move(x, y) {
        offset.x += x;
        offset.y += y;
        limit();
        paint();
      },
      zoomAt(factor, x, y) {
        const next = Math.min(3, Math.max(1, zoom * factor));
        if (next === zoom) return;
        const rect = map.getBoundingClientRect();
        offset.x +=
          (x - rect.left - width / 2 - (focus ? dx : 0) - offset.x) *
          (1 - next / zoom);
        offset.y +=
          (y - rect.top - height / 2 - (focus ? dy : 0) - offset.y) *
          (1 - next / zoom);
        setZoom(next);
      },
    };
    function paint() {
      const [x, y, z, progress] = axes.map((v) => v.value);
      const tx = x * width + progress * dx + offset.x,
        ty = y * height + progress * dy + offset.y;
      land.style.transform = `translate3d(${tx}px,${ty}px,0) scale(${z})`;
      const fade = ease(progress / 0.93);
      title.style.opacity = 1 - fade;
      title.style.translate = `0 ${-8 * fade}px`;
      for (const pin of pins) {
        const { el } = pin;
        const alpha = el.classList.contains("geo")
          ? ease((progress - 0.65) / 0.3)
          : el.classList.contains("chosen")
            ? 1
            : 1 - ease(progress / 0.72);
        el.style.opacity = alpha;
        el.style.pointerEvents = alpha < 0.1 ? "none" : "";
        if (!alpha) continue;
        el.style.transform = `translate3d(${tx + pin.x * width * (z - 1)}px,${ty + pin.y * height * (z - 1)}px,0) translate(-50%,-50%)`;
      }
      if (card) {
        const reveal = ease((progress - 0.74) / 0.256);
        card.style.opacity = reveal;
        card.style.transform = `translateY(${10 * (1 - reveal)}px)`;
      }
    }
    function measure() {
      const rect = map.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      mobile = matchMedia("(max-width:850px)").matches;
      dx = innerWidth * (mobile ? -0.01 : -0.18);
      dy = mobile ? -innerHeight * 0.12 : 0;
      limit();
      paint();
    }
    function finish() {
      gsap.ticker.remove(tick);
      for (const axis of axes) {
        axis.value = axis.target;
        axis.speed = 0;
      }
      paint();
      delete hero.dataset.moving;
    }
    // Desktop travels much farther in pixels. Ramp the spring clock up
    // gradually and recover the time during the slow tail of the motion.
    // Keep the normal clock when retargeting a moving camera.
    const fromRest = axes.every((axis) => axis.speed === 0);
    const duration = manual ? 0.27 : 0.7;
    let elapsed = 0;
    let previous = performance.now();
    function tick() {
      const now = performance.now();
      const dt = Math.min(0.05, (now - previous) / 1000);
      previous = now;
      const progress = Math.min(1, (elapsed + dt / 2) / duration);
      const clock = mobile || !fromRest ? 1 : 0.42 + 1.16 * progress;
      elapsed += dt;
      axes.forEach((axis, i) =>
        advance(axis, dt * clock, manual && i !== 3 ? 32 : 14),
      );
      if (
        axes.every(
          (axis) =>
            Math.abs(axis.value - axis.target) < 0.0008 &&
            Math.abs(axis.speed) < 0.025,
        )
      )
        finish();
      else paint();
    }
    measure();
    const observer = new ResizeObserver(measure);
    if (active) observer.observe(hero);
    if (
      !active ||
      reduced ||
      axes.every((v) => v.value === v.target && !v.speed)
    )
      finish();
    else {
      hero.dataset.moving = "true";
      gsap.ticker.add(tick);
    }
    return () => {
      observer.disconnect();
      gsap.ticker.remove(tick);
    };
  }, [active, focus, zoom, manual, reduced, places, a, b, setZoom, box]);
}
