import { forwardRef } from 'react'
import { STOPS } from './journey'

/** モデルの真横の輪郭をなぞったもの */
const BODY =
	'M134.7 31.1 131.1 28.2 128.8 24.7 127.8 24 123.9 17.2 121.7 13.8 116.6 4 116.8 2.6 112.9.9 108.3 0 80.9.3 9.6.5 7.8 1.3 6.1 4 4.5 6.9 2.3 30.2 2 44.1.7 46.2 2.1 47.8.1 50.4 2.4 54.1 9.1 53.9 12 54.7 15.1 53.4 77 53.4 77.6 54.1 96.1 54.6 99.7 56.3 106.8 57.1 126.9 54.7 128.1 53.1 130.9 53.1 133.5 51.2 134.7 46.3 134.5 39.4Z'

const Wheel = ({ x }: { x: number }) => (
	<g transform={`translate(${x} 53.9)`}>
		<circle r="10" className="tyre" />
		<g className="hub">
			<circle r="5.6" />
			<path d="M0-5V5M-5 0H5" />
		</g>
	</g>
)

/**
 * 出発前の道。--p(0〜1)に合わせてバンが走り、ヘッドライトが届いた街の名前が灯る。
 * 読み込みが終わると、道が地平線になって上下に開く
 */
export const Departure = forwardRef<HTMLDivElement, { percent: number }>(({ percent }, ref) => (
	<div className="departure" ref={ref}>
		<p className="sr-only" role="status">
			Loading, {percent}%
		</p>
		<div className="dusk" aria-hidden="true" />
		<div className="night" aria-hidden="true" />
		<div className="lane" aria-hidden="true">
			<ol>
				{STOPS.map((s, i) => (
					<li key={s.id} style={{ left: `${20 + i * 17.5}%` }}>
						{s.name}
					</li>
				))}
			</ol>
			<i className="line" />
			<div className="runner">
				<i className="ray" />
				<svg viewBox="0 0 136 64">
					<path d={BODY} className="body" />
					<path className="glass" d="M32 7.5h22.5V23H32zM58 7.5h23V23H58zM89 7.5h20.5v14.8H89zM113 7l3 .3 9.5 14.8H113z" />
					<Wheel x={34} />
					<Wheel x={117} />
					<ellipse cx="133.6" cy="40.6" rx="1.5" ry="3.6" className="head" />
					<rect x=".2" y="39.5" width="1.8" height="6.5" className="tail" />
				</svg>
			</div>
		</div>
	</div>
))
