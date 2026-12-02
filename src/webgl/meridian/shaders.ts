export const VERTEX = /* glsl */ `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  // Fullscreen triangle; vUv has origin top-left to match image space.
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = vec2(p.x, 1.0 - p.y);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

/**
 * Relighting of the hero poster with its own depth/mask (docs/planning TECH_ARCHITECTURE 6).
 * A band of light sweeps across; where it touches (inside the mask) the dark silhouette becomes the lit render and a
 * soft specular follows the depth-derived normal. Outside the mask only the global reveal mixes dark/lit (no seam).
 */
export const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;

uniform sampler2D uDark;
uniform sampler2D uLit;
uniform sampler2D uDepth;
uniform sampler2D uMask;
uniform vec2 uViewport;   // canvas px
uniform vec2 uImage;      // image px (1920x1080)
uniform vec2 uFocal;      // object-position 0..1
uniform float uSweep;     // 0..1 band position
uniform float uReveal;    // 0..1 global dark->lit mix
uniform float uIdle;      // 0..1 pointer-driven highlight after ignition
uniform vec2 uPointer;    // 0..1 in image space (damped on the CPU)
uniform float uK;         // depth->normal strength
uniform float uWidth;     // band width

const float PI = 3.14159265;

vec3 toLinear(vec3 c) { return pow(c, vec3(2.2)); }
vec3 toGamma(vec3 c) { return pow(max(c, vec3(0.0)), vec3(1.0 / 2.2)); }

void main() {
  float s = max(uViewport.x / uImage.x, uViewport.y / uImage.y);
  vec2 disp = uImage * s;
  vec2 off = (uViewport - disp) * uFocal;
  vec2 uv = (vUv * uViewport - off) / disp;
  uv = clamp(uv, vec2(0.0), vec2(1.0));

  vec3 dark = texture(uDark, uv).rgb;
  vec3 lit = texture(uLit, uv).rgb;
  float depth = texture(uDepth, uv).r;
  float mask = smoothstep(0.35, 0.65, texture(uMask, uv).r);

  // normal from depth, sampled two texels away (softens the faceting of the depth map)
  vec2 t = 2.0 / uImage;
  float dl = texture(uDepth, uv - vec2(t.x, 0.0)).r;
  float dr = texture(uDepth, uv + vec2(t.x, 0.0)).r;
  float du = texture(uDepth, uv - vec2(0.0, t.y)).r;
  float dd = texture(uDepth, uv + vec2(0.0, t.y)).r;
  vec3 n = normalize(vec3((dl - dr) * uK, (du - dd) * uK, 1.0));

  float sweepCenter = mix(0.30, 1.05, uSweep);
  float center = mix(sweepCenter, uPointer.x, uIdle);
  float band = exp(-pow((uv.x + (1.0 - depth) * 0.08 - center) / uWidth, 2.0));
  float intensity = mix(1.0, 0.55, uIdle);

  float ang = radians(mix(-78.0, -47.0, uSweep));
  vec3 L = normalize(vec3(cos(ang), -sin(ang), 0.75));
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float spec = pow(max(dot(n, H), 0.0), 32.0) * band * mask * 0.22 * intensity;

  // the band leaves a fading trail behind it (light lingers on the metal) before the global reveal completes
  float xs = uv.x + (1.0 - depth) * 0.08;
  float behind = max(center - xs, 0.0);
  float trail = step(0.0, center - xs) * exp(-behind / 0.28) * 0.45 * (1.0 - uIdle) * smoothstep(0.0, 0.06, uSweep);
  float touched = clamp(max(uReveal, max(band * 0.9, trail) * mask), 0.0, 1.0);
  vec3 base = mix(toLinear(dark), toLinear(lit), touched);
  base += spec * vec3(1.0, 0.96, 0.9);
  // idle highlight: a faint warm band on the lit poster that follows the pointer
  base += uIdle * band * mask * 0.05 * vec3(1.0, 0.96, 0.9);
  outColor = vec4(toGamma(base), 1.0);
}`;
