import * as THREE from 'three';

const heldMaxDimCache = new WeakMap<THREE.BufferGeometry, number>();
function computeHeldScale(geo: THREE.BufferGeometry, targetSize: number): number {
  let maxDim = heldMaxDimCache.get(geo);
  if (maxDim === undefined) {
    if (!geo.boundingBox) geo.computeBoundingBox();
    const bb = geo.boundingBox;
    if (bb) {
      const sx = bb.max.x - bb.min.x;
      const sy = bb.max.y - bb.min.y;
      const sz = bb.max.z - bb.min.z;
      maxDim = Math.max(0.25, sx, sy, sz);
    } else {
      maxDim = 2.0;
    }
    heldMaxDimCache.set(geo, maxDim);
  }
  return targetSize / maxDim;
}

export interface RealisticWaterUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uTime: THREE.IUniform<number>;
  uSunDir: THREE.IUniform<THREE.Vector3>;
  uSunColor: THREE.IUniform<THREE.Color>;
  uSkyTop: THREE.IUniform<THREE.Color>;
  uSkyHorizon: THREE.IUniform<THREE.Color>;
  uShallowColor: THREE.IUniform<THREE.Color>;
  uDeepColor: THREE.IUniform<THREE.Color>;
  uClarity: THREE.IUniform<number>;
  uNight: THREE.IUniform<number>;
}

/**
 * Adapted from wbWater in world_block_v63:
 * 6-directional animated wave normals, vertex wave displacement,
 * Schlick Fresnel sky reflection, sun specular sparkle, depth tint & underwater view.
 */
export function createRealisticWaterMaterial(): THREE.ShaderMaterial {
  const uniforms: RealisticWaterUniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.45, 0.65, 0.35).normalize() },
    uSunColor: { value: new THREE.Color('#fff5e2') },
    uSkyTop: { value: new THREE.Color('#2270d6') },
    uSkyHorizon: { value: new THREE.Color('#b8dcf7') },
    uShallowColor: { value: new THREE.Color('#1998b8') },
    uDeepColor: { value: new THREE.Color('#0c4f82') },
    uClarity: { value: 0.72 },
    uNight: { value: 0.0 },
  };

  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms,
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying float vWave;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float t = uTime;
        float dy =
          0.075 * sin(wp.x * 0.9 + t * 1.65) +
          0.055 * sin(wp.z * 1.25 - t * 2.05) +
          0.032 * sin((wp.x + wp.z) * 1.95 + t * 2.85);
        wp.y += dy;
        vWorldPos = wp.xyz;
        vWave = dy;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyTop;
      uniform vec3 uSkyHorizon;
      uniform vec3 uShallowColor;
      uniform vec3 uDeepColor;
      uniform float uClarity;
      uniform float uNight;
      varying vec3 vWorldPos;
      varying float vWave;

      void main() {
        vec2 p = vWorldPos.xz;
        float t = uTime;
        float dhx = 0.0;
        float dhz = 0.0;
        float amp = 0.09;
        float freq = 0.85;
        for (int i = 0; i < 6; i++) {
          float ang = float(i) * 2.399;
          vec2 dir = vec2(cos(ang), sin(ang));
          float ph = dot(p, dir) * freq + t * (1.2 + float(i) * 0.34);
          float dv = cos(ph) * amp * freq;
          dhx += dir.x * dv;
          dhz += dir.y * dv;
          amp *= 0.68;
          freq *= 1.56;
        }
        vec3 N = normalize(vec3(-dhx, 1.0, -dhz));
        bool underwater = cameraPosition.y < vWorldPos.y;
        if (underwater) N = -N;
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);

        // Fresnel sky reflection (Schlick)
        float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
        float fresnel = 0.04 + 0.96 * pow(1.0 - ndv, 4.2);

        // Animated caustic shimmer
        float c1 = sin(p.x * 2.4 + t * 1.4) * sin(p.y * 2.1 - t * 1.2);
        float c2 = sin((p.x - p.y) * 3.1 + t * 2.0);
        float caustic = max(0.0, (c1 + c2) * 0.5) * 0.14;

        // Subtle shoreline/crest foam highlights
        float foam = smoothstep(0.09, 0.15, vWave) * 0.25;

        // Water base tint + reflected sky
        vec3 waterBody = mix(uDeepColor, uShallowColor, clamp(0.35 + vWave * 2.2 + caustic * 2.0, 0.0, 1.0));
        waterBody *= mix(1.0, 0.26, uNight);

        vec3 R = reflect(-V, N);
        vec3 skyRefl = mix(uSkyHorizon, uSkyTop, clamp(R.y, 0.0, 1.0));
        vec3 col = mix(waterBody, skyRefl, clamp(fresnel * (underwater ? 0.35 : 0.78), 0.0, 0.9));

        // Sun specular sparkle
        vec3 H = normalize(L + V);
        float spec = pow(max(dot(N, H), 0.0), 140.0) * 1.25 * (1.0 - uNight * 0.85);
        col += uSunColor * spec;
        col += vec3(0.88, 0.96, 1.0) * foam * (1.0 - uNight * 0.65);

        // Caustic glow below surface
        col += vec3(0.28, 0.78, 0.95) * caustic * (underwater ? 0.85 : 0.32);

        float baseAlpha = underwater ? 0.56 : mix(0.88, 0.56, clamp(uClarity, 0.0, 1.0));
        float alpha = clamp(baseAlpha + fresnel * 0.26 + foam * 0.3, 0.42, 0.92);

        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

