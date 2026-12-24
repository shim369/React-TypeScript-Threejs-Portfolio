import * as THREE from 'three'
import type { Place } from '../journey'

type Rand = () => number
const seeded = (seed: number): Rand => () => {
	seed = (seed * 16807) % 2147483647
	return seed / 2147483647
}

const std = (color: string, emissive = '#000000', power = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
	new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: power, roughness: 0.85, metalness: 0, envMapIntensity: 0.15, ...extra })

const add = (g: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
	const m = new THREE.Mesh(geo, mat)
	m.position.set(x, y, z)
	g.add(m)
	return m
}

/** 四角い断面の台。屋根や石垣に使う */
const frustum = (top: number, bottom: number, h: number) => {
	const g = new THREE.CylinderGeometry(top * Math.SQRT1_2, bottom * Math.SQRT1_2, h, 4)
	g.rotateY(Math.PI / 4)
	return flat(g)
}
const flat = (g: THREE.BufferGeometry) => {
	const f = g.index ? g.toNonIndexed() : g
	f.computeVertexNormals()
	return f
}

function windows(rand: Rand, cols: number, rows: number) {
	const c = document.createElement('canvas')
	c.width = cols * 8
	c.height = rows * 8
	const x = c.getContext('2d')!
	x.fillStyle = '#000'
	x.fillRect(0, 0, c.width, c.height)
	for (let i = 0; i < cols; i++)
		for (let j = 0; j < rows; j++) {
			if (rand() > 0.42) continue
			x.fillStyle = ['#ffd9a0', '#ffc070', '#fff0d0', '#bcd6ff'][Math.floor(rand() * 4)]
			x.globalAlpha = 0.4 + rand() * 0.6
			x.fillRect(i * 8 + 2, j * 8 + 2, 4, 4)
		}
	const t = new THREE.CanvasTexture(c)
	t.colorSpace = THREE.SRGBColorSpace
	return t
}

/** 鉄骨の塔。脚が広がる曲線を、細い棒で組む */
function latticeTower(height: number, mat: THREE.Material) {
	const g = new THREE.Group()
	const half = (t: number) => 0.30 * Math.exp(-3.1 * t) + 0.022 * (1 - t)
	const bar = (a: THREE.Vector3, b: THREE.Vector3, r: number) => {
		const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 5), mat)
		m.position.copy(a).lerp(b, 0.5)
		m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())
		g.add(m)
	}
	const n = 11
	const corner = (i: number, k: number) => {
		const t = 1 - (1 - i / n) ** 1.25
		const w = half(t) * height
		return new THREE.Vector3(k === 0 || k === 3 ? -w : w, t * height * 0.84, k < 2 ? -w : w)
	}
	for (let i = 0; i < n; i++)
		for (let k = 0; k < 4; k++) {
			const m = (k + 1) % 4
			bar(corner(i, k), corner(i + 1, k), 0.012 * height * (1 - i / n) * 0.8 + 0.006)
			bar(corner(i, k), corner(i + 1, m), 0.006)
			bar(corner(i, m), corner(i + 1, k), 0.006)
			bar(corner(i + 1, k), corner(i + 1, m), 0.007)
		}
	const deck = (t: number, s: number, h: number) => add(g, new THREE.BoxGeometry(s, h, s), std('#e8e0d4', '#ffd9a0', 1.5), 0, t * height, 0)
	deck(0.4, 0.3, 0.09)
	deck(0.66, 0.15, 0.06)
	add(g, new THREE.CylinderGeometry(0.004, 0.012, height * 0.17, 6), mat, 0, height * 0.915, 0)
	return g
}

