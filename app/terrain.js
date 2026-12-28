import * as T from "three";

export async function render(canvas, alive, initialWidth) {
  if (!alive()) return;
  const loader = new T.TextureLoader();
  const [map, height] = await Promise.all(
    ["/italia.webp", "/height.png"].map((url) => loader.loadAsync(url)),
  );
  if (!alive()) return;
  map.colorSpace = T.SRGBColorSpace;
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
  });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1.22, -1.22, 0.1, 10);
  camera.position.z = 4;
  const geo = new T.PlaneGeometry(2, 2.44, 128, 156);
  const material = new T.MeshBasicMaterial({ map, transparent: true });
  const ctx = document.createElement("canvas").getContext("2d");
  ctx.canvas.width = 129;
  ctx.canvas.height = 157;
  ctx.drawImage(height.image, 0, 0, 129, 157);
  const pixels = ctx.getImageData(0, 0, 129, 157).data;
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, pixels[4 * i] / 2400);
  const mesh = new T.Mesh(geo, material);
  scene.add(mesh);
  const width = Math.min(
    1200,
    Math.ceil(
      (canvas.clientWidth || initialWidth) * Math.max(1.6, devicePixelRatio),
    ),
  );
  renderer.setSize(width, Math.round(width * 1.22), false);
  // Render the relief once. The compositor handles the small pointer tilt
  // without uploading another full-size WebGL frame on each move.
  mesh.rotation.set(-0.025, 0.018, 0);
  renderer.render(scene, camera);
  canvas.style.opacity = 1;
  canvas.parentElement.style.backgroundImage = "none";
  const land = canvas.parentElement;
  const reduced = matchMedia(
    "(prefers-reduced-motion: reduce), (pointer:coarse)",
  );
  let frame = 0,
    x = 0,
    y = 0;
  function move(e) {
    if (
      reduced.matches ||
      land.closest('.focused, [data-moving], [data-zoomed="true"], [hidden]')
    )
      return;
    x = (e.clientY / innerHeight - 0.5) * 2;
    y = (e.clientX / innerWidth - 0.5) * 2;
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0;
        canvas.style.transform = `perspective(2200px) rotateX(${x}deg) rotateY(${y}deg)`;
      });
  }
  function rest() {
    cancelAnimationFrame(frame);
    frame = 0;
    canvas.style.transform = "";
  }
  land.addEventListener("pointermove", move);
  land.addEventListener("pointerleave", rest);
  land.addEventListener("pointerdown", rest);
  return () => {
    land.removeEventListener("pointermove", move);
    land.removeEventListener("pointerleave", rest);
    land.removeEventListener("pointerdown", rest);
    rest();
    [map, height, material, geo, renderer].forEach((v) => v.dispose());
  };
}
