(function () {
  'use strict';

  var bases = {}, silhouettes = {}, artImages = {};
  var gradStores = typeof WeakMap !== 'undefined' ? new WeakMap() : null, fallbackGrads = {};
  var hangarBgs = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  var DEFAULT_SKIN = { id: 'sky' };
  function gradStore(g) {
    if (!gradStores) return fallbackGrads;
    var s = gradStores.get(g);
    if (!s) { s = {}; gradStores.set(g, s); }
    return s;
  }
  function unitPlumeGradient(g, coreColor, outerColor) {
    var c = gradStore(g), key = 'p|' + coreColor + '|' + outerColor, lg = c[key];
    if (lg) return lg;
    lg = g.createLinearGradient(0, 0, 1, 0);
    lg.addColorStop(0, coreColor); lg.addColorStop(0.28, outerColor); lg.addColorStop(1, 'rgba(0,0,0,0)');
    c[key] = lg;
    return lg;
  }
  function unitGlowGradient(g, rgb) {
    var c = gradStore(g), key = 'g|' + rgb, lg = c[key];
    if (lg) return lg;
    lg = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    lg.addColorStop(0, 'rgba(' + rgb + ',1)'); lg.addColorStop(0.55, 'rgba(' + rgb + ',0.29)'); lg.addColorStop(1, 'rgba(' + rgb + ',0)');
    c[key] = lg;
    return lg;
  }
  function fillGlow(g, cx, cy, rx, ry, rgb, intensity) {
    var lg = unitGlowGradient(g, rgb);
    g.save();
    g.globalAlpha = g.globalAlpha * intensity;
    g.translate(cx, cy); g.scale(rx, ry);
    g.fillStyle = lg; g.beginPath(); g.arc(0, 0, 1, 0, 6.283); g.fill();
    g.restore();
  }
  var STAR_SEED = [];
  for (var si = 0; si < 90; si++) {
    var h = Math.imul(si + 17, 2654435761) >>> 0;
    STAR_SEED.push({
      x: ((h & 65535) / 65535),
      y: (((h >>> 16) & 65535) / 65535),
      r: 0.6 + ((h >>> 8) & 7) * 0.18,
      sp: 10 + ((h >>> 4) & 15) * 2.4
    });
  }

  function invalidate() {
    bases = {};
    silhouettes = {};
  }

  function source(kind) {
    var key = kind === 'boss' ? 'boss' : (kind === 'enemy' ? 'enemy' : 'player');
    var img = artImages[key];
    if (!img) {
      img = new Image();
      img.onload = function () { invalidate(); };
      img.src = (window.__WS_ART && window.__WS_ART[key]) || '';
      artImages[key] = img;
    }
    return img.complete && img.naturalWidth > 0 ? img : null;
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return [h, s, l];
  }

  function hueToRgb(p, q, t) {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  }

  function hslToRgb(h, s, l) {
    if (s === 0) { var v = Math.round(l * 255); return [v, v, v]; }
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    return [
      Math.round(hueToRgb(p, q, h + 1 / 3) * 255),
      Math.round(hueToRgb(p, q, h) * 255),
      Math.round(hueToRgb(p, q, h - 1 / 3) * 255)
    ];
  }

  function getBase(kind, skin, variant) {
    skin = skin || {};
    variant = variant || 'base';
    var key = kind + '|' + (skin.id || 'sky') + '|' + variant;
    if (bases[key]) return bases[key];
    var img = source(kind);
    if (!img) return null;
    var c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    var g = c.getContext('2d');
    g.drawImage(img, 0, 0, c.width, c.height);

    var recolorPlayer = kind === 'player' && !!skin.id && skin.id !== 'sky';
    var recolorEnemy = kind === 'enemy' && variant !== 'base' && variant !== 'crimson';
    if (recolorPlayer || recolorEnemy) {
      try {
        var id = g.getImageData(0, 0, c.width, c.height), d = id.data, i, r, gg, b, hsl, h, s, l, rgb;
        var targetCanopy = (skin.ch === undefined ? 0.53 : skin.ch) * 360;
        var enemyTarget = variant === 'jammer' ? 274 : (variant === 'elite' ? 192 : 158);
        var cw0 = c.width, ch0 = c.height, idx, px, py;
        for (i = 0; i < d.length; i += 4) {
          if (d[i + 3] < 8) continue;
          r = d[i]; gg = d[i + 1]; b = d[i + 2];
          hsl = rgbToHsl(r, gg, b);
          h = hsl[0] * 360; s = hsl[1]; l = hsl[2];
          if (recolorPlayer) {
            // Only touch actual cyan glass pixels inside the cockpit polygon; leave ceramic armor shading intact.
            if (h >= 158 && h <= 218 && s > 0.05 && l > 0.08) {
              idx = i >> 2;
              px = (idx % cw0) * (640 / cw0); py = Math.floor(idx / cw0) * (391 / ch0);
              if (inCanopy(px, py)) {
                if (skin.pearlCanopy) {
                  var pl = Math.max(0.6, Math.min(0.96, 0.44 + l * 0.78));
                  rgb = hslToRgb(0.12, 0.03, pl);
                } else {
                  rgb = hslToRgb(targetCanopy / 360, Math.min(1, Math.max(0.56, s)), l);
                }
                d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2];
              }
            }
          } else if ((h <= 24 || h >= 330) && s > 0.26) {
            rgb = hslToRgb(enemyTarget / 360, Math.min(1, Math.max(0.62, s)), Math.min(0.72, l * 1.12));
            d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2];
          }
        }
        g.putImageData(id, 0, 0);
      } catch (e) {}
      if (skin.stripe) drawLiveryStripes(g, c.width, c.height, skin);
    }
    bases[key] = c;
    return c;
  }

  // Clean crisp racing livery decals clipped to the aircraft silhouette; never tints armor shading.
  function inCanopy(x, y) {
    var poly = [[308,120],[360,106],[435,105],[498,124],[558,170],[546,202],[474,210],[390,202],[326,184],[304,154]];
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }

  function drawLiveryStripes(g, w, h, skin) {
    var sx = w / 640, sy = h / 391;
    function band(x1, y1, x2, y2, width, color, alpha) {
      g.save();
      g.globalCompositeOperation = 'source-atop';
      g.globalAlpha = alpha === undefined ? 0.92 : alpha;
      g.strokeStyle = color; g.lineWidth = width; g.lineCap = 'butt';
      g.beginPath(); g.moveTo(x1 * sx, y1 * sy); g.lineTo(x2 * sx, y2 * sy); g.stroke();
      g.restore();
    }
    // Upper and lower main wing outer white panels (positions matched to the clean sprite).
    band(166, 32, 232, 96, 9, skin.stripe, 0.88);
    band(173, 26, 239, 90, 3.2, skin.stripe2 || skin.stripe, 0.88);
    band(166, 358, 232, 294, 9, skin.stripe, 0.88);
    band(173, 364, 239, 300, 3.2, skin.stripe2 || skin.stripe, 0.88);
    // Slim nose identification bar forward of canopy.
    band(574, 175, 582, 204, 4.5, skin.stripe, 0.88);
  }

  function getSilhouette(base, key) {
    var sk = key + '|sil';
    if (silhouettes[sk]) return silhouettes[sk];
    var c = document.createElement('canvas');
    c.width = base.width; c.height = base.height;
    var g = c.getContext('2d');
    g.drawImage(base, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, c.width, c.height);
    silhouettes[sk] = c;
    return c;
  }

  function hexPath(g, r) {
    g.beginPath();
    for (var i = 0; i < 6; i++) {
      var a = Math.PI / 3 * i + Math.PI / 6;
      var x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.closePath();
  }

  function drawPlume(g, x, y, len, dir, coreColor, outerColor, power) {
    var lg = unitPlumeGradient(g, coreColor, outerColor), halfH = 3.2 * power;
    g.save();
    g.translate(x, y); g.scale(dir * len, halfH);
    g.fillStyle = lg;
    g.beginPath();
    g.moveTo(0, -1); g.lineTo(1, 0); g.lineTo(0, 1);
    g.closePath();
    g.fill();
    g.restore();
  }

  function fallbackShip(g, kind, w, h, t) {
    var dir = kind === 'player' ? 1 : -1;
    g.fillStyle = kind === 'player' ? '#dbe8f3' : '#283347';
    g.beginPath();
    g.moveTo(dir * w * 0.48, 0);
    g.lineTo(dir * w * 0.12, -h * 0.28);
    g.lineTo(-dir * w * 0.35, -h * 0.46);
    g.lineTo(-dir * w * 0.42, -h * 0.15);
    g.lineTo(-dir * w * 0.42, h * 0.15);
    g.lineTo(-dir * w * 0.35, h * 0.46);
    g.lineTo(dir * w * 0.12, h * 0.28);
    g.closePath();
    g.fill();
    g.strokeStyle = kind === 'player' ? '#46e6ff' : '#ff5577';
    g.lineWidth = 2; g.stroke();
  }

  function drawShip(g, kind, cx, cy, w, opts) {
    opts = opts || {};
    kind = kind || 'player';
    var skin = opts.skin || DEFAULT_SKIN;
    var variant = opts.variant || (kind === 'enemy' && opts.jammer ? 'jammer' : 'base');
    var base = getBase(kind, skin, variant);
    var t = opts.time || 0;
    var h = base ? w * (base.height / base.width) : w * (kind === 'boss' ? 0.4 : 0.6);
    var key = kind + '|' + (skin.id || 'sky') + '|' + variant;
    var glowRgb = kind === 'boss' ? '255,186,74' : (kind === 'enemy' ? (variant === 'jammer' ? '174,118,255' : '255,70,102') : (skin.glow || '64,228,255'));
    if (opts.slow) glowRgb = '92,242,196';

    g.save();
    g.translate(cx, cy);
    g.rotate(opts.angle || 0);
    if (opts.alpha !== undefined) g.globalAlpha = opts.alpha;

    g.save();
    g.globalCompositeOperation = 'lighter';
    fillGlow(g, 0, h * 0.1, w * 0.62, w * 0.62, glowRgb, 0.12 + (opts.overdrive ? 0.12 : 0));

    var flick = 0.9 + Math.sin(t * 41 + cx * 0.03) * 0.12 + Math.sin(t * 73 + cy * 0.05) * 0.05;
    var thrust = (opts.thrust === undefined ? 1 : opts.thrust) * flick;
    if (kind === 'player') {
      var pLen = w * (opts.overdrive ? 0.48 : 0.28) * thrust;
      var flameOuter = opts.overdrive ? 'rgba(255,192,80,0.88)' : (skin.flame || 'rgba(55,214,255,0.75)');
      var flameCore = skin.id === 'ace' ? 'rgba(255,252,238,0.96)' : 'rgba(220,255,255,0.92)';
      drawPlume(g, -w * 0.39, -h * 0.13, pLen, -1, flameCore, flameOuter, w / 120);
      drawPlume(g, -w * 0.39, h * 0.13, pLen, -1, flameCore, flameOuter, w / 120);
    } else if (kind === 'boss') {
      for (var bi = -1; bi <= 1; bi++) {
        drawPlume(g, w * 0.43, bi * h * 0.11, w * 0.15 * thrust, 1, 'rgba(255,224,170,0.85)', 'rgba(255,90,70,0.65)', w / 240);
      }
    } else {
      drawPlume(g, w * 0.42, -h * 0.1, w * 0.17 * thrust, 1, 'rgba(255,205,185,0.85)', variant === 'jammer' ? 'rgba(175,110,255,0.7)' : 'rgba(255,65,92,0.72)', w / 110);
      drawPlume(g, w * 0.42, h * 0.12, w * 0.17 * thrust, 1, 'rgba(255,205,185,0.85)', variant === 'jammer' ? 'rgba(175,110,255,0.7)' : 'rgba(255,65,92,0.72)', w / 110);
    }
    g.restore();

    if (base) {
      g.drawImage(base, -w / 2, -h / 2, w, h);
      if (opts.flash > 0) {
        g.globalAlpha = (opts.alpha === undefined ? 1 : opts.alpha) * Math.min(0.85, opts.flash * 0.78);
        g.drawImage(getSilhouette(base, key), -w / 2, -h / 2, w, h);
        g.globalAlpha = opts.alpha === undefined ? 1 : opts.alpha;
      }
    } else {
      fallbackShip(g, kind, w, h, t);
    }

    if (opts.slow) {
      g.strokeStyle = 'rgba(92,242,196,0.62)';
      g.lineWidth = 1.2; g.setLineDash([5, 5]); g.lineDashOffset = -t * 24;
      g.beginPath(); g.ellipse(0, 0, w * 0.47, h * 0.43, 0, 0, 6.283); g.stroke();
      g.setLineDash([]);
    }

    if (opts.shield > 0) {
      var sCol = opts.jammer ? '185,140,255' : '255,205,98';
      g.save();
      g.strokeStyle = 'rgba(' + sCol + ',0.78)';
      g.lineWidth = Math.max(1.4, w / 150);
      g.setLineDash([18, 9]); g.lineDashOffset = -t * 32;
      g.beginPath(); g.ellipse(0, -h * 0.02, w * 0.53, Math.max(h * 0.68, w * 0.22), 0, 0, 6.283); g.stroke();
      g.setLineDash([]);
      g.fillStyle = 'rgba(' + sCol + ',0.05)';
      g.beginPath(); g.ellipse(0, -h * 0.02, w * 0.53, Math.max(h * 0.68, w * 0.22), 0, 0, 6.283); g.fill();
      g.restore();
    }

    if (opts.aegis > 0 || opts.shieldActive) {
      var pulse = 0.5 + 0.5 * Math.sin(t * 6);
      var r = w * 0.55;
      g.save();
      hexPath(g, r);
      g.fillStyle = 'rgba(64,228,255,0.075)';
      g.globalAlpha = g.globalAlpha * (0.7 + 0.6 * pulse);
      g.fill();
      g.strokeStyle = 'rgba(102,238,255,0.76)'; g.lineWidth = 1.6;
      g.stroke();
      g.rotate(t * 0.45);
      g.strokeStyle = 'rgba(255,200,105,0.42)'; g.lineWidth = 1.2;
      g.setLineDash([12, 18]);
      g.beginPath(); g.arc(0, 0, r * 1.08, 0, 6.283); g.stroke();
      g.restore();
    }
    g.restore();
  }

  function getHangarBg(g, w, h) {
    var cached = hangarBgs ? hangarBgs.get(g.canvas) : null;
    if (cached && cached.width === w && cached.height === h) return cached;
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var x = c.getContext('2d');
    var bg = x.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#091326'); bg.addColorStop(0.55, '#0c1d34'); bg.addColorStop(1, '#07101f');
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    var rg = x.createRadialGradient(w * 0.55, h * 0.45, 2, w * 0.55, h * 0.45, w * 0.48);
    rg.addColorStop(0, 'rgba(56,214,255,0.17)'); rg.addColorStop(1, 'rgba(56,214,255,0)');
    x.fillStyle = rg; x.fillRect(0, 0, w, h);
    var wideBanner = w / Math.max(1, h) > 2.35, ringX = wideBanner ? w * 0.62 : w * 0.55;
    x.save();
    x.strokeStyle = 'rgba(75,219,255,0.24)'; x.lineWidth = Math.max(1, w / 500);
    x.beginPath(); x.ellipse(ringX, h * 0.46, w * 0.23, h * 0.39, -0.18, 0, 6.283); x.stroke();
    x.setLineDash([4, 8]); x.strokeStyle = 'rgba(255,190,88,0.24)';
    x.beginPath(); x.ellipse(ringX, h * 0.46, w * 0.28, h * 0.46, -0.18, 0, 6.283); x.stroke();
    x.restore();
    var horizon = h * 0.78, vx, vy, gy, p;
    x.save();
    x.strokeStyle = 'rgba(74,191,232,0.13)'; x.lineWidth = 1; x.beginPath();
    for (vx = -w; vx < w * 2; vx += w * 0.11) { x.moveTo(w * 0.5 + (vx - w * 0.5) * 0.32, horizon); x.lineTo(vx, h); }
    for (gy = 0; gy < 5; gy++) { p = gy / 5; vy = horizon + (h - horizon) * p * p; x.moveTo(0, vy); x.lineTo(w, vy); }
    x.stroke(); x.restore();
    if (hangarBgs) hangarBgs.set(g.canvas, c);
    return c;
  }

  function drawHangar(canvas, time, skin) {
    if (!canvas) return;
    var g = canvas.getContext('2d'), w = canvas.width, h = canvas.height, t = time || 0;
    g.clearRect(0, 0, w, h);
    g.drawImage(getHangarBg(g, w, h), 0, 0);

    for (var bucket = 0; bucket < 2; bucket++) {
      g.fillStyle = bucket ? 'rgba(185,226,255,0.38)' : 'rgba(185,226,255,0.24)';
      g.beginPath();
      for (var i = 0; i < STAR_SEED.length; i++) {
        var s = STAR_SEED[i], sx = (s.x * w - t * s.sp) % w;
        if (sx < 0) sx += w;
        if ((s.r > 1.3 ? 1 : 0) === bucket) g.rect(sx, s.y * h * 0.8, s.r, s.r);
      }
      g.fill();
    }

    var wideBanner = w / Math.max(1, h) > 2.35;
    var fw = Math.min(w * 0.72, h * 1.55);
    var cx = wideBanner ? w * 0.62 : w * 0.54, cy = wideBanner ? h * 0.43 : h * 0.5;
    fw = wideBanner ? Math.min(w * 0.56, h * 1.38) : fw;
    drawShip(g, 'player', cx, cy + Math.sin(t * 2.1) * h * 0.035, fw, {
      skin: skin || DEFAULT_SKIN, time: t, angle: -0.03 + Math.sin(t * 1.3) * 0.025, thrust: 1.1
    });

    var scanX = ((t * 95) % (w + 120)) - 60;
    var c = gradStore(g), scan = c.hangarScan;
    if (!scan) {
      scan = g.createLinearGradient(0, 0, 1, 0);
      scan.addColorStop(0, 'rgba(90,230,255,0)'); scan.addColorStop(0.5, 'rgba(90,230,255,0.06)'); scan.addColorStop(1, 'rgba(90,230,255,0)');
      c.hangarScan = scan;
    }
    g.save(); g.translate(scanX - 25, 0); g.scale(50, 1);
    g.fillStyle = scan; g.fillRect(0, 0, 1, h);
    g.restore();
  }

  window.WS_SPRITES = { drawShip: drawShip, drawHangar: drawHangar, fillGlow: fillGlow, invalidate: invalidate };
})();
