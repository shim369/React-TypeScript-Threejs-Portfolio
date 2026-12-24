import { Fragment, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ON_THE_ROAD, STOPS, type Job } from './journey'
import { Departure } from './Departure'
import { World } from './scene/world'
import './App.css'

gsap.registerPlugin(ScrollTrigger)

const MODEL = `${import.meta.env.BASE_URL}models/model2/scene.gltf`

/** Every job in the order it is passed. Each one becomes a piece of luggage. */
const JOBS: Job[] = STOPS.flatMap((s) => [...s.jobs, ...ON_THE_ROAD.filter((r) => r.after === s.id).map((r) => r.job)])

const calmMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

function JobCard({ job }: { job: Job }) {
	return (
		<article className="job" data-job>
			<p className="period">{job.period}</p>
			<h3>{job.title}</h3>
			<p>{job.body}</p>
			<p className="tech">{job.tech.join(', ')}</p>
		</article>
	)
}

function App() {
	const root = useRef<HTMLElement>(null)
	const track = useRef<HTMLDivElement>(null)
	const stage = useRef<HTMLCanvasElement>(null)
	const departure = useRef<HTMLDivElement>(null)
	const [status, setStatus] = useState<number | 'ready' | 'error'>(0)
	const [loaded, setLoaded] = useState(0)
	const [here, setHere] = useState(-1)

	useEffect(() => {
		const rootEl = root.current!
		const trackEl = track.current!
		const stageEl = stage.current!
		const calm = calmMotion()
		const stopEls = Array.from(trackEl.querySelectorAll<HTMLElement>('[data-stop]'))
		const jobEls = Array.from(trackEl.querySelectorAll<HTMLElement>('[data-job]'))
		const state = { p: 0, enter: calm ? 0 : 1 }
		const clamp = gsap.utils.clamp(0, 1)
		let alive = true
		let ready = false
		let failed = false
		let w = 0
		let h = 0
		let distance = 0
		let stops: { left: number; right: number }[] = []
		let jobs: number[] = []

		let world: World
		try {
			world = new World(stageEl, STOPS, JOBS.length)
		} catch {
			setStatus('error')
			return
		}

		const draw = () => {
			const travel = state.p * distance
			trackEl.style.transform = `translate3d(${-travel}px,0,0)`
			const middle = travel + w / 2
			const near = Math.max(...stops.map((s) => clamp((Math.min(middle - s.left, s.right - middle) + w * 0.3) / (w * 0.7))))
			const count = jobs.reduce((sum, left) => sum + clamp((travel + w * 0.62 - left) / (w * 0.22)), 0)
			setLoaded(Math.floor(count + 0.001))
			setHere(stops.findIndex((s) => middle >= s.left && middle < s.right))
			if (ready) world.draw({ progress: state.p, travel, near: near * near * (3 - 2 * near), loaded: count, enter: state.enter })
		}

		const layout = () => {
			w = rootEl.clientWidth
			h = stageEl.clientHeight
			distance = trackEl.offsetWidth - w
			rootEl.style.height = `${distance + h}px`
			stops = stopEls.map((el) => ({ left: el.offsetLeft, right: el.offsetLeft + el.offsetWidth }))
			jobs = jobEls.map((el) => el.getBoundingClientRect().left - trackEl.getBoundingClientRect().left)
			world.resize(w, h)
			if (ready) world.place(stops.map((s) => (s.left + s.right) / 2 - w / 2))
			draw()
		}

		const tween = gsap.to(state, {
			p: 1,
			ease: 'none',
			onUpdate: draw,
			scrollTrigger: { trigger: rootEl, start: 'top top', end: 'bottom bottom', scrub: calm ? true : 0.7 },
		})
		layout()
		ScrollTrigger.refresh()
		const resize = new ResizeObserver(() => {
			layout()
			ScrollTrigger.refresh()
		})
		resize.observe(stageEl)
		resize.observe(trackEl)

		// 出発前の画面。表示上の進み具合は、実際の読み込みを追いかけてなめらかに動く
		const gate = departure.current!
		const names = Array.from(gate.querySelectorAll('li'))
		const load = { p: 0 }
		const showLoad = () => {
			gate.style.setProperty('--p', String(load.p))
			names.forEach((el, i) => el.classList.toggle('lit', load.p >= [0.04, 0.17, 0.39, 0.62, 0.84][i]))
		}
		let loading: gsap.core.Tween | undefined
		let intro: gsap.core.Timeline | undefined
		const loadTo = (p: number, done?: () => void) => {
			loading?.kill()
			loading = gsap.to(load, { p, duration: calm ? 0.3 : 0.5 + (p - load.p) * 1.7, ease: 'sine.inOut', onUpdate: showLoad, onComplete: done })
		}
		loadTo(0.12)

		const depart = () => {
			if (!alive) return
			setStatus('ready')
			intro = gsap.timeline({ onComplete: () => void (gate.style.display = 'none') })
			if (calm) {
				intro.to(gate, { opacity: 0, duration: 0.5 })
				return
			}
			// バンが走り去り、道が地平線になって開く。続けて本編のバンが左から入ってくる
			intro
				.to(gate.querySelector('.runner'), { x: '+=45vw', duration: 0.75, ease: 'power2.in' })
				.to(names, { opacity: 0, y: -8, duration: 0.35, stagger: 0.06 }, 0.1)
				.to(gate.querySelector('.line'), { scaleY: 3, backgroundColor: '#ffb27a', duration: 0.4 }, 0.45)
				.to(gate.querySelector('.dusk'), { yPercent: -101, duration: 1.25, ease: 'power3.inOut' }, 0.75)
				.to(gate.querySelector('.night'), { yPercent: 101, duration: 1.25, ease: 'power3.inOut' }, 0.75)
				.to(gate.querySelector('.line'), { opacity: 0, duration: 0.5 }, 1.05)
				.to(state, { enter: 0, duration: 2.6, ease: 'power2.out', onUpdate: draw }, 1.0)
				.from([trackEl.querySelector('.hero h1'), trackEl.querySelector('.hero p')], { opacity: 0, x: -36, duration: 1, stagger: 0.14, ease: 'power3.out', clearProps: 'opacity,transform' }, 1.5)
				.from(rootEl.querySelector('.dash'), { opacity: 0, duration: 0.9, clearProps: 'opacity' }, 1.9)
		}

		world
			.build(MODEL, (r) => {
				// 失敗した後にも残りの画像の通知が届くので、エラー表示を上書きさせない
				if (!alive || failed) return
				setStatus(r)
				loadTo(0.12 + r * 0.76)
			})
			.then(() => {
				if (!alive) return
				ready = true
				layout() // 見せる前に一度描き、最初のコマのもたつきを済ませる
				loadTo(1, depart)
			})
			.catch((e) => {
				console.error(e)
				if (!alive) return
				failed = true
				loading?.kill()
				setStatus('error')
			})

		// Sideways trackpad swipes drive too
		const onWheel = (e: WheelEvent) => {
			if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
			e.preventDefault()
			window.scrollBy(0, e.deltaX)
		}
		rootEl.addEventListener('wheel', onWheel, { passive: false })

		return () => {
			alive = false
			rootEl.removeEventListener('wheel', onWheel)
			resize.disconnect()
			loading?.kill()
			intro?.kill()
			tween.scrollTrigger?.kill()
			tween.kill()
			world.dispose()
		}
	}, [])

	/** Drive to the given place */
	const goTo = (id: string) => {
		const el = document.getElementById(id)
		if (!el || !root.current) return
		window.scrollTo({ top: root.current.offsetTop + el.offsetLeft, behavior: calmMotion() ? 'auto' : 'smooth' })
	}

	const year = loaded ? JOBS[loaded - 1].year : 2013
	const latest = loaded ? JOBS[loaded - 1].tech.join(', ') : ''

	return (
		<main className="drive" ref={root}>
			<div className="view">
				<canvas ref={stage} role="img" aria-label="A rusty blue van crossing a desert, gaining luggage on its roof with every job" />
				<div className="track" ref={track}>
					<header className="hero">
						<h1>
							From Tokyo,
							<br />
							back to Tokyo.
						</h1>
						<p>
							By way of Bangkok, Okinawa and Osaka.
							<br />
							The work of Shinpei Ohtani, on the road since 2013.
						</p>
					</header>
					{STOPS.map((s) => (
						<Fragment key={s.id}>
							<section className="stop" id={s.id} data-stop>
								<div className="arrive">
									<h2>
										<span>{s.name}</span>
										{s.lead}
									</h2>
								</div>
								{s.jobs.map((j) => (
									<JobCard key={j.period} job={j} />
								))}
							</section>
							<div className="road">
								{ON_THE_ROAD.filter((r) => r.after === s.id).map((r) => (
									<JobCard key={r.job.period} job={r.job} />
								))}
							</div>
						</Fragment>
					))}
					<section className="last" id="next" onFocus={() => goTo('next')}>
						<h2>
							Still room
							<br />
							on the roof.
						</h2>
						<p>
							Thirteen years packed, and the road goes on.
							<br />
							See what I have built in my <a href="https://shinpei-ohtani.vercel.app">portfolio</a> and on <a href="https://github.com/shim369">GitHub</a>.
						</p>
						<small>
							3D model: <a href="https://sketchfab.com/3d-models/free-zuk-3d-model-bb4OJb5V4L0hgYjM3vtGvPB7ZMt">“(FREE) Żuk 3D model”</a> by{' '}
							<a href="https://sketchfab.com/karolmiklas">Karol Miklas</a> / <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
						</small>
					</section>
				</div>

				<footer className="dash">
					<p className="year" aria-hidden="true">
						{year}
					</p>
					<p className="cargo" aria-hidden="true">
						{loaded ? `${loaded} on the roof: ${latest}` : 'Scroll to set off'}
					</p>
					<nav aria-label="Route">
						{STOPS.map((s, i) => (
							<button key={s.id} type="button" aria-current={here === i ? 'location' : undefined} onClick={() => goTo(s.id)}>
								{s.name}
							</button>
						))}
					</nav>
				</footer>
				<div hidden={status === 'error'}>
					<Departure ref={departure} percent={typeof status === 'number' ? Math.round(status * 100) : 100} />
				</div>

				{status === 'error' ? (
					<p className="status" role="status">
						The 3D scene could not be shown. Please reload the page.
					</p>
				) : null}
			</div>
		</main>
	)
}

export default App
