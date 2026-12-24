/** 砂丘の高さ。同じ式をGLSLとTypeScriptの両方に持ち、物を地面に正しく置く */
export const TERRAIN_GLSL = /* glsl */ `
float ridge(float u, float s) { return pow(1. - abs(sin(u)), s); }
float terrain(vec2 p) { // x: 奥行き, y: 進行方向
	float x = p.x, z = p.y;
	float road = .045 * sin(z * .55) + .02 * sin(z * 1.31 + 1.);
	float a = ridge(x * .17 + z * .12 + .9 * sin(z * .13) + .5 * sin(x * .11), 1.5);
	float b = ridge(x * .36 - z * .24 + .9 * sin(z * .19 + 1.) + .6 * sin(x * .23), 1.7);
	float far = smoothstep(1.8, 7., x);
	float h = far * (.62 * a + .34 * b) * (1. + 2.1 * smoothstep(12., 42., x));
	float near = smoothstep(.5, 2.2, abs(x)) * .12 * b;
	return road + h + near;
}`

const smooth = (a: number, b: number, v: number) => {
	const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
	return t * t * (3 - 2 * t)
}
const ridge = (u: number, s: number) => (1 - Math.abs(Math.sin(u))) ** s

export function terrain(x: number, z: number) {
	const road = 0.045 * Math.sin(z * 0.55) + 0.02 * Math.sin(z * 1.31 + 1)
	const a = ridge(x * 0.17 + z * 0.12 + 0.9 * Math.sin(z * 0.13) + 0.5 * Math.sin(x * 0.11), 1.5)
	const b = ridge(x * 0.36 - z * 0.24 + 0.9 * Math.sin(z * 0.19 + 1) + 0.6 * Math.sin(x * 0.23), 1.7)
	const h = smooth(1.8, 7, x) * (0.62 * a + 0.34 * b) * (1 + 2.1 * smooth(12, 42, x))
	return road + h + smooth(0.5, 2.2, Math.abs(x)) * 0.12 * b
}