function tokyo(returned: boolean) {
	const g = new THREE.Group()
	const rand = seeded(returned ? 77 : 21)
	for (let i = 0; i < 26; i++) {
		const h = 0.7 + rand() * rand() * 2.4
		const s = 0.35 + rand() * 0.4
		const t = windows(rand, Math.round(s * 14), Math.round(h * 11))
		const mat = std('#3a4152', '#ffffff', 1.1, { emissiveMap: t })
		const z = (i / 25 - 0.5) * 8.5 + rand() * 0.3
		add(g, new THREE.BoxGeometry(s, h, s), mat, 1.5 + rand() * 4, h / 2 - 0.15, z)
	}
	const tower = latticeTower(3.3, std('#e0522a', '#ff5a1f', 0.85))
	tower.position.set(0.2, -0.1, returned ? -1.9 : 1.7)
	g.add(tower)
	if (returned) {
		// 戻ってきた東京には、もう1本高い塔がある
		const pale = std('#cfdcec', '#9fc4ff', 0.45)
		add(g, new THREE.CylinderGeometry(0.075, 0.2, 3.5, 12), pale, 3, 1.75, 2.1)
		add(g, new THREE.CylinderGeometry(0.17, 0.1, 0.16, 16), std('#eef4ff', '#d5e6ff', 1.6), 3, 2.6, 2.1)
		add(g, new THREE.CylinderGeometry(0.13, 0.08, 0.12, 16), std('#eef4ff', '#d5e6ff', 1.6), 3, 3.25, 2.1)
		add(g, new THREE.CylinderGeometry(0.012, 0.04, 1, 8), pale, 3, 4, 2.1)
	}
	return g
}

function bangkok() {
	const g = new THREE.Group()
	const stone = std('#d8c4a0', '#ff9a3c', 0.16, { flatShading: true })
	const gold = std('#e0a83c', '#ff9d2a', 0.4, { metalness: 0.5, roughness: 0.45, envMapIntensity: 0.8 })
	const prang = (s: number, x: number, z: number) => {
		const p = new THREE.Group()
		// 段々の基壇
		for (let i = 0; i < 6; i++) add(p, flat(new THREE.CylinderGeometry(0.60 - i * 0.075, 0.68 - i * 0.075, 0.15, 12)), stone, 0, 0.07 + i * 0.15, 0)
		// トウモロコシ形の塔身
		const profile: THREE.Vector2[] = []
		for (let i = 0; i <= 26; i++) {
			const t = i / 26
			const r = 0.235 * Math.sqrt(Math.max(0, 1 - t ** 2.6)) * (1 + (i % 2 ? 0.07 : -0.05))
			profile.push(new THREE.Vector2(r + 0.004, 0.9 + t * 1.45))
		}
		add(p, flat(new THREE.LatheGeometry(profile, 16)), stone)
		add(p, new THREE.CylinderGeometry(0.004, 0.03, 0.42, 8), gold, 0, 2.52, 0)
		p.scale.setScalar(s)
		p.position.set(x, -0.1, z)
		g.add(p)
	}
	prang(1.25, 1.2, 0.4)
	prang(0.6, 0.1, -1.0)
	prang(0.6, 0.1, 1.8)
	prang(0.6, 2.4, -1.1)
	prang(0.6, 2.4, 2.0)
	// 金の仏塔
	const bell = [0.62, 0.6, 0.5, 0.45, 0.42, 0.38, 0.28, 0.14, 0.13, 0.09, 0.06, 0.035, 0.012].map((r, i) => new THREE.Vector2(r, [0, 0.12, 0.13, 0.3, 0.45, 0.62, 0.8, 0.92, 1.0, 1.15, 1.4, 1.75, 2.15][i]))
	add(g, new THREE.LatheGeometry(bell, 28), gold, 1, -0.05, 3.7)
	add(g, new THREE.LatheGeometry(bell, 28), gold, 1.4, -0.1, -3.2).scale.setScalar(0.72)
	return g
}

