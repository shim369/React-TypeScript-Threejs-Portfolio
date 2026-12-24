import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { splitWheels } from './splitWheels'

const WHEEL_RADIUS = 0.1036
const GROUND = 0.153 // モデル原点からタイヤ接地面までの高さ
const ROOF = 0.642
const COLORS = ['#a8452a', '#d8a545', '#3f6f78', '#e2d3b5', '#7a3b32', '#5d7a58', '#c9774a', '#2f4d66', '#b89a6a', '#8f5a6a', '#d9c08a', '#4a6b62']

/** 錆びたバンと、屋根に積まれていく荷物 */
export class Van {
	group = new THREE.Group()
	private body = new THREE.Group()
	private wheels: THREE.Mesh[] = []
	private cargo: { group: THREE.Group; y: number }[] = []
	private beam = { value: 1 }
	private lit?: THREE.MeshStandardMaterial

	constructor(cargoCount: number) {
		this.group.add(this.body)
		for (const x of [0.17, -0.17]) this.body.add(makeBeam(x, this.beam))
		this.addRack()
		for (let i = 0; i < cargoCount; i++) this.addCargo(i)
	}

	async load(url: string, onProgress: (ratio: number) => void) {
		const manager = new THREE.LoadingManager()
		manager.onProgress = (_, done, total) => onProgress(done / total)
		const { scene: model } = await new GLTFLoader(manager).loadAsync(url)
		model.position.y = GROUND
		this.body.add(model)
		const sources: THREE.Mesh[] = []
		model.traverse((o) => o instanceof THREE.Mesh && sources.push(o))
		const lit = (this.lit = sources[0].material as THREE.MeshStandardMaterial)
		lit.color.set('#ffffff')
		lit.metalness = 0.3
		for (const t of [lit.map, lit.normalMap, lit.roughnessMap, lit.emissiveMap]) if (t) t.anisotropy = 8
		sources.forEach((m) => this.wheels.push(...splitWheels(m)))
	}

	update(distance: number, head: number, loaded: number, env: number) {
		this.wheels.forEach((o) => (o.rotation.x = distance / WHEEL_RADIUS))
		this.body.rotation.z = Math.sin(distance * 4.3) * 0.007
		this.body.position.y = Math.sin(distance * 7.1) * 0.003
		this.beam.value = head * 0.2
		if (this.lit) {
			this.lit.emissiveIntensity = 0.15 + head * 2.4
			this.lit.envMapIntensity = env
		}
		this.cargo.forEach((c, i) => {
			const t = THREE.MathUtils.clamp(loaded - i, 0, 1)
			const fall = 1 - (1 - t) ** 3
			c.group.visible = t > 0
			c.group.position.y = c.y + (1 - fall) * 0.55
			c.group.scale.setScalar(0.4 + 0.6 * fall)
		})
	}

	private addRack() {
		const mat = new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: 0.6, metalness: 0.4 })
		const bar = (w: number, d: number, x: number, z: number) => {
			const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.012, d), mat)
			m.position.set(x, ROOF + 0.02, z)
			this.body.add(m)
		}
		for (const x of [-0.23, 0.23]) bar(0.012, 0.95, x, -0.08)
		for (let i = 0; i < 6; i++) bar(0.46, 0.012, 0, -0.54 + i * 0.185)
	}

	private addCargo(i: number) {
		const layer = i < 6 ? 0 : i < 10 ? 1 : 2
		const n = i < 6 ? i : i < 10 ? i - 6 : i - 10
		const h = [0.12, 0.15, 0.1, 0.14, 0.11, 0.13][i % 6]
		const w = 0.2 + ((i * 7) % 5) * 0.008
		const d = [0.27, 0.24, 0.29][i % 3]
		const g = new THREE.Group()
		const mat = new THREE.MeshStandardMaterial({ color: COLORS[i % COLORS.length], roughness: 0.75 })
		const strap = new THREE.MeshStandardMaterial({ color: '#3b2a1e', roughness: 0.7 })
		const box = (bw: number, bh: number, bd: number, m: THREE.Material, y = bh / 2, z = 0) => {
			const o = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), m)
			o.position.set(0, y, z)
			g.add(o)
		}
		box(w, h, d, mat)
		for (const z of [-0.27, 0.27]) box(w + 0.006, h + 0.006, 0.018, strap, h / 2, z * d)
		box(0.02, 0.018, 0.07, strap, h + 0.006)
		const z = layer === 0 ? -0.39 + Math.floor(n / 2) * 0.3 : layer === 1 ? -0.27 + Math.floor(n / 2) * 0.3 : -0.12
		g.position.set(n % 2 ? 0.108 : -0.108, 0, z)
		g.rotation.y = (((i * 13) % 7) - 3) * 0.03
		this.body.add(g)
		this.cargo.push({ group: g, y: ROOF + 0.028 + layer * 0.142 })
	}
}

/** ヘッドライトの光の筋 */
function makeBeam(x: number, power: { value: number }) {
	const length = 2.6
	const geo = new THREE.ConeGeometry(0.42, length, 48, 1, true)
	geo.translate(0, -length / 2, 0)
	const mesh = new THREE.Mesh(
		geo,
		new THREE.ShaderMaterial({
			uniforms: { power },
			transparent: true,
			depthWrite: false,
			side: THREE.DoubleSide,
			blending: THREE.AdditiveBlending,
			vertexShader: `varying float h; varying vec3 n, v;
				void main() {
					h = -position.y / ${length.toFixed(1)};
					vec4 p = modelViewMatrix * vec4(position, 1.);
					n = normalMatrix * normal; v = -p.xyz;
					gl_Position = projectionMatrix * p;
				}`,
			fragmentShader: `uniform float power; varying float h; varying vec3 n, v;
				void main() {
					float edge = pow(abs(dot(normalize(n), normalize(v))), 2.);
					float a = pow(clamp(1. - h, 0., 1.), 2.2) * edge * power;
					gl_FragColor = vec4(1., .84, .58, a);
				}`,
		})
	)
	mesh.position.set(x, 0.246, 0.7)
	mesh.rotation.x = -Math.PI / 2 + 0.05
	return mesh
}
