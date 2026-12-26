/* All English words about Atul.
   Source: Atul's public GitHub (profile, READMEs, code) and LinkedIn profile (read 2026-12-25). */
import type { Content } from './types.ts';

export const en: Content = {
  name: 'Atul Pal',
  role: 'Software Developer',
  place: 'Mumbai, India',
  intro: 'I build financial software in React, Vue and Node.js, and I close the gap between the design and the live screen.',
  email: 'mr.atulofficial.in@gmail.com',
  // Each one becomes a postage stamp beside the letter. A line with an empty address stays hidden.
  social: [
    { name: 'GitHub', handle: 'atulknowsme', url: 'https://github.com/atulknowsme', mark: 'github', colour: '#24303a' },
    { name: 'LinkedIn', handle: 'atulknowsme', url: 'https://www.linkedin.com/in/atulknowsme/', mark: 'linkedin', colour: '#1f5f94' },
    { name: 'Instagram', handle: 'atulknowsme', url: 'https://www.instagram.com/atulknowsme/', mark: 'instagram', colour: '#a3315f' },
    { name: 'Fiverr', handle: 'Hire me', url: 'https://www.fiverr.com/s/Eg32bL7', mark: 'fiverr', colour: '#1f6e4a' }
  ],

  // Every project is a case on the evidence board. `need` and `fix` are the two cards to match.
  // `short` is the plain version, for the résumé and search engines.
  // `pics` holds real screenshots (img) or drawings (art).
  projects: [
    { slug: 'designlatch', name: 'DesignLatch', title: 'The Wrong Shade of Green', year: '2026', role: 'Creator, open source', need: 'One green in the design, another on the live site', fix: 'A tool that checks real pages against their design values',
      problem: 'The design named one shade of green. Somebody typed another by hand and walked away. Three sprints later half the buttons were wrong, and nobody had seen a thing.',
      built: 'A detector. It opens the real page in a browser, takes the fingerprints of its styles and checks them against the design values, rule by rule. It works from the command line, or beside an AI agent as an MCP server.',
      result: 'Every scan ends with a score and a report that names each mismatch, so a build can stop the culprit before it ships. The command-line tool is on npm in beta.',
      short: 'An open-source toolkit that catches design mistakes before release. It opens the real page in a browser, scores its styles against the design values and reports every mismatch. On npm as a command-line tool and an MCP server for AI agents.', tools: 'TypeScript, Node.js, Playwright, MCP, Jest', link: ['atulknowsme.github.io/designlatch', 'https://atulknowsme.github.io/designlatch/'],
      pics: [{ img: '/img/designlatch-1.jpg', cap: 'Exhibit A: the project site' }, { img: '/img/designlatch-2.jpg', cap: 'Exhibit B: two tools, one engine' }] },
    { slug: 'bhag-naruto-bhag', name: 'Bhag Naruto Bhag', title: 'The Missing Ninjas', year: '2023', role: 'Personal project', need: 'A dinosaur runs alone in Chrome, and there are no ninjas', fix: 'A running game with characters to choose from',
      problem: 'When the internet goes down, a dinosaur runs through Chrome. Every witness agrees on one thing: there was not a ninja in sight.',
      built: 'A running game in the browser. Pick a character, keep running, and leave with a higher score than you came with.',
      result: 'The ninjas have been found. They are still running, at the address below. On a phone, they ask you to turn the screen sideways.',
      short: 'A running game in the browser, with characters to choose from, a score and a high score to beat.', tools: 'React, JavaScript, CSS', link: ['Play Bhag Naruto Bhag', 'https://atulknowsme.github.io/BhagNarutoBhag/'],
      pics: [{ img: '/img/naruto.jpg', cap: 'Exhibit A: ready to run' }] },
    { slug: 'this-office', name: 'This Office', title: 'The Forgotten Portfolio', year: '2026', role: 'Personal project', need: 'Portfolios are opened, skimmed and never seen again', fix: 'A room where the visitor uncovers the story',
      problem: 'The victims were all portfolios. Each was opened, skimmed for a few seconds and never seen again.',
      built: 'The room you are standing in, with its rain, its cat, its old computer, and a safe that changes its code for every new case.',
      result: 'You are still here. The defence rests.',
      short: 'An interactive 3D detective\'s office that tells a portfolio as a case to solve, in English and Hindi, checked by more than 240 automated tests.', tools: 'Three.js, TypeScript, HTML, CSS', link: null,
      pics: [{ img: '/img/office.jpg', cap: 'Exhibit A: you are here' }] }
  ],

  // The shape is part of the safe puzzle. The number in each book is new for every case.
  books: [
    { title: 'Languages', shape: '▲', colour: '#1f5fbf', skills: 'JavaScript, TypeScript, Python, Go, SQL, HTML, CSS', used: 'The suspect switches between them mid-sentence.' },
    { title: 'Skills', shape: '●', colour: '#c4202f', skills: 'React, Vue 2 and 3, Redux, Pinia, Vuex, Node.js, Express, REST APIs, Playwright, Jest, GitHub Actions, AWS, NGINX, MCP, Tailwind CSS, Material UI, shadcn/ui, Bootstrap', used: 'Fingerprints were found on every one of them.' },
    { title: 'Experience', shape: '■', colour: '#a87400', skills: 'Trading dashboards, order management systems, ETF apps, real-time tables, interactive charts', used: 'More than three years inside FinTech, at Credence Analytics. Client names are blacked out on purpose.' },
    { title: 'Training', shape: '◆', colour: '#2f6b4f', skills: 'BSc in Computer Science, Google AI Professional Certificate, algorithms on NeetCode', used: 'Still in training, and does not deny it.' }
  ],

  // Short lines: they are painted on the wall
  career: [
    ['2021', 'Computer Science', 'Nagindas Khandwala College'],
    ['2023', 'Assistant Software Consultant', 'Credence Analytics, Mumbai'],
    ['2026', 'DesignLatch', 'Open-source design checks'],
    ['Now', 'Assistant Software Developer', 'Credence Analytics']
  ],

  // Résumé view, from LinkedIn
  pitch: 'Software developer with more than three years in FinTech. I build the screens people use to trade and manage orders, with real-time tables and interactive charts, and I work across the stack from React and Vue to Node.js and SQL. In my own time I publish open-source tools for developers.',
  glance: [['Experience', 'More than three years building financial software at Credence Analytics'], ['Languages', 'JavaScript, TypeScript, Python, Go and SQL'], ['Open source', 'Two developer tools published on npm: a command-line tool and an MCP server for AI agents']],
  stack: [['Languages', 'JavaScript, TypeScript, Python, Go, SQL, HTML, CSS'], ['User interfaces', 'React, Vue 2 and 3, Redux, Pinia, Vuex, Tailwind CSS, Material UI, shadcn/ui, Bootstrap'], ['Backend and cloud', 'Node.js, Express, REST APIs, AWS, NGINX'], ['Testing and tools', 'Playwright, Jest, GitHub Actions, MCP']],
  jobs: [
    ['Assistant Software Developer (A2), Credence Analytics', 'April 2026 to now. Mumbai, hybrid.', ['Build the interfaces of trading dashboards, order management systems and ETF apps.', 'Build real-time tables and interactive charts.']],
    ['Assistant Software Consultant (A1), Credence Analytics', 'May 2023 to April 2026.', ['Built modular applications across the stack: React and Vue in front, Node.js, Express and SQL behind.', 'Joined separately built parts into one application with micro-frontends.']]
  ],
  education: [['BSc, Computer Science', 'Nagindas Khandwala College, June 2021 to March 2023.']],
  certificates: [['Google AI Professional Certificate', 'Google, August 2026.']],

  how: [
    ['Measure, never guess', 'A match is a number, not an opinion. I compare a screen with its design the way others compare fingerprints.'],
    ['One version of the truth', 'State lives in one place. When every part tells the same story, big apps stay predictable.'],
    ['Travel light', 'Small bundles, lazy loading, cached requests. A page that jumps around has something to hide.'],
    ['Show the evidence early', 'A demo you can click settles more than a long report.'],
    ['Never close the notebook', 'AI-assisted engineering, with a Google AI certificate in 2026, and algorithms on NeetCode.']
  ],

  cat: { name: 'PIXEL', facts: [
    'The suspect built a whole running game because the Chrome dinosaur had no ninjas. I saw it.',
    'Often seen on NeetCode, solving algorithm problems that nobody reported.',
    'First sighted on GitHub in March 2022. By August there was a shopping site.',
    'Published a tool whose only job is to catch the wrong shade of green. I am black. I was not a suspect.'
  ] },

  next: { note: 'You searched every corner and left nothing unturned. That is how I like to work too. Good work, detective.', want: 'Freelance software contracts, SaaS MVP builds and part-time consulting.' },

  drafts: ['the hire page and résumé of 2026-12-26']
};
