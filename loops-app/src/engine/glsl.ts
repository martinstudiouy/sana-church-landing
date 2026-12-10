// Fragmentos GLSL compartidos.
// Regla de oro: toda animación depende de uPhase ∈ [0,1). En phase = 1 la imagen
// es idéntica a phase = 0, por eso el loop empalma sin corte.
//  - El ruido se recorre sobre un círculo en 4D: snoise(x, y, R·cos(2πφ), R·sin(2πφ)).
//  - Órbitas, giros y parpadeos usan múltiplos enteros de 2πφ (uCycles es entero).

export const VERT = /* glsl */ `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

export const COMMON = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uRes;
uniform float uPhase;
uniform float uR;        // radio del círculo de ruido (velocidad continua)
uniform float uCycles;   // vueltas enteras por loop
uniform float uAmp;      // amplitud de órbitas
uniform vec3 uC[5];      // paleta de oscuro a claro
uniform float uIntensity;
uniform float uScale;
uniform float uSeed;
uniform float uFrame;
out vec4 outColor;
#define TAU 6.28318530718

vec3 pal(float t) {
  t = clamp(t, 0.0, 1.0) * 4.0;
  float i = min(floor(t), 3.0);
  float f = t - i;
  int k = int(i);
  return mix(uC[k], uC[k + 1], f * f * (3.0 - 2.0 * f));
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec4 hash4(float n) {
  return fract(sin(vec4(n, n + 1.0, n + 2.0, n + 3.0)) * vec4(43758.5453, 22578.1459, 19642.3490, 47453.5453));
}

// Simplex noise 4D (Ashima Arts / Stefan Gustavson, licencia MIT)
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
float mod289(float x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
float permute(float x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
float taylorInvSqrt(float r) { return 1.79284291400159 - 0.85373472095314 * r; }
vec4 grad4(float j, vec4 ip) {
  const vec4 ones = vec4(1.0, 1.0, 1.0, -1.0);
  vec4 p, s;
  p.xyz = floor(fract(vec3(j) * ip.xyz) * 7.0) * ip.z - 1.0;
  p.w = 1.5 - dot(abs(p.xyz), ones.xyz);
  s = vec4(lessThan(p, vec4(0.0)));
  p.xyz = p.xyz + (s.xyz * 2.0 - 1.0) * s.www;
  return p;
}
float snoise(vec4 v) {
  const vec4 C = vec4(0.138196601125011, 0.276393202250021, 0.414589803375032, -0.447213595499958);
  vec4 i = floor(v + dot(v, vec4(0.309016994374947451)));
  vec4 x0 = v - i + dot(i, C.xxxx);
  vec4 i0;
  vec3 isX = step(x0.yzw, x0.xxx);
  vec3 isYZ = step(x0.zww, x0.yyz);
  i0.x = isX.x + isX.y + isX.z;
  i0.yzw = 1.0 - isX;
  i0.y += isYZ.x + isYZ.y;
  i0.zw += 1.0 - isYZ.xy;
  i0.z += isYZ.z;
  i0.w += 1.0 - isYZ.z;
  vec4 i3 = clamp(i0, 0.0, 1.0);
  vec4 i2 = clamp(i0 - 1.0, 0.0, 1.0);
  vec4 i1 = clamp(i0 - 2.0, 0.0, 1.0);
  vec4 x1 = x0 - i1 + C.xxxx;
  vec4 x2 = x0 - i2 + C.yyyy;
  vec4 x3 = x0 - i3 + C.zzzz;
  vec4 x4 = x0 + C.wwww;
  i = mod289(i);
  float j0 = permute(permute(permute(permute(i.w) + i.z) + i.y) + i.x);
  vec4 j1 = permute(permute(permute(permute(
        i.w + vec4(i1.w, i2.w, i3.w, 1.0))
      + i.z + vec4(i1.z, i2.z, i3.z, 1.0))
      + i.y + vec4(i1.y, i2.y, i3.y, 1.0))
      + i.x + vec4(i1.x, i2.x, i3.x, 1.0));
  vec4 ip = vec4(1.0 / 294.0, 1.0 / 49.0, 1.0 / 7.0, 0.0);
  vec4 p0 = grad4(j0, ip);
  vec4 p1 = grad4(j1.x, ip);
  vec4 p2 = grad4(j1.y, ip);
  vec4 p3 = grad4(j1.z, ip);
  vec4 p4 = grad4(j1.w, ip);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  p4 *= taylorInvSqrt(dot(p4, p4));
  vec3 m0 = max(0.6 - vec3(dot(x0, x0), dot(x1, x1), dot(x2, x2)), 0.0);
  vec2 m1 = max(0.6 - vec2(dot(x3, x3), dot(x4, x4)), 0.0);
  m0 = m0 * m0; m1 = m1 * m1;
  return 49.0 * (dot(m0 * m0, vec3(dot(p0, x0), dot(p1, x1), dot(p2, x2)))
               + dot(m1 * m1, vec2(dot(p3, x3), dot(p4, x4))));
}

// Ruido cíclico: recorre un círculo de radio r en las dimensiones z,w.
float ln(vec2 p, float r, float off) {
  float a = TAU * uPhase;
  return snoise(vec4(p, r * cos(a) + off + uSeed * 1.37, r * sin(a) + off * 1.7 - uSeed));
}
float lfbm(vec2 p, float r, int oct, float off) {
  float s = 0.0, amp = 0.5;
  for (int i = 0; i < 6; i++) {
    if (i >= oct) break;
    s += amp * ln(p, r, off + float(i) * 3.1);
    p = p * 2.02 + vec2(1.3, -0.7);
    amp *= 0.5;
  }
  return s;
}
`;

