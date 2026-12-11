import * as THREE from 'three';

/**
 * Initializes the interactive Three.js 3D Creator Mascot in the center hero stage.
 * Respects `prefers-reduced-motion` and activates the SVG fallback if WebGL fails.
 */
export function initThreeMascot(
  canvas: HTMLCanvasElement,
  fallbackSvg: SVGSVGElement,
  container: HTMLElement
): void {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  try {
    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(0, 0.35, 6.4);

    const ambientLight = new THREE.AmbientLight(0xd9ff7a, 0.45);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
    keyLight.position.set(-2.5, 4.5, 4.5);
    scene.add(keyLight);

    const limeRimLight = new THREE.PointLight(0xc8ff00, 3.2, 14);
    limeRimLight.position.set(0, 1.8, -2.6);
    scene.add(limeRimLight);

    const underGlow = new THREE.PointLight(0x9eff00, 1.6, 10);
    underGlow.position.set(0, -2.5, 1.8);
    scene.add(underGlow);

    const skinMat = new THREE.MeshPhysicalMaterial({
      color: 0x74d615,
      emissive: 0x163300,
      emissiveIntensity: 0.35,
      roughness: 0.28,
      metalness: 0.04,
      clearcoat: 0.65,
      clearcoatRoughness: 0.22,
    });

    const bellyMat = new THREE.MeshPhysicalMaterial({
      color: 0xbef748,
      roughness: 0.35,
      clearcoat: 0.45,
    });

    const eyeWhiteMat = new THREE.MeshPhysicalMaterial({
      color: 0xf7f2ef,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    });

    const eyeRimMat = new THREE.MeshPhysicalMaterial({
      color: 0x8f5b6c,
      roughness: 0.25,
      clearcoat: 0.8,
    });

    const pupilMat = new THREE.MeshPhysicalMaterial({
      color: 0x0b0709,
      roughness: 0.05,
      clearcoat: 1.0,
    });

    const mascotRoot = new THREE.Group();
    mascotRoot.position.y = -0.35;
    scene.add(mascotRoot);

    const torsoGeo = new THREE.SphereGeometry(1.18, 48, 48);
    torsoGeo.scale(0.95, 1.25, 0.86);
    const torso = new THREE.Mesh(torsoGeo, skinMat);
    torso.position.set(0, -1.05, 0);
    mascotRoot.add(torso);

    const bellyGeo = new THREE.SphereGeometry(0.88, 36, 36);
    bellyGeo.scale(0.86, 1.12, 0.45);
    const belly = new THREE.Mesh(bellyGeo, bellyMat);
    belly.position.set(0, -1.05, 0.68);
    mascotRoot.add(belly);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.38, 0.08);
    mascotRoot.add(headGroup);

    const headGeo = new THREE.SphereGeometry(1.15, 48, 48);
    headGeo.scale(1.18, 0.86, 0.94);
    const headMesh = new THREE.Mesh(headGeo, skinMat);
    headGroup.add(headMesh);

    const nostrilGeo = new THREE.SphereGeometry(0.038, 16, 16);
    const nostrilMat = new THREE.MeshStandardMaterial({ color: 0x1e4704, roughness: 0.5 });
    const leftNostril = new THREE.Mesh(nostrilGeo, nostrilMat);
    leftNostril.position.set(-0.14, 0.14, 1.04);
    const rightNostril = new THREE.Mesh(nostrilGeo, nostrilMat);
    rightNostril.position.set(0.14, 0.14, 1.04);
    headGroup.add(leftNostril, rightNostril);

    const smileCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.56, -0.08, 0.92),
      new THREE.Vector3(-0.24, -0.22, 1.04),
      new THREE.Vector3(0.24, -0.22, 1.04),
      new THREE.Vector3(0.56, -0.08, 0.92),
    ]);
    const smileGeo = new THREE.TubeGeometry(smileCurve, 32, 0.024, 12, false);
    const smileMesh = new THREE.Mesh(smileGeo, nostrilMat);
    headGroup.add(smileMesh);

    const glintGeo = new THREE.SphereGeometry(0.065, 16, 16);
    const glintSmallGeo = new THREE.SphereGeometry(0.03, 12, 12);
    const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    function buildStylizedEye(xPos: number): THREE.Group {
      const eyeCluster = new THREE.Group();
      eyeCluster.position.set(xPos, 0.82, 0.22);

      const socketGeo = new THREE.SphereGeometry(0.54, 40, 40);
      socketGeo.scale(1.0, 1.04, 0.92);
      const socket = new THREE.Mesh(socketGeo, skinMat);
      eyeCluster.add(socket);

      const rimGeo = new THREE.TorusGeometry(0.42, 0.06, 20, 48);
      const rim = new THREE.Mesh(rimGeo, eyeRimMat);
      rim.position.set(0, 0.02, 0.28);
      rim.rotation.x = -0.15;
      eyeCluster.add(rim);

      const globeGeo = new THREE.SphereGeometry(0.43, 40, 40);
      const globe = new THREE.Mesh(globeGeo, eyeWhiteMat);
      globe.position.set(0, 0.02, 0.16);
      eyeCluster.add(globe);

      const pupilGeo = new THREE.SphereGeometry(0.23, 32, 32);
      pupilGeo.scale(1, 1, 0.55);
      const pupil = new THREE.Mesh(pupilGeo, pupilMat);
      pupil.position.set(xPos > 0 ? -0.04 : 0.04, 0.03, 0.49);
      eyeCluster.add(pupil);

      const glintMain = new THREE.Mesh(glintGeo, glintMat);
      glintMain.position.set(-0.08, 0.12, 0.61);
      eyeCluster.add(glintMain);

      const glintSmall = new THREE.Mesh(glintSmallGeo, glintMat);
      glintSmall.position.set(0.08, -0.05, 0.6);
      eyeCluster.add(glintSmall);

      return eyeCluster;
    }

    headGroup.add(buildStylizedEye(-0.56), buildStylizedEye(0.56));

    const armsGroup = new THREE.Group();
    armsGroup.position.set(0, -0.82, 0.85);
    mascotRoot.add(armsGroup);

    const armGeo = new THREE.CylinderGeometry(0.22, 0.26, 0.95, 24);
    const leftArm = new THREE.Mesh(armGeo, skinMat);
    leftArm.position.set(-0.62, -0.15, -0.15);
    leftArm.rotation.z = -0.62;
    leftArm.rotation.x = 0.35;

    const rightArm = new THREE.Mesh(armGeo, skinMat);
    rightArm.position.set(0.62, -0.15, -0.15);
    rightArm.rotation.z = 0.62;
    rightArm.rotation.x = 0.35;

    const handGeo = new THREE.SphereGeometry(0.28, 32, 32);
    handGeo.scale(0.75, 1.32, 0.85);
    const leftHand = new THREE.Mesh(handGeo, skinMat);
    leftHand.position.set(-0.14, 0.08, 0.22);
    leftHand.rotation.z = -0.14;

    const rightHand = new THREE.Mesh(handGeo, skinMat);
    rightHand.position.set(0.14, 0.08, 0.22);
    rightHand.rotation.z = 0.14;

    armsGroup.add(leftArm, rightArm, leftHand, rightHand);

    const resizeMascotCanvas = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        renderer.setSize(rect.width, rect.height, false);
        camera.aspect = rect.width / rect.height;
        camera.updateProjectionMatrix();
      }
    };

    resizeMascotCanvas();
    window.addEventListener('resize', resizeMascotCanvas);

    if (prefersReducedMotion) {
      renderer.render(scene, camera);
      return;
    }

    let targetMouseX = 0;
    let targetMouseY = 0;
    window.addEventListener('pointermove', (e) => {
      targetMouseX = (e.clientX / window.innerWidth) * 2 - 1;
      targetMouseY = -(e.clientY / window.innerHeight) * 2 + 1;
    });

    const clock = new THREE.Clock();
    const animateMascot = () => {
      requestAnimationFrame(animateMascot);
      const t = clock.getElapsedTime();

      mascotRoot.position.y = -0.35 + Math.sin(t * 2.1) * 0.06;
      armsGroup.position.y = -0.82 + Math.sin(t * 2.1 + 0.5) * 0.035;

      headGroup.rotation.y += (targetMouseX * 0.26 - headGroup.rotation.y) * 0.07;
      headGroup.rotation.x += (-targetMouseY * 0.16 - headGroup.rotation.x) * 0.07;
      mascotRoot.rotation.y += (targetMouseX * 0.08 - mascotRoot.rotation.y) * 0.05;

      renderer.render(scene, camera);
    };

    animateMascot();
  } catch {
    canvas.classList.add('hidden');
    fallbackSvg.classList.remove('hidden');
  }
}
