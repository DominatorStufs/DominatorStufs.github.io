import * as THREE from 'three';

// A record-inspired 3D object: a nod to the creator's music projects.
const canvas = document.getElementById('scene-3d');
const fallback = document.getElementById('scene');
if (canvas && fallback) {
  try {
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, .1, 100);
    camera.position.set(0, 0, 7.5);
    const object = new THREE.Group(); scene.add(object);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, .18, 96), new THREE.MeshStandardMaterial({ color: 0x171719, metalness: .7, roughness: .28 }));
    disc.rotation.x = Math.PI / 2; object.add(disc);
    // Concentric grooves provide a tangible, vinyl-like surface.
    for (let i = 0; i < 19; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.6 + i * .05, .006, 4, 96), new THREE.MeshStandardMaterial({ color: i % 3 ? 0x732027 : 0xf53238, metalness: .5, roughness: .35 }));
      ring.position.z = .1; object.add(ring);
    }
    const label = new THREE.Mesh(new THREE.CircleGeometry(.5, 64), new THREE.MeshStandardMaterial({ color: 0xe5252b, roughness: .45, metalness: .2 })); label.position.z = .105; object.add(label);
    const core = new THREE.Mesh(new THREE.TorusGeometry(.16, .025, 8, 48), new THREE.MeshStandardMaterial({ color: 0xffc7c4, metalness: .8, roughness: .2 })); core.position.z = .12; object.add(core);
    const outer = new THREE.Mesh(new THREE.TorusGeometry(1.9, .009, 6, 120), new THREE.MeshBasicMaterial({ color: 0xb1252b, transparent: true, opacity: .65 })); outer.rotation.x = .9; outer.rotation.y = .35; object.add(outer);
    scene.add(new THREE.AmbientLight(0xffffff, 1.15));
    const red = new THREE.PointLight(0xff292f, 45, 15); red.position.set(3, 2, 4); scene.add(red);
    const white = new THREE.PointLight(0xffffff, 25, 15); white.position.set(-3, 3, 4); scene.add(white);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let tx = 0, ty = 0, frame = 0, last = 0;
    const resize = () => { const rect = canvas.getBoundingClientRect(); if (!rect.width || !rect.height) return; renderer.setSize(rect.width, rect.height, false); camera.aspect = rect.width / rect.height; camera.updateProjectionMatrix(); if (reduced.matches) render(0); };
    function render(time) {
      const delta = Math.min((time - (last || time)) / 1000, .05); last = time;
      if (!reduced.matches) { object.rotation.z += delta * .18; object.rotation.x += (ty - object.rotation.x) * .04; object.rotation.y += (tx - object.rotation.y) * .04; outer.rotation.z += delta * .15; }
      renderer.render(scene, camera);
      if (!reduced.matches && !document.hidden) frame = requestAnimationFrame(render);
    }
    window.addEventListener('pointermove', event => { tx = (event.clientX / innerWidth - .5) * .45; ty = (event.clientY / innerHeight - .5) * .3; }, { passive: true });
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && !reduced.matches) { cancelAnimationFrame(frame); last = 0; frame = requestAnimationFrame(render); } });
    reduced.addEventListener('change', () => { cancelAnimationFrame(frame); last = 0; if (reduced.matches) render(0); else frame = requestAnimationFrame(render); });
    canvas.addEventListener('webglcontextlost', () => { canvas.style.display = 'none'; fallback.dataset.hidden = 'false'; fallback.style.opacity = '1'; });
    resize(); render(0); fallback.dataset.hidden = 'true'; fallback.style.opacity = '0'; canvas.style.opacity = '1';
  } catch (_) { canvas.style.display = 'none'; }
}