export const SCENE_MAIN = /* glsl */ `
void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  outColor = vec4(max(scene(p), 0.0), 1.0);
}`;

export const BLUR_FS = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uRes;
uniform vec2 uDir;
out vec4 outColor;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 c = texture(uTex, uv).rgb * 0.2270270270;
  c += texture(uTex, uv + uDir * 1.3846153846).rgb * 0.3162162162;
  c += texture(uTex, uv - uDir * 1.3846153846).rgb * 0.3162162162;
  c += texture(uTex, uv + uDir * 3.2307692308).rgb * 0.0702702703;
  c += texture(uTex, uv - uDir * 3.2307692308).rgb * 0.0702702703;
  outColor = vec4(c, 1.0);
}`;

export const COMPOSITE_FS = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uLogo;
uniform vec2 uRes;
uniform float uPhase;
uniform float uFrame;
uniform float uBrightness;
uniform float uVignette;
uniform float uGrain;
uniform float uCalm;
uniform float uLogoOn;
uniform float uLogoSize;
uniform float uLogoGlow;
uniform float uLogoAspect;
uniform float uLogoTintOn;
uniform vec3 uLogoTint;
uniform vec3 uGlowColor;
out vec4 outColor;
#define TAU 6.28318530718
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 col = texture(uScene, uv).rgb;

  col *= exp2((uBrightness - 0.5) * 2.4);

  // Modo letras: menos contraste y saturación, más oscuro
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(col, vec3(l), uCalm * 0.25);
  col = mix(col, vec3(0.5 * l + 0.02), uCalm * 0.25);
  col *= 1.0 - 0.35 * uCalm;

  vec2 q = uv - 0.5;
  float vig = smoothstep(0.85, 0.25, length(q * vec2(1.0, 1.1)) * 1.15);
  col *= mix(1.0, vig, uVignette);

  if (uLogoOn > 0.5) {
    float a = TAU * uPhase;
    vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
    float lw = uLogoSize * min(uRes.x / uRes.y, 1.0);
    float breathe = 1.0 + 0.02 * sin(a);
    vec2 size = vec2(lw, lw / uLogoAspect) * breathe;
    float g = exp(-dot(p, p) / (lw * lw * 0.22)) * uLogoGlow * (0.8 + 0.2 * sin(a + 1.0));
    col += uGlowColor * g * 0.55;
    vec2 luv = p / size + 0.5;
    luv.y = 1.0 - luv.y;
    if (luv.x >= 0.0 && luv.x <= 1.0 && luv.y >= 0.0 && luv.y <= 1.0) {
      vec4 t = texture(uLogo, luv);
      vec3 lc = mix(t.rgb, uLogoTint, uLogoTintOn);
      col = mix(col, lc, t.a * (0.9 + 0.1 * sin(a)));
    }
  }

  float fr = mod(uFrame, 997.0);
  col += (hash12(gl_FragCoord.xy + fr * vec2(37.0, 17.0)) - 0.5) * uGrain * 0.16;
  // dithering para evitar banding en los degradados al codificar
  col += (hash12(gl_FragCoord.xy * 1.31 + fr * 3.7) - 0.5) / 255.0;
  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;
