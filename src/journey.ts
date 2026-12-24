export type Place = 'tokyo' | 'bangkok' | 'okinawa' | 'osaka' | 'tokyo2'
export type Job = { period: string; year: number; title: string; body: string; tech: string[] }
export type Stop = { id: Place; name: string; lead: string; jobs: Job[] }

/** The route. Edit copy, or add and move jobs, in this file only. */
export const STOPS: Stop[] = [
	{
		id: 'tokyo',
		name: 'Tokyo',
		lead: 'First websites.',
		jobs: [
			{
				period: 'Jun 2013 – Mar 2014',
				year: 2013,
				title: 'Group company sites and an intranet portal',
				body: 'Coded new websites for companies in the group. On assignment at a client, built and ran their intranet portal.',
				tech: ['HTML / CSS', 'JavaScript', 'Drupal', 'MySQL'],
			},
			{
				period: 'Jun – Dec 2015',
				year: 2015,
				title: 'Admin screens for a music streaming service',
				body: 'Updated the admin screens. On assignment, coded a new intranet for a building materials maker from launch.',
				tech: ['PHP', 'Bootstrap', 'Photoshop'],
			},
		],
	},
	{
		id: 'bangkok',
		name: 'Bangkok',
		lead: 'Overseas, leading a team.',
		jobs: [
			{
				period: 'May 2016 – Feb 2017',
				year: 2016,
				title: 'Flight and pocket WiFi booking sites',
				body: 'Handled design, coding and daily operation. Also built the company’s recruiting site and edited video.',
				tech: ['WordPress', 'Sass', 'Illustrator', 'Premiere Pro'],
			},
			{
				period: 'Aug 2017 – Apr 2019',
				year: 2017,
				title: 'Online store for pocket WiFi rental',
				body: 'Led a mixed Japanese and international team of five. Ran the schedule and worked on the order flow, ads and SEO.',
				tech: ['Team lead', 'UI / UX design', 'SEO', 'After Effects'],
			},
		],
	},
	{
		id: 'okinawa',
		name: 'Okinawa',
		lead: 'Fully remote, from the island.',
		jobs: [
			{
				period: 'Apr 2021 – Oct 2023',
				year: 2021,
				title: 'Corporate and shopping sites',
				body: 'Joined a team of 30, fully remote. Built and kept updating sites for a wide range of industries, working through GitHub.',
				tech: ['GitHub', 'Remote teamwork'],
			},
		],
	},
	{
		id: 'osaka',
		name: 'Osaka',
		lead: 'From websites to systems.',
		jobs: [
			{
				period: 'Jun – Oct 2024',
				year: 2024,
				title: 'Production management system',
				body: 'Added features to a JavaFX Windows app and a React web app, then wrote and ran the integration tests.',
				tech: ['Java', 'React', 'TypeScript', 'PostgreSQL'],
			},
			{
				period: 'Oct 2024 – Feb 2025',
				year: 2024,
				title: 'Screens for a tablet packaging machine',
				body: 'Worked on a new desktop app. Designed and built its shared list component and the screens for drug preparation and progress.',
				tech: ['Electron', 'Node.js', 'SQL Server'],
			},
			{
				period: 'Mar – May 2025',
				year: 2025,
				title: 'Production management for the steel industry',
				body: 'Upgraded .NET and reworked shared code. Traced slow SQL to help the screens load faster.',
				tech: ['C#', '.NET'],
			},
			{
				period: 'Jun – Sep 2025',
				year: 2025,
				title: 'In-house recruiting and payroll tools',
				body: 'Took existing tools from analysis to release. Also developed a new desktop app for billing and payroll.',
				tech: ['Requirements', 'kintone', 'Google Apps Script'],
			},
		],
	},
	{
		id: 'tokyo2',
		name: 'Tokyo',
		lead: 'Fixing old code, building tools.',
		jobs: [
			{
				period: 'Oct 2025 – Jan 2026',
				year: 2025,
				title: 'Online store development and support',
				body: 'Changed features, traced what each change would affect, wrote test procedures, reviewed code and SQL, and coordinated releases.',
				tech: ['ASP.NET', 'Code review', 'GitLab'],
			},
			{
				period: 'Jun – Dec 2026',
				year: 2026,
				title: 'PHP migration, with my own Python tools',
				body: 'Diagnosed and handled 63 aging sites in half a year. Built two Python tools for the job, and one made site surveys over 4.4 times faster.',
				tech: ['Python', 'Docker', 'Gemini API', 'pytest', 'GitHub Actions'],
			},
		],
	},
]

/** Jobs passed on the road, after leaving the given stop. */
export const ON_THE_ROAD: { after: Place; job: Job }[] = [
	{
		after: 'bangkok',
		job: {
			period: 'Jul – Dec 2019',
			year: 2019,
			title: 'Corporate and banking websites',
			body: 'Built and updated client sites. On assignment, produced a bank’s website and landing pages.',
			tech: ['Adobe Experience Manager', 'Backlog'],
		},
	},
]