export interface LegoAvatarRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  heldMesh: THREE.Mesh;
  materials: THREE.MeshStandardMaterial[];
  update: (params: {
    dt: number;
    movingSpeed: number;
    sneaking: boolean;
    swimming: boolean;
    headPitch: number;
    swingPhase: number;
    bobIntensity: number;
    heldColor: string;
    heldGeo?: THREE.BufferGeometry;
  }) => void;
  applySkinDataUrl: (dataUrl: string) => void;
  dispose: () => void;
}

/**
 * 3D animated LEGO-style character avatar for 2nd/3rd person walk mode.
 * Supports walk cycle, sneak crouch, swim horizontal pose, head pitch, held brick, and PNG skin upload.
 */
export function createLegoAvatar(): LegoAvatarRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const skinMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.45, metalness: 0.04 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.58, metalness: 0.04 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.7, metalness: 0.02 });
  const accentMat = new THREE.MeshStandardMaterial({ color: '#d62828', roughness: 0.48, metalness: 0.04 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
  const heldMat = new THREE.MeshStandardMaterial({ color: '#d62828', roughness: 0.4, metalness: 0.05 });

  // Legs (pivot at hip y = 0.75)
  const legL = new THREE.Group();
  legL.position.set(-0.18, 0.75, 0);
  const legLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.32), pantsMat);
  legLMesh.position.y = -0.36;
  legLMesh.castShadow = true;
  legL.add(legLMesh);

  const legR = new THREE.Group();
  legR.position.set(0.18, 0.75, 0);
  const legRMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.32), pantsMat);
  legRMesh.position.y = -0.36;
  legRMesh.castShadow = true;
  legR.add(legRMesh);

  // Torso (LEGO trapezoid vibe)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.78, 0.38), shirtMat);
  torso.position.y = 1.14;
  torso.castShadow = true;

  // Arms (pivot at shoulder y = 1.46)
  const armL = new THREE.Group();
  armL.position.set(-0.5, 1.46, 0);
  const armLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.64, 0.24), shirtMat);
  armLMesh.position.y = -0.28;
  armLMesh.castShadow = true;
  const handL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 10), skinMat);
  handL.position.y = -0.62;
  armL.add(armLMesh, handL);

  const armR = new THREE.Group();
  armR.position.set(0.5, 1.46, 0);
  const armRMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.64, 0.24), shirtMat);
  armRMesh.position.y = -0.28;
  armRMesh.castShadow = true;
  const handR = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 10), skinMat);
  handR.position.y = -0.62;
  const defaultHeldGeo: THREE.BufferGeometry = new THREE.BoxGeometry(0.34, 0.24, 0.34);
  const heldMesh = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>(defaultHeldGeo, heldMat);
  heldMesh.position.set(0, -0.68, -0.22);
  armR.add(armRMesh, handR, heldMesh);

  // Cylindrical LEGO Head with top stud & crisp eyes
  const head = new THREE.Group();
  head.position.set(0, 1.56, 0);
  const headCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.48, 16), skinMat);
  headCyl.position.y = 0.26;
  headCyl.castShadow = true;
  const headStud = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 12), skinMat);
  headStud.position.y = 0.56;
  const capVisor = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.56), accentMat);
  capVisor.position.set(0, 0.48, 0);
  const capBrim = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.22), accentMat);
  capBrim.position.set(0, 0.43, -0.34);

  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.04), eyeMat);
  eyeL.position.set(-0.1, 0.29, -0.27);
  const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.04), eyeMat);
  eyeR.position.set(0.1, 0.29, -0.27);
  const smile = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.04), eyeMat);
  smile.position.set(0, 0.16, -0.27);

  head.add(headCyl, headStud, capVisor, capBrim, eyeL, eyeR, smile);
  body.add(legL, legR, torso, armL, armR, head);

  let walkPhase = 0;
  let skinTex: THREE.Texture | null = null;

  return {
    root,
    body,
    head,
    armL,
    armR,
    legL,
    legR,
    heldMesh,
    materials: [skinMat, shirtMat, pantsMat, accentMat, heldMat],
    update({ dt, movingSpeed, sneaking, swimming, headPitch, swingPhase, bobIntensity, heldColor, heldGeo }) {
      heldMat.color.set(heldColor);
      if (heldGeo && heldMesh.geometry !== heldGeo) {
        heldMesh.geometry = heldGeo;
        heldMesh.scale.setScalar(computeHeldScale(heldGeo, 0.42));
      }

      if (movingSpeed > 0.15) {
        walkPhase += dt * Math.min(14, movingSpeed * 2.2);
      } else {
        walkPhase = THREE.MathUtils.damp(walkPhase, 0, 8, dt);
      }

      const swingAmp = Math.min(0.85, movingSpeed * 0.16) * (0.45 + bobIntensity * 0.55);
      const wave = Math.sin(walkPhase) * swingAmp;

      // Sneak crouch or swim pose
      const targetBodyY = swimming ? 0.55 : sneaking ? -0.18 : 0;
      const targetBodyPitch = swimming ? -Math.PI * 0.42 : sneaking ? 0.22 : 0;
      body.position.y = THREE.MathUtils.damp(body.position.y, targetBodyY, 12, dt);
      body.rotation.x = THREE.MathUtils.damp(body.rotation.x, targetBodyPitch, 10, dt);

      legL.rotation.x = swimming ? Math.sin(walkPhase * 1.6) * 0.45 : wave;
      legR.rotation.x = swimming ? -Math.sin(walkPhase * 1.6) * 0.45 : -wave;

      const clickSwing = swingPhase > 0 ? Math.sin(swingPhase * Math.PI) * 1.15 : 0;
      armL.rotation.x = swimming ? -1.4 + Math.sin(walkPhase * 1.4) * 0.3 : -wave;
      armR.rotation.x = swimming ? -1.4 - Math.sin(walkPhase * 1.4) * 0.3 : wave - 0.32 - clickSwing;

      head.rotation.x = THREE.MathUtils.clamp(headPitch, -0.8, 0.8) * 0.8;
    },
    applySkinDataUrl(dataUrl: string) {
      const img = new Image();
      img.onload = () => {
        if (skinTex) skinTex.dispose();
        const tex = new THREE.Texture(img);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.needsUpdate = true;
        skinTex = tex;
        shirtMat.map = tex;
        shirtMat.color.set('#ffffff');
        shirtMat.needsUpdate = true;
      };
      img.src = dataUrl;
    },
    dispose() {
      if (skinTex) skinTex.dispose();
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj !== heldMesh) {
          obj.geometry.dispose();
        }
      });
      defaultHeldGeo.dispose();
      [skinMat, shirtMat, pantsMat, accentMat, eyeMat, heldMat].forEach((m) => m.dispose());
    },
  };
}

