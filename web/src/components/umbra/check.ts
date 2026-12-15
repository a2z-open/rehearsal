// @ts-nocheck -- imperative three.js and DOM code, typed at its one entry point in UmbraCheck.tsx
// The encrypted check as a 3D panel, driven by the app's run (the Engine's API, or the mock file).
// Rule: it never shows which stocks are shared. It reads manager names and roles only.

const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js'
const STEP_IDS = ['keygen', 'encrypt', 'send', 'compute', 'decrypt']
// Short steps still get time on screen; the rail always prints the measured seconds.
const MIN_PHASE = { keygen: 1.1, encrypt: 1.7, send: 1.0, compute: 1.8, decrypt: 1.6 }
const DONE = 5, FAILED = 6
const IDLE_PAIRS = [{ a: 'altimeter', b: 'tiger' }, { a: 'altimeter', b: 'coatue' }, { a: 'coatue', b: 'tiger' }]
const MODE_LABEL = { fog: 'Fog', sim: 'Simulator', replay: 'Replay' }
const fmtSec = (s) => (s == null ? '—' : `${s < 10 ? s.toFixed(2) : s.toFixed(1)} s`)
const fmtErr = (e) => (e == null ? '—' : Number(e).toPrecision(2))

function hash(text) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}
function mulberry32(seed) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const VERT = `
attribute vec3 aSlot;
attribute vec4 aRand;
uniform float uTime, uIntro, uKey, uKeyOn, uEnc, uSend, uWork, uCollapse, uSeedA, uSeedB, uSeedMix;
varying vec3 vN; varying vec3 vC; varying float vY; varying float vFog;
const float TAU = 6.2831853;
float gabs(vec4 r) { return sqrt(-2.0 * log(max(r.x, 1e-4))) * abs(cos(TAU * r.y)); }
vec4 R(float seed, float fr) {
  return fract(aRand + seed * vec4(0.7548777, 0.5698403, 0.3611, 0.9173) + fr * vec4(0.6180339, 0.4142136, 0.7320508, 0.2360680));
}
void main() {
  vec2 uv = aSlot.xy / vec2(255.0, 127.0);
  float listed = aSlot.z;
  vec2 p = vec2(aSlot.x - 127.5, 63.5 - aSlot.y);
  float dC = length(p) / 142.4;
  float od = length(p - vec2(-127.5, 63.5)) / 284.9;
  float intro = clamp((uIntro * 1.3 - od) / 0.3, 0.0, 1.0);
  float h = (0.05 + 0.4 * listed) * intro;
  float ring = uKeyOn * exp(-pow((dC - uKey * 1.1) * 12.0, 2.0));
  float e = clamp((uEnc * 1.3 - od) / 0.3, 0.0, 1.0);
  e = e * e * (3.0 - 2.0 * e);
  float fr = floor(uTime * 1.1);
  float ff = smoothstep(0.0, 1.0, fract(uTime * 1.1));
  float base = mix(gabs(R(uSeedA, 0.0)), gabs(R(uSeedB, 0.0)), uSeedMix);
  float churn = mix(gabs(R(uSeedB + 5.0, fr)), gabs(R(uSeedB + 5.0, fr + 1.0)), ff);
  float n = mix(base, churn, uWork);
  h = mix(h, 0.2 + n * (1.9 + 1.6 * uWork), e);
  h += ring * 1.6;
  float sendBand = (uSend > 0.0 && uSend < 1.0) ? exp(-pow((uv.y - (1.25 * uSend - 0.1)) * 9.0, 2.0)) * e : 0.0;
  h += sendBand * 1.8;
  float scan = uWork * exp(-pow((uv.x - (fract(uTime * 0.18) * 1.2 - 0.1)) * 16.0, 2.0));
  h += scan * 2.2;
  float c = clamp(uCollapse * 1.7 - (1.0 - dC) * 0.7, 0.0, 1.0);
  c = c * c * (3.0 - 2.0 * c);
  h = mix(h, 0.04, c);
  vec3 pos = position;
  float dist = -(modelViewMatrix * vec4(p.x, 0.0, p.y, 1.0)).z;
  pos.xz *= mix(1.0, 1.25, smoothstep(110.0, 240.0, dist));
  pos.y *= max(h, 0.02);
  pos.xz += p;
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  vN = normal;
  vY = position.y;
  vec3 idleC = mix(vec3(0.93), vec3(0.82), listed);
  float hn = clamp(n / 3.0, 0.0, 1.0);
  vec3 encC = mix(vec3(0.8), vec3(0.06), hn);
  vec3 col = mix(idleC, encC, e);
  col = mix(col, vec3(0.04), clamp(ring, 0.0, 1.0));
  col = mix(col, vec3(0.04), clamp(scan * 0.7 + sendBand * 0.5, 0.0, 1.0));
  col = mix(col, idleC, c);
  vC = col;
  vFog = smoothstep(170.0, 430.0, -mv.z);
}`
const FRAG = `
uniform vec3 uBg; uniform vec3 uLight;
varying vec3 vN; varying vec3 vC; varying float vY; varying float vFog;
void main() {
  float diff = max(dot(normalize(vN), uLight), 0.0);
  float top = step(0.5, vN.y);
  vec3 c = vC * (0.28 + 0.9 * diff + 0.18 * top);
  c *= mix(0.5, 1.0, max(vY, top));
  gl_FragColor = vec4(mix(c, uBg, vFog), 1.0);
}`

