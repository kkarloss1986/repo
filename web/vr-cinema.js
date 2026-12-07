/* ============================================================================
 * KEK Cinema VR — Pure WebGL2 + WebXR Cinema Engine for Meta Quest 3
 * ============================================================================
 * Features:
 *  - True WebXR immersive-vr (IMAX Theater / Starlight Void) & immersive-ar (Color Passthrough)
 *  - Curved IMAX cylinder screen (adjustable size, distance, curvature, aspect)
 *  - True stereoscopic 3D per-eye shader: 2D | 3D SBS (Side-by-Side) | 3D TB (Top-Bottom)
 *  - Dynamic ambient cinema lighting sampled live from the playing video
 *  - Lying-in-bed ceiling mode ("Ležím v posteli") + Recenter to viewer gaze
 *  - Floating 3D HUD panel with Quest 3 controller laser raycasting & Hand Tracking pinch
 *  - Live 3D Czech subtitle plane reading active HTML5 <track> cues
 *  - Interactive Desktop/Mobile 3D preview mode (mouse/touch drag look) when outside XR
 * ============================================================================ */
(() => {
  "use strict";

  // ---------------------------------------------------------------------------
  // Minimal 3D Math (Column-major mat4, vec3) — zero external dependencies
  // ---------------------------------------------------------------------------
  const M4 = {
    create() {
      const m = new Float32Array(16);
      m[0] = m[5] = m[10] = m[15] = 1;
      return m;
    },
    identity(m) {
      m.fill(0);
      m[0] = m[5] = m[10] = m[15] = 1;
      return m;
    },
    multiply(out, a, b) {
      const o = new Float32Array(16);
      for (let c = 0; c < 4; c++) {
        for (let r = 0; r < 4; r++) {
          o[c * 4 + r] =
            a[0 * 4 + r] * b[c * 4 + 0] +
            a[1 * 4 + r] * b[c * 4 + 1] +
            a[2 * 4 + r] * b[c * 4 + 2] +
            a[3 * 4 + r] * b[c * 4 + 3];
        }
      }
      out.set(o);
      return out;
    },
    translate(out, x, y, z) {
      const t = M4.create();
      t[12] = x;
      t[13] = y;
      t[14] = z;
      return M4.multiply(out, out, t);
    },
    rotateX(out, rad) {
      const c = Math.cos(rad), s = Math.sin(rad);
      const r = M4.create();
      r[5] = c; r[6] = s;
      r[9] = -s; r[10] = c;
      return M4.multiply(out, out, r);
    },
    rotateY(out, rad) {
      const c = Math.cos(rad), s = Math.sin(rad);
      const r = M4.create();
      r[0] = c; r[2] = -s;
      r[8] = s; r[10] = c;
      return M4.multiply(out, out, r);
    },
    scale(out, x, y, z) {
      const s = M4.create();
      s[0] = x; s[5] = y; s[10] = z;
      return M4.multiply(out, out, s);
    },
    perspective(out, fovRad, aspect, near, far) {
      const f = 1.0 / Math.tan(fovRad / 2);
      const nf = 1 / (near - far);
      out.fill(0);
      out[0] = f / aspect;
      out[5] = f;
      out[10] = (far + near) * nf;
      out[11] = -1;
      out[14] = 2 * far * near * nf;
      return out;
    },
    invertRigid(out, m) {
      // Fast inverse for orthonormal rotation + translation (or general 4x4 fallback)
      const r00 = m[0], r01 = m[1], r02 = m[2];
      const r10 = m[4], r11 = m[5], r12 = m[6];
      const r20 = m[8], r21 = m[9], r22 = m[10];
      const tx = m[12], ty = m[13], tz = m[14];
      out[0] = r00; out[1] = r10; out[2] = r20; out[3] = 0;
      out[4] = r01; out[5] = r11; out[6] = r21; out[7] = 0;
      out[8] = r02; out[9] = r12; out[10] = r22; out[11] = 0;
      out[12] = -(r00 * tx + r01 * ty + r02 * tz);
      out[13] = -(r10 * tx + r11 * ty + r12 * tz);
      out[14] = -(r20 * tx + r21 * ty + r22 * tz);
      out[15] = 1;
      return out;
    },
    transformPoint(m, p) {
      return [
        m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
        m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
        m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
      ];
    },
    transformDir(m, d) {
      return [
        m[0] * d[0] + m[4] * d[1] + m[8] * d[2],
        m[1] * d[0] + m[5] * d[1] + m[9] * d[2],
        m[2] * d[0] + m[6] * d[1] + m[10] * d[2],
      ];
    },
  };

  function fmtTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "0:00";
    const s = Math.floor(sec);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    const mm = h > 0 ? String(m).padStart(2, "0") : String(m);
    const rr = String(r).padStart(2, "0");
    return h > 0 ? `${h}:${mm}:${rr}` : `${mm}:${rr}`;
  }

  function detectStereoFromTitle(title) {
    const t = String(title || "").toUpperCase();
    if (/\b(H?SBS|SIDE[\s._-]?BY[\s._-]?SIDE)\b/.test(t)) return 1;
    if (/\b(H?OU|H?TB|TAB|OVER[\s._-]?UNDER|TOP[\s._-]?BOTTOM)\b/.test(t)) return 2;
    return 0;
  }

  // ---------------------------------------------------------------------------
  // Shaders
  // ---------------------------------------------------------------------------
  const SCREEN_VS = `#version 300 es
    precision highp float;
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec2 aUv;
    uniform mat4 uProj;
    uniform mat4 uView;
    uniform mat4 uModel;
    out vec2 vUv;
    void main() {
      vUv = aUv;
      gl_Position = uProj * uView * uModel * vec4(aPos, 1.0);
    }
  `;

  const SCREEN_FS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform int uStereoMode; // 0 = 2D, 1 = 3D SBS, 2 = 3D TB
    uniform int uEye;        // 0 = left, 1 = right
    uniform float uAlpha;
    uniform float uBrightness;
    out vec4 outColor;
    void main() {
      vec2 uv = vUv;
      if (uStereoMode == 1) {
        uv.x = uv.x * 0.5 + (uEye == 1 ? 0.5 : 0.0);
      } else if (uStereoMode == 2) {
        uv.y = uv.y * 0.5 + (uEye == 1 ? 0.5 : 0.0);
      }
      vec4 col = texture(uTex, uv);
      outColor = vec4(col.rgb * uBrightness, col.a * uAlpha);
    }
  `;

  const ROOM_VS = `#version 300 es
    precision highp float;
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec3 aNorm;
    layout(location = 2) in vec3 aCol;
    uniform mat4 uProj;
    uniform mat4 uView;
    uniform mat4 uModel;
    out vec3 vPos;
    out vec3 vNorm;
    out vec3 vCol;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vPos = wp.xyz;
      vNorm = mat3(uModel) * aNorm;
      vCol = aCol;
      gl_Position = uProj * uView * wp;
    }
  `;

  const ROOM_FS = `#version 300 es
    precision highp float;
    in vec3 vPos;
    in vec3 vNorm;
    in vec3 vCol;
    uniform vec3 uScreenLightPos;
    uniform vec3 uAmbientColor;
    out vec4 outColor;
    void main() {
      vec3 N = normalize(vNorm);
      vec3 L = uScreenLightPos - vPos;
      float dist = length(L);
      vec3 Ldir = L / max(dist, 0.001);
      float diff = max(dot(N, Ldir), 0.0);
      float atten = 1.0 / (1.0 + 0.035 * dist * dist);
      // Warm base + dynamic screen ambient bounce
      vec3 lit = vCol * (0.14 + 1.35 * diff * atten * uAmbientColor);
      // Subtle cinema aisle glow on floor near x = +-3.6
      if (vPos.y < -1.12 && abs(abs(vPos.x) - 3.6) < 0.08 && vPos.z < 3.5 && vPos.z > -6.5) {
        lit += vec3(0.18, 0.36, 0.85) * 0.55;
      }
      outColor = vec4(lit, 1.0);
    }
  `;

  const LINE_VS = `#version 300 es
    precision highp float;
    layout(location = 0) in vec3 aPos;
    uniform mat4 uProj;
    uniform mat4 uView;
    uniform float uPointSize;
    void main() {
      gl_PointSize = uPointSize;
      gl_Position = uProj * uView * vec4(aPos, 1.0);
    }
  `;

  const LINE_FS = `#version 300 es
    precision highp float;
    uniform vec4 uColor;
    out vec4 outColor;
    void main() {
      outColor = uColor;
    }
  `;

  // ---------------------------------------------------------------------------
  // Geometry Builders
  // ---------------------------------------------------------------------------
  function buildCurvedScreen(width, height, curvature, segX = 48, segY = 12) {
    // curvature: 0 = flat, 0..1 = gentle to deep IMAX curve
    const verts = [];
    const indices = [];
    const curveAngle = curvature * 1.05; // max ~60 degrees arc
    const radius = curveAngle > 0.01 ? width / curveAngle : 0;

    for (let iy = 0; iy <= segY; iy++) {
      const v = iy / segY;
      const y = (0.5 - v) * height;
      for (let ix = 0; ix <= segX; ix++) {
        const u = ix / segX;
        let x, z;
        if (curveAngle > 0.01) {
          const theta = (u - 0.5) * curveAngle;
          x = Math.sin(theta) * radius;
          z = (Math.cos(theta) - 1.0) * radius; // curves toward viewer (+z) at edges
        } else {
          x = (u - 0.5) * width;
          z = 0;
        }
        verts.push(x, y, z, u, v);
      }
    }
    const row = segX + 1;
    for (let iy = 0; iy < segY; iy++) {
      for (let ix = 0; ix < segX; ix++) {
        const a = iy * row + ix;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    return { verts: new Float32Array(verts), indices: new Uint16Array(indices) };
  }

  function pushBox(arr, cx, cy, cz, sx, sy, sz, col) {
    const hx = sx / 2, hy = sy / 2, hz = sz / 2;
    const faces = [
      // +Z
      { n: [0, 0, 1], p: [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]] },
      // -Z
      { n: [0, 0, -1], p: [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]] },
      // +X
      { n: [1, 0, 0], p: [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]] },
      // -X
      { n: [-1, 0, 0], p: [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]] },
      // +Y
      { n: [0, 1, 0], p: [[-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]] },
      // -Y
      { n: [0, -1, 0], p: [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]] },
    ];
    for (const f of faces) {
      const [p0, p1, p2, p3] = f.p;
      const tris = [p0, p1, p2, p0, p2, p3];
      for (const p of tris) {
        arr.push(cx + p[0], cy + p[1], cz + p[2], f.n[0], f.n[1], f.n[2], col[0], col[1], col[2]);
      }
    }
  }

  function buildImaxTheater() {
    const arr = [];
    const wallCol = [0.09, 0.11, 0.17];
    const floorCol = [0.07, 0.08, 0.13];
    const ceilCol = [0.06, 0.07, 0.11];
    const panelCol = [0.13, 0.16, 0.24];
    const seatCol = [0.42, 0.07, 0.11]; // classic deep velvet cinema red
    const armCol = [0.10, 0.10, 0.14];

    // Floor, Ceiling, Side walls, Front & Back walls (inward facing boxes)
    pushBox(arr, 0, -1.35, -1.5, 13.0, 0.3, 14.0, floorCol); // floor
    pushBox(arr, 0, 4.8, -1.5, 13.0, 0.3, 14.0, ceilCol);    // ceiling
    pushBox(arr, -6.5, 1.8, -1.5, 0.3, 6.4, 14.0, wallCol);  // left wall
    pushBox(arr, 6.5, 1.8, -1.5, 0.3, 6.4, 14.0, wallCol);   // right wall
    pushBox(arr, 0, 1.8, -8.5, 13.0, 6.4, 0.3, [0.04, 0.05, 0.08]); // screen backdrop wall
    pushBox(arr, 0, 1.8, 5.5, 13.0, 6.4, 0.3, wallCol);      // back wall

    // Acoustic wall ribs on left & right walls
    for (let z = -6.5; z <= 3.5; z += 1.65) {
      pushBox(arr, -6.28, 1.8, z, 0.16, 5.2, 0.42, panelCol);
      pushBox(arr, 6.28, 1.8, z, 0.16, 5.2, 0.42, panelCol);
    }

    // Cinema stage ledge under screen
    pushBox(arr, 0, -0.95, -7.2, 10.6, 0.5, 1.8, [0.08, 0.09, 0.14]);

    // 4 rows of cinema seats in front & around viewer (viewer sits around z = 0, y = 0)
    const rowZs = [-4.2, -2.8, -1.4, 1.5];
    const rowYs = [-0.95, -0.82, -0.68, -0.45];
    for (let r = 0; r < rowZs.length; r++) {
      const rz = rowZs[r];
      const ry = rowYs[r];
      // Step riser
      pushBox(arr, 0, ry - 0.28, rz + 0.1, 6.6, 0.25, 1.15, [0.06, 0.07, 0.11]);
      for (let sx = -2.7; sx <= 2.71; sx += 0.9) {
        // Leave center seat open at viewer position
        if (Math.abs(rz) < 0.8 && Math.abs(sx) < 0.6) continue;
        // Seat cushion
        pushBox(arr, sx, ry, rz, 0.68, 0.16, 0.56, seatCol);
        // Backrest
        pushBox(arr, sx, ry + 0.42, rz + 0.26, 0.68, 0.78, 0.14, seatCol);
        // Armrest
        pushBox(arr, sx - 0.38, ry + 0.18, rz + 0.02, 0.1, 0.28, 0.52, armCol);
      }
    }

    return new Float32Array(arr);
  }

  function buildStarfield(count = 750) {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const r = 18 + Math.random() * 14;
      arr[i * 3 + 0] = r * Math.sin(phi) * Math.cos(theta);
      arr[i * 3 + 1] = Math.abs(r * Math.cos(phi)) - 2.0; // mostly upper dome
      arr[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    return arr;
  }

  // ---------------------------------------------------------------------------
  // Main VR Cinema Controller Class
  // ---------------------------------------------------------------------------
  class KekVrCinema {
    constructor() {
      this.active = false;
      this.video = null;
      this.title = "";
      this.gl = null;
      this.canvas = null;
      this.overlay = null;
      this.xrSession = null;
      this.xrRefSpace = null;
      this.xrMode = null; // "immersive-vr" | "immersive-ar" | null
      this.rafId = 0;

      // User cinema settings
      this.env = "imax";        // "imax" | "void" | "passthrough"
      this.stereoMode = 0;      // 0 = 2D, 1 = 3D SBS, 2 = 3D TB
      this.screenWidth = 6.2;   // meters
      this.screenDist = 5.4;    // meters
      this.curvature = 0.55;    // 0..1
      this.bedMode = false;     // ceiling tilt mode
      this.pitchDeg = 4;        // vertical tilt
      this.yawOffset = 0;       // recenter yaw
      this.hudVisible = true;
      this.hudLastInteract = performance.now();

      // Desktop/mobile preview camera
      this.previewYaw = 0;
      this.previewPitch = 0.04;
      this.dragging = false;
      this.lastPtr = { x: 0, y: 0 };

      // Dynamic ambient lighting
      this.ambColor = [0.45, 0.52, 0.72];
      this.ambCanvas = document.createElement("canvas");
      this.ambCanvas.width = 8;
      this.ambCanvas.height = 4;
      this.ambCtx = this.ambCanvas.getContext("2d", { willReadFrequently: true });
      this.lastAmbSample = 0;
      this.corsTainted = false;
      this._proxyRetried = false;

      // 3D HUD & Subtitle canvases
      this.hudCanvas = document.createElement("canvas");
      this.hudCanvas.width = 1280;
      this.hudCanvas.height = 360;
      this.hudCtx = this.hudCanvas.getContext("2d");
      this.hudButtons = [];
      this.hudHoveredId = null;
      this.hudDirty = true;
      this.lastHudDraw = 0;

      this.subCanvas = document.createElement("canvas");
      this.subCanvas.width = 1280;
      this.subCanvas.height = 180;
      this.subCtx = this.subCanvas.getContext("2d");
      this.lastSubText = "__init__";

      // Latest viewer pose for recenter
      this.lastViewerYaw = 0;
      this.stickCooldown = 0;
      this.xrSupport = { vr: false, ar: false };

      this._probeXrSupport();
    }

    async _probeXrSupport() {
      if (!navigator.xr) return;
      try {
        this.xrSupport.vr = await navigator.xr.isSessionSupported("immersive-vr");
      } catch {
        this.xrSupport.vr = false;
      }
      try {
        this.xrSupport.ar = await navigator.xr.isSessionSupported("immersive-ar");
      } catch {
        this.xrSupport.ar = false;
      }
    }

    async open(videoEl, { title = "", preferredEnv = "imax", autoEnterXr = true } = {}) {
      if (!videoEl) return;
      this.video = videoEl;
      this.title = title || "KEK Cinema VR";
      this.stereoMode = detectStereoFromTitle(this.title);
      this.env = preferredEnv;
      this.corsTainted = false;
      this._proxyRetried = false;
      this.hudVisible = true;
      this.hudLastInteract = performance.now();
      this.hudDirty = true;

      this._ensureOverlay();
      this.overlay.classList.remove("hidden");
      this.active = true;

      if (!this.gl) {
        this._initWebGL();
      }
      this._rebuildScreenMesh();
      this._updateOverlayButtons();
      this._resizeCanvas();

      // Start desktop/preview render loop immediately
      this._startPreviewLoop();

      // Auto-launch WebXR on Meta Quest 3 if supported and invoked from user click!
      if (autoEnterXr && navigator.xr) {
        await this._probeXrSupport();
        this._updateOverlayButtons();
        if (preferredEnv === "passthrough" && this.xrSupport.ar) {
          await this.enterXr("immersive-ar");
        } else if (this.xrSupport.vr) {
          await this.enterXr("immersive-vr");
        }
      }
    }

    async close() {
      this.active = false;
      if (this.xrSession) {
        try {
          await this.xrSession.end();
        } catch {}
        this.xrSession = null;
        this.xrMode = null;
      }
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
      if (this.overlay) {
        this.overlay.classList.add("hidden");
      }
    }

    async enterXr(mode = "immersive-vr") {
      if (!navigator.xr || !this.gl) return false;
      if (this.xrSession) {
        if (this.xrMode === mode) return true;
        try {
          await this.xrSession.end();
        } catch {}
        this.xrSession = null;
        this.xrMode = null;
      }
      try {
        const session = await navigator.xr.requestSession(mode, {
          optionalFeatures: ["local-floor", "bounded-floor", "hand-tracking"],
        });
        this.xrSession = session;
        this.xrMode = mode;
        if (mode === "immersive-ar") this.env = "passthrough";
        else if (this.env === "passthrough") this.env = "imax";

        await this.gl.makeXRCompatible();
        const layer = new XRWebGLLayer(session, this.gl, {
          antialias: true,
          alpha: mode === "immersive-ar",
          framebufferScaleFactor: 1.25, // crisp text & video on Quest 3 pancake lenses
        });
        session.updateRenderState({ baseLayer: layer, depthNear: 0.1, depthFar: 60.0 });

        try {
          this.xrRefSpace = await session.requestReferenceSpace("local-floor");
        } catch {
          this.xrRefSpace = await session.requestReferenceSpace("local");
        }

        session.addEventListener("selectstart", (ev) => this._onXrSelect(ev));
        session.addEventListener("squeeze", () => {
          this.hudVisible = !this.hudVisible;
          this.hudLastInteract = performance.now();
          this.hudDirty = true;
        });
        session.addEventListener("end", () => {
          this.xrSession = null;
          this.xrMode = null;
          this._updateOverlayButtons();
          if (this.active) this._startPreviewLoop();
        });

        if (this.rafId) {
          cancelAnimationFrame(this.rafId);
          this.rafId = 0;
        }
        this.hudVisible = true;
        this.hudLastInteract = performance.now();
        this.hudDirty = true;
        this._updateOverlayButtons();
        session.requestAnimationFrame((t, frame) => this._onXrFrame(t, frame));
        return true;
      } catch (err) {
        this._setStatus(`WebXR (${mode}) se nepodařilo spustit: ${err.message || err}`);
        return false;
      }
    }

    // -------------------------------------------------------------------------
    // 2D Overlay Shell (for launching VR/Passthrough & Desktop 3D Preview)
    // -------------------------------------------------------------------------
    _ensureOverlay() {
      if (this.overlay) return;
      const el = document.createElement("div");
      el.id = "vrCinemaOverlay";
      el.className = "overlay hidden vr-overlay";
      el.innerHTML = `
        <div class="vr-topbar">
          <div class="vr-brand">
            <strong>🥽 KEK Cinema VR</strong>
            <small id="vrStatusText">Meta Quest 3 WebXR • Tažením rozhlížej scénu</small>
          </div>
          <div class="vr-actions">
            <button class="btn btn-primary" id="vrEnterBtn">🥽 Vstoupit do VR (IMAX)</button>
            <button class="btn btn-secondary" id="vrArBtn">🏠 Passthrough (Obývák)</button>
            <button class="btn btn-secondary" id="vrStereoBtn">🕶️ 2D</button>
            <button class="btn btn-secondary" id="vrEnvBtn">🎬 IMAX sál</button>
            <button class="btn btn-secondary" id="vrBedBtn">🛏️ Postel</button>
            <button class="btn btn-secondary" id="vrCloseBtn">✕ Zpět</button>
          </div>
        </div>
        <canvas id="vrCanvas" class="vr-canvas"></canvas>
        <div class="vr-hint-bar" id="vrHintBar">
          <span>🎮 Quest 3: Trigger = klik na 3D panel · Squeeze / B = skrýt/zobrazit panel · Páčka = přetáčení / velikost</span>
        </div>
      `;
      document.body.appendChild(el);
      this.overlay = el;
      this.canvas = el.querySelector("#vrCanvas");

      el.querySelector("#vrEnterBtn").onclick = () => this.enterXr("immersive-vr");
      el.querySelector("#vrArBtn").onclick = () => this.enterXr("immersive-ar");
      el.querySelector("#vrStereoBtn").onclick = () => {
        this.stereoMode = (this.stereoMode + 1) % 3;
        this._rebuildScreenMesh();
        this._updateOverlayButtons();
      };
      el.querySelector("#vrEnvBtn").onclick = () => {
        const order = ["imax", "void", "passthrough"];
        this.env = order[(order.indexOf(this.env) + 1) % order.length];
        this._updateOverlayButtons();
      };
      el.querySelector("#vrBedBtn").onclick = () => {
        this.bedMode = !this.bedMode;
        this.pitchDeg = this.bedMode ? 68 : 4;
        this._updateOverlayButtons();
      };
      el.querySelector("#vrCloseBtn").onclick = () => this.close();

      // Mouse / Touch drag look in 3D preview mode
      this.canvas.addEventListener("pointerdown", (e) => {
        this.dragging = true;
        this.lastPtr = { x: e.clientX, y: e.clientY };
        this.canvas.setPointerCapture(e.pointerId);
      });
      this.canvas.addEventListener("pointermove", (e) => {
        if (!this.dragging) return;
        const dx = e.clientX - this.lastPtr.x;
        const dy = e.clientY - this.lastPtr.y;
        this.lastPtr = { x: e.clientX, y: e.clientY };
        this.previewYaw -= dx * 0.004;
        this.previewPitch = Math.max(-1.2, Math.min(1.35, this.previewPitch - dy * 0.004));
      });
      this.canvas.addEventListener("pointerup", () => { this.dragging = false; });
      window.addEventListener("resize", () => { if (this.active) this._resizeCanvas(); });
    }

    _setStatus(msg) {
      const el = this.overlay?.querySelector("#vrStatusText");
      if (el) el.textContent = msg;
    }

    _updateOverlayButtons() {
      if (!this.overlay) return;
      const stereoLabels = ["🕶️ 2D", "🕶️ 3D SBS", "🕶️ 3D TB"];
      const envLabels = { imax: "🎬 IMAX sál", void: "🌌 Hvězdy", passthrough: "🏠 Passthrough" };
      this.overlay.querySelector("#vrStereoBtn").textContent = stereoLabels[this.stereoMode];
      this.overlay.querySelector("#vrEnvBtn").textContent = envLabels[this.env] || "🎬 IMAX sál";
      this.overlay.querySelector("#vrBedBtn").textContent = this.bedMode ? "🛏️ Postel: ZAP" : "🛏️ Postel";

      const vrBtn = this.overlay.querySelector("#vrEnterBtn");
      const arBtn = this.overlay.querySelector("#vrArBtn");
      vrBtn.disabled = !this.xrSupport.vr;
      vrBtn.textContent = this.xrSupport.vr ? "🥽 Vstoupit do VR (IMAX)" : "🥽 3D Náhled (Quest 3 VR v headsetu)";
      arBtn.classList.toggle("hidden", !this.xrSupport.ar);
      this.hudDirty = true;
    }

    _resizeCanvas() {
      if (!this.canvas || this.xrSession) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, Math.floor(this.canvas.clientWidth * dpr));
      const h = Math.max(240, Math.floor(this.canvas.clientHeight * dpr));
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
    }

    // -------------------------------------------------------------------------
    // WebGL2 Setup
    // -------------------------------------------------------------------------
    _compile(type, src) {
      const gl = this.gl;
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(s) || "Shader compile error");
      }
      return s;
    }

    _link(vsSrc, fsSrc) {
      const gl = this.gl;
      const p = gl.createProgram();
      gl.attachShader(p, this._compile(gl.VERTEX_SHADER, vsSrc));
      gl.attachShader(p, this._compile(gl.FRAGMENT_SHADER, fsSrc));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(p) || "Program link error");
      }
      return p;
    }

    _createTexture() {
      const gl = this.gl;
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      // 1x1 dark pixel placeholder
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([10, 12, 20, 255]));
      return t;
    }

    _initWebGL() {
      const gl = this.canvas.getContext("webgl2", {
        xrCompatible: true,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
      if (!gl) throw new Error("WebGL2 není v tomto prohlížeči podporován.");
      this.gl = gl;

      this.progScreen = this._link(SCREEN_VS, SCREEN_FS);
      this.progRoom = this._link(ROOM_VS, ROOM_FS);
      this.progLine = this._link(LINE_VS, LINE_FS);

      // Screen VAO (dynamic when width/aspect/curvature changes)
      this.screenVao = gl.createVertexArray();
      this.screenVbo = gl.createBuffer();
      this.screenIbo = gl.createBuffer();
      this.screenIndexCount = 0;

      // Quad VAO for 3D HUD & 3D Subtitles
      this.quadVao = gl.createVertexArray();
      const qv = new Float32Array([
        -0.5,  0.5, 0,  0, 0,
         0.5,  0.5, 0,  1, 0,
        -0.5, -0.5, 0,  0, 1,
         0.5, -0.5, 0,  1, 1,
      ]);
      const qi = new Uint16Array([0, 2, 1, 1, 2, 3]);
      gl.bindVertexArray(this.quadVao);
      const qvb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, qvb);
      gl.bufferData(gl.ARRAY_BUFFER, qv, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
      const qib = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, qib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, qi, gl.STATIC_DRAW);

      // IMAX Theater VAO
      const roomVerts = buildImaxTheater();
      this.roomVertCount = roomVerts.length / 9;
      this.roomVao = gl.createVertexArray();
      gl.bindVertexArray(this.roomVao);
      const rvb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, rvb);
      gl.bufferData(gl.ARRAY_BUFFER, roomVerts, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 36, 12);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 36, 24);

      // Starfield VAO
      const stars = buildStarfield(750);
      this.starCount = stars.length / 3;
      this.starVao = gl.createVertexArray();
      gl.bindVertexArray(this.starVao);
      const svb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, svb);
      gl.bufferData(gl.ARRAY_BUFFER, stars, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);

      // Dynamic laser pointer VAO
      this.rayVao = gl.createVertexArray();
      this.rayVbo = gl.createBuffer();
      gl.bindVertexArray(this.rayVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.rayVbo);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(6), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);

      gl.bindVertexArray(null);

      // Textures
      this.videoTex = this._createTexture();
      this.hudTex = this._createTexture();
      this.subTex = this._createTexture();
    }

    _rebuildScreenMesh() {
      if (!this.gl) return;
      const v = this.video;
      let aspect = 16 / 9;
      if (v && v.videoWidth > 0 && v.videoHeight > 0) {
        aspect = v.videoWidth / v.videoHeight;
        // Full-SBS often has 32:9 raw frame -> normalize to 16:9 per eye
        if (this.stereoMode === 1 && aspect > 2.6) aspect /= 2;
        if (this.stereoMode === 2 && aspect < 1.1) aspect *= 2;
      }
      this.screenHeight = this.screenWidth / Math.max(1.2, Math.min(2.5, aspect));
      const mesh = buildCurvedScreen(this.screenWidth, this.screenHeight, this.curvature);
      const gl = this.gl;
      gl.bindVertexArray(this.screenVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.screenVbo);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.verts, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.screenIbo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      this.screenIndexCount = mesh.indices.length;
    }

    // -------------------------------------------------------------------------
    // Transforms for Screen, HUD & Subtitles (respecting Bed Mode & Recenter)
    // -------------------------------------------------------------------------
    _getRigMatrix() {
      const m = M4.create();
      M4.translate(m, 0, 1.25, 0); // eye height in local-floor
      M4.rotateY(m, this.yawOffset);
      M4.rotateX(m, (this.pitchDeg * Math.PI) / 180);
      return m;
    }

    _getScreenMatrix() {
      const m = this._getRigMatrix();
      M4.translate(m, 0, 0.25, -this.screenDist);
      return m;
    }

    _getHudMatrix() {
      const m = this._getRigMatrix();
      M4.translate(m, 0, -0.78, -2.35);
      M4.rotateX(m, -0.22);
      return m;
    }

    _getSubMatrix() {
      const m = this._getRigMatrix();
      const subY = 0.25 - this.screenHeight * 0.42;
      M4.translate(m, 0, subY, -this.screenDist + 0.35);
      return m;
    }

    // -------------------------------------------------------------------------
    // Video Texture Upload & Live Ambient Color Sampling
    // -------------------------------------------------------------------------
    _updateVideoTexture(now) {
      const v = this.video;
      if (!v || v.readyState < 2 || this.corsTainted) return;
      const gl = this.gl;
      try {
        gl.bindTexture(gl.TEXTURE_2D, this.videoTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v);
      } catch (err) {
        if (err && err.name === "SecurityError") {
          // Auto-switch cross-origin MP4 to same-origin /api/video-proxy so WebGL texture is NEVER black!
          const curSrc = v.currentSrc || v.src || "";
          if (curSrc && /^https?:\/\//i.test(curSrc) && !curSrc.includes("/api/video-proxy") && !curSrc.includes("/api/hls-proxy") && !this._proxyRetried) {
            this._proxyRetried = true;
            const resumeAt = v.currentTime || 0;
            const wasPlaying = !v.paused;
            this._setStatus("🔄 Přepínám stream přes CORS proxy pro VR plátno…");
            v.crossOrigin = "anonymous";
            v.src = `/api/video-proxy?url=${encodeURIComponent(curSrc)}`;
            v.load();
            v.addEventListener("loadedmetadata", () => {
              if (resumeAt > 1) v.currentTime = resumeAt;
              if (wasPlaying) v.play().catch(() => {});
              this._setStatus("Meta Quest 3 WebXR • Stream připraven");
            }, { once: true });
            return;
          }
          this.corsTainted = true;
          this._setStatus("⚠️ Tento zdroj videa blokuje CORS pro WebGL (zkus nativní Quest 3 APK).");
        }
        return;
      }

      // Sample average screen color every 140ms for smooth IMAX Ambilight wall glow
      if (this.env === "imax" && now - this.lastAmbSample > 140) {
        this.lastAmbSample = now;
        try {
          this.ambCtx.drawImage(v, 0, 0, 8, 4);
          const d = this.ambCtx.getImageData(0, 0, 8, 4).data;
          let r = 0, g = 0, b = 0;
          const n = d.length / 4;
          for (let i = 0; i < d.length; i += 4) {
            r += d[i]; g += d[i + 1]; b += d[i + 2];
          }
          const tr = Math.max(0.18, (r / n) / 255);
          const tg = Math.max(0.20, (g / n) / 255);
          const tb = Math.max(0.26, (b / n) / 255);
          this.ambColor[0] += (tr - this.ambColor[0]) * 0.22;
          this.ambColor[1] += (tg - this.ambColor[1]) * 0.22;
          this.ambColor[2] += (tb - this.ambColor[2]) * 0.22;
        } catch {}
      }
    }

    // -------------------------------------------------------------------------
    // 3D Czech Subtitles Texture
    // -------------------------------------------------------------------------
    _updateSubtitles() {
      const v = this.video;
      let text = "";
      if (v && v.textTracks) {
        for (let i = 0; i < v.textTracks.length; i++) {
          const tt = v.textTracks[i];
          if (tt.mode === "showing" && tt.activeCues && tt.activeCues.length) {
            const parts = [];
            for (let j = 0; j < tt.activeCues.length; j++) {
              parts.push(String(tt.activeCues[j].text || "").replace(/<[^>]+>/g, ""));
            }
            text = parts.join("\n").trim();
            break;
          }
        }
      }
      if (text === this.lastSubText) return text.length > 0;
      this.lastSubText = text;
      const ctx = this.subCtx;
      const W = this.subCanvas.width, H = this.subCanvas.height;
      ctx.clearRect(0, 0, W, H);
      if (text) {
        const lines = text.split(/\r?\n/).slice(0, 3);
        ctx.font = "700 44px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const lineH = 54;
        const startY = H / 2 - ((lines.length - 1) * lineH) / 2;
        for (let i = 0; i < lines.length; i++) {
          const ly = startY + i * lineH;
          const tw = ctx.measureText(lines[i]).width;
          ctx.fillStyle = "rgba(8, 12, 22, 0.78)";
          ctx.beginPath();
          ctx.roundRect(W / 2 - tw / 2 - 22, ly - 26, tw + 44, 52, 12);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.fillText(lines[i], W / 2, ly);
        }
      }
      const gl = this.gl;
      gl.bindTexture(gl.TEXTURE_2D, this.subTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.subCanvas);
      return text.length > 0;
    }

    // -------------------------------------------------------------------------
    // Floating 3D VR HUD Panel (Canvas2D -> WebGL Texture + Raycast Hitboxes)
    // -------------------------------------------------------------------------
    _drawHud(now) {
      if (!this.hudVisible) return;
      if (!this.hudDirty && now - this.lastHudDraw < 250) return;
      this.hudDirty = false;
      this.lastHudDraw = now;

      const ctx = this.hudCtx;
      const W = this.hudCanvas.width, H = this.hudCanvas.height;
      const v = this.video;
      const playing = v && !v.paused;
      const cur = v ? v.currentTime || 0 : 0;
      const dur = v && Number.isFinite(v.duration) ? v.duration : 0;
      const frac = dur > 0 ? Math.min(1, Math.max(0, cur / dur)) : 0;

      ctx.clearRect(0, 0, W, H);

      // Frosted dark glass panel
      ctx.fillStyle = "rgba(11, 16, 30, 0.90)";
      ctx.strokeStyle = "rgba(129, 140, 248, 0.55)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(6, 6, W - 12, H - 12, 28);
      ctx.fill();
      ctx.stroke();

      // Title + Time
      ctx.fillStyle = "#f8fafc";
      ctx.font = "700 30px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      const shortTitle = this.title.length > 48 ? this.title.slice(0, 47) + "…" : this.title;
      ctx.fillText(`🥽 ${shortTitle}`, 34, 46);

      ctx.fillStyle = "#93c5fd";
      ctx.font = "600 26px system-ui, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(dur > 0 ? `${fmtTime(cur)} / ${fmtTime(dur)}` : "🔴 ŽIVÉ VYSÍLÁNÍ", W - 34, 46);

      // Interactive Seek Bar
      const sbX = 34, sbY = 82, sbW = W - 68, sbH = 30;
      ctx.fillStyle = "rgba(255,255,255,0.16)";
      ctx.beginPath();
      ctx.roundRect(sbX, sbY + 9, sbW, 12, 6);
      ctx.fill();
      ctx.fillStyle = "#818cf8";
      ctx.beginPath();
      ctx.roundRect(sbX, sbY + 9, sbW * frac, 12, 6);
      ctx.fill();
      // Thumb
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(sbX + sbW * frac, sbY + 15, 11, 0, Math.PI * 2);
      ctx.fill();

      // Buttons layout (2 crisp rows)
      const stereoLabels = ["🕶️ 2D", "🕶️ 3D SBS", "🕶️ 3D TB"];
      const row1 = [
        { id: "back15", label: "⏪ -15s", w: 150 },
        { id: "play", label: playing ? "⏸ Pauza" : "▶ Přehrát", w: 200, primary: true },
        { id: "fwd15", label: "+15s ⏩", w: 150 },
        { id: "stereo", label: stereoLabels[this.stereoMode], w: 175 },
        { id: "bed", label: this.bedMode ? "🛏️ Postel: ZAP" : "🛏️ Postel", w: 210, active: this.bedMode },
        { id: "recenter", label: "🎯 Vycentrovat", w: 220 },
      ];
      const row2 = [
        { id: "env_imax", label: "🎬 IMAX sál", w: 195, active: this.env === "imax" },
        { id: "env_void", label: "🌌 Hvězdy", w: 170, active: this.env === "void" },
        { id: "env_ar", label: "🏠 Obývák (AR)", w: 225, active: this.env === "passthrough" },
        { id: "size_down", label: "➖ Plátno", w: 150 },
        { id: "size_up", label: "➕ Plátno", w: 150 },
        { id: "curve", label: `◠ ${Math.round(this.curvature * 100)}%`, w: 140 },
        { id: "exit", label: "✕ Ukončit", w: 165, danger: true },
      ];

      this.hudButtons = [{ id: "seek", x: sbX, y: sbY, w: sbW, h: sbH }];

      const drawRow = (items, y) => {
        const gap = 14;
        const totalW = items.reduce((s, b) => s + b.w, 0) + gap * (items.length - 1);
        let x = (W - totalW) / 2;
        for (const b of items) {
          const hovered = this.hudHoveredId === b.id;
          ctx.fillStyle = b.danger
            ? (hovered ? "#ef4444" : "rgba(239,68,68,0.28)")
            : b.primary
              ? (hovered ? "#6366f1" : "#4f46e5")
              : b.active
                ? (hovered ? "#38bdf8" : "rgba(56,189,248,0.32)")
                : (hovered ? "rgba(148,163,184,0.35)" : "rgba(255,255,255,0.10)");
          ctx.strokeStyle = hovered ? "#ffffff" : (b.active ? "#38bdf8" : "rgba(255,255,255,0.20)");
          ctx.lineWidth = hovered ? 3.5 : 1.5;
          ctx.beginPath();
          ctx.roundRect(x, y, b.w, 78, 18);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = "#ffffff";
          ctx.font = "700 25px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(b.label, x + b.w / 2, y + 39);

          this.hudButtons.push({ id: b.id, x, y, w: b.w, h: 78 });
          x += b.w + gap;
        }
      };

      drawRow(row1, 138);
      drawRow(row2, 238);

      const gl = this.gl;
      gl.bindTexture(gl.TEXTURE_2D, this.hudTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.hudCanvas);
    }

    _raycastHud(rayOrigin, rayDir) {
      if (!this.hudVisible) return null;
      const hudM = this._getHudMatrix();
      const inv = M4.create();
      M4.invertRigid(inv, hudM);
      const o = M4.transformPoint(inv, rayOrigin);
      const d = M4.transformDir(inv, rayDir);
      if (Math.abs(d[2]) < 1e-5) return null;
      const t = -o[2] / d[2];
      if (t < 0.05 || t > 12.0) return null;
      const lx = o[0] + d[0] * t;
      const ly = o[1] + d[1] * t;
      const hudW = 1.95, hudH = 0.55;
      const u = lx / hudW + 0.5;
      const v = 0.5 - ly / hudH;
      if (u < 0 || u > 1 || v < 0 || v > 1) return null;
      const px = u * this.hudCanvas.width;
      const py = v * this.hudCanvas.height;
      let btn = null;
      for (const b of this.hudButtons) {
        if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
          btn = b;
          break;
        }
      }
      const worldHit = M4.transformPoint(hudM, [lx, ly, 0]);
      return { t, u, v, px, py, btn, worldHit };
    }

    _executeHudAction(btn, px) {
      this.hudLastInteract = performance.now();
      this.hudDirty = true;
      const v = this.video;
      switch (btn.id) {
        case "seek":
          if (v && Number.isFinite(v.duration) && v.duration > 0) {
            const frac = Math.min(1, Math.max(0, (px - btn.x) / btn.w));
            v.currentTime = frac * v.duration;
          }
          break;
        case "play":
          if (v) v.paused ? v.play().catch(() => {}) : v.pause();
          break;
        case "back15":
          if (v) v.currentTime = Math.max(0, (v.currentTime || 0) - 15);
          break;
        case "fwd15":
          if (v) v.currentTime = Math.min(v.duration || 1e9, (v.currentTime || 0) + 15);
          break;
        case "stereo":
          this.stereoMode = (this.stereoMode + 1) % 3;
          this._rebuildScreenMesh();
          this._updateOverlayButtons();
          break;
        case "bed":
          this.bedMode = !this.bedMode;
          this.pitchDeg = this.bedMode ? 68 : 4;
          this._updateOverlayButtons();
          break;
        case "recenter":
          this.yawOffset = this.lastViewerYaw;
          break;
        case "env_imax":
          this.env = "imax";
          if (this.xrMode === "immersive-ar") this.enterXr("immersive-vr");
          break;
        case "env_void":
          this.env = "void";
          if (this.xrMode === "immersive-ar") this.enterXr("immersive-vr");
          break;
        case "env_ar":
          this.env = "passthrough";
          if (this.xrSupport.ar && this.xrMode !== "immersive-ar") {
            this.enterXr("immersive-ar");
          }
          break;
        case "size_up":
          this.screenWidth = Math.min(10.0, this.screenWidth + 0.6);
          this._rebuildScreenMesh();
          break;
        case "size_down":
          this.screenWidth = Math.max(2.6, this.screenWidth - 0.6);
          this._rebuildScreenMesh();
          break;
        case "curve":
          this.curvature = this.curvature >= 0.85 ? 0.0 : +(this.curvature + 0.25).toFixed(2);
          this._rebuildScreenMesh();
          break;
        case "exit":
          this.close();
          break;
      }
    }

    _onXrSelect(ev) {
      if (!this.xrRefSpace) return;
      const pose = ev.frame.getPose(ev.inputSource.targetRaySpace, this.xrRefSpace);
      if (!this.hudVisible) {
        this.hudVisible = true;
        this.hudLastInteract = performance.now();
        this.hudDirty = true;
        return;
      }
      if (!pose) return;
      const m = pose.transform.matrix;
      const hit = this._raycastHud([m[12], m[13], m[14]], [-m[8], -m[9], -m[10]]);
      if (hit && hit.btn) {
        this._executeHudAction(hit.btn, hit.px);
      } else {
        // Clicking outside HUD toggles HUD visibility cleanly
        this.hudVisible = false;
      }
    }

    _pollXrGamepads(session, now) {
      if (now < this.stickCooldown) return;
      for (const src of session.inputSources) {
        const gp = src.gamepad;
        if (!gp) continue;
        // Thumbstick axes [2] = X, [3] = Y on Quest Touch Plus controllers
        const ax = gp.axes.length >= 4 ? gp.axes[2] : (gp.axes[0] || 0);
        const ay = gp.axes.length >= 4 ? gp.axes[3] : (gp.axes[1] || 0);
        if (Math.abs(ax) > 0.72 && this.video) {
          this.video.currentTime = Math.max(0, (this.video.currentTime || 0) + (ax > 0 ? 15 : -15));
          this.stickCooldown = now + 380;
          this.hudDirty = true;
          return;
        }
        if (Math.abs(ay) > 0.72) {
          this.screenWidth = Math.max(2.6, Math.min(10.0, this.screenWidth + (ay < 0 ? 0.35 : -0.35)));
          this._rebuildScreenMesh();
          this.stickCooldown = now + 220;
          return;
        }
        // A/X button (index 4) = Play/Pause, B/Y button (index 5) = Toggle HUD
        if (gp.buttons[4]?.pressed && this.video) {
          this.video.paused ? this.video.play().catch(() => {}) : this.video.pause();
          this.stickCooldown = now + 400;
          this.hudDirty = true;
          return;
        }
        if (gp.buttons[5]?.pressed) {
          this.hudVisible = !this.hudVisible;
          this.hudLastInteract = now;
          this.hudDirty = true;
          this.stickCooldown = now + 400;
          return;
        }
      }
    }

    // -------------------------------------------------------------------------
    // Scene Renderer (Shared by WebXR Stereo & Desktop 3D Preview)
    // -------------------------------------------------------------------------
    _renderEye(proj, view, eyeIndex, hasSub, rays) {
      const gl = this.gl;

      // 1. Environment (skip entirely in Passthrough AR!)
      if (this.env === "imax" && this.xrMode !== "immersive-ar") {
        gl.useProgram(this.progRoom);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.progRoom, "uProj"), false, proj);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.progRoom, "uView"), false, view);
        const roomModel = M4.create();
        M4.translate(roomModel, 0, 1.25, 0);
        M4.rotateY(roomModel, this.yawOffset);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.progRoom, "uModel"), false, roomModel);
        const lightPos = M4.transformPoint(this._getScreenMatrix(), [0, 0, 0.8]);
        gl.uniform3fv(gl.getUniformLocation(this.progRoom, "uScreenLightPos"), lightPos);
        gl.uniform3fv(gl.getUniformLocation(this.progRoom, "uAmbientColor"), this.ambColor);
        gl.bindVertexArray(this.roomVao);
        gl.drawArrays(gl.TRIANGLES, 0, this.roomVertCount);
      } else if (this.env === "void" && this.xrMode !== "immersive-ar") {
        gl.useProgram(this.progLine);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.progLine, "uProj"), false, proj);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.progLine, "uView"), false, view);
        gl.uniform1f(gl.getUniformLocation(this.progLine, "uPointSize"), 2.4);
        gl.uniform4f(gl.getUniformLocation(this.progLine, "uColor"), 0.85, 0.9, 1.0, 0.85);
        gl.bindVertexArray(this.starVao);
        gl.drawArrays(gl.POINTS, 0, this.starCount);
      }

      // 2. Curved IMAX Video Screen (True Stereo 2D / SBS / TB!)
      gl.useProgram(this.progScreen);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.progScreen, "uProj"), false, proj);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.progScreen, "uView"), false, view);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.progScreen, "uModel"), false, this._getScreenMatrix());
      gl.uniform1i(gl.getUniformLocation(this.progScreen, "uStereoMode"), this.stereoMode);
      gl.uniform1i(gl.getUniformLocation(this.progScreen, "uEye"), eyeIndex);
      gl.uniform1f(gl.getUniformLocation(this.progScreen, "uAlpha"), 1.0);
      gl.uniform1f(gl.getUniformLocation(this.progScreen, "uBrightness"), 1.0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.videoTex);
      gl.uniform1i(gl.getUniformLocation(this.progScreen, "uTex"), 0);
      gl.bindVertexArray(this.screenVao);
      gl.drawElements(gl.TRIANGLES, this.screenIndexCount, gl.UNSIGNED_SHORT, 0);

      // Transparent layers (Subtitles + Floating 3D HUD)
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      // 3. 3D Subtitles
      if (hasSub) {
        const subM = this._getSubMatrix();
        M4.scale(subM, this.screenWidth * 0.72, this.screenWidth * 0.10, 1);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.progScreen, "uModel"), false, subM);
        gl.uniform1i(gl.getUniformLocation(this.progScreen, "uStereoMode"), 0);
        gl.bindTexture(gl.TEXTURE_2D, this.subTex);
        gl.bindVertexArray(this.quadVao);
        gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
      }

      // 4. Floating 3D VR HUD Panel
      if (this.hudVisible && this.xrSession) {
        const hudM = this._getHudMatrix();
        M4.scale(hudM, 1.95, 0.55, 1);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.progScreen, "uModel"), false, hudM);
        gl.uniform1i(gl.getUniformLocation(this.progScreen, "uStereoMode"), 0);
        gl.bindTexture(gl.TEXTURE_2D, this.hudTex);
        gl.bindVertexArray(this.quadVao);
        gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
      }

      // 5. Controller Laser Beams
      if (rays && rays.length) {
        gl.useProgram(this.progLine);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.progLine, "uProj"), false, proj);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.progLine, "uView"), false, view);
        gl.uniform1f(gl.getUniformLocation(this.progLine, "uPointSize"), 8.0);
        gl.bindVertexArray(this.rayVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.rayVbo);
        for (const r of rays) {
          gl.uniform4f(gl.getUniformLocation(this.progLine, "uColor"), 0.35, 0.85, 1.0, 0.9);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array([...r.origin, ...r.end]));
          gl.drawArrays(gl.LINES, 0, 2);
          if (r.hit) {
            gl.uniform4f(gl.getUniformLocation(this.progLine, "uColor"), 1.0, 1.0, 1.0, 1.0);
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array([...r.end, ...r.end]));
            gl.drawArrays(gl.POINTS, 0, 1);
          }
        }
      }

      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
    }

    // -------------------------------------------------------------------------
    // Render Loops (WebXR + Desktop Preview)
    // -------------------------------------------------------------------------
    _onXrFrame(now, frame) {
      const session = frame.session;
      session.requestAnimationFrame((t, f) => this._onXrFrame(t, f));
      const pose = frame.getViewerPose(this.xrRefSpace);
      if (!pose) return;

      // Track viewer yaw for 1-click Recenter
      const vm = pose.transform.matrix;
      this.lastViewerYaw = Math.atan2(-vm[8], -vm[10]);

      // Auto-hide 3D HUD after 7s of inactivity while video is playing
      if (this.hudVisible && this.video && !this.video.paused && now - this.hudLastInteract > 7000) {
        this.hudVisible = false;
      }

      this._pollXrGamepads(session, now);

      // Collect controller laser rays & hover state
      const rays = [];
      let hovered = null;
      for (const src of session.inputSources) {
        const rp = frame.getPose(src.targetRaySpace, this.xrRefSpace);
        if (!rp) continue;
        const rm = rp.transform.matrix;
        const origin = [rm[12], rm[13], rm[14]];
        const dir = [-rm[8], -rm[9], -rm[10]];
        const hit = this._raycastHud(origin, dir);
        if (hit) {
          if (hit.btn) hovered = hit.btn.id;
          rays.push({ origin, end: hit.worldHit, hit: true });
          this.hudLastInteract = now;
        } else if (this.hudVisible) {
          rays.push({
            origin,
            end: [origin[0] + dir[0] * 3.5, origin[1] + dir[1] * 3.5, origin[2] + dir[2] * 3.5],
            hit: false,
          });
        }
      }
      if (hovered !== this.hudHoveredId) {
        this.hudHoveredId = hovered;
        this.hudDirty = true;
      }

      this._updateVideoTexture(now);
      const hasSub = this._updateSubtitles();
      this._drawHud(now);

      const gl = this.gl;
      const layer = session.renderState.baseLayer;
      gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer);
      gl.enable(gl.DEPTH_TEST);
      if (this.xrMode === "immersive-ar") {
        gl.clearColor(0, 0, 0, 0);
      } else {
        gl.clearColor(0.015, 0.02, 0.04, 1.0);
      }
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      for (let i = 0; i < pose.views.length; i++) {
        const view = pose.views[i];
        const vp = layer.getViewport(view);
        gl.viewport(vp.x, vp.y, vp.width, vp.height);
        const eyeIdx = view.eye === "right" ? 1 : 0;
        this._renderEye(view.projectionMatrix, view.transform.inverse.matrix, eyeIdx, hasSub, rays);
      }
    }

    _startPreviewLoop() {
      const step = (now) => {
        if (!this.active || this.xrSession) return;
        this.rafId = requestAnimationFrame(step);
        this._resizeCanvas();
        const gl = this.gl;
        if (!gl) return;

        this._updateVideoTexture(now);
        const hasSub = this._updateSubtitles();

        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, this.canvas.width, this.canvas.height);
        gl.enable(gl.DEPTH_TEST);
        gl.clearColor(0.02, 0.03, 0.06, 1.0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        const proj = M4.create();
        M4.perspective(proj, (72 * Math.PI) / 180, this.canvas.width / Math.max(1, this.canvas.height), 0.1, 60.0);
        const cam = M4.create();
        M4.translate(cam, 0, 1.25, 0);
        M4.rotateY(cam, this.previewYaw);
        M4.rotateX(cam, this.previewPitch);
        const view = M4.create();
        M4.invertRigid(view, cam);

        this._renderEye(proj, view, 0, hasSub, null);
      };
      this.rafId = requestAnimationFrame(step);
    }
  }

  window.KekVrCinema = new KekVrCinema();
})();
