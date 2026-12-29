import {
  CanvasTexture, CylinderGeometry, DirectionalLight, DoubleSide, Group, LatheGeometry, LinearSRGBColorSpace, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  MeshStandardMaterial, NeutralToneMapping, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, Vector2, Vector3,
  WebGLRenderer, type Material, type Object3D,
} from "three"
import type { Wine } from "@/lib/wine"
import * as paper from "./label"
import { CAPSULE, FOIL, glassOf, HALF, HALF_BACK, lookOf, PAPER, PROFILE, shapeOf, slice, smooth, WINE, type Look, type Shape } from "./shapes"

type StageWine = Pick<Wine, "name" | "vintage" | "appellation" | "region" | "color">
export type StageOptions = { canvas: HTMLCanvasElement; wine: StageWine; back: { title: string; facts: [string, string][] }; calm: boolean }
export type StageView = {
  /** Taille de la scène, hauteur de la bouteille et de son pied au-dessus du bas, en pixels. */
  resize(width: number, height: number, bottle: number, foot: number): void
  turn(by: number): void
  /** Laisse filer après le geste, en radians par seconde. */
  fling(speed: number): void
  dispose(): void
}

const FAR = 140 // recul de l'appareil photo, en cm
const EYE = 24 // sa hauteur
const KEY = 2.3
const FILL = 1.1

// ————— Décor : rideau, faisceaux, scène laquée et rampe d'ampoules, dans un seul dessin —————

const DECOR = /* glsl */ `
uniform vec2 uSize; uniform float uFoot, uScale, uTime, uVeil; uniform vec3 uSpots; uniform float uBulbs;
varying vec2 vUv;
const vec3 WARM = vec3(1., .80, .52);
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
// Faisceau d'un projecteur posé en a, visant b.
float beam(vec2 p, vec2 a, vec2 b, float wide){
  vec2 d = b - a; float l = length(d); d /= l; vec2 q = p - a;
  float along = dot(q, d), off = abs(q.x*d.y - q.y*d.x);
  float w = .35 + wide * along / l;
  return pow(smoothstep(w, 0., off), 1.5) * smoothstep(-.5, 1.5, along) * (.22 + 1.5*exp(-along*.11)) * smoothstep(l*1.12, l*.8, along);
}
void main(){
  vec2 p = (vUv * uSize - vec2(uSize.x * .5, uFoot)) / uScale;
  float top = (uSize.y - uFoot) / uScale + 1.5;
  float power = dot(uSpots, vec3(.27, .46, .27));
  float edge = -5.6 + .010 * p.x * p.x;      // bord arrondi de la scène
  float wall = 3.4;                          // là où le rideau touche le sol
  vec3 col = vec3(0.);

  // Rideau de velours
  float sway = sin(uTime * .35 + p.x * .2) * .10;
  float x = p.x + sway * smoothstep(wall, top, p.y) + .5 * sin(p.y * .05 + p.x * .5);
  float fold = .5 + .5 * sin(x * 1.9 + 1.4 * sin(x * .43));
  float fine = .5 + .5 * sin(x * 5.1 + 2. * sin(x * .9));
  float shade = pow(fold, 1.7) * .86 + fine * .10 + .04;
  float halo = exp(-dot(p - vec2(0., 15.), p - vec2(0., 15.)) / 330.);
  float low = exp(-pow(p.y - wall, 2.) / 60.) * exp(-p.x * p.x / 150.);
  vec3 velvet = mix(vec3(.10, .002, .007), vec3(.44, .016, .026), shade * shade) * shade;
  vec3 curtain = velvet * (.035 + power * (.72 * halo + .42 * low));
  curtain *= mix(.55, 1., smoothstep(wall, wall + 2.5, p.y));

  // Plancher laqué
  float depth = (wall - p.y) / (wall - edge);
  float pool = exp(-(p.x*p.x/95. + (p.y+.3)*(p.y+.3)/5.2));
  float plank = .93 + .07 * noise(vec2(p.x * .9 / (.5 + depth), 3.));
  vec3 boards = vec3(.034, .016, .009) * plank * (.35 + 2.2 * power * exp(-p.x*p.x/260.));
  boards += vec3(1., .72, .42) * pool * power * .26 * plank;
  boards += velvet * power * .10 * exp(-(wall - p.y) * .55);
  boards *= 1. - .82 * exp(-(p.x*p.x/15. + (p.y-.15)*(p.y-.15)/.62));   // ombre du pied
  float onfloor = smoothstep(wall + .25, wall - .5, p.y);

  // Tranche de la scène, puis le noir de la salle
  float lip = smoothstep(edge + .06, edge - .06, p.y);
  vec3 front = vec3(.020, .012, .010) * exp((p.y - edge) * .8);

  col = mix(curtain, boards, onfloor);
  col = mix(col, front, lip);

  if (uVeil < .5) {
    float haze = .72 + .5 * noise(p * .22 + vec2(uTime * .10, -uTime * .06)) * noise(p * .5 - vec2(uTime * .07, 0.));
    float cones = uSpots.x * beam(p, vec2(-11.5, top), vec2(1.5, -.5), 5.6) + uSpots.y * 1.15 * beam(p, vec2(0., top), vec2(0., -.5), 6.4) + uSpots.z * beam(p, vec2(11.5, top), vec2(-1.5, -.5), 5.6);
    col += vec3(1., .58, .25) * cones * haze * .085;
    for (int i = -1; i < 2; i++) {
      float on = i < 0 ? uSpots.x : i > 0 ? uSpots.z : uSpots.y;
      vec2 q = p - vec2(float(i) * 11.5, top - 1.2);
      col += WARM * on * .55 * exp(-dot(q, q) * .55);
    }
    // Poussière dans la lumière
    for (int k = 0; k < 3; k++) {
      float s = 1.6 + float(k) * .9;
      vec2 g = p / s + vec2(uTime * .035 * (float(k) - 1.), -uTime * .05);
      vec2 c = floor(g); vec2 o = .2 + .6 * vec2(hash(c + float(k) * 17.), hash(c + 5.3 + float(k)));
      float d = length(fract(g) - o) * s;
      float lit = step(.62, hash(c + 9.1)) * (.5 + .5 * sin(uTime * (.6 + hash(c)) + hash(c) * 40.));
      col += WARM * lit * min(cones, 1.) * smoothstep(.10, .0, d) * .55;
    }
  }

  // Petites ampoules le long de la scène
  float gap = 2.35; float near = floor(p.x / gap + .5);
  for (int j = -2; j < 3; j++) {
    float n = near + float(j); float bx = n * gap;
    float wave = clamp(uBulbs * 14. - abs(n) * .8, 0., 1.) * (.90 + .10 * sin(uTime * 1.7 + n * 2.1));
    vec2 q = p - vec2(bx, -5.55 + .010 * bx * bx);
    float r2 = dot(q, q);
    col += wave * (vec3(1., .93, .78) * smoothstep(.36, .22, sqrt(r2)) + WARM * (.36 * exp(-r2 * 2.6) + .028 * exp(-r2 * .42)));
  }

  // La salle avale les bords
  col *= smoothstep(-uFoot / uScale, -uFoot / uScale + 2.4, p.y);
  float alpha = uVeil < .5 ? 1. : smoothstep(.35, -.1, p.y) * mix(.70, 1., smoothstep(.0, -5.4, p.y));
  col = pow(max(col, 0.), vec3(1. / 2.2));
  col += (hash(gl_FragCoord.xy) - .5) / 200.;
  gl_FragColor = vec4(col, alpha);
}`

