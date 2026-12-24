import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { Stop } from '../journey'
import { Daylight } from './daylight'
import { makeSand, makeSky } from './ground'
import { LAMP, makeLandmark } from './landmarks'
import { terrain } from './terrain'
import { Van } from './van'

const FOV = 24
const FOG = 0.024
const MONUMENT_FONT = '"Dela Gothic One", "Arial Black", sans-serif'

export type Frame = {
	/** 旅全体の進み具合 0〜1 */
	progress: number
	/** 進んだ距離(px) */
	travel: number
	/** 街への近さ 0〜1。近いほどカメラが寄る */
	near: number
	/** 積み荷の数 */
	loaded: number
	/** 1で画面の左外、0で定位置 */
	enter: number
}

export class World {
	readonly van: Van
	private renderer: THREE.WebGLRenderer
	private scene = new THREE.Scene()
	private camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200)
	private daylight = new Daylight()
	private sky = makeSky()
	private sand = makeSand()
	private moon = new THREE.DirectionalLight()
	private fill = new THREE.DirectionalLight()
	private lamps = [new THREE.PointLight('#fff', 0, 14, 0.4), new THREE.PointLight('#fff', 0, 14, 0.4)]
	private stops: { root: THREE.Group; sign: THREE.Group; z: number; color: THREE.Color }[] = []
	private w = 1
	private h = 1

	constructor(canvas: HTMLCanvasElement, private data: Stop[], cargo: number) {
		this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
		this.renderer.toneMapping = THREE.ACESFilmicToneMapping
		this.renderer.toneMappingExposure = 1.1
		const pmrem = new THREE.PMREMGenerator(this.renderer)
		this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
		pmrem.dispose()
		this.scene.fog = new THREE.FogExp2('#000', FOG)
		this.sand.uniforms.fog.value = FOG
		this.van = new Van(cargo)
		this.scene.add(this.sky.mesh, this.sand.mesh, this.van.group, this.moon, this.fill, ...this.lamps)
	}

	/** 文字の形を作るので、フォントが読み込まれてから呼ぶ */
	async build(url: string, onProgress: (ratio: number) => void) {
		const text = this.data.map((s) => s.name.toUpperCase()).join('')
		await Promise.race([document.fonts.load(`100px ${MONUMENT_FONT}`, text), new Promise((r) => setTimeout(r, 4000))]).catch(() => undefined)
		this.data.forEach((s) => {
			const { city, sign } = makeLandmark(s.id, s.name, MONUMENT_FONT)
			const root = new THREE.Group()
			root.add(city, sign)
			this.scene.add(root)
			this.stops.push({ root, sign, z: 0, color: new THREE.Color(LAMP[s.id]) })
		})
		await this.van.load(url, onProgress)
		// envMapIntensity は scene.environment には効かないので、素材ごとに環境マップを持たせる
		this.scene.traverse((o) => {
			if (!(o instanceof THREE.Mesh)) return
			for (const m of [o.material].flat()) if (m instanceof THREE.MeshStandardMaterial) m.envMap = this.scene.environment
		})
	}

	resize(w: number, h: number) {
		Object.assign(this, { w, h })
		this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
		this.renderer.setSize(w, h, false)
		this.camera.aspect = w / h
	}

	/** 画面の1pxが、車の位置で何ユニットにあたるか */
	private get scale() {
		return 4 / this.h
	}

	/** centers: それぞれの街が画面の中央に来るときの移動量(px) */
	place(centers: number[]) {
		const portrait = this.w < this.h
		this.stops.forEach((s, i) => {
			s.z = centers[i] * this.scale
			const cityX = 9.5
			const signX = 5.6
			s.root.position.z = 0
			const [city, sign] = s.root.children
			city.position.set(cityX, terrain(cityX + 1, s.z) - 0.08, 0)
			const size = Math.min(portrait ? 1.3 : 1.9, (portrait ? 5.2 : 7.6) / sign.userData.width)
			city.scale.setScalar(portrait ? 0.72 : 0.84)
			sign.scale.setScalar(size)
			const shift = portrait ? 0 : -0.6
			// 手前の砂丘に隠れない高さまで上げ、下端だけ砂に沈める
			let top = -Infinity
			const half = (sign.userData.width * size) / 2
			for (let k = -8; k <= 8; k++) for (const x of [3.6, 4.6, signX]) top = Math.max(top, terrain(x, s.z + shift + (k / 8) * half))
			sign.position.set(signX, top - 0.13 * size, shift)
			sign.rotation.set(0.0, 0.05, i % 2 ? 0.02 : -0.02)
		})
	}

	draw(f: Frame) {
		const { daylight: day, scene, camera, van } = this
		day.set(f.progress)
		const dist = f.travel * this.scale
		const vanZ = -f.enter * 7
		const road = dist + vanZ

		// 車。地面の起伏に沿わせる
		const y = (terrain(0, road + 0.45) + terrain(0, road - 0.45)) / 2
		van.group.position.set(0, y, vanZ)
		van.group.rotation.x = -Math.atan2(terrain(0, road + 0.45) - terrain(0, road - 0.45), 0.9)
		van.group.rotation.y = -0.1 - 0.16 * f.near
		const head = 0.25 + 0.75 * THREE.MathUtils.smoothstep(f.progress, 0.02, 0.14) - 0.65 * THREE.MathUtils.smoothstep(f.progress, 0.93, 1)
		van.update(road, head, f.loaded, 0.7)

		// カメラ。街では近づき、荒野では引いて小さな車を見せる
		const portrait = this.w < this.h
		const back = (portrait ? 10.4 : 9.6) - f.near * (portrait ? 1.2 : 2.3)
		const eye = 0.66 + (1 - f.near) * 0.16
		camera.position.set(-back, eye, portrait ? 0 : 0.45)
		const visible = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2))
		camera.lookAt(0, eye, portrait ? 0.1 : 0.75)
		camera.setViewOffset(this.w, this.h, 0, -this.h * (portrait ? 0.1 : 0.115), this.w, this.h)
		camera.updateMatrixWorld()

		// 光
		scene.fog!.color.copy(day.horizon)
		this.moon.position.copy(day.moon).multiplyScalar(20)
		this.moon.position.y += 3
		this.moon.color.copy(day.light)
		this.moon.intensity = day.power * 2.4 * Math.PI
		this.fill.position.set(-6, 3, 2)
		this.fill.color.copy(day.ambient).lerp(day.light, 0.4)
		this.fill.intensity = 5.5 * Math.PI

		const sky = this.sky.uniforms
		sky.zenith.value.copy(day.zenith)
		sky.horizon.value.copy(day.horizon)
		sky.moonDir.value.copy(day.moon)
		sky.moonColor.value.copy(day.light)
		sky.night.value = day.night
		sky.pixel.value = (visible / this.h) * 0.8
		this.sky.mesh.position.copy(camera.position)

		const sand = this.sand.uniforms
		sand.dist.value = dist
		sand.horizon.value.copy(day.horizon)
		sand.ambient.value.copy(day.ambient)
		sand.lightDir.value.copy(day.moon).setY(Math.max(day.moon.y, 0.05) + 0.12).normalize()
		sand.lightColor.value.copy(day.light).multiplyScalar(day.power)
		sand.head.value = head
		sand.vanY.value = y
		sand.vanZ.value = vanZ

		// 近い街から順に2つだけ、灯りを砂に落とす
		const order = this.stops.map((s) => ({ s, d: s.z - dist })).sort((a, b) => Math.abs(a.d) - Math.abs(b.d))
		this.stops.forEach((s) => {
			s.root.position.z = s.z - dist
			s.root.visible = Math.abs(s.z - dist) < 40
		})
		order.slice(0, 2).forEach(({ s, d }, i) => {
			const power = 1.15 * (1 - THREE.MathUtils.smoothstep(Math.abs(d), 6, 22))
			const lamp = this.lamps[i]
			lamp.position.set(4.3, 1.7, d)
			lamp.color.copy(s.color)
			lamp.intensity = power * 1.6 * Math.PI
			sand.lampPos.value[i].copy(lamp.position)
			sand.lampColor.value[i].copy(s.color).multiplyScalar(power)
		})
		this.renderer.render(scene, camera)
	}

	dispose() {
		this.scene.traverse((o) => {
			if (!(o instanceof THREE.Mesh)) return
			o.geometry.dispose()
			for (const m of [o.material].flat()) {
				for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose()
				m.dispose()
			}
		})
		this.scene.environment?.dispose()
		this.renderer.dispose()
	}
}
