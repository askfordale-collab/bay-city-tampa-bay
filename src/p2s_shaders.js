
/* =====================================================================================
   2b. REALISM SHADER LIBRARY (pure GLSL strings — no THREE dependency, so they can be
       compile-tested and previewed in a raw WebGL2 harness)
       · physically based atmosphere (Rayleigh + Mie single scattering)
       · volumetric cumulus + cirrus clouds (ray-marched, sun/ambient lit, silver lining)
       · sky dome (sun disk, moon, stars, lightning), ocean, rain streaks, wet-street light streaks
       · post FX: SSAO, crepuscular god rays, composite (AO · rays · motion blur · DOF), cinematic grade
       · chunk patches for three's built-in materials: height fog, wet surfaces & puddles, wind sway
   ===================================================================================== */
const GLSL_COMMON = `
float gIGN(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float gHash13(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
uniform sampler2D uNoiseTex;
// value noise via a 256² RG texture (G = R shifted by (37,17)) — one fetch per 3D sample
float gNoise3(vec3 x){ vec3 p = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  vec2 uv = (p.xy + vec2(37.0, 17.0) * p.z) + f.xy; vec2 rg = textureLod(uNoiseTex, (uv + 0.5) / 256.0, 0.0).xy; return mix(rg.x, rg.y, f.z); }
`;
const GLSL_ATMOS = `
const float A_PI = 3.14159265;
const float A_RP = 6371e3, A_RA = 6471e3, A_SHR = 8e3, A_SHM = 1.2e3, A_KM = 21e-6;
const vec3 A_KR = vec3(5.5e-6, 13.0e-6, 22.4e-6);
vec2 aRsi(vec3 r0, vec3 rd, float sr){ float b = 2.0 * dot(rd, r0), c = dot(r0, r0) - sr * sr, d = b * b - 4.0 * c; if (d < 0.0) return vec2(1e5, -1e5); d = sqrt(d); return vec2((-b - d) * 0.5, (-b + d) * 0.5); }
// single scattering toward the eye along r (unit), for a light along pSun with intensity iSun
vec3 atmosphere(vec3 r, vec3 pSun, float iSun){
  vec3 r0 = vec3(0.0, A_RP + 10.0, 0.0);
  vec2 p = aRsi(r0, r, A_RA); if (p.x > p.y) return vec3(0.0);
  vec2 pl = aRsi(r0, r, A_RP); if (pl.x > 0.0 && pl.x < p.y) p.y = pl.x;
  float iStep = (p.y - max(p.x, 0.0)) / 12.0, iTime = 0.0, iOdR = 0.0, iOdM = 0.0;
  vec3 totR = vec3(0.0), totM = vec3(0.0);
  float mu = dot(r, pSun), mumu = mu * mu, g = 0.76, gg = g * g;
  float pR = 3.0 / (16.0 * A_PI) * (1.0 + mumu);
  float pM = 3.0 / (8.0 * A_PI) * ((1.0 - gg) * (mumu + 1.0)) / (pow(1.0 + gg - 2.0 * mu * g, 1.5) * (2.0 + gg));
  for (int i = 0; i < 12; i++) {
    vec3 iPos = r0 + r * (iTime + iStep * 0.5);
    float iH = length(iPos) - A_RP, odR = exp(-iH / A_SHR) * iStep, odM = exp(-iH / A_SHM) * iStep;
    iOdR += odR; iOdM += odM;
    float jStep = aRsi(iPos, pSun, A_RA).y / 6.0, jTime = 0.0, jOdR = 0.0, jOdM = 0.0;
    for (int j = 0; j < 6; j++) { vec3 jPos = iPos + pSun * (jTime + jStep * 0.5); float jH = max(length(jPos) - A_RP, -400.0); jOdR += exp(-jH / A_SHR) * jStep; jOdM += exp(-jH / A_SHM) * jStep; jTime += jStep; }
    vec3 attn = exp(-(A_KM * 1.1 * (iOdM + jOdM) + A_KR * (iOdR + jOdR)));
    totR += odR * attn; totM += odM * attn; iTime += iStep;
  }
  vec3 c = iSun * (pR * A_KR * totR + pM * A_KM * totM);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722)), hz = exp(-max(r.y, 0.0) * 9.0) * 0.55;
  return mix(c, vec3(l) * vec3(0.9, 0.97, 1.08), hz);
}
`;
const GLSL_CLOUDS = `
uniform float uCloudCover, uCloudDens, uFlash, uCirrus;
uniform vec2 uCloudOff;
uniform vec3 uLightDir, uSunLight, uSkyAmb, uGroundAmb;
const float C_H0 = 1500.0, C_H1 = 3300.0;
float cMap(vec2 xz){ vec2 q = xz * 0.000105 + uCloudOff;
  return gNoise3(vec3(q, 0.5)) * 0.5 + gNoise3(vec3(q * 2.13, 2.5)) * 0.3 + gNoise3(vec3(q * 4.37, 4.5)) * 0.2; }
float cDensity(vec3 p, bool hi){
  float h = clamp((p.y - C_H0) / (C_H1 - C_H0), 0.0, 1.0);
  float thr = mix(0.74, 0.16, uCloudCover);
  float base = clamp((cMap(p.xz) - thr) / (1.0 - thr), 0.0, 1.0);
  float topH = mix(0.3, 1.0, sqrt(base));
  float d = base * smoothstep(0.0, 0.07, h) * (1.0 - smoothstep(topH * 0.55, topH, h));
  if (hi && d > 0.0) { vec3 q = p * 0.00105 + vec3(uCloudOff.x * 7.0, 0.0, uCloudOff.y * 7.0);
    float er = gNoise3(q) * 0.5 + gNoise3(q * 2.9) * 0.3 + gNoise3(q * 7.7) * 0.2;
    d = clamp(d * 1.6 - er * (0.42 + 0.3 * h) * (1.0 - 0.55 * smoothstep(0.75, 1.0, uCloudCover)), 0.0, 1.0); }
  return d;
}
float hgN(float c, float g){ float gg = g * g; return (1.0 - gg) / pow(1.0 + gg - 2.0 * g * c, 1.5); }
vec4 renderClouds(vec3 dir, float jit, int steps){
  vec3 L = vec3(0.0); float T = 1.0;
  if (dir.y < 0.012) return vec4(L, T);
  // high cirrus veil
  if (uCirrus > 0.0) { vec2 cp = dir.xz / (dir.y + 0.12) * 0.55 + uCloudOff * 2.5;
    float c = gNoise3(vec3(cp * vec2(1.0, 1.9), 7.0)) * 0.55 + gNoise3(vec3(cp * vec2(2.7, 4.1), 9.0)) * 0.3 + gNoise3(vec3(cp * 6.3, 3.0)) * 0.15;
    c = smoothstep(0.58, 0.92, c) * uCirrus * (1.0 - 0.9 * uCloudCover) * smoothstep(0.02, 0.3, dir.y);
    L += (uSunLight * (0.5 + 1.5 * hgN(dot(dir, uLightDir), 0.5) * 0.1) + uSkyAmb * 0.8) * c * 0.35; T *= 1.0 - c * 0.35; }
  if (uCloudCover < 0.01) return vec4(L, T);
  float t0 = C_H0 / dir.y, t1 = C_H1 / dir.y;
  if (t0 > 70000.0) return vec4(L, T);
  t1 = min(t1, t0 + 14000.0);
  float dt = (t1 - t0) / float(steps), mu = dot(dir, uLightDir);
  float ph = mix(hgN(mu, 0.62), hgN(mu, -0.18), 0.45);
  float sigma = 0.011 * uCloudDens;
  for (int i = 0; i < 64; i++) {
    if (i >= steps) break;
    vec3 p = dir * (t0 + (float(i) + jit) * dt);
    float d = cDensity(p, true);
    if (d > 0.003) {
      float ld = 0.0;
      for (int j = 1; j <= 3; j++) ld += cDensity(p + uLightDir * (float(j * j) * 110.0), false);
      float beer = exp(-ld * 160.0 * sigma) * 0.85 + exp(-ld * 40.0 * sigma) * 0.15;
      float powder = 1.0 - exp(-d * 3.0);
      float h = clamp((p.y - C_H0) / (C_H1 - C_H0), 0.0, 1.0);
      vec3 amb = mix(uGroundAmb, uSkyAmb, smoothstep(0.0, 0.9, h)) * (0.55 + 0.45 * h);
      vec3 S = uSunLight * beer * ph * mix(0.55, 1.0, powder) + amb + vec3(0.85, 0.9, 1.0) * uFlash * (1.0 - h * 0.5);
      float dT = exp(-d * sigma * dt);
      L += T * S * (1.0 - dT); T *= dT;
      if (T < 0.02) break;
    }
  }
  float fade = exp(-t0 * 0.000042 * (1.0 - 0.9 * smoothstep(0.55, 0.95, uCloudCover)));
  return vec4(L * fade, mix(1.0, T, fade));
}
`;
/* sky sphere rendered into the cubemap (atmosphere + clouds; alpha = cloud transmittance) */
const SKYCUBE_VERT = `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SKYCUBE_FRAG = GLSL_COMMON + GLSL_ATMOS + GLSL_CLOUDS + `
uniform vec3 uSunDir, uMoonDir, uNightCol, uGlowCol, uGroundCol; uniform float uSunI, uMoonI, uAtmScale, uSteps, uSeed;
varying vec3 vDir;
void main(){
  vec3 d = normalize(vDir);
  vec3 dh = normalize(vec3(d.x, max(d.y, 0.0015), d.z));
  vec3 sky = vec3(0.0);
  if (uSunI > 0.0) sky += atmosphere(dh, uSunDir, uSunI) * uAtmScale;
  if (uMoonI > 0.0) sky += atmosphere(dh, uMoonDir, uMoonI) * uAtmScale;
  sky += uNightCol * (0.35 + 0.65 * (1.0 - dh.y)) + uGlowCol * exp(-dh.y * 9.0);
  sky = mix(sky, uGroundCol, smoothstep(0.0, -0.035, d.y));
  sky = mix(sky, uSkyAmb * 1.35 + uGlowCol, smoothstep(0.6, 1.0, uCloudCover) * 0.85 * smoothstep(-0.05, 0.0, d.y));
  vec4 cl = renderClouds(d, gIGN(gl_FragCoord.xy + uSeed) , int(uSteps));
  gl_FragColor = vec4(sky * cl.a + cl.rgb, cl.a);
}`;
/* visible sky dome (samples the cubemap, adds crisp sun disk / moon / stars / lightning) */
const SKYDOME_VERT = `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p; gl_Position.z = p.w * 0.99999; }`;
const SKYDOME_FRAG = `
uniform samplerCube uSkyCube; uniform vec3 uSunDir, uMoonDir, uSunDiskCol; uniform float uNight, uTime, uFlash, uStarI;
varying vec3 vDir;
float gHash13(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
void main(){
  vec3 d = normalize(vDir);
  vec4 s = texture(uSkyCube, d); vec3 col = s.rgb; float T = s.a;
  float sd = dot(d, uSunDir);
  col += uSunDiskCol * smoothstep(0.999905, 0.99996, sd) * T;
  col += uSunDiskCol * 0.0025 * pow(max(sd, 0.0), 700.0) * T;
  float md = dot(d, uMoonDir);
  col += vec3(0.85, 0.9, 1.0) * (smoothstep(0.99986, 0.99993, md) * 0.9 + pow(max(md, 0.0), 1800.0) * 0.06) * uNight * T;
  if (uNight > 0.01 && d.y > 0.0) { vec3 sp = floor(d * 320.0); float h = gHash13(sp);
    float tw = 0.65 + 0.35 * sin(uTime * 2.7 + h * 113.0);
    col += vec3(0.95, 0.97, 1.0) * step(0.9972, h) * tw * uStarI * uNight * T * smoothstep(0.02, 0.25, d.y) * (h - 0.9972) * 357.0; }
  col += vec3(0.75, 0.8, 1.0) * uFlash * (1.0 - T) * 2.2;
  gl_FragColor = vec4(col, 1.0);
}`;
/* ocean */
const OCEAN_VERT = `varying vec3 vWorld;
#include <fog_pars_vertex>
void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vWorld = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`;
const OCEAN_FRAG = `uniform float uTime, uAmbient, uNight, uRain;
uniform sampler2D uNormal, uShore; uniform samplerCube uSkyCube; uniform vec4 uShoreRect;
uniform vec3 uSunDir, uSunColor, uDeep, uShallow, uCity, uSkyTint;
varying vec3 vWorld;
#include <fog_pars_fragment>
float gHashR(vec2 q){ return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 p = vWorld.xz; float t = uTime;
  vec3 n1 = texture(uNormal, p * 0.031 + vec2(t * 0.011, t * 0.007)).xyz * 2.0 - 1.0;
  vec3 n2 = texture(uNormal, p * 0.0093 - vec2(t * 0.006, -t * 0.004)).xyz * 2.0 - 1.0;
  vec3 n3 = texture(uNormal, p * 0.13 + vec2(-t * 0.028, t * 0.021)).xyz * 2.0 - 1.0;
  vec3 n4 = texture(uNormal, p * 0.0021 + vec2(t * 0.0017, t * 0.0011)).xyz * 2.0 - 1.0;
  vec3 V = normalize(cameraPosition - vWorld); float dist = length(cameraPosition - vWorld);
  float detail = 1.0 / (1.0 + dist * 0.004);
  vec2 nn = n1.xy + n2.xy * 1.5 + n3.xy * 0.6 * detail + n4.xy * 1.2;
  vec3 N = normalize(vec3(nn.x * 0.42, 2.2, nn.y * 0.42));
  if (uRain > 0.0) { vec2 rc = floor(p * 1.6); float rh = gHashR(rc); float ph = fract(t * 1.3 + rh); vec2 rl = fract(p * 1.6) - 0.5 - (vec2(gHashR(rc + 7.0), gHashR(rc + 3.0)) - 0.5) * 0.5;
    float rr = length(rl); float ring = sin(rr * 40.0 - ph * 18.0) * exp(-rr * 9.0) * (1.0 - ph) * uRain * detail;
    N = normalize(N + vec3(rl.x, 0.0, rl.y) * ring * 1.5); }
  float NV = max(dot(N, V), 0.0);
  float fres = 0.02 + 0.98 * pow(1.0 - NV, 5.0);
  vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.01;
  vec3 sky = textureLod(uSkyCube, normalize(R), 0.0).rgb * uSkyTint;
  float sd = max(dot(normalize(R), uSunDir), 0.0);
  float rough = 0.0025 + dist * 0.000012;
  float spec = pow(sd, 1.0 / rough) * (0.6 / (rough * 60.0)) + pow(sd, 90.0) * 0.25;
  vec2 suv = (p - uShoreRect.xy) / uShoreRect.zw; float shore = texture(uShore, suv).r;
  float shallow = smoothstep(0.05, 0.8, shore);
  float sss = 0.5 + 0.5 * max(uSunDir.y, 0.0);
  vec3 body = mix(uDeep, uShallow, shallow) * uAmbient * sss;
  vec3 col = mix(body, sky, fres);
  col += uSunColor * spec;
  col += uCity * uNight * 0.08 * smoothstep(0.15, 0.85, shore) * (0.55 + 0.45 * n1.x) * (0.5 + fres);
  float fn = texture(uNormal, p * 0.07 + vec2(t * 0.02, -t * 0.013)).z;
  float band = smoothstep(0.42, 0.62, shore) * (1.0 - smoothstep(0.8, 0.97, shore));
  float wave = 0.5 + 0.5 * sin(t * 1.3 - shore * 22.0 + fn * 6.0);
  float foam = clamp(band * smoothstep(0.35, 0.85, wave + fn * 0.35), 0.0, 1.0);
  col = mix(col, vec3(0.9, 0.93, 0.95) * (0.15 + 0.85 * uAmbient), foam * 0.8);
  gl_FragColor = vec4(col, 1.0);
  #include <fog_fragment>
}`;
/* rain streaks (instanced, wrap around the camera) */
const RAIN_VERT = `attribute vec4 aSeed; uniform vec3 uCam; uniform float uTime, uRain, uBox; uniform vec2 uWind;
varying vec2 vQ; varying float vF;
void main(){
  float sp = 10.0 + fract(aSeed.x * 91.7) * 4.0;
  vec3 vel = vec3(uWind.x, -sp, uWind.y);
  vec3 p = aSeed.xyz * uBox + vel * uTime;
  p = mod(p - uCam + uBox * 0.5, uBox) + uCam - uBox * 0.5;
  vec3 vd = normalize(vel); vec3 tc = cameraPosition - p; float dc = length(tc);
  vec3 side = normalize(cross(vd, tc / max(dc, 0.01)));
  float len = 0.45 + fract(aSeed.y * 53.1) * 0.5;
  vec3 wp = p + side * position.x * 0.011 * (1.0 + dc * 0.03) - vd * position.y * len;
  vQ = position.xy; vF = smoothstep(0.4, 1.6, dc) * (1.0 - smoothstep(uBox * 0.3, uBox * 0.5, dc));
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
  if (aSeed.w > uRain) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
const RAIN_FRAG = `uniform vec3 uRainCol; varying vec2 vQ; varying float vF;
void main(){ float a = (1.0 - abs(vQ.x)) * smoothstep(0.0, 0.25, vQ.y) * (1.0 - smoothstep(0.55, 1.0, vQ.y)) * vF; gl_FragColor = vec4(uRainCol * a, a); }`;
/* wet-street light streaks: elongated reflections of lamps / car lights toward the camera */
const STREAK_VERT = `attribute vec4 aLight; attribute vec4 aCol; uniform float uWet, uTime;
varying vec2 vQ; varying vec3 vCol; varying float vI;
void main(){
  vec3 g = vec3(aLight.x, aLight.w + 0.035, aLight.z); float hl = max(aLight.y - aLight.w, 0.3);
  vec2 dc = cameraPosition.xz - g.xz; float D = length(dc); vec2 dir = dc / max(D, 0.01);
  float hc = max(cameraPosition.y - g.y, 0.5);
  float c = D * hl / (hl + hc);
  float len = clamp(D * 0.22 + hl * 1.2, 2.0, 18.0) * (0.6 + 0.4 * uWet);
  float w = 0.35 + hl * 0.08;
  vec2 side = vec2(-dir.y, dir.x);
  vec2 xz = g.xz + dir * (c + position.y * len) + side * position.x * w * (1.0 + abs(position.y) * 0.6);
  vQ = position.xy; vCol = aCol.rgb; vI = aCol.a * uWet * smoothstep(3.0, 9.0, D) * (1.0 - smoothstep(110.0, 160.0, D));
  gl_Position = projectionMatrix * viewMatrix * vec4(xz.x, g.y, xz.y, 1.0);
}`;
const STREAK_FRAG = `uniform float uTime; varying vec2 vQ; varying vec3 vCol; varying float vI;
void main(){ float a = exp(-vQ.x * vQ.x * 5.0) * exp(-vQ.y * vQ.y * 2.2);
  a *= 0.75 + 0.25 * sin(vQ.y * 23.0 + uTime * 3.0 + vQ.x * 4.0);
  gl_FragColor = vec4(vCol * a * vI, 1.0); }`;
/* ---------- post-processing ---------- */
const FSQ_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const GLSL_DEPTH = `
uniform sampler2D tDepth; uniform vec4 uProj; // P00, P11, near, far
float linZ(float d){ float z = d * 2.0 - 1.0; return 2.0 * uProj.z * uProj.w / (uProj.w + uProj.z - z * (uProj.w - uProj.z)); }
vec3 viewPos(vec2 uv){ float z = linZ(textureLod(tDepth, uv, 0.0).x); vec2 n = uv * 2.0 - 1.0; return vec3(n.x * z / uProj.x, n.y * z / uProj.y, -z); }
`;
const AO_FRAG = GLSL_DEPTH + `uniform vec2 uTexel; uniform float uRadius, uSeed; varying vec2 vUv;
float gIGN(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main(){
  float d0 = textureLod(tDepth, vUv, 0.0).x; if (d0 >= 0.99999) { gl_FragColor = vec4(1.0); return; }
  vec3 P = viewPos(vUv);
  vec3 pr = viewPos(vUv + vec2(uTexel.x, 0.0)), pl = viewPos(vUv - vec2(uTexel.x, 0.0)), pu = viewPos(vUv + vec2(0.0, uTexel.y)), pd = viewPos(vUv - vec2(0.0, uTexel.y));
  vec3 dx = abs(pr.z - P.z) < abs(P.z - pl.z) ? pr - P : P - pl, dy = abs(pu.z - P.z) < abs(P.z - pd.z) ? pu - P : P - pd;
  vec3 N = normalize(cross(dx, dy));
  float rnd = gIGN(gl_FragCoord.xy + uSeed) * 6.2831853, occ = 0.0, R = uRadius * (1.0 + -P.z * 0.012);
  for (int i = 0; i < 12; i++) {
    float fi = float(i) + 0.5, a = fi * 2.3999632 + rnd, z = 1.0 - fi / 12.0, r = sqrt(1.0 - z * z);
    vec3 h = vec3(cos(a) * r, sin(a) * r, z);
    vec3 t = normalize(abs(N.y) < 0.99 ? cross(N, vec3(0.0, 1.0, 0.0)) : cross(N, vec3(1.0, 0.0, 0.0))); vec3 b = cross(N, t);
    vec3 s = P + (t * h.x + b * h.y + N * h.z) * R * (0.25 + 0.75 * fract(fi * 0.618 + rnd));
    vec2 suv = vec2(uProj.x * s.x / -s.z, uProj.y * s.y / -s.z) * 0.5 + 0.5;
    if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) continue;
    float sz = linZ(textureLod(tDepth, suv, 0.0).x);
    float diff = -s.z - sz;
    occ += step(0.04, diff) * smoothstep(0.0, 1.0, R / max(abs(-P.z - sz), 1e-3));
  }
  float ao = 1.0 - occ / 12.0;
  ao = mix(ao, 1.0, smoothstep(70.0, 140.0, -P.z));
  gl_FragColor = vec4(ao, ao, ao, 1.0);
}`;
const AOBLUR_FRAG = GLSL_DEPTH + `uniform sampler2D tAO; uniform vec2 uTexel; varying vec2 vUv;
void main(){ float c = linZ(textureLod(tDepth, vUv, 0.0).x), s = 0.0, w = 0.0;
  for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) { vec2 o = vec2(float(x), float(y)) * uTexel;
    float z = linZ(textureLod(tDepth, vUv + o, 0.0).x), k = exp(-abs(z - c) / max(c * 0.03, 0.05)) * (1.0 - 0.12 * float(x * x + y * y) / 4.0);
    s += textureLod(tAO, vUv + o, 0.0).r * k; w += k; }
  gl_FragColor = vec4(vec3(s / max(w, 1e-4)), 1.0); }`;
const RAYS_FRAG = `uniform sampler2D tDepth, tScene; uniform vec2 uSunUV; uniform float uSeed; varying vec2 vUv;
float gIGN(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main(){
  vec2 delta = (uSunUV - vUv) / 48.0 * 0.92; vec2 uv = vUv + delta * gIGN(gl_FragCoord.xy + uSeed);
  float acc = 0.0, decay = 1.0;
  for (int i = 0; i < 48; i++) { uv += delta;
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) break;
    float sky = step(0.99999, textureLod(tDepth, uv, 0.0).x);
    vec3 c = textureLod(tScene, uv, 0.0).rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    acc += sky * smoothstep(0.35, 4.0, l) * decay; decay *= 0.962; }
  float fall = 1.0 - smoothstep(0.0, 0.9, length((vUv - uSunUV) * vec2(1.6, 1.0)));
  gl_FragColor = vec4(vec3(acc / 48.0 * (0.35 + 0.65 * fall)), 1.0);
}`;
const COMPOSITE_FRAG = GLSL_DEPTH + `uniform sampler2D tScene, tAO, tRays; uniform mat4 uInvVP, uPrevVP; uniform vec2 uTexel;
uniform float uAO, uMB, uDof, uFocus, uAperture, uMaxBlur, uSeed; uniform vec3 uRayCol; varying vec2 vUv;
float gIGN(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main(){
  float d = textureLod(tDepth, vUv, 0.0).x, z = linZ(d);
  vec3 col = textureLod(tScene, vUv, 0.0).rgb;
  if (uMB > 0.001 && d < 0.99999) {
    vec4 w = uInvVP * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); w /= w.w;
    vec4 pp = uPrevVP * w; vec2 puv = pp.xy / pp.w * 0.5 + 0.5;
    vec2 vel = (vUv - puv) * uMB * smoothstep(7.0, 14.0, z); float vl = length(vel); if (vl > 0.045) vel *= 0.045 / vl;
    if (vl > 0.0008) { float j = gIGN(gl_FragCoord.xy + uSeed); vec3 s = col; for (int i = 1; i < 8; i++) { float k = (float(i) + j) / 8.0 - 0.5; s += textureLod(tScene, vUv - vel * k, 0.0).rgb; } col = s / 8.0; }
  }
  if (uDof > 0.5) {
    float coc = clamp(abs(z - uFocus) * uAperture, 0.0, uMaxBlur) / uTexel.y;
    if (coc > 0.4) { vec3 s = col; float wsum = 1.0; float rnd = gIGN(gl_FragCoord.xy) * 6.283;
      for (int i = 0; i < 20; i++) { float fi = float(i) + 0.5, a = fi * 2.39996 + rnd, r = sqrt(fi / 20.0) * coc; vec2 o = vec2(cos(a), sin(a)) * r * uTexel;
        float sz = linZ(textureLod(tDepth, vUv + o, 0.0).x); float sc = clamp(abs(sz - uFocus) * uAperture, 0.0, uMaxBlur) / uTexel.y;
        float wgt = sz < z ? clamp(sc / max(coc, 0.01), 0.0, 1.0) : 1.0; vec3 c = textureLod(tScene, vUv + o, 0.0).rgb;
        s += c * wgt * (1.0 + dot(c, vec3(0.3)) * 0.15); wsum += wgt * (1.0 + dot(c, vec3(0.3)) * 0.15); }
      col = s / wsum; }
  }
  float ao = textureLod(tAO, vUv, 0.0).r; col *= mix(1.0, ao * ao, uAO);
  col += textureLod(tRays, vUv, 0.0).r * uRayCol;
  gl_FragColor = vec4(col, 1.0);
}`;
const CINEMA_FRAG = `uniform sampler2D tDiffuse, tBloom, tDepth; uniform vec2 uSunUV; uniform float uFlare, uAspect; uniform vec3 uFlareCol; uniform float uExposure, uTime, uVig, uGrain, uCA, uSat, uContrast, uDirt, uMode, uFlash;
uniform vec3 uWB, uShadowTint, uHighTint; varying vec2 vUv;
vec3 rrtOdt(vec3 v){ vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
vec3 acesFit(vec3 c){ const mat3 I = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
  const mat3 O = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602); return clamp(O * rrtOdt(I * c), 0.0, 1.0); }
vec3 toSRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float dirt(vec2 uv){ float s = 0.0; for (int i = 0; i < 14; i++) { vec2 c = vec2(h12(vec2(float(i), 3.1)), h12(vec2(float(i), 7.7))); float r = 0.04 + 0.12 * h12(vec2(float(i), 1.3));
  s += smoothstep(r, r * 0.55, length((uv - c) * vec2(1.7, 1.0))) * (0.25 + 0.75 * h12(vec2(float(i), 9.9))); } return 0.25 + s; }
void main(){
  vec2 dc = vUv - 0.5; float r2 = dot(dc, dc); vec2 off = dc * r2 * uCA;
  vec3 col = vec3(texture(tDiffuse, vUv - off).r, texture(tDiffuse, vUv).g, texture(tDiffuse, vUv + off).b);
  col += texture(tBloom, vUv).rgb * dirt(vUv) * uDirt;
  if (uFlare > 0.001) {
    float vis = 0.0; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) vis += step(0.99999, texture(tDepth, uSunUV + vec2(float(i), float(j)) * 0.006).x);
    vis /= 9.0;
    if (vis > 0.0) { vec2 axis = 0.5 - uSunUV; vec3 fl = vec3(0.0);
      for (int k = 0; k < 5; k++) { float f = float(k) * 0.42 + 0.35; vec2 g = uSunUV + axis * f * 2.0; float r = 0.025 + 0.02 * float(k);
        float dd = length((vUv - g) * vec2(uAspect, 1.0)); fl += mix(vec3(1.0, 0.6, 0.3), vec3(0.4, 0.7, 1.0), float(k) / 4.0) * smoothstep(r, r * 0.6, dd) * (0.05 + 0.025 * float(k % 2)); }
      float halo = length((vUv - uSunUV) * vec2(uAspect, 1.0)); fl += uFlareCol * exp(-halo * 7.0) * 0.18 + vec3(1.0, 0.8, 0.6) * smoothstep(0.012, 0.0, abs(halo - 0.3)) * 0.018;
      col += fl * uFlareCol * uFlare * vis; }
  }
  col *= uExposure * uWB;
  col = acesFit(col);
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(l), col, uSat);
  col *= mix(uShadowTint, uHighTint, smoothstep(0.05, 0.6, l));
  col = clamp(col, 0.0, 1.0);
  col = toSRGB(col);
  col = mix(col, col * col * (3.0 - 2.0 * col), uContrast);
  int m = int(uMode + 0.5); float g = dot(col, vec3(0.299, 0.587, 0.114));
  if (m == 1) { col = mix(vec3(g), col, 1.38); col = (col - 0.5) * 1.12 + 0.5; }
  else if (m == 2) { col = vec3(g); col = (col - 0.5) * 1.38 + 0.5; }
  else if (m == 3) { col *= vec3(1.14, 1.0, 0.80); col = mix(vec3(g), col, 1.18); }
  else if (m == 4) { vec3 sh = vec3(0.0, 0.42, 0.5) * 1.9, hi = vec3(1.0, 0.6, 0.3) * 1.5; col = mix(col, col * mix(sh, hi, smoothstep(0.15, 0.8, g)), 0.38); }
  else if (m == 5) { col = vec3(dot(col, vec3(0.393, 0.769, 0.189)), dot(col, vec3(0.349, 0.686, 0.168)), dot(col, vec3(0.272, 0.534, 0.131))); col = col * 0.88 + 0.06; }
  else if (m == 6) { col = mix(vec3(g), col, 1.65) * vec3(1.06, 0.93, 1.12); col = (col - 0.5) * 1.08 + 0.5; }
  col *= 1.0 - smoothstep(0.18, 0.75, r2 * 2.0) * uVig;
  col += (h12(vUv * vec2(1931.0, 1171.0) + fract(uTime * 7.31) * 97.0) - 0.5) * uGrain * (1.2 - g);
  col += uFlash;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;
/* ---------- chunk patches for three's built-in materials ---------- */
// height fog with sun in-scattering (replaces fog_* chunks; keeps linear fog intact)
const CHUNK_FOG_PARS_VERT = `#ifdef USE_FOG
  varying float vFogDepth; varying vec3 vFogWorld;
#endif`;
const CHUNK_FOG_VERT = `#ifdef USE_FOG
  vFogDepth = - mvPosition.z;
  { vec3 fq = mvPosition.xyz - viewMatrix[3].xyz; vFogWorld = vec3(dot(viewMatrix[0].xyz, fq), dot(viewMatrix[1].xyz, fq), dot(viewMatrix[2].xyz, fq)); }
#endif`;
const CHUNK_FOG_PARS_FRAG = `#ifdef USE_FOG
  uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogWorld;
  uniform vec3 uFogSunDir; uniform vec3 uFogSunCol; uniform vec4 uFogParams;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear; uniform float fogFar;
  #endif
#endif`;
const CHUNK_FOG_FRAG = `#ifdef USE_FOG
  #ifdef FOG_EXP2
    vec3 fogV = vFogWorld - cameraPosition; float fogDist = length(fogV);
    float fogK = uFogParams.x, fogTerm = 1.0;
    if (fogK > 0.0) { float fdy = fogV.y * fogK; fogTerm = exp(-fogK * (cameraPosition.y - uFogParams.y)) * (abs(fdy) > 1e-4 ? (1.0 - exp(-fdy)) / fdy : 1.0); }
    float fogFactor = 1.0 - exp(-fogDensity * fogDist * fogTerm * (fogK > 0.0 ? 1.0 : fogDensity * fogDist));
    fogFactor = clamp(fogFactor, 0.0, uFogParams.w > 0.0 ? uFogParams.w : 1.0);
    float fogSun = pow(max(dot(fogV / max(fogDist, 1e-3), uFogSunDir), 0.0), 7.0);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor + uFogSunCol * fogSun, fogFactor);
  #else
    float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);
  #endif
#endif`;
// wet surfaces: darker albedo, glossy film, puddles with rain ripples (inserted before lights_physical_fragment)
const CHUNK_WET = `
#if defined(WET_SURFACE) && defined(USE_FOG)
if (uWet > 0.003) {
  vec3 wN = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
  float wUp = smoothstep(0.55, 0.95, wN.y);
  vec2 wp = vFogWorld.xz;
  float wn = textureLod(uNoiseTex, wp * 0.011, 0.0).x * 0.62 + textureLod(uNoiseTex, wp * 0.047, 0.0).x * 0.38;
  float pud = smoothstep(0.66 - uWet * 0.2, 0.72 - uWet * 0.2, wn) * wUp * WET_PUDDLES * smoothstep(0.25, 0.7, uWet);
  float wet = uWet * mix(0.45, 1.0, wUp);
  diffuseColor.rgb *= mix(1.0, 0.45, wet * WET_POROSITY);
  roughnessFactor = mix(roughnessFactor, 0.14, wet * 0.8);
  roughnessFactor = mix(roughnessFactor, 0.025, pud);
  vec3 flatN = normalize(vNormal);
  if (uRainAmt > 0.01 && pud > 0.05) {
    vec2 rc = floor(wp * 2.2); float rh = fract(sin(dot(rc, vec2(12.9898, 78.233))) * 43758.5453);
    float ph = fract(uTime * 1.1 + rh); vec2 rl = fract(wp * 2.2) - 0.5; float rr = length(rl);
    float ring = sin(rr * 46.0 - ph * 20.0) * exp(-rr * 7.0) * (1.0 - ph) * uRainAmt;
    vec3 rpl = (viewMatrix * vec4(rl.x * ring, 0.0, rl.y * ring, 0.0)).xyz;
    flatN = normalize(flatN + rpl * 0.9);
  }
  normal = normalize(mix(normal, flatN, pud));
}
#endif
`;
// wind sway for palms / foliage (inserted after begin_vertex)
const CHUNK_WIND = `
#ifdef WIND_SWAY
{
  #ifdef USE_INSTANCING
    vec3 wIp = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
  #else
    vec3 wIp = vec3(0.0);
  #endif
  float wPh = wIp.x * 0.13 + wIp.z * 0.17, wH = max(transformed.y - 1.0, 0.0), wB = wH * wH * 0.0021 * uWindAmt;
  transformed.x += wB * (sin(uTime * 0.8 + wPh) * 0.7 + sin(uTime * 1.9 + wPh * 1.7) * 0.25 + 0.35 * uWindAmt);
  transformed.z += wB * cos(uTime * 0.63 + wPh) * 0.45;
  float wR = length(transformed.xz);
  transformed.y += sin(uTime * (3.2 + uWindAmt) + wPh + wR * 1.9) * 0.07 * uWindAmt * smoothstep(0.6, 3.5, wR) * step(6.5, transformed.y);
}
#endif
`;
/* ---------- shared pure-JS helpers (used by the game and by the shader test harness) ---------- */
/** 256² RGBA noise: R = white noise, G = R shifted by (37,17) → gNoise3() does 3D value noise in one fetch. */
function makeNoiseRG(seed = 1234) {
  const N = 256, r = new Uint8Array(N * N); let s = seed >>> 0;
  for (let i = 0; i < N * N; i++) { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; r[i] = ((t ^ (t >>> 14)) >>> 0) % 256; }
  const out = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, j = ((y + 17) & 255) * N + ((x + 37) & 255); out[i * 4] = r[i]; out[i * 4 + 1] = r[j]; out[i * 4 + 2] = 0; out[i * 4 + 3] = 255; }
  return out;
}
/** CPU mirror of GLSL_ATMOS / cloud coverage — feeds fog color, light colors and cloud shadows. */
const SKYJS = (() => {
  const RP = 6371e3, RA = 6471e3, SHR = 8e3, SHM = 1.2e3, KM = 21e-6, KR = [5.5e-6, 13.0e-6, 22.4e-6], PI = Math.PI;
  const rsi = (ox, oy, oz, dx, dy, dz, sr) => { const b = 2 * (dx * ox + dy * oy + dz * oz), c = ox * ox + oy * oy + oz * oz - sr * sr; let d = b * b - 4 * c; if (d < 0) return [1e5, -1e5]; d = Math.sqrt(d); return [(-b - d) / 2, (-b + d) / 2]; };
  function atmos(rx, ry, rz, sx, sy, sz, iSun, out = [0, 0, 0], IS = 10, JSN = 5) {
    const oy = RP + 10; let p = rsi(0, oy, 0, rx, ry, rz, RA); if (p[0] > p[1]) { out[0] = out[1] = out[2] = 0; return out; }
    const pl = rsi(0, oy, 0, rx, ry, rz, RP); if (pl[0] > 0 && pl[0] < p[1]) p[1] = pl[0];
    const iStep = (p[1] - Math.max(p[0], 0)) / IS; let iTime = 0, iOdR = 0, iOdM = 0; const tR = [0, 0, 0], tM = [0, 0, 0];
    const mu = rx * sx + ry * sy + rz * sz, g = 0.76, gg = g * g, pR = 3 / (16 * PI) * (1 + mu * mu), pM = 3 / (8 * PI) * ((1 - gg) * (mu * mu + 1)) / (Math.pow(1 + gg - 2 * mu * g, 1.5) * (2 + gg));
    for (let i = 0; i < IS; i++) {
      const t = iTime + iStep * 0.5, px = rx * t, py = oy + ry * t, pz = rz * t, h = Math.hypot(px, py, pz) - RP, odR = Math.exp(-h / SHR) * iStep, odM = Math.exp(-h / SHM) * iStep;
      iOdR += odR; iOdM += odM;
      const jStep = rsi(px, py, pz, sx, sy, sz, RA)[1] / JSN; let jT = 0, jR = 0, jM = 0;
      for (let j = 0; j < JSN; j++) { const tt = jT + jStep * 0.5, h2 = Math.max(Math.hypot(px + sx * tt, py + sy * tt, pz + sz * tt) - RP, -400); jR += Math.exp(-h2 / SHR) * jStep; jM += Math.exp(-h2 / SHM) * jStep; jT += jStep; }
      for (let k = 0; k < 3; k++) { const a = Math.exp(-(KM * 1.1 * (iOdM + jM) + KR[k] * (iOdR + jR))); tR[k] += odR * a; tM[k] += odM * a; }
      iTime += iStep;
    }
    for (let k = 0; k < 3; k++) out[k] = iSun * (pR * KR[k] * tR[k] + pM * KM * tM[k]);
    const l = out[0] * 0.2126 + out[1] * 0.7152 + out[2] * 0.0722, hz = Math.exp(-Math.max(ry, 0) * 9) * 0.55, tint = [0.9, 0.97, 1.08];
    for (let k = 0; k < 3; k++) out[k] += (l * tint[k] - out[k]) * hz;
    return out;
  }
  /** Transmittance of sunlight reaching altitude h (m) along direction s. */
  function transmittance(sx, sy, sz, h = 10, out = [0, 0, 0]) {
    const oy = RP + h, ex = rsi(0, oy, 0, sx, sy, sz, RA)[1], N = 24, st = ex / N; let oR = 0, oM = 0;
    for (let i = 0; i < N; i++) { const t = (i + 0.5) * st, hh = Math.max(Math.hypot(sx * t, oy + sy * t, sz * t) - RP, -400); oR += Math.exp(-hh / SHR) * st; oM += Math.exp(-hh / SHM) * st; }
    for (let k = 0; k < 3; k++) out[k] = Math.exp(-(KR[k] * oR + KM * 1.1 * oM)); return out;
  }
  /** CPU version of gNoise3 / cMap so cloud shadows over the player match the sky. */
  let NZ = null;
  function noise3(x, y, z) {
    const px = Math.floor(x), py = Math.floor(y), pz = Math.floor(z); let fx = x - px, fy = y - py, fz = z - pz; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
    const u = px + 37 * pz + fx, v = py + 17 * pz + fy, u0 = Math.floor(u), v0 = Math.floor(v), au = u - u0, av = v - v0;
    const at = (xx, yy, c) => NZ[(((yy & 255) * 256) + (xx & 255)) * 4 + c] / 255;
    const bil = c => { const a = at(u0, v0, c), b = at(u0 + 1, v0, c), cc = at(u0, v0 + 1, c), d = at(u0 + 1, v0 + 1, c); return (a + (b - a) * au) + ((cc + (d - cc) * au) - (a + (b - a) * au)) * av; };
    return bil(0) + (bil(1) - bil(0)) * fz;
  }
  function cMap(x, z, ox, oy) { const qx = x * 0.000105 + ox, qz = z * 0.000105 + oy; return noise3(qx, qz, 0.5) * 0.5 + noise3(qx * 2.13, qz * 2.13, 2.5) * 0.3 + noise3(qx * 4.37, qz * 4.37, 4.5) * 0.2; }
  /** Approximate sun visibility (0 = fully shadowed by cloud) above world point (x,z). */
  function cloudShadow(x, z, lx, ly, lz, cover, dens, ox, oy) {
    if (cover < 0.01 || ly < 0.03) return 1; const t = 2100 / ly, cx = x + lx * t, cz = z + lz * t, thr = 0.74 + (0.16 - 0.74) * cover;
    const base = Math.min(1, Math.max(0, (cMap(cx, cz, ox, oy) - thr) / (1 - thr))); return Math.exp(-base * 6 * dens);
  }
  return { atmos, transmittance, cloudShadow, setNoise: d => { NZ = d; } };
})();