const quad = (uniforms: ShaderMaterial["uniforms"], veil: number) => {
  const mesh = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      uniforms: { ...uniforms, uVeil: { value: veil } }, depthTest: false, depthWrite: false, transparent: veil > 0, toneMapped: false,
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: DECOR,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}

// ————— Lumières de studio, vues seulement en reflet —————

function studio(renderer: WebGLRenderer, dark: boolean) {
  const soft = document.createElement("canvas")
  soft.width = soft.height = 128
  const c = soft.getContext("2d")!
  const img = c.createImageData(128, 128)
  const ease = (t: number, e: number) => { const s = Math.min(1, Math.min(t, 1 - t) / e); return s * s * (3 - 2 * s) }
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    img.data.fill(255 * ease(x / 127, 0.5) * ease(y / 127, 0.22), (y * 128 + x) * 4, (y * 128 + x) * 4 + 3)
    img.data[(y * 128 + x) * 4 + 3] = 255
  }
  c.putImageData(img, 0, 0)
  const map = new CanvasTexture(soft)
  const scene = new Scene()
  const add = (o: Mesh, at: [number, number, number], power: number, tint: [number, number, number]) => {
    const m = o.material as MeshBasicMaterial
    m.color.setRGB(tint[0] * power, tint[1] * power, tint[2] * power)
    o.position.set(...at)
    o.lookAt(0, 16, 0)
    scene.add(o)
  }
  const box = (w: number, h: number) => new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map, side: DoubleSide, toneMapped: false }))
  add(box(dark ? 62 : 48, 62), [-46, 20, 42], dark ? 5.5 : 4.2, [1, 0.95, 0.88])
  add(box(11, 62), [60, 18, 14], 4.6, [1, 0.9, 0.78])
  add(box(16, 64), [-34, 17, -40], 1.3, [1, 0.35, 0.3])
  add(box(16, 64), [34, 17, -40], 1.3, [1, 0.35, 0.3])
  add(box(60, 34), [0, 70, 26], 3.2, [1, 0.86, 0.66])
  // La rampe d'ampoules se reflète en petits points dans le verre.
  for (let i = -7; i <= 7; i++) add(new Mesh(new SphereGeometry(0.75, 12, 8), new MeshBasicMaterial({ toneMapped: false })), [i * 7.5, 15.2 + i * i * 0.12, 52 - i * i * 0.55], 26, [1, 0.8, 0.5])
  const pmrem = new PMREMGenerator(renderer)
  const target = pmrem.fromScene(scene, 0, 1, 400, { size: 512, position: new Vector3(0, 16, 0) })
  pmrem.dispose()
  map.dispose()
  scene.traverse(free)
  return target
}

