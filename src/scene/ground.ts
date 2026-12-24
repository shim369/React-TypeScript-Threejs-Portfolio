import * as THREE from 'three'
import { TERRAIN_GLSL } from './terrain'

const CELL = 0.5

/** 空。月、星、地平線の明かりを1枚のシェーダーで描く */
export function makeSky() {
	const uniforms = {
		zenith: { value: new THREE.Color() },
		horizon: { value: new THREE.Color() },
		moonDir: { value: new THREE.Vector3(1, 0, 0) },
		moonColor: { value: new THREE.Color() },
		night: { value: 0 },
		pixel: { value: 0.001 },
	}
	const mesh = new THREE.Mesh(
		new THREE.SphereGeometry(90, 48, 32),
		new THREE.ShaderMaterial({
			uniforms,
			side: THREE.BackSide,
			depthWrite: false,
			vertexShader: `varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
			fragmentShader: /* glsl */ `
				varying vec3 d;
				uniform vec3 zenith, horizon, moonDir, moonColor;
				uniform float night, pixel;
				float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
				float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
					return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
				float fbm(vec2 p) { return .5 * noise(p) + .25 * noise(p * 2.1 + 7.) + .125 * noise(p * 4.3 + 3.) + .06 * noise(p * 8.7); }
				void main() {
					vec3 v = normalize(d);
					float up = max(v.y, 0.);
					vec3 c = mix(horizon, zenith, 1. - exp(-up * 11.));
					float ang = acos(clamp(dot(v, moonDir), -1., 1.));
					c += moonColor * (.16 * exp(-ang * 7.) + .10 * exp(-ang * 22.));

					// 星と、淡い天の川
					vec2 q = vec2(atan(v.z, v.x), asin(v.y));
					vec2 g = q * 95.; vec2 id = floor(g);
					float r = hash(id);
					vec2 o = vec2(hash(id + 3.), hash(id + 9.)) * .7 + .15;
					float star = smoothstep(.075 * fract(r * 71.) + .035, 0., length(fract(g) - o)) * step(.86, r);
					float band = exp(-pow((q.y - .32 - q.x * .32) * 7., 2.)) * fbm(q * 9.);
					c += night * smoothstep(.0, .12, v.y) * (star * (.35 + .9 * fract(r * 37.)) + band * vec3(.05, .065, .10)) * smoothstep(.09, .2, ang);

					// 月。模様はノイズで作る
					float R = .054;
					vec3 e1 = normalize(cross(vec3(0, 1, 0), moonDir)), e2 = cross(moonDir, e1);
					vec2 m = vec2(dot(v, e1), dot(v, e2)) / R;
					float disc = smoothstep(1. + pixel / R, 1. - pixel / R, ang / R);
					float limb = sqrt(max(0., 1. - dot(m, m)));
					float mare = smoothstep(.40, .60, fbm(m * 1.35 + 4.2));
					float crater = fbm(m * 7. + 20.);
					vec3 moon = moonColor * (1.35 - .5 * mare + .30 * (crater - .4)) * (.62 + .38 * limb);
					c = mix(c, moon, disc);
					gl_FragColor = vec4(c, 1.);
					#include <tonemapping_fragment>
					#include <colorspace_fragment>
				}`,
		})
	)
	mesh.renderOrder = -1
	mesh.frustumCulled = false
	return { mesh, uniforms }
}

/** 砂漠の地面。風紋、逆光の稜線、車の影、わだち、ヘッドライトの光を計算する */
export function makeSand() {
	const uniforms = {
		dist: { value: 0 },
		horizon: { value: new THREE.Color() },
		ambient: { value: new THREE.Color() },
		lightDir: { value: new THREE.Vector3(1, 0.1, 0) },
		lightColor: { value: new THREE.Color() },
		head: { value: 1 },
		vanY: { value: 0 },
		vanZ: { value: 0 },
		fog: { value: 0.03 },
		lampPos: { value: [new THREE.Vector3(), new THREE.Vector3()] },
		lampColor: { value: [new THREE.Color(0), new THREE.Color(0)] },
	}
	// 手前は細かく、奥は粗い格子
	const xs: number[] = []
	for (let x = -14; x < 75; x += x < 12 ? 0.25 : x < 30 ? 0.5 : 1.2) xs.push(x)
	const nz = 200
	const pos: number[] = []
	const index: number[] = []
	xs.forEach((x, i) => {
		for (let j = 0; j <= nz; j++) {
			pos.push(x, 0, (j - nz / 2) * CELL)
			if (i && j) {
				const a = i * (nz + 1) + j
				index.push(a, a - nz - 1, a - 1, a - 1, a - nz - 1, a - nz - 2)
			}
		}
	})
	const geo = new THREE.BufferGeometry()
	geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
	geo.setIndex(index)
	const mesh = new THREE.Mesh(
		geo,
		new THREE.ShaderMaterial({
			uniforms,
			side: THREE.DoubleSide,
			vertexShader: `${TERRAIN_GLSL}
				uniform float dist; varying vec3 w;
				void main() {
					float snap = floor(dist / ${CELL.toFixed(2)}) * ${CELL.toFixed(2)};
					vec2 p = vec2(position.x, position.z + snap);
					w = vec3(p.x, terrain(p), p.y);
					gl_Position = projectionMatrix * viewMatrix * vec4(w.x, w.y, w.z - dist, 1.);
				}`,
			fragmentShader: /* glsl */ `${TERRAIN_GLSL}
				varying vec3 w;
				uniform float dist, head, vanY, vanZ, fog;
				uniform vec3 horizon, ambient, lightDir, lightColor, lampPos[2], lampColor[2];
				float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
				float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
					return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
				float rut(vec2 p) { // わだち
					float x = abs(abs(p.x + .012 * sin(p.y * 1.7)) - .2);
					return smoothstep(.05, .015, x);
				}
				float ripple(vec2 p) {
					float f = p.x * 15. + p.y * 25. + 3.2 * noise(p * 1.3) + 1.6 * noise(p * 3.1);
					return sin(f) + .35 * sin(f * 2. + .6);
				}
				void main() {
					vec2 p = w.xz;
					vec3 local = vec3(w.x, w.y, w.z - dist);
					vec3 toCam = cameraPosition - local;
					float far = length(toCam);
					vec3 V = toCam / far;

					float e = .03 + far * .002;
					float h = terrain(p);
					vec2 g = vec2(terrain(p + vec2(e, 0.)) - h, terrain(p + vec2(0., e)) - h) / e;
					// 風紋は、つぶれて見える距離では消す
					float detail = smoothstep(1.1, .25, fwidth(p.x * 15. + p.y * 25.));
					float r0 = rut(p);
					float amp = .16 * detail * (1. - .8 * r0) * (.55 + .6 * noise(p * .7));
					float q = .012;
					float rp = ripple(p);
					g += amp * vec2(ripple(p + vec2(q, 0.)) - rp, ripple(p + vec2(0., q)) - rp) / q * .034;
					g.x += (rut(p + vec2(.008, 0.)) - r0) / .008 * -.014;
					float grain = noise(p * 90.) - .5;
					g += grain * .10 * smoothstep(16., 5., far);
					vec3 N = normalize(vec3(-g.x, 1., -g.y));

					vec3 sand = mix(vec3(.50, .33, .21), vec3(.64, .45, .29), noise(p * .35 + 5.));
					sand *= 1. - .22 * r0;

					// 車が月光を遮る影
					vec3 L = lightDir;
					float shade = 0.;
					vec2 slope = L.xz / max(L.y, .10);
					for (int i = 0; i < 14; i++) {
						float y = .04 + float(i) * .047;
						vec2 s = vec2(local.x, local.z - vanZ) + slope * y;
						vec2 box = abs(s - vec2(0., .05)) - vec2(.24, .62);
						shade = max(shade, smoothstep(.10 + y * .3, -.06, max(box.x, box.y)));
					}
					vec2 under = abs(vec2(local.x, local.z - vanZ - .05)) - vec2(.26, .64);
					float contact = smoothstep(.16, -.12, max(under.x, under.y));

					float wrap = clamp((dot(N, L) + .16) / 1.16, 0., 1.);
					float graze = pow(clamp(1. - dot(N, V), 0., 1.), 4.) * clamp(dot(-V, L) * .5 + .5, 0., 1.);
					vec3 c = sand * ambient * (.55 + .45 * N.y) * 1.15;
					c += sand * lightColor * (wrap * 1.7 + graze * .30) * (1. - shade * .85);
					c *= 1. - contact * .8;

					// ヘッドライト
					for (int i = 0; i < 2; i++) {
						vec3 o = vec3(i == 0 ? .17 : -.17, vanY + .246, vanZ + .72);
						vec3 d = local - o; float l = length(d); d /= l;
						float cone = smoothstep(.90, .985, dot(d, normalize(vec3(0., -.075, 1.))));
						c += sand * vec3(1., .80, .52) * head * cone * 5.5 * (.25 + .75 * clamp(dot(N, -d) * 3., 0., 1.)) / (1. + 1.1 * l * l);
					}
					vec3 tail = local - vec3(0., vanY + .2, vanZ - .70);
					c += sand * vec3(1., .10, .04) * head * .20 / (.12 + dot(tail, tail) * 5.) * smoothstep(.1, -.1, tail.z);
					// 街の灯り
					for (int i = 0; i < 2; i++) {
						vec3 d = lampPos[i] - local; float l2 = dot(d, d);
						c += sand * lampColor[i] * (.35 + .65 * clamp(dot(N, normalize(d)), 0., 1.)) / (1. + l2 * .16);
					}
					// きらめく砂粒
					float gl = step(.9965, hash(floor(p * 85.)));
					c += lightColor * gl * graze * 1.1 * smoothstep(12., 4., far) * (1. - shade);

					c = mix(c, horizon, 1. - exp(-pow(far * fog, 2.)));
					gl_FragColor = vec4(c, 1.);
					#include <tonemapping_fragment>
					#include <colorspace_fragment>
				}`,
		})
	)
	mesh.frustumCulled = false
	return { mesh, uniforms }
}