// camera framings, one per phase: [azimuth, elevation, distance, target height]
const SHOTS = {
  [-1]: [-0.5, 0.4, 250, 16], 0: [-0.44, 0.46, 235, 18], 1: [-0.36, 0.4, 225, 20], 2: [-0.2, 0.44, 235, 30],
  3: [0.04, 0.5, 250, 40], 4: [-0.26, 0.34, 150, 8], [DONE]: [-0.34, 0.28, 104, 12], [FAILED]: [-0.5, 0.4, 250, 16],
}

/** Mounts the check inside `root` (the markup UmbraCheck renders). Returns a cleanup function. */
export function mountCheck(root, api) {
  const $ = (k) => root.querySelector(`[data-ux="${k}"]`)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  root.classList.toggle('rm', reduced)
  const name = (id) => api.name(id)
  const role = (id) => api.role(id)
  const spring = (s, target, dt, w = 3, z = 1) => {
    if (reduced) { s.x = target; s.v = 0; return }
    s.v += (w * w * (target - s.x) - 2 * z * w * s.v) * dt
    s.x += s.v * dt
  }

  // ---- the director: which step the stage is showing. It follows the run and holds each step long enough to be seen.
  let vIndex = -1, phaseStart = 0, doneAt = 0, lastKey
  const targetIndex = (run) => {
    if (run.state === 'idle') return -1
    if (run.state === 'done') return DONE
    if (run.state === 'failed') return FAILED
    const i = run.steps.findIndex((s) => s.state !== 'done')
    return i < 0 ? 4 : i
  }
  const runKey = (run) => run.run_id ?? (run.mock ? `mock-${run.state === 'idle' ? 'idle' : 'played'}` : null)
  function direct(run, now) {
    const t = targetIndex(run)
    const key = runKey(run)
    if (key !== lastKey) {
      lastKey = key
      vIndex = t >= DONE || t === -1 ? t : -1
      phaseStart = now
      if (vIndex === DONE) doneAt = now - 10000
      return
    }
    if (t === FAILED || t < vIndex) { vIndex = t; phaseStart = now; return }
    if (vIndex < t) {
      const min = vIndex < 0 || reduced ? 0 : MIN_PHASE[STEP_IDS[vIndex]]
      if ((now - phaseStart) / 1000 >= min) {
        vIndex += 1; phaseStart = now
        if (vIndex === DONE) doneAt = now
      }
    }
  }

  // ---- the panel
  let selected = 0, lastSig = '', mode = 'fog'
  const strip = $('strip')
  strip.innerHTML = ['–', ...Array.from({ length: 11 }, (_, i) => i)].map((v) => `<span>${v}</span>`).join('')

  function verdict(p, rule) {
    const cand = role(p.a) === 'candidate' ? p.a : role(p.b) === 'candidate' ? p.b : null
    if (!cand) return { tone: '', head: 'Both funds are already in the portfolio.' }
    if (p.count >= rule) return { tone: 'review', head: `Review the investment. The line is ${rule}.` }
    return { tone: '', head: `Below the review line of ${rule}.` }
  }
  function stepState(run, i) {
    if (vIndex === FAILED) return run.steps[i]?.state ?? 'waiting'
    if (vIndex === DONE || i < vIndex) return 'done'
    return i === vIndex ? 'running' : 'waiting'
  }

  function render(run, online) {
    const running = vIndex >= 0 && vIndex < DONE
    const showResult = vIndex === DONE && run.pairs.length > 0
    const pair = showResult ? run.pairs[Math.min(selected, run.pairs.length - 1)] : null
    const rule = run.review_at ?? 6

    $('modes').hidden = !online
    for (const b of $('modes').children) {
      b.setAttribute('aria-checked', String(b.dataset.mode === mode))
      b.disabled = running
    }
    const runBtn = $('run')
    // The API answered earlier and has stopped. The app keeps its last real run and plays no sample, so offer none.
    const lost = !online && !run.mock
    runBtn.disabled = running || lost
    runBtn.textContent = running ? 'Checking under encryption' : online ? 'Run encrypted check' : lost ? 'Connection lost' : 'Play the sample run'
    $('replay').hidden = !online

    strip.style.transform = `translateY(${-(pair ? Math.min(pair.count, 10) + 1 : 0)}em)`
    $('count').setAttribute('aria-label', pair ? `${pair.count} of 10` : 'No count yet')
    const rows = run.pairs.length ? run.pairs : IDLE_PAIRS
    const shown = rows[Math.min(selected, rows.length - 1)]
    $('pairname').textContent = `${name(shown.a)} and ${name(shown.b)}`
    const vd = pair ? verdict(pair, rule) : null
    const vEl = $('verdict')
    vEl.className = 'ux-verdict' + (vd?.tone ? ' ' + vd.tone : '')
    vEl.textContent = vd ? vd.head : ''
    $('pairs').innerHTML = rows.map((p, i) => {
      const rev = showResult && p.count >= rule && (role(p.a) === 'candidate' || role(p.b) === 'candidate')
      return `<button class="ux-pair" data-i="${i}" aria-pressed="${i === selected}">`
        + `<span>${name(p.a)} and ${name(p.b)}</span>`
        + `<span class="ux-c${rev ? ' review' : ''}">${showResult ? p.count : '–'}</span></button>`
    }).join('')

    $('rail').innerHTML = run.steps.map((s, i) => {
      const st = stepState(run, i)
      const secs = st === 'done' && s.seconds != null ? fmtSec(s.seconds) : ''
      return `<div class="ux-step ${st}"><div class="ux-bar"><i></i></div><div class="ux-top"><p class="ux-label">${s.label}</p><span class="ux-secs">${secs}</span></div></div>`
    }).join('')

    const m = run.mode
    const modeText = run.mock ? 'Sample run' : MODE_LABEL[m] ?? m
    const items = [
      ['Mode', m ? `<span class="ux-badge">${modeText}</span>` : '—'],
      ['Job ID', run.mock ? 'none for the sample run' : run.job_id ?? (m === 'sim' ? 'none in Simulator mode' : '—')],
    ]
    $('proof').innerHTML = items.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')

    $('chip-time').textContent = showResult ? fmtSec(run.total_seconds) : '—'
    const secs = run.steps.map((s) => s.seconds ?? 0), total = secs.reduce((a, b) => a + b, 0)
    $('chip-split').innerHTML = showResult && total > 0
      ? secs.map((s) => `<i class="${s / total > 0.5 ? 'big' : ''}" style="flex:${Math.max(0.015, s / total)}"></i>`).join('') : ''
    const maxErr = run.pairs.length ? Math.max(...run.pairs.map((p) => p.abs_error)) : null
    const allMatch = run.pairs.length > 0 && run.pairs.every((p) => p.match)
    $('chip-err').textContent = showResult ? fmtErr(maxErr) : '—'
    const note = $('chip-note')
    note.className = 'ux-note' + (showResult && allMatch ? ' ok' : '')
    note.textContent = !showResult ? (running ? 'Waiting for the pension to decrypt' : 'Waiting for a run')
      : allMatch ? `Matches the plaintext answer for all ${run.pairs.length} pairs` : 'Does not match the plaintext answer'
  }

  const onRun = () => api.start(api.getOnline() ? mode : 'sim')
  const onReplay = () => api.start('replay')
  const onMode = (e) => {
    const b = e.target.closest('button[data-mode]')
    if (b && !b.disabled) { mode = b.dataset.mode; lastSig = '' }
  }
  const onPair = (e) => {
    const b = e.target.closest('.ux-pair')
    if (b) { selected = Number(b.dataset.i); lastSig = '' }
  }
  $('run').addEventListener('click', onRun)
  $('replay').addEventListener('click', onReplay)
  $('modes').addEventListener('click', onMode)
  $('pairs').addEventListener('click', onPair)

  // ---- the stage: 32,768 slots, and the column the pension's count builds
  let update = null, renderer = null, stopped = false
  const observers = []
  async function initStage() {
    let THREE
    try {
      THREE = await import(/* @vite-ignore */ THREE_URL)
      if (stopped) return null
      renderer = new THREE.WebGLRenderer({ canvas: $('stage'), antialias: true, powerPreference: 'high-performance' })
    } catch {
      root.classList.add('no-stage') // the panel still works without the 3D
      return null
    }
    const canvas = $('stage'), screen = $('screen')
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0xffffff)
    const camera = new THREE.PerspectiveCamera(30, 1, 1, 2000)

    // one tile per slot, row by row from slot 0 at the front left; 23,719 listed securities
    const COLS = 256, N = 32768, LISTED = 23719
    const geo = new THREE.BoxGeometry(0.8, 1, 0.8)
    geo.translate(0, 0.5, 0)
    const slot = new Float32Array(N * 3), rnd = new Float32Array(N * 4)
    const rand = mulberry32(20261210)
    for (let i = 0; i < N; i++) {
      slot[i * 3] = i % COLS; slot[i * 3 + 1] = Math.floor(i / COLS); slot[i * 3 + 2] = i < LISTED ? 1 : 0
      for (let k = 0; k < 4; k++) rnd[i * 4 + k] = rand()
    }
    geo.setAttribute('aSlot', new THREE.InstancedBufferAttribute(slot, 3))
    geo.setAttribute('aRand', new THREE.InstancedBufferAttribute(rnd, 4))
    const U = {}
    for (const k of ['uTime', 'uIntro', 'uKey', 'uKeyOn', 'uEnc', 'uSend', 'uWork', 'uCollapse', 'uSeedA', 'uSeedB', 'uSeedMix']) U[k] = { value: 0 }
    U.uBg = { value: new THREE.Vector3(1, 1, 1) }
    const lightDir = new THREE.Vector3(-0.55, 0.62, 0.56).normalize()
    U.uLight = { value: lightDir }
    const field = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG }), N)
    field.frustumCulled = false // heights are set in the shader
    scene.add(field)

    const key = new THREE.DirectionalLight(0xffffff, 2.6)
    key.position.copy(lightDir).multiplyScalar(100)
    scene.add(key, new THREE.HemisphereLight(0xffffff, 0xbdbdbd, 1.2))
    const pgeo = new THREE.BoxGeometry(7, 1.6, 7)
    pgeo.translate(0, 0.8, 0)
    const egeo = new THREE.EdgesGeometry(pgeo)
    // the count's plates: black when the pair needs review, grey when it does not
    const GHOST = new THREE.Color(0xf2f2f2), FILL = new THREE.Color(0x8c8c8c), REVIEW = new THREE.Color(0x0a0a0a), tmp = new THREE.Color()
    const plates = []
    for (let i = 0; i < 10; i++) {
      const mat = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.42, metalness: 0.05, transparent: true, opacity: 0 })
      const edge = new THREE.LineBasicMaterial({ color: 0x0a0a0a, transparent: true, opacity: 0 })
      const g = new THREE.Group()
      g.add(new THREE.Mesh(pgeo, mat), new THREE.LineSegments(egeo, edge))
      g.position.y = 0.3 + i * 2.15
      scene.add(g)
      plates.push({ g, mat, edge, show: { x: 0, v: 0 }, fill: { x: 0, v: 0 } })
    }
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0 }))
    shadow.rotation.x = -Math.PI / 2
    shadow.position.y = 0.5
    scene.add(shadow)

    // camera: phase framing plus the visitor's own drag, flung with inertia and held by rubber bands
    const cam = { th: { x: SHOTS[-1][0], v: 0 }, ph: { x: SHOTS[-1][1], v: 0 }, r: { x: SHOTS[-1][2], v: 0 }, ty: { x: SHOTS[-1][3], v: 0 } }
    const off = { th: 0, ph: 0, vth: 0, vph: 0 }
    const LIM = { th: [-1.0, 1.0], ph: [0.1, 1.3] }
    const over = (v, [lo, hi]) => (v < lo ? v - lo : v > hi ? v - hi : 0)
    const cl = (x, m) => Math.max(-m, Math.min(m, x))
    let drag = null
    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId)
      drag = { x: e.clientX, y: e.clientY, t: performance.now() }
      off.vth = off.vph = 0
      canvas.classList.add('dragging')
    })
    canvas.addEventListener('pointermove', (e) => {
      if (!drag) return
      const now = performance.now(), dt = Math.max(8, now - drag.t) / 1000
      const dth = -(e.clientX - drag.x) * 0.0045, dph = (e.clientY - drag.y) * 0.0035
      const rth = 1 / (1 + Math.abs(over(off.th, LIM.th)) * 6)
      const rph = 1 / (1 + Math.abs(over(cam.ph.x + off.ph, LIM.ph)) * 6)
      off.th += dth * rth; off.ph += dph * rph
      off.vth = cl((dth * rth) / dt, 2.5); off.vph = cl((dph * rph) / dt, 1.5)
      drag = { x: e.clientX, y: e.clientY, t: now }
    })
    const release = () => { drag = null; canvas.classList.remove('dragging') }
    canvas.addEventListener('pointerup', release)
    canvas.addEventListener('pointercancel', release)

    const resize = () => {
      const W = canvas.clientWidth, H = canvas.clientHeight
      if (!W || !H) return
      renderer.setSize(W, H, false)
      camera.aspect = W / H
      camera.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    resize()
    // 32,768 tiles cost nothing while the panel is off screen
    let visible = false, introAt = null
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && introAt === null) introAt = performance.now()
    })
    io.observe(screen)
    observers.push(ro, io)

    const t0 = performance.now()
    const S = { key: { x: 0, v: 0 }, work: { x: 0, v: 0 }, mix: { x: 1, v: 0 } }
    let seed = 0, seedNext = 0, enc = 0

    return function stage(run, now, dt) {
      if (!visible) return
      const p = (now - phaseStart) / 1000
      const v = vIndex
      U.uTime.value = reduced ? 0 : (now - t0) / 1000
      U.uIntro.value = reduced ? 1 : Math.min(1, (now - introAt) / 1800)
      U.uKey.value = v === 0 ? Math.min(1, p / MIN_PHASE.keygen) : 1
      spring(S.key, v === 0 ? 1 : 0, dt, 6)
      U.uKeyOn.value = S.key.x
      enc = v === 1 ? Math.min(1, p / 1.4) : v >= 2 && v <= DONE ? 1 : v === FAILED ? enc : 0
      U.uEnc.value = reduced && v >= 1 && v <= DONE ? 1 : enc
      U.uSend.value = v === 2 && !reduced ? Math.min(1, p / MIN_PHASE.send) : 0
      spring(S.work, v === 3 ? 1 : 0, dt, v === 3 ? 2.5 : 1.5)
      U.uWork.value = S.work.x
      U.uCollapse.value = v === 4 ? (reduced ? 1 : Math.min(1, p / 1.3)) : v === DONE ? 1 : 0

      // a different pair morphs the field to that pair's files
      const pair = run.pairs[selected] ?? IDLE_PAIRS[selected]
      const fpa = (run.managers ?? []).find((m) => m.id === pair.a)?.fingerprint ?? pair.a
      const fpb = (run.managers ?? []).find((m) => m.id === pair.b)?.fingerprint ?? pair.b
      const want = (hash(fpa + fpb) % 10007) / 97.0
      if (want !== seedNext) { seed = S.mix.x >= 0.999 ? seedNext : seed; seedNext = want; S.mix.x = 0; S.mix.v = 0 }
      spring(S.mix, 1, dt, 3)
      U.uSeedA.value = seed; U.uSeedB.value = seedNext; U.uSeedMix.value = Math.min(1, S.mix.x)

      const count = vIndex === DONE ? (run.pairs[selected]?.count ?? 0) : 0
      const review = count >= (run.review_at ?? 6) && (role(pair.a) === 'candidate' || role(pair.b) === 'candidate')
      const lit = review ? REVIEW : FILL
      const since = (now - doneAt) / 1000
      plates.forEach((pl, i) => {
        spring(pl.show, v === FAILED ? 0 : 1, dt, 7, 0.8)
        spring(pl.fill, i < count && since > 0.25 + i * 0.11 ? 1 : 0, dt, 11, 0.42)
        const f = Math.max(0, Math.min(1, pl.fill.x))
        const s = Math.max(0.001, pl.show.x)
        const stretch = reduced ? 0 : Math.max(-0.25, Math.min(0.25, pl.fill.v * 0.03))
        pl.g.scale.set(s * (1 - stretch * 0.5), s * (1 + stretch), s * (1 - stretch * 0.5))
        pl.mat.color.copy(tmp.copy(GHOST).lerp(lit, f))
        pl.mat.emissive.copy(lit).multiplyScalar(0.28 * f)
        pl.mat.opacity = Math.min(1, s) * (0.5 + 0.5 * f)
        pl.edge.opacity = Math.min(1, s) * (0.45 - 0.3 * f)
      })
      shadow.material.opacity = Math.min(1, plates[0].show.x) * 0.12

      const shot = SHOTS[v] ?? SHOTS[-1]
      spring(cam.th, shot[0], dt, 1.6); spring(cam.ph, shot[1], dt, 1.6)
      spring(cam.r, shot[2], dt, 1.4); spring(cam.ty, shot[3], dt, 1.4)
      if (!drag) {
        off.th += off.vth * dt; off.ph += off.vph * dt
        const k = Math.exp(-dt * 3.2)
        off.vth *= k; off.vph *= k
        const back = 1 - Math.exp(-dt * 9)
        off.th -= over(off.th, LIM.th) * back
        off.ph -= over(cam.ph.x + off.ph, LIM.ph) * back
      }
      const th = cam.th.x + off.th, ph = Math.max(0.06, Math.min(1.45, cam.ph.x + off.ph)), r = cam.r.x
      camera.position.set(r * Math.cos(ph) * Math.sin(th), cam.ty.x + r * Math.sin(ph), r * Math.cos(ph) * Math.cos(th))
      camera.lookAt(0, cam.ty.x, 0)
      renderer.render(scene, camera)
    }
  }

  // ---- one loop for the run, the panel and the stage
  let raf = 0, last = performance.now()
  function frame(now) {
    if (stopped) return
    raf = requestAnimationFrame(frame)
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    const run = api.getRun(), online = api.getOnline()
    direct(run, now)
    const sig = JSON.stringify([vIndex, run, online, mode, selected])
    if (sig !== lastSig) { lastSig = sig; render(run, online) }
    if (update) update(run, now, dt)
  }
  raf = requestAnimationFrame(frame)
  initStage().then((fn) => { if (!stopped) update = fn })

  return () => {
    stopped = true
    cancelAnimationFrame(raf)
    observers.forEach((o) => o.disconnect())
    renderer?.dispose()
    $('run').removeEventListener('click', onRun)
    $('replay').removeEventListener('click', onReplay)
    $('modes').removeEventListener('click', onMode)
    $('pairs').removeEventListener('click', onPair)
  }
}