function free(o: Object3D) {
  if (!(o instanceof Mesh)) return
  o.geometry.dispose()
  for (const m of [o.material].flat() as (Material & { map?: CanvasTexture | null; metalnessMap?: CanvasTexture | null; bumpMap?: CanvasTexture | null })[]) {
    for (const t of [m.map, m.metalnessMap, m.bumpMap]) t?.dispose()
    m.dispose()
  }
}

// ————— La bouteille —————

const lathe = (points: [number, number][], material: Material) => new Mesh(new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), 128), material)

/** Verre et vin : la lumière de la salle les traverse et se teinte avec l'épaisseur. */
function glass(shape: Shape, color: Look, view: { value: Vector2 }) {
  const m = new MeshPhysicalMaterial({ color: 0x030202, roughness: 0.035, ior: 1.52, metalness: 0 })
  if (color === "rouge") return m
  const [lo, hi] = PAPER[shape]
  const back = backPaper(shape)
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      uView: view,
      uWine: { value: new Vector3(...WINE[color]) },
      uGlass: { value: new Vector3(...glassOf(shape, color)) },
      uPaper: { value: [lo, hi, back.lo, back.hi] },
      uLevel: { value: FOIL[shape] - (shape === "champagne" ? -1 : 1.5) },
    })
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vAt;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = position;")
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vAt; uniform vec2 uView; uniform vec3 uWine, uGlass; uniform float uPaper[4]; uniform float uLevel;")
      .replace(
        "#include <emissivemap_fragment>",
        /* glsl */ `
        float r = max(length(vAt.xz), .001);
        float nv = clamp(dot(vAt.xz / r, uView), 0., 1.);
        float inside = sqrt(1. - (1. - nv*nv) / 1.8);
        float wet = smoothstep(uLevel + .06, uLevel - .06, vAt.y);
        vec3 fade = uWine * 2. * r * inside * wet + uGlass * (.36 + 1.3 * pow(1. - nv, 2.5));
        // De l'autre côté, l'étiquette arrête la lumière.
        vec2 away = (vAt.xz - 2. * dot(vAt.xz, uView) * uView) / r;
        float facing = smoothstep(cos(${(HALF + 0.03).toFixed(3)}), cos(${(HALF - 0.03).toFixed(3)}), away.y) * smoothstep(-.2, .2, vAt.y - uPaper[0]) * smoothstep(-.2, .2, uPaper[1] - vAt.y);
        float behind = smoothstep(cos(${(HALF_BACK + 0.03).toFixed(3)}), cos(${(HALF_BACK - 0.03).toFixed(3)}), -away.y) * smoothstep(-.2, .2, vAt.y - uPaper[2]) * smoothstep(-.2, .2, uPaper[3] - vAt.y);
        float panel = mix(.80, .36, max(facing, behind));
        panel *= smoothstep(.06, .72, nv) * (.55 + .45 * nv);
        panel *= mix(.16, 1., smoothstep(.0, 5.5, vAt.y + 1.6 * nv)) * (1. + .5 * exp(-pow((vAt.y - .7) / .35, 2.))) * mix(1.25, .8, smoothstep(5., 22., vAt.y));
        panel *= mix(.8, 1., wet);
        vec3 through = exp(-fade);
        totalEmissiveRadiance = panel * vec3(1., .95, .86) * mix(through, vec3(dot(through, vec3(.3, .6, .1))), .14);`,
      )
  }
  m.emissive.setScalar(1)
  return m
}

