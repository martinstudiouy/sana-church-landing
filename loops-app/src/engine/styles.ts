// Cada estilo define `vec3 scene(vec2 p)`; p está centrado y normalizado por la altura.
export type StyleId =
  | 'gradiente'
  | 'luz'
  | 'bokeh'
  | 'particulas'
  | 'nubes'
  | 'humo'
  | 'ondas'
  | 'cielo'
  | 'grano'
  | 'geometria';

export interface StyleDef {
  id: StyleId;
  name: string;
  desc: string;
  glsl: string;
}

export const STYLES: StyleDef[] = [
  {
    id: 'gradiente',
    name: 'Gradiente fluido',
    desc: 'Colores que se mezclan lento, como tinta en agua.',
    glsl: /* glsl */ `
vec3 scene(vec2 p) {
  p = p / uScale * 0.62;
  vec2 q = vec2(lfbm(p, uR, 2, 0.0), lfbm(p + vec2(5.2, 1.3), uR, 2, 4.0));
  float n = lfbm(p + q * (0.35 + 0.9 * uIntensity), uR * 0.8, 3, 8.0);
  float t = 0.5 + n * (0.9 + 0.5 * uIntensity);
  return pal(smoothstep(0.0, 1.0, t));
}`,
  },
  {
    id: 'luz',
    name: 'Luz suave',
    desc: 'Resplandores grandes que flotan y se cruzan.',
    glsl: /* glsl */ `
vec3 scene(vec2 p) {
  float a = TAU * uPhase * uCycles;
  float asp = uRes.x / uRes.y;
  vec3 col = mix(uC[0], uC[1], 0.25) * 0.6;
  for (int i = 1; i < 5; i++) {
    float fi = float(i);
    float o = fi * 1.7 + uSeed;
    vec2 base = vec2(sin(o * 2.1) * 0.25 * asp, cos(o * 1.4) * 0.15);
    vec2 orbit = vec2(sin(a + o) * 0.42 * asp, cos(a + o * 1.3) * 0.28 + 0.1 * sin(2.0 * a + o));
    vec2 c = base + orbit * uAmp;
    float rad = (0.32 + 0.07 * sin(a + o * 0.7)) * uScale * (0.8 + 0.25 * fi / 4.0);
    vec2 d = p - c;
    col += uC[i] * exp(-dot(d, d) / (rad * rad)) * (0.3 + 0.7 * uIntensity) * (i == 4 ? 0.55 : 1.0);
  }
  col += 0.03 * ln(p * 1.5, uR, 2.0);
  return col / (1.0 + col * 0.35);
}`,
  },
  {
    id: 'bokeh',
    name: 'Bokeh',
    desc: 'Círculos de luz desenfocados que suben despacio.',
    glsl: /* glsl */ `
vec3 scene(vec2 p) {
  float a = TAU * uPhase * uCycles;
  float asp = uRes.x / uRes.y;
  vec3 col = mix(uC[0], uC[1], clamp(0.5 + p.y, 0.0, 1.0)) * 0.55;
  for (int i = 0; i < 38; i++) {
    float fi = float(i);
    vec4 h = hash4(fi * 7.13 + uSeed * 3.1);
    float rise = h.w > 0.45 ? 1.0 : 0.0;
    float y = -0.9 + 1.8 * fract(h.y + uPhase * rise);
    float x = (h.x - 0.5) * (asp + 0.4) + 0.06 * uAmp * sin(a + h.z * TAU);
    y += 0.05 * uAmp * cos(a + h.x * TAU);
    float r = mix(0.025, 0.13, h.z * h.z) * uScale;
    float d = length(p - vec2(x, y));
    float disc = smoothstep(r, r * 0.84, d);
    float ring = smoothstep(r * 0.72, r * 0.96, d) * disc;
    float tw = 0.6 + 0.4 * sin(2.0 * a + h.w * TAU);
    col += pal(0.35 + 0.65 * h.x) * (disc * 0.2 + ring * 0.16) * tw * (0.45 + uIntensity);
  }
  return col;
}`,
  },
  {
    id: 'particulas',
    name: 'Partículas',
    desc: 'Polvo de luz en tres profundidades, subiendo.',
    glsl: /* glsl */ `
vec3 layer(vec2 p, float dens, float period, float sizeF, float bright, float lid) {
  vec2 q = p * dens;
  q.y -= uPhase * period * uCycles; // se mueve un número entero de períodos: empalma
  vec2 cell = floor(q);
  vec2 f = fract(q);
  vec3 acc = vec3(0.0);
  float a = TAU * uPhase * uCycles;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 c = cell + vec2(float(i), float(j));
      vec2 cid = vec2(c.x, mod(c.y, period));
      vec4 h = hash4(cid.x * 127.1 + cid.y * 311.7 + lid * 13.0 + uSeed);
      if (h.w > 0.35 + 0.5 * uIntensity) continue;
      vec2 pos = vec2(float(i), float(j)) + 0.15 + 0.7 * h.xy
        + 0.15 * uAmp * vec2(sin(a + h.z * TAU), cos(a + h.w * TAU));
      float d = length(f - pos) / dens;
      float r = mix(0.0018, 0.0065, h.z) * sizeF * uScale;
      float core = smoothstep(r, 0.0, d);
      float halo = exp(-d * d / (r * r * 9.0)) * 0.35;
      float tw = 0.6 + 0.4 * sin(2.0 * a + h.x * TAU);
      acc += pal(0.45 + 0.55 * h.y) * (core + halo) * tw * bright;
    }
  }
  return acc;
}
vec3 scene(vec2 p) {
  vec3 col = mix(uC[0], uC[1], 0.5 + 0.5 * p.y) * 0.5;
  col += 0.04 * uC[2] * (0.5 + 0.5 * ln(p * 0.8, uR * 0.5, 3.0));
  col += layer(p, 16.0, 16.0, 0.7, 0.55, 1.0);
  col += layer(p, 9.0, 12.0, 1.0, 0.8, 2.0);
  col += layer(p, 5.0, 10.0, 1.5, 1.0, 3.0);
  return col;
}`,
  },
  {
    id: 'nubes',
    name: 'Nubes',
    desc: 'Capas de nubes suaves que cambian de forma.',
    glsl: /* glsl */ `
vec3 scene(vec2 p) {
  p /= uScale;
  vec3 sky = mix(uC[0], uC[1], clamp(0.5 + p.y * 0.8, 0.0, 1.0));
  float n1 = lfbm(p * vec2(1.0, 1.6) * 1.1, uR, 5, 0.0);
  float n2 = lfbm(p * vec2(0.7, 1.2) * 0.8 + 3.0, uR * 0.7, 4, 9.0);
  float c1 = smoothstep(-0.05, 0.45, n1 + 0.15 * uIntensity);
  float c2 = smoothstep(-0.1, 0.5, n2);
  vec3 col = mix(sky, uC[2], c2 * 0.55);
  col = mix(col, mix(uC[3], uC[4], clamp(n1 + 0.3, 0.0, 1.0)), c1 * (0.4 + 0.4 * uIntensity));
  return col;
}`,
  },
  {
    id: 'humo',
    name: 'Humo',
    desc: 'Volutas finas que se enroscan sobre fondo oscuro.',
    glsl: /* glsl */ `
vec3 scene(vec2 p) {
  p /= uScale;
  p *= 0.7;
  vec2 w = vec2(lfbm(p, uR, 3, 0.0), lfbm(p + 4.0, uR, 3, 5.0));
  vec2 q = p + w * (0.4 + 0.7 * uIntensity);
  float n = lfbm(q * vec2(0.9, 1.3), uR * 0.9, 4, 11.0);
  float ridge = pow(clamp(1.0 - abs(n * 1.4), 0.0, 1.0), 7.0);
  vec3 col = uC[0] * 0.9 + uC[1] * 0.25 * (0.5 + 0.5 * w.y);
  col += mix(uC[2], uC[4], ridge) * ridge * (0.45 + 0.6 * uIntensity) * (0.55 + 0.45 * smoothstep(0.7, -0.5, p.y));
  return col;
}`,
  },
  {
    id: 'ondas',
    name: 'Ondas',
    desc: 'Líneas de luz que ondulan como agua.',
    glsl: /* glsl */ `
vec3 scene(vec2 p) {
  float a = TAU * uPhase * uCycles;
  vec2 s = p / uScale;
  vec3 col = mix(uC[0], uC[1], clamp(0.6 - s.y * 0.8, 0.0, 1.0)) * 0.7;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float o = fi * 1.31 + uSeed;
    float y = -0.32 + fi * 0.12
      + uAmp * 0.06 * sin(s.x * (1.6 + fi * 0.35) + a + o)
      + 0.03 * sin(s.x * (3.1 + fi * 0.2) - 2.0 * a + o * 2.0)
      + 0.04 * ln(vec2(s.x * 0.8, fi), uR * 0.6, o);
    float dist = s.y - y;
    float line = exp(-abs(dist) * 120.0) * 0.6 + exp(-abs(dist) * 18.0) * 0.12;
    float fill = smoothstep(0.0, -0.25, dist) * 0.05;
    col += pal(0.3 + fi / 7.0) * (line * (0.45 + 0.8 * uIntensity) + fill);
  }
  return col;
}`,
  },
  {
    id: 'cielo',
    name: 'Cielo / amanecer',
    desc: 'Un sol que respira sobre el horizonte.',
    glsl: /* glsl */ `
vec3 scene(vec2 p) {
  float a = TAU * uPhase * uCycles;
  vec2 s = p / uScale;
  vec2 sun = vec2(0.0, -0.18 + 0.02 * sin(a) * uAmp);
  vec3 sky = mix(uC[3], uC[1], smoothstep(-0.35, 0.15, s.y));
  sky = mix(sky, uC[0], smoothstep(0.1, 0.55, s.y));
  float d = length(s - sun);
  float glow = exp(-d * d / 0.05) * (0.6 + 0.4 * uIntensity) * (0.9 + 0.1 * sin(a));
  float core = smoothstep(0.075, 0.06, d);
  vec2 rel = s - sun;
  float ang = atan(rel.y, rel.x);
  float rays = pow(0.5 + 0.5 * sin(ang * 14.0 + 0.4 * sin(a)), 6.0) * exp(-d * 2.5) * 0.25 * uIntensity;
  float cl = lfbm(s * vec2(0.9, 4.0), uR * 0.8, 4, 3.0);
  float clouds = smoothstep(0.05, 0.5, cl) * smoothstep(0.5, 0.0, abs(s.y + 0.05));
  vec3 col = sky + uC[4] * glow * 0.6 + uC[4] * core * 0.8 + uC[3] * rays;
  col = mix(col, mix(uC[2], uC[4], 0.3 + 0.4 * glow), clouds * 0.45);
  col *= mix(0.55, 1.0, smoothstep(-0.5, -0.2, s.y));
  return col;
}`,
  },
  {
    id: 'grano',
    name: 'Textura de grano',
    desc: 'Fondo sobrio con grano de película.',
    glsl: /* glsl */ `
vec3 scene(vec2 p) {
  vec2 s = p / uScale;
  float n = lfbm(s * 0.7, uR * 0.6, 2, 0.0);
  vec3 col = pal(clamp(0.4 + 0.4 * n + 0.25 * s.y, 0.0, 1.0) * 0.8);
  float fr = mod(uFrame, 997.0);
  col += (hash12(gl_FragCoord.xy + fr * vec2(13.1, 7.7)) - 0.5) * (0.04 + 0.1 * uIntensity);
  vec2 cell = floor(gl_FragCoord.xy / (uRes.y / 140.0));
  if (hash12(cell + fr * 3.3) > 0.9992) col += 0.2 * uIntensity;
  float a = TAU * uPhase * uCycles;
  vec2 c = vec2(0.6 * sin(a), 0.3 * cos(a)) * uAmp;
  col += uC[3] * exp(-dot(s - c, s - c) / 0.15) * 0.16 * uIntensity;
  return col;
}`,
  },
  {
    id: 'geometria',
    name: 'Geometría',
    desc: 'Hexágonos finos que giran en silencio.',
    glsl: /* glsl */ `
float sdHex(vec2 p, float r) {
  const vec3 k = vec3(-0.866025404, 0.5, 0.577350269);
  p = abs(p);
  p -= 2.0 * min(dot(k.xy, p), 0.0) * k.xy;
  p -= vec2(clamp(p.x, -k.z * r, k.z * r), r);
  return length(p) * sign(p.y);
}
vec3 scene(vec2 p) {
  float a = TAU * uPhase * uCycles;
  vec2 s = p / uScale;
  vec3 col = mix(uC[0], uC[1], 0.4 * exp(-dot(s, s) * 2.0));
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    // giro de 60° por vuelta: el hexágono queda igual, empalma
    float rot = a / 6.0 * (mod(fi, 2.0) < 0.5 ? 1.0 : -1.0);
    float c = cos(rot), sn = sin(rot);
    vec2 q = mat2(c, -sn, sn, c) * s;
    float r = 0.07 + fi * 0.085 + 0.012 * uAmp * sin(a + fi * 0.9);
    float d = abs(sdHex(q, r));
    float line = smoothstep(0.004, 0.0, d) * 0.9 + exp(-d * 60.0) * 0.25;
    col += pal(0.35 + fi / 10.0) * line * (0.25 + 0.6 * uIntensity) * (0.6 + 0.4 * sin(a + fi));
  }
  col += uC[3] * exp(-dot(s, s) * 14.0) * 0.25;
  return col;
}`,
  },
];

export const STYLE_BY_ID: Record<StyleId, StyleDef> = Object.fromEntries(
  STYLES.map((s) => [s.id, s]),
) as Record<StyleId, StyleDef>;
