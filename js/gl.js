/* Wharton Creative · gl.js
   A small WebGL viewer for the mechanical models: flat-shaded triangles, CAD-style edge lines,
   orbit controls, per-part transforms (for exploded views) and box picking. No dependencies. */
(function () {
  'use strict';
  var WC = window.WC;

  /* ---------- matrices (column-major, like WebGL) ---------- */

  var M = {
    ident: function () { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
    mul: function (a, b) {
      var o = new Array(16);
      for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) {
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      }
      return o;
    },
    translate: function (x, y, z) { var m = M.ident(); m[12] = x; m[13] = y; m[14] = z; return m; },
    scale: function (x, y, z) { var m = M.ident(); m[0] = x; m[5] = y; m[10] = z; return m; },
    rotX: function (a) { var c = Math.cos(a), s = Math.sin(a), m = M.ident(); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; },
    rotY: function (a) { var c = Math.cos(a), s = Math.sin(a), m = M.ident(); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; },
    rotZ: function (a) { var c = Math.cos(a), s = Math.sin(a), m = M.ident(); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; },
    perspective: function (fovy, aspect, near, far) {
      var f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
      return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
    },
    lookAt: function (eye, at, up) {
      var zx = eye[0] - at[0], zy = eye[1] - at[1], zz = eye[2] - at[2];
      var zl = Math.hypot(zx, zy, zz) || 1; zx /= zl; zy /= zl; zz /= zl;
      var xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
      var xl = Math.hypot(xx, xy, xz) || 1; xx /= xl; xy /= xl; xz /= xl;
      var yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
      return [xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
        -(xx * eye[0] + xy * eye[1] + xz * eye[2]), -(yx * eye[0] + yy * eye[1] + yz * eye[2]), -(zx * eye[0] + zy * eye[1] + zz * eye[2]), 1];
    },
    invert: function (m) {
      var a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3], a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7],
        a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11], a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];
      var b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11,
        b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12, b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30,
        b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
      var det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
      if (!det) return M.ident();
      det = 1 / det;
      return [
        (a11 * b11 - a12 * b10 + a13 * b09) * det, (a02 * b10 - a01 * b11 - a03 * b09) * det, (a31 * b05 - a32 * b04 + a33 * b03) * det, (a22 * b04 - a21 * b05 - a23 * b03) * det,
        (a12 * b08 - a10 * b11 - a13 * b07) * det, (a00 * b11 - a02 * b08 + a03 * b07) * det, (a32 * b02 - a30 * b05 - a33 * b01) * det, (a20 * b05 - a22 * b02 + a23 * b01) * det,
        (a10 * b10 - a11 * b08 + a13 * b06) * det, (a01 * b08 - a00 * b10 - a03 * b06) * det, (a30 * b04 - a31 * b02 + a33 * b00) * det, (a21 * b02 - a20 * b04 - a23 * b00) * det,
        (a11 * b07 - a10 * b09 - a12 * b06) * det, (a00 * b09 - a01 * b07 + a02 * b06) * det, (a31 * b01 - a30 * b03 - a32 * b00) * det, (a20 * b03 - a21 * b01 + a22 * b00) * det
      ];
    },
    point: function (m, p) {
      return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
    },
    dir: function (m, p) {
      return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2], m[1] * p[0] + m[5] * p[1] + m[9] * p[2], m[2] * p[0] + m[6] * p[1] + m[10] * p[2]];
    }
  };

  /* ---------- geometry builders: every shape is triangle soup plus edge segments ---------- */

  function Geo() { this.pos = []; this.edge = []; this.min = [Infinity, Infinity, Infinity]; this.max = [-Infinity, -Infinity, -Infinity]; }
  Geo.prototype._v = function (m, p) {
    var q = m ? M.point(m, p) : p;
    for (var i = 0; i < 3; i++) { if (q[i] < this.min[i]) this.min[i] = q[i]; if (q[i] > this.max[i]) this.max[i] = q[i]; }
    return q;
  };
  Geo.prototype.tri = function (a, b, c) { this.pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); };
  Geo.prototype.quad = function (a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); };
  Geo.prototype.line = function (a, b) { this.edge.push(a[0], a[1], a[2], b[0], b[1], b[2]); };

  /* box centred on the origin, optionally transformed by matrix m */
  Geo.prototype.box = function (w, h, d, m) {
    var x = w / 2, y = h / 2, z = d / 2, s = this;
    var p = [[-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z], [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]].map(function (q) { return s._v(m, q); });
    this.quad(p[4], p[5], p[6], p[7]); this.quad(p[1], p[0], p[3], p[2]);
    this.quad(p[5], p[1], p[2], p[6]); this.quad(p[0], p[4], p[7], p[3]);
    this.quad(p[7], p[6], p[2], p[3]); this.quad(p[0], p[1], p[5], p[4]);
    [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(function (e) { s.line(p[e[0]], p[e[1]]); });
    return this;
  };

  /* cylinder along Y, centred on the origin; r2 lets it taper; inner > 0 makes a tube */
  Geo.prototype.cyl = function (r, h, seg, m, r2, inner) {
    var s = this, y = h / 2, top = [], bot = [], ti = [], bi = [];
    var rt = r2 === undefined || r2 === null ? r : r2;
    for (var i = 0; i < seg; i++) {
      var a = i / seg * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
      top.push(s._v(m, [rt * c, y, rt * sn])); bot.push(s._v(m, [r * c, -y, r * sn]));
      if (inner) { ti.push(s._v(m, [inner * c, y, inner * sn])); bi.push(s._v(m, [inner * c, -y, inner * sn])); }
    }
    var ct = s._v(m, [0, y, 0]), cb = s._v(m, [0, -y, 0]);
    for (var k = 0; k < seg; k++) {
      var n = (k + 1) % seg;
      s.quad(bot[k], top[k], top[n], bot[n]);
      if (inner) {
        s.quad(top[k], ti[k], ti[n], top[n]); s.quad(bot[n], bi[n], bi[k], bot[k]); s.quad(bi[k], bi[n], ti[n], ti[k]);
        s.line(ti[k], ti[n]); s.line(bi[k], bi[n]);
      } else { s.tri(ct, top[n], top[k]); s.tri(cb, bot[k], bot[n]); }
      s.line(top[k], top[n]); s.line(bot[k], bot[n]);
    }
    return this;
  };

  /* raw triangles from an indexed mesh, plus feature edges where faces meet at a sharp angle */
  Geo.prototype.mesh = function (verts, tris, m, angleDeg) {
    var s = this, P = [], i, edges = {}, normals = [];
    for (i = 0; i < verts.length; i += 3) P.push(s._v(m, [verts[i], verts[i + 1], verts[i + 2]]));
    for (i = 0; i < tris.length; i += 3) {
      var a = P[tris[i]], b = P[tris[i + 1]], c = P[tris[i + 2]];
      s.tri(a, b, c);
      var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
      normals.push([nx / l, ny / l, nz / l]);
      for (var e = 0; e < 3; e++) {
        var i0 = tris[i + e], i1 = tris[i + (e + 1) % 3];
        var key = i0 < i1 ? i0 + '_' + i1 : i1 + '_' + i0;
        (edges[key] = edges[key] || []).push(i / 3);
      }
    }
    var cosT = Math.cos((angleDeg || 30) * Math.PI / 180);
    Object.keys(edges).forEach(function (key) {
      var f = edges[key], sharp = f.length !== 2;
      if (!sharp) { var n1 = normals[f[0]], n2 = normals[f[1]]; sharp = n1[0] * n2[0] + n1[1] * n2[1] + n1[2] * n2[2] < cosT; }
      if (sharp) { var ids = key.split('_'); s.line(P[+ids[0]], P[+ids[1]]); }
    });
    return this;
  };

  /* ---------- shaders ---------- */

  var VS = 'attribute vec3 aPos;attribute vec3 aNor;uniform mat4 uMVP;uniform mat4 uMV;varying vec3 vN;varying vec3 vP;' +
    'void main(){vec4 p=uMV*vec4(aPos,1.0);vP=p.xyz;vN=mat3(uMV)*aNor;gl_Position=uMVP*vec4(aPos,1.0);}';
  var FS = 'precision mediump float;varying vec3 vN;varying vec3 vP;uniform vec3 uCol;uniform float uAlpha;uniform float uGlow;' +
    'void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;' +
    'float key=max(dot(n,normalize(vec3(-0.45,0.75,0.6))),0.0);float fill=max(dot(n,normalize(vec3(0.7,0.15,0.5))),0.0);' +
    'float rim=pow(1.0-max(dot(n,normalize(-vP)),0.0),3.0);' +
    'vec3 c=uCol*(0.30+0.62*key+0.22*fill)+vec3(0.55,0.75,1.0)*rim*0.10+uCol*uGlow;' +
    'gl_FragColor=vec4(c*uAlpha,uAlpha);}';
  var LVS = 'attribute vec3 aPos;uniform mat4 uMVP;void main(){gl_Position=uMVP*vec4(aPos,1.0);gl_Position.z-=0.0006*gl_Position.w;}';
  var LFS = 'precision mediump float;uniform vec4 uCol;void main(){gl_FragColor=vec4(uCol.rgb*uCol.a,uCol.a);}';

  function compile(gl, type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || 'shader');
    return sh;
  }
  function program(gl, vs, fs) {
    var p = gl.createProgram();
    gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
    return p;
  }
  function flatNormals(pos) {
    var n = new Float32Array(pos.length);
    for (var i = 0; i < pos.length; i += 9) {
      var ux = pos[i + 3] - pos[i], uy = pos[i + 4] - pos[i + 1], uz = pos[i + 5] - pos[i + 2];
      var vx = pos[i + 6] - pos[i], vy = pos[i + 7] - pos[i + 1], vz = pos[i + 8] - pos[i + 2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
      for (var k = 0; k < 9; k += 3) { n[i + k] = nx / l; n[i + k + 1] = ny / l; n[i + k + 2] = nz / l; }
    }
    return n;
  }
  function hex(c) {
    if (typeof c !== 'string') return c;
    var v = parseInt(c.replace('#', ''), 16);
    return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255];
  }

  /* ---------- viewer ---------- */

  function Viewer(canvas, opts) {
    opts = opts || {};
    var self = this;
    this.canvas = canvas;
    this.parts = [];
    this.cam = { theta: opts.theta === undefined ? 0.7 : opts.theta, phi: opts.phi === undefined ? 0.45 : opts.phi, dist: opts.dist || 10, target: opts.target || [0, 0, 0], fov: opts.fov || 0.6 };
    this.goal = null;
    this.edgeColor = opts.edgeColor || [0.06, 0.07, 0.08, 0.85];
    this.autoRotate = opts.autoRotate === undefined ? 0.12 : opts.autoRotate;
    this.minDist = opts.minDist || this.cam.dist * 0.35;
    this.maxDist = opts.maxDist || this.cam.dist * 2.6;
    this.onFrame = opts.onFrame || null;
    this.onPick = opts.onPick || null;
    this.onHover = opts.onHover || null;
    this.visible = true;
    this.idleAt = 0;
    this.dirty = true;
    this.failed = false;

    var gl = null;
    try { gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true }) || canvas.getContext('experimental-webgl'); } catch (e) { gl = null; }
    if (!gl) { this.failed = true; return; }
    this.gl = gl;
    try {
      this.prog = program(gl, VS, FS);
      this.lprog = program(gl, LVS, LFS);
    } catch (e) { this.failed = true; return; }
    this.loc = {
      aPos: gl.getAttribLocation(this.prog, 'aPos'), aNor: gl.getAttribLocation(this.prog, 'aNor'),
      uMVP: gl.getUniformLocation(this.prog, 'uMVP'), uMV: gl.getUniformLocation(this.prog, 'uMV'),
      uCol: gl.getUniformLocation(this.prog, 'uCol'), uAlpha: gl.getUniformLocation(this.prog, 'uAlpha'), uGlow: gl.getUniformLocation(this.prog, 'uGlow'),
      lPos: gl.getAttribLocation(this.lprog, 'aPos'), lMVP: gl.getUniformLocation(this.lprog, 'uMVP'), lCol: gl.getUniformLocation(this.lprog, 'uCol')
    };
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    /* pointer orbit */
    var drag = null;
    canvas.addEventListener('pointerdown', function (e) {
      drag = { x: e.clientX, y: e.clientY, moved: 0 };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      self.touch();
    });
    canvas.addEventListener('pointermove', function (e) {
      if (drag) {
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
        self.goal = null;
        if (!drag.told && drag.moved > 5) { drag.told = true; if (self.onOrbit) self.onOrbit(); }
        self.cam.theta -= dx * 0.008;
        self.cam.phi = WC.clamp(self.cam.phi + dy * 0.006, -1.45, 1.45);
        self.touch();
      } else if (self.onHover) {
        self.onHover(self.pick(e.clientX, e.clientY));
      }
    });
    function end(e) {
      if (drag && drag.moved < 5 && self.onPick) self.onPick(self.pick(e.clientX, e.clientY));
      drag = null;
    }
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', function () { drag = null; });
    canvas.addEventListener('pointerleave', function () { if (self.onHover) self.onHover(-1); });
    canvas.addEventListener('wheel', function (e) {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      self.zoom(e.deltaY > 0 ? 1.1 : 0.9);
    }, { passive: false });
    canvas.addEventListener('keydown', function (e) {
      var k = e.key, used = true;
      if (k === 'ArrowLeft') self.cam.theta += 0.12;
      else if (k === 'ArrowRight') self.cam.theta -= 0.12;
      else if (k === 'ArrowUp') self.cam.phi = WC.clamp(self.cam.phi + 0.1, -1.45, 1.45);
      else if (k === 'ArrowDown') self.cam.phi = WC.clamp(self.cam.phi - 0.1, -1.45, 1.45);
      else if (k === '+' || k === '=') self.zoom(0.9);
      else if (k === '-' || k === '_') self.zoom(1.1);
      else used = false;
      if (used) { e.preventDefault(); self.goal = null; if (self.onOrbit && k.indexOf('Arrow') === 0) self.onOrbit(); self.touch(); }
    });

    if ('ResizeObserver' in window) new ResizeObserver(function () { self.dirty = true; self.kick(); }).observe(canvas);
    else window.addEventListener('resize', function () { self.dirty = true; self.kick(); });
    WC.watchVisible(canvas, function (v) { self.visible = v; if (v) { self.dirty = true; self.kick(); } });
    this.raf = 0;
    this.last = 0;
    this.kick();
  }

  Viewer.prototype.touch = function () { this.idleAt = performance.now(); this.dirty = true; this.kick(); };
  Viewer.prototype.zoom = function (f) { this.cam.dist = WC.clamp(this.cam.dist * f, this.minDist, this.maxDist); this.touch(); };

  /* add a part: geo is a Geo, color a hex string or [r,g,b] */
  Viewer.prototype.add = function (geo, color, extra) {
    var gl = this.gl;
    var part = { color: hex(color), base: hex(color), alpha: 1, glow: 0, matrix: M.ident(), visible: true, edges: true, min: geo.min.slice(), max: geo.max.slice(), count: geo.pos.length / 3, ecount: geo.edge.length / 3, pickable: true };
    if (extra) Object.keys(extra).forEach(function (k) { part[k] = extra[k]; });
    if (gl) {
      var pos = new Float32Array(geo.pos);
      part.vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, part.vbo); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
      part.nbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, part.nbo); gl.bufferData(gl.ARRAY_BUFFER, flatNormals(pos), gl.STATIC_DRAW);
      part.ebo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, part.ebo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(geo.edge), gl.STATIC_DRAW);
    }
    this.parts.push(part);
    this.dirty = true;
    return part;
  };

  Viewer.prototype.eye = function () {
    var c = this.cam, cp = Math.cos(c.phi);
    return [c.target[0] + c.dist * cp * Math.sin(c.theta), c.target[1] + c.dist * Math.sin(c.phi), c.target[2] + c.dist * cp * Math.cos(c.theta)];
  };

  Viewer.prototype.matrices = function () {
    var cv = this.canvas, aspect = (cv.clientWidth || 1) / (cv.clientHeight || 1);
    var proj = M.perspective(this.cam.fov, aspect, this.cam.dist * 0.05, this.cam.dist * 12);
    var view = M.lookAt(this.eye(), this.cam.target, [0, 1, 0]);
    return { proj: proj, view: view, aspect: aspect };
  };

  /* fly the camera to a named pose */
  Viewer.prototype.flyTo = function (pose) {
    this.goal = { theta: pose.theta, phi: pose.phi, dist: pose.dist || this.cam.dist, target: pose.target || this.cam.target.slice() };
    /* take the short way round */
    var d = this.goal.theta - this.cam.theta;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    this.goal.theta = this.cam.theta + d;
    this.idleAt = performance.now();
    if (WC.reducedMotion) { this.cam.theta = this.goal.theta; this.cam.phi = this.goal.phi; this.cam.dist = this.goal.dist; this.cam.target = this.goal.target; this.goal = null; }
    this.dirty = true; this.kick();
  };

  /* which part is under this client point: ray against each part's box */
  Viewer.prototype.pick = function (cx, cy) {
    var r = this.canvas.getBoundingClientRect();
    var nx = (cx - r.left) / r.width * 2 - 1, ny = 1 - (cy - r.top) / r.height * 2;
    var mm = this.matrices();
    var inv = M.invert(M.mul(mm.proj, mm.view));
    function unp(z) {
      var x = inv[0] * nx + inv[4] * ny + inv[8] * z + inv[12], y = inv[1] * nx + inv[5] * ny + inv[9] * z + inv[13],
        zz = inv[2] * nx + inv[6] * ny + inv[10] * z + inv[14], w = inv[3] * nx + inv[7] * ny + inv[11] * z + inv[15];
      return [x / w, y / w, zz / w];
    }
    var o = unp(-1), f = unp(1), best = -1, bestT = Infinity;
    for (var i = 0; i < this.parts.length; i++) {
      var p = this.parts[i];
      if (!p.visible || !p.pickable || p.alpha < 0.3) continue;
      var im = M.invert(p.matrix), lo = M.point(im, o), lf = M.point(im, f);
      var d = [lf[0] - lo[0], lf[1] - lo[1], lf[2] - lo[2]], t0 = 0, t1 = 1, hit = true;
      for (var a = 0; a < 3; a++) {
        if (Math.abs(d[a]) < 1e-9) { if (lo[a] < p.min[a] || lo[a] > p.max[a]) { hit = false; break; } continue; }
        var ta = (p.min[a] - lo[a]) / d[a], tb = (p.max[a] - lo[a]) / d[a];
        if (ta > tb) { var sw = ta; ta = tb; tb = sw; }
        if (ta > t0) t0 = ta;
        if (tb < t1) t1 = tb;
        if (t0 > t1) { hit = false; break; }
      }
      if (hit && t0 < bestT) { bestT = t0; best = i; }
    }
    return best;
  };

  Viewer.prototype.kick = function () {
    var self = this;
    if (this.raf || this.failed) return;
    this.raf = requestAnimationFrame(function (t) { self.raf = 0; self.frame(t); });
  };

  Viewer.prototype.frame = function (t) {
    var dt = Math.min(0.05, (t - (this.last || t)) / 1000);
    this.last = t;
    var animating = false;
    if (this.goal) {
      var g = this.goal, c = this.cam, k = 1 - Math.pow(0.0008, dt);
      c.theta += (g.theta - c.theta) * k; c.phi += (g.phi - c.phi) * k; c.dist += (g.dist - c.dist) * k;
      for (var i = 0; i < 3; i++) c.target[i] += (g.target[i] - c.target[i]) * k;
      if (Math.abs(g.theta - c.theta) + Math.abs(g.phi - c.phi) + Math.abs(g.dist - c.dist) / c.dist < 0.002) { c.theta = g.theta; c.phi = g.phi; c.dist = g.dist; this.goal = null; }
      animating = true;
    } else if (this.autoRotate && !WC.reducedMotion && this.visible && t - this.idleAt > 5000) {
      this.cam.theta += this.autoRotate * dt;
      animating = true;
    }
    if (this.onFrame && this.onFrame(dt, t)) animating = true;
    if (animating || this.dirty) this.draw();
    this.dirty = false;
    if (animating && this.visible) this.kick();
    else this.last = 0;
    /* wake up again when the idle spin is due */
    if (!animating && this.autoRotate && !WC.reducedMotion && this.visible) {
      var self = this;
      clearTimeout(this.wake);
      this.wake = setTimeout(function () { self.kick(); }, Math.max(60, 5000 - (performance.now() - this.idleAt)));
    }
  };

  Viewer.prototype.draw = function () {
    var gl = this.gl, cv = this.canvas;
    if (!gl) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.max(1, Math.round(cv.clientWidth * dpr)), h = Math.max(1, Math.round(cv.clientHeight * dpr));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    var mm = this.matrices(), L = this.loc, parts = this.parts, i, p;
    var pv = M.mul(mm.proj, mm.view);

    for (var pass = 0; pass < 2; pass++) {
      gl.useProgram(this.prog);
      gl.enableVertexAttribArray(L.aPos); gl.enableVertexAttribArray(L.aNor);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
      gl.depthMask(pass === 0);
      for (i = 0; i < parts.length; i++) {
        p = parts[i];
        if (!p.visible || p.alpha <= 0.01 || !p.count) continue;
        if ((pass === 0) !== (p.alpha >= 0.99)) continue;
        gl.uniformMatrix4fv(L.uMVP, false, new Float32Array(M.mul(pv, p.matrix)));
        gl.uniformMatrix4fv(L.uMV, false, new Float32Array(M.mul(mm.view, p.matrix)));
        gl.uniform3fv(L.uCol, p.color); gl.uniform1f(L.uAlpha, p.alpha); gl.uniform1f(L.uGlow, p.glow);
        gl.bindBuffer(gl.ARRAY_BUFFER, p.vbo); gl.vertexAttribPointer(L.aPos, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, p.nbo); gl.vertexAttribPointer(L.aNor, 3, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLES, 0, p.count);
      }
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.disableVertexAttribArray(L.aNor);
      gl.useProgram(this.lprog);
      gl.enableVertexAttribArray(L.lPos);
      for (i = 0; i < parts.length; i++) {
        p = parts[i];
        if (!p.visible || !p.edges || !p.ecount || p.alpha <= 0.01) continue;
        if ((pass === 0) !== (p.alpha >= 0.99)) continue;
        var ec = p.edgeColor || this.edgeColor;
        gl.uniformMatrix4fv(L.lMVP, false, new Float32Array(M.mul(pv, p.matrix)));
        gl.uniform4f(L.lCol, ec[0], ec[1], ec[2], ec[3] * p.alpha);
        gl.bindBuffer(gl.ARRAY_BUFFER, p.ebo); gl.vertexAttribPointer(L.lPos, 3, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.LINES, 0, p.ecount);
      }
      gl.disableVertexAttribArray(L.lPos);
    }
    gl.depthMask(true);
  };

  /* project a world point to canvas CSS pixels, for HTML labels */
  Viewer.prototype.project = function (pt) {
    var mm = this.matrices(), m = M.mul(mm.proj, mm.view);
    var x = m[0] * pt[0] + m[4] * pt[1] + m[8] * pt[2] + m[12], y = m[1] * pt[0] + m[5] * pt[1] + m[9] * pt[2] + m[13], w = m[3] * pt[0] + m[7] * pt[1] + m[11] * pt[2] + m[15];
    return { x: (x / w * 0.5 + 0.5) * this.canvas.clientWidth, y: (1 - (y / w * 0.5 + 0.5)) * this.canvas.clientHeight, front: w > 0 };
  };

  /* decode base64 into a typed array */
  function b64(str, Type) {
    var bin = atob(str), n = bin.length, bytes = new Uint8Array(n);
    for (var i = 0; i < n; i++) bytes[i] = bin.charCodeAt(i);
    return Type === Uint8Array ? bytes : new Type(bytes.buffer);
  }

  WC.GL = { M: M, Geo: Geo, Viewer: Viewer, b64: b64, hex: hex };
})();