const backPaper = (shape: Shape) => {
  const [lo, hi] = PAPER[shape]
  return { lo: lo + 0.3, hi: hi - 0.3 }
}

function crumple(strength: number) {
  const c = document.createElement("canvas")
  c.width = 512
  c.height = 256
  const x = c.getContext("2d")!
  x.fillStyle = "#808080"
  x.fillRect(0, 0, 512, 256)
  for (let i = 0; i < 1500; i++) {
    const light = Math.random() > 0.5 ? 255 : 0
    const [w, h, px, py] = [4 + Math.random() * 20, 8 + Math.random() * 46, Math.random() * 512, Math.random() * 256]
    x.fillStyle = `rgb(${light} ${light} ${light} / ${0.05 * strength})`
    for (const at of [px, px - 512]) {
      x.beginPath()
      x.ellipse(at, py, w, h, Math.random(), 0, 7)
      x.fill()
    }
  }
  return new CanvasTexture(c)
}

function bottle({ wine, back }: StageOptions, view: { value: Vector2 }, sharp: number) {
  const shape = shapeOf(wine)
  const look = lookOf(wine)
  const body = smooth(PROFILE[shape])
  const top = body[body.length - 1][1]
  const neck = body[body.length - 1][0]
  const wide = Math.max(...body.map(([r]) => r))
  const g = new Group()
  g.add(lathe([[0.001, 0], ...body, [0.001, top]], glass(shape, look, view)))

  const { color, metal, rough } = CAPSULE[look]
  const bubbly = shape === "champagne"
  const foil = new MeshStandardMaterial({ metalness: metal, roughness: rough, bumpMap: crumple(bubbly ? 1.6 : 0.5), bumpScale: bubbly ? 2.2 : 0.5 })
  foil.color.setRGB(...color)
  const cap = slice(body, FOIL[shape], top - 2.4, 0.045)
  if (bubbly)
    cap.push(...smooth([[neck + 0.16, top - 2.2], [neck + 0.32, top - 1.7], [neck + 0.3, top - 0.9], [neck + 0.1, top - 0.3], [neck + 0.16, top + 0.5], [neck + 0.3, top + 1.4], [neck + 0.12, top + 2.1], [neck - 0.5, top + 2.42]], 6), [0.001, top + 2.5])
  else
    cap.push(...smooth([[neck + 0.06, top - 2.1], [neck + 0.2, top - 1.95], [neck + 0.22, top - 0.9], [neck + 0.1, top - 0.75], [neck + 0.1, top - 0.15], [neck + 0.04, top + 0.04], [neck - 0.12, top + 0.12]], 5), [neck * 0.5, top + 0.13], [neck * 0.46, top + 0.09], [0.001, top + 0.09])
  g.add(lathe(cap, foil))
  if (wine.color === "blanc") {
    const gold = new MeshStandardMaterial({ metalness: 1, roughness: 0.25 })
    gold.color.setRGB(0.8, 0.52, 0.16)
    for (const z of [0.35, 0.62, 0.89]) g.add(lathe(slice(body, FOIL[shape] + z, FOIL[shape] + z + 0.12, 0.055), gold))
  }

  const stick = (half: number, lo: number, hi: number, turned: number, draw: (w: number, h: number, pass: "encre" | "dorure") => HTMLCanvasElement) => {
    const radius = wide + 0.035
    const [w, h] = [2 * half * radius, hi - lo]
    const map = new CanvasTexture(draw(w, h, "encre"))
    map.colorSpace = SRGBColorSpace
    const shine = new CanvasTexture(draw(w, h, "dorure"))
    shine.colorSpace = LinearSRGBColorSpace
    map.anisotropy = shine.anisotropy = sharp
    const mesh = new Mesh(
      new CylinderGeometry(radius, radius, h, 64, 1, true, turned - half, 2 * half),
      new MeshStandardMaterial({ map, metalnessMap: shine, roughnessMap: shine, metalness: 1, roughness: 1, alphaTest: 0.5 }),
    )
    mesh.position.y = (lo + hi) / 2
    g.add(mesh)
  }
  const [lo, hi] = PAPER[shape]
  const rear = backPaper(shape)
  stick(HALF, lo, hi, 0, (w, h, pass) => paper.front(wine, w, h, pass))
  stick(HALF_BACK, rear.lo, rear.hi, Math.PI, (w, h, pass) => paper.back(back.title, back.facts, w, h, pass))
  return g
}

// ————— La scène —————

const rise = (t: number, start: number, length: number) => {
  const x = Math.min(1, Math.max(0, (t - start) / length))
  return x * x * (3 - 2 * x)
}