function palm(rand: Rand, h: number) {
	const g = new THREE.Group()
	const bend = (rand() - 0.5) * 0.7
	const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(0, h * 0.6, bend * 0.2), new THREE.Vector3(0, h, bend))
	add(g, new THREE.TubeGeometry(curve, 10, 0.03, 6), std('#6b5540'))
	const leaf = std('#2f5a3c', '#1b3a20', 0.25, { side: THREE.DoubleSide })
	for (let i = 0; i < 11; i++) {
		const a = (i / 11) * Math.PI * 2 + rand() * 0.4
		const len = 0.62 + rand() * 0.22
		const geo = new THREE.PlaneGeometry(0.17, len, 2, 7)
		const p = geo.attributes.position
		for (let k = 0; k < p.count; k++) {
			const t = p.getY(k) / len + 0.5
			const w = Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)) ** 0.7
			const side = p.getX(k) * w
			p.setXYZ(k, side, 0.22 * t - 0.62 * t * t - Math.abs(side) * 0.6, t * len)
		}
		geo.computeVertexNormals()
		const m = add(g, geo, leaf, 0, h, bend)
		m.rotation.y = a
	}
	return g
}

function okinawa() {
	const g = new THREE.Group()
	const rand = seeded(5)
	const tile = std('#b5452a', '#a8381c', 0.16, { flatShading: true })
	const wall = std('#cbbba0', '#ffb060', 0.12, { flatShading: true })
	const house = new THREE.Group()
	add(house, new THREE.BoxGeometry(1.2, 0.5, 2.1), std('#8a6a4a', '#ff9a40', 0.1), 0, 0.3, 0)
	// 灯りのついた開口部
	for (const z of [-0.62, 0, 0.62]) add(house, new THREE.BoxGeometry(0.03, 0.34, 0.46), std('#ffd59a', '#ffb45e', 1.9), -0.6, 0.27, z)
	const roof = add(house, frustum(0.35, 1.75, 0.46), tile, 0, 0.76, 0)
	roof.scale.z = 1.55
	add(house, new THREE.BoxGeometry(0.4, 0.05, 0.6), std('#eadfce'), 0, 1.0, 0)
	house.position.set(1.4, 0, 0.3)
	house.scale.setScalar(1.25)
	g.add(house)
	for (let i = 0; i < 46; i++) {
		const s = 0.13 + rand() * 0.12
		const m = add(g, new THREE.DodecahedronGeometry(s, 0), wall, 0.1 + rand() * 0.1, 0.05 + (i % 2) * 0.17, (i / 45 - 0.5) * 4.6 + (Math.abs(i - 23) < 3 ? 9 : 0))
		m.rotation.set(rand() * 3, rand() * 3, 0)
	}
	;[[0.7, -3.2, 2.5], [2, -2.4, 3.1], [3, -1.2, 2.7], [2.6, 2.3, 3.2], [0.9, 3.1, 2.4], [1.7, 3.9, 2.9], [0.5, -4.2, 1.9]].forEach(([x, z, h]) => {
		const p = palm(rand, h)
		p.position.set(x, -0.1, z)
		g.add(p)
	})
	return g
}