export interface FirstPersonHandRig {
  group: THREE.Group;
  heldMesh: THREE.Mesh;
  armMesh: THREE.Mesh;
  update: (params: {
    dt: number;
    movingSpeed: number;
    swingPhase: number;
    bobIntensity: number;
    heldColor: string;
    heldGeo?: THREE.BufferGeometry;
  }) => void;
  dispose: () => void;
}

/**
 * First-person arm + miniature held LEGO brick anchored in bottom-right of camera view.
 */
export function createFirstPersonHand(): FirstPersonHandRig {
  const group = new THREE.Group();
  const armMat = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.55, metalness: 0.04 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.45, metalness: 0.04 });
  const heldMat = new THREE.MeshStandardMaterial({ color: '#d62828', roughness: 0.38, metalness: 0.05 });

  const armMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.52), armMat);
  armMesh.position.set(0.06, -0.08, 0.22);
  armMesh.rotation.set(0.25, -0.15, 0);

  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.14, 10), skinMat);
  cuff.rotation.x = Math.PI / 2;
  cuff.position.set(0.02, -0.03, -0.02);

  const defaultFpHeldGeo: THREE.BufferGeometry = new THREE.BoxGeometry(0.24, 0.18, 0.24);
  const heldMesh = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>(defaultFpHeldGeo, heldMat);
  heldMesh.position.set(-0.02, 0.05, -0.14);
  heldMesh.rotation.set(0.22, 0.65, 0);

  group.add(armMesh, cuff, heldMesh);
  group.position.set(0.56, -0.44, -0.78);

  let bobT = 0;

  return {
    group,
    heldMesh,
    armMesh,
    update({ dt, movingSpeed, swingPhase, bobIntensity, heldColor, heldGeo }) {
      heldMat.color.set(heldColor);
      if (heldGeo && heldMesh.geometry !== heldGeo) {
        heldMesh.geometry = heldGeo;
        heldMesh.scale.setScalar(computeHeldScale(heldGeo, 0.24));
        heldMesh.position.set(-0.02, -0.02, -0.14);
      }

      bobT += dt * (movingSpeed > 0.2 ? 9.5 : 1.6);
      const bAmp = (movingSpeed > 0.2 ? 0.028 : 0.004) * bobIntensity;
      const swing = swingPhase > 0 ? Math.sin(swingPhase * Math.PI) : 0;

      group.position.set(
        0.56 + Math.cos(bobT * 0.5) * bAmp * 1.4 - swing * 0.12,
        -0.44 + Math.abs(Math.sin(bobT * 0.5)) * bAmp * 1.6 - swing * 0.06,
        -0.78 - swing * 0.14
      );
      group.rotation.set(-swing * 0.72, swing * 0.22, swing * 0.18);
    },
    dispose() {
      armMesh.geometry.dispose();
      cuff.geometry.dispose();
      defaultFpHeldGeo.dispose();
      armMat.dispose();
      skinMat.dispose();
      heldMat.dispose();
    },
  };
}

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  kind: 'dust' | 'splash' | 'bubble';
}