export async function createStage(o: StageOptions): Promise<StageView> {
  await paper.fonts()
  const renderer = new WebGLRenderer({ canvas: o.canvas, antialias: true, powerPreference: "high-performance" })
  renderer.autoClear = false
  renderer.toneMapping = NeutralToneMapping
  const view = { value: new Vector2(0, 1) }
  const env = studio(renderer, o.wine.color === "rouge")
  const uniforms = {
    uSize: { value: new Vector2(1, 1) }, uFoot: { value: 0 }, uScale: { value: 1 }, uTime: { value: 0 }, uSpots: { value: new Vector3() }, uBulbs: { value: 0 },
  }
  const decor = new Scene().add(quad(uniforms, 0))
  const veil = new Scene().add(quad(uniforms, 1))
  const hero = bottle(o, view, Math.min(8, renderer.capabilities.getMaxAnisotropy()))
  const mirror = hero.clone()
  mirror.scale.y = -1
  const set = (object: Object3D) => {
    const s = new Scene()
    s.environment = env.texture
    const key = new DirectionalLight(0xfff2e0, KEY)
    key.position.set(-20, 60, 70)
    const fill = new DirectionalLight(0xffeedd, FILL)
    fill.position.set(50, 40, 60)
    s.add(object, key, fill)
    return { scene: s, key, fill }
  }
  const real = set(hero)
  const twin = set(mirror)
  const camera = new PerspectiveCamera()
  camera.position.set(0, EYE, FAR)

  let angle = 0
  let speed = 0
  let frame = 0
  let started = 0
  let last = 0
  let touched = false
  let visible = true
  let ready = false

  function draw(now: number) {
    frame = 0
    if (!started) started = last = now
    const t = (now - started) / 1000
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    // Les projecteurs s'allument l'un après l'autre, puis la rampe.
    const on = o.calm ? 1 : 0
    uniforms.uSpots.value.set(on || rise(t, 0.5, 0.35), on || rise(t, 0.15, 0.4), on || rise(t, 0.8, 0.35))
    uniforms.uBulbs.value = on || rise(t, 0.7, 1.1)
    uniforms.uTime.value = o.calm ? 0 : t
    const power = 0.22 + 0.78 * (on || rise(t, 0.15, 0.9))
    for (const s of [real, twin]) {
      s.scene.environmentIntensity = power
      s.key.intensity = KEY * power
      s.fill.intensity = FILL * power
    }
    angle += speed * dt
    speed *= Math.exp(-dt * 1.9)
    if (Math.abs(speed) < 0.01) speed = 0
    // Entrée en scène : un demi-tour qui ralentit jusqu'à l'étiquette.
    const intro = o.calm || touched ? 0 : -1.25 * (1 - rise(t, 0, 1.9)) ** 2
    const a = angle + intro
    hero.rotation.y = mirror.rotation.y = a
    view.value.set(-Math.sin(a), Math.cos(a))
    renderer.clear()
    renderer.render(decor, camera)
    renderer.render(twin.scene, camera)
    renderer.render(veil, camera)
    renderer.clearDepth()
    renderer.render(real.scene, camera)
    if (!o.calm || speed) ask()
  }
  const ask = () => {
    if (!frame && visible && ready && !document.hidden) frame = requestAnimationFrame(draw)
  }
  const seen = new IntersectionObserver(([e]) => ((visible = e.isIntersecting), (last = performance.now()), ask()))
  seen.observe(o.canvas)
  document.addEventListener("visibilitychange", ask)

  return {
    resize(width, height, size, foot) {
      if (!width || !height) return
      // Écrans très denses : 2 points par pixel suffisent, et la batterie dure.
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
      renderer.setSize(width, height, false)
      const scale = size / 35.2
      uniforms.uSize.value.set(width, height)
      uniforms.uFoot.value = foot
      uniforms.uScale.value = scale
      const near = 60
      const k = near / FAR / scale
      const low = -foot * k - (EYE * near) / FAR
      camera.projectionMatrix.makePerspective((-width / 2) * k, (width / 2) * k, low + height * k, low, near, 260)
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      ready = true
      if (frame) cancelAnimationFrame(frame)
      frame = 0
      draw(performance.now())
    },
    turn(by) {
      if (!touched) angle = hero.rotation.y
      touched = true
      speed = 0
      angle += by
      ask()
    },
    fling: (s) => ((speed = Math.max(-9, Math.min(9, s))), (last = performance.now()), ask()),
    dispose() {
      visible = false
      cancelAnimationFrame(frame)
      seen.disconnect()
      document.removeEventListener("visibilitychange", ask)
      for (const s of [decor, veil, real.scene]) s.traverse(free)
      env.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