function osaka() {
	const g = new THREE.Group()
	const castle = new THREE.Group()
	const stone = std('#7d7a74', '#ffb070', 0.05, { flatShading: true })
	const white = std('#f1ece0', '#ffd9a8', 0.42)
	const roof = std('#3f7a6b', '#1f5a48', 0.25, { flatShading: true })
	const gold = std('#f0c050', '#ffb020', 0.9)
	add(castle, frustum(1.62, 2.15, 0.75), stone, 0, 0.3, 0)
	let y = 0.67
	;[1.42, 1.18, 0.95, 0.72, 0.52].forEach((w, i) => {
		const h = 0.3 - i * 0.012
		add(castle, new THREE.BoxGeometry(w, h, w), white, 0, y + h / 2, 0)
		for (let k = -2; k <= 2; k++) add(castle, new THREE.BoxGeometry(0.02, h * 0.42, w * 0.075), std('#2a2620', '#ffb45e', k % 2 ? 1.3 : 0.1), -w / 2 - 0.006, y + h * 0.5, k * w * 0.18)
		y += h
		add(castle, frustum(w * 0.72, w * 1.32, 0.17), roof, 0, y + 0.07, 0)
		// 正面の破風
		if (i < 4) {
			const s = w * 0.3
			const tri = new THREE.Shape([new THREE.Vector2(-s, 0), new THREE.Vector2(s, 0), new THREE.Vector2(0, s * 0.72)])
			const m = add(castle, new THREE.ExtrudeGeometry(tri, { depth: 0.12, bevelEnabled: false }), i % 2 ? white : roof, -w * 0.6, y + 0.03, 0)
			m.rotation.y = -Math.PI / 2
			add(castle, new THREE.SphereGeometry(0.028, 8, 8), gold, -w * 0.6 - 0.12, y + 0.05 + s * 0.68, 0)
		}
		y += 0.13
	})
	const top = add(castle, flat(new THREE.CylinderGeometry(0.02, 0.36, 0.2, 4)), roof, 0, y + 0.1, 0)
	top.rotation.y = Math.PI / 4
	for (const z of [-0.2, 0.2]) {
		const fish = add(castle, new THREE.ConeGeometry(0.035, 0.17, 8), gold, 0, y + 0.17, z)
		fish.rotation.x = z > 0 ? 0.35 : -0.35
	}
	castle.position.set(1.4, -0.1, 0.5)
	castle.scale.setScalar(1.12)
	g.add(castle)
	const rand = seeded(9)
	for (let i = 0; i < 16; i++) {
		const h = 0.5 + rand() * 1.3
		const s = 0.4 + rand() * 0.35
		const z = (i < 8 ? -5 : 2.4) + (i % 8) * 0.42
		add(g, new THREE.BoxGeometry(s, h, s), std('#3b4050', '#ffffff', 1.1, { emissiveMap: windows(rand, 6, Math.round(h * 11)) }), 2.6 + rand() * 2.5, h / 2 - 0.15, z)
	}
	// 展望塔
	const steel = std('#aab4c4', '#7fb0ff', 0.4)
	const tower = latticeTower(2.5, steel)
	tower.position.set(1.4, -0.1, -2.7)
	g.add(tower)
	return g
}

const BUILD: Record<Place, () => THREE.Group> = { tokyo: () => tokyo(false), bangkok, okinawa, osaka, tokyo2: () => tokyo(true) }
export const LAMP: Record<Place, string> = { tokyo: '#ff9a50', bangkok: '#ffb040', okinawa: '#ff9a48', osaka: '#ffc27a', tokyo2: '#ffb27a' }

/** 砂に半分埋もれた、街の名前の巨大な文字 */
function monument(name: string, font: string) {
	const size = 256
	const text = name.toUpperCase()
	const c = document.createElement('canvas')
	const x = c.getContext('2d')!
	const face = `${size}px ${font}`
	x.font = face
	c.width = Math.ceil(x.measureText(text).width) + 16
	c.height = size
	x.font = face
	x.textBaseline = 'alphabetic'
	x.fillStyle = '#fff'
	x.fillText(text, 8, size * 0.95)
	const alpha = new THREE.CanvasTexture(c)
	alpha.anisotropy = 8
	const g = new THREE.Group()
	const w = c.width / size
	// 板を重ねて厚みを出す
	for (let i = 0; i < 9; i++) {
		const front = i === 8
		const mat = std(front ? '#dfc8a4' : '#7a4a30', front ? '#ffb878' : '#5a2a12', front ? 0.2 : 0.08, { alphaMap: alpha, alphaTest: 0.5, side: THREE.DoubleSide })
		const m = add(g, new THREE.PlaneGeometry(w, 1), mat, -i * 0.022, 0.5, 0)
		m.rotation.y = -Math.PI / 2
	}
	// 砂がくぼんだ場所で浮いて見えないように、支柱で立てる
	for (let i = 0; i < 6; i++) add(g, new THREE.BoxGeometry(0.035, 1.2, 0.035), std('#6a4632'), 0.09, -0.4, ((i + 0.5) / 6 - 0.5) * w * 0.94)
	g.userData.width = w
	return g
}

export function makeLandmark(place: Place, name: string, font: string) {
	const city = BUILD[place]()
	const sign = monument(name, font)
	return { city, sign }
}