export interface EffectParticleSystem {
  points: THREE.Points;
  spawnBurst: (x: number, y: number, z: number, kind: 'dust' | 'splash' | 'bubble', count: number) => void;
  update: (dt: number) => void;
  dispose: () => void;
}

export function createEffectParticles(maxParticles = 140): EffectParticleSystem {
  const positions = new Float32Array(maxParticles * 3);
  const colors = new Float32Array(maxParticles * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.24,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;

  const pool: Particle[] = [];

  return {
    points,
    spawnBurst(x, y, z, kind, count) {
      for (let i = 0; i < count; i++) {
        if (pool.length >= maxParticles) pool.shift();
        const ang = Math.random() * Math.PI * 2;
        const spd = kind === 'bubble' ? 0.35 + Math.random() * 0.4 : 1.1 + Math.random() * 2.2;
        pool.push({
          x: x + (Math.random() - 0.5) * 0.6,
          y: y + (Math.random() - 0.5) * 0.2,
          z: z + (Math.random() - 0.5) * 0.6,
          vx: Math.cos(ang) * spd,
          vy: kind === 'bubble' ? 1.8 + Math.random() * 1.4 : kind === 'splash' ? 2.8 + Math.random() * 2.5 : 0.8 + Math.random() * 1.5,
          vz: Math.sin(ang) * spd,
          life: 0,
          maxLife: kind === 'bubble' ? 1.1 + Math.random() * 0.9 : 0.42 + Math.random() * 0.32,
          kind,
        });
      }
    },
    update(dt) {
      for (let i = pool.length - 1; i >= 0; i--) {
        const p = pool[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          pool.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        if (p.kind !== 'bubble') {
          p.vy -= 9.5 * dt;
        } else {
          p.vx += Math.sin(p.life * 7) * 0.3 * dt;
        }
      }

      for (let i = 0; i < maxParticles; i++) {
        if (i < pool.length) {
          const p = pool[i];
          positions[i * 3] = p.x;
          positions[i * 3 + 1] = p.y;
          positions[i * 3 + 2] = p.z;
          if (p.kind === 'splash') {
            colors[i * 3] = 0.72;
            colors[i * 3 + 1] = 0.9;
            colors[i * 3 + 2] = 1.0;
          } else if (p.kind === 'bubble') {
            colors[i * 3] = 0.82;
            colors[i * 3 + 1] = 0.96;
            colors[i * 3 + 2] = 1.0;
          } else {
            colors[i * 3] = 0.92;
            colors[i * 3 + 1] = 0.9;
            colors[i * 3 + 2] = 0.82;
          }
        } else {
          positions[i * 3] = 0;
          positions[i * 3 + 1] = -9999;
          positions[i * 3 + 2] = 0;
        }
      }
      (geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (geo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
