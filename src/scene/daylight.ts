import * as THREE from 'three'

/** 旅の進み具合ごとの空と光。夕方に出発し、月の夜を越えて、夜明けに着く */
const KEYS = [
	{ p: 0, zenith: '#131f42', horizon: '#cf5f30', light: '#ff9a5c', power: 2.3, ambient: '#5a4a66', moon: [0.62, -0.02] },
	{ p: 0.16, zenith: '#0c1732', horizon: '#6d4350', light: '#ffc596', power: 1.7, ambient: '#3a3f60', moon: [0.42, 0.035] },
	{ p: 0.34, zenith: '#060c1c', horizon: '#223a5c', light: '#dfe6ff', power: 2.2, ambient: '#273556', moon: [0.24, 0.07] },
	{ p: 0.62, zenith: '#050a18', horizon: '#1c3556', light: '#d4e0ff', power: 2.2, ambient: '#24345a', moon: [-0.1, 0.078] },
	{ p: 0.84, zenith: '#081733', horizon: '#34506f', light: '#e6dccb', power: 1.8, ambient: '#30415f', moon: [-0.3, 0.05] },
	{ p: 1, zenith: '#123a6b', horizon: '#ef9a68', light: '#ffb47c', power: 2.3, ambient: '#5f6c94', moon: [-0.46, 0.01] },
].map((k) => ({ ...k, zenith: new THREE.Color(k.zenith), horizon: new THREE.Color(k.horizon), light: new THREE.Color(k.light), ambient: new THREE.Color(k.ambient) }))

export class Daylight {
	zenith = new THREE.Color()
	horizon = new THREE.Color()
	light = new THREE.Color()
	ambient = new THREE.Color()
	power = 1
	/** 月(光源)の方向。カメラの奥側にあり、砂丘と車は逆光で縁取られる */
	moon = new THREE.Vector3()
	night = 0

	set(p: number) {
		let i = 0
		while (i < KEYS.length - 2 && p > KEYS[i + 1].p) i++
		const a = KEYS[i]
		const b = KEYS[i + 1]
		const t = THREE.MathUtils.smoothstep(p, a.p, b.p)
		this.zenith.lerpColors(a.zenith, b.zenith, t)
		this.horizon.lerpColors(a.horizon, b.horizon, t)
		this.light.lerpColors(a.light, b.light, t)
		this.ambient.lerpColors(a.ambient, b.ambient, t)
		this.power = a.power + (b.power - a.power) * t
		const az = a.moon[0] + (b.moon[0] - a.moon[0]) * t
		const el = a.moon[1] + (b.moon[1] - a.moon[1]) * t
		this.moon.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el))
		this.night = THREE.MathUtils.smoothstep(p, 0.06, 0.3) * (1 - THREE.MathUtils.smoothstep(p, 0.84, 0.97))
	}
}
