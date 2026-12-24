import * as THREE from 'three'

const WHEEL_SIZE = 0.224 // モデル内でのタイヤの直径

/**
 * 車体と一体のメッシュから、つながっている頂点のかたまりごとに調べ、
 * タイヤの大きさのものを取り出して回転できるメッシュにする
 */
export function splitWheels(mesh: THREE.Mesh): THREE.Mesh[] {
	const geo = mesh.geometry
	const pos = geo.attributes.position
	const index = Array.from(geo.index!.array)
	const parent = Array.from({ length: pos.count }, (_, i) => i)
	const find = (i: number) => {
		while (parent[i] !== i) i = parent[i] = parent[parent[i]]
		return i
	}
	const join = (a: number, b: number) => void (parent[find(a)] = find(b))

	const seen = new Map<string, number>()
	for (let i = 0; i < pos.count; i++) {
		const key = [pos.getX(i), pos.getY(i), pos.getZ(i)].map((v) => v.toFixed(4)).join()
		const same = seen.get(key)
		if (same === undefined) seen.set(key, i)
		else join(i, same)
	}
	for (let i = 0; i < index.length; i += 3) {
		join(index[i], index[i + 1])
		join(index[i + 1], index[i + 2])
	}

	const boxes = new Map<number, THREE.Box3>()
	const v = new THREE.Vector3()
	for (let i = 0; i < pos.count; i++) {
		const root = find(i)
		if (!boxes.has(root)) boxes.set(root, new THREE.Box3())
		boxes.get(root)!.expandByPoint(v.fromBufferAttribute(pos, i))
	}

	const wheels: THREE.Mesh[] = []
	const rest = new Set(boxes.keys())
	boxes.forEach((box, root) => {
		const size = box.getSize(new THREE.Vector3())
		if (Math.abs(size.y - WHEEL_SIZE) > 0.01 || Math.abs(size.z - WHEEL_SIZE) > 0.01) return
		rest.delete(root)
		const center = box.getCenter(new THREE.Vector3())
		const part = geo.clone()
		part.setIndex(index.filter((i) => find(i) === root))
		part.translate(-center.x, -center.y, -center.z)
		const wheel = new THREE.Mesh(part, mesh.material)
		wheel.position.copy(center)
		mesh.add(wheel)
		wheels.push(wheel)
	})
	geo.setIndex(index.filter((i) => rest.has(find(i))))
	return wheels
}
