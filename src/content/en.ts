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

  // The first three are on the evidence board. `need` and `fix` are the two cards to match.
  // `pics` holds real screenshots (img) or drawings (art).
  projects: [
    { slug: 'designlatch', name: 'DesignLatch', year: '2026', role: 'Creator, open source', need: 'The live site drifts from the design and nobody notices', fix: 'A tool that scores real pages against their design values',
      problem: 'The design says one shade of green. Someone types another by hand, and three sprints later half the buttons are wrong. Checking by eye does not catch it.',
      built: 'A toolkit that opens the real page in a browser, reads its styles, and compares them with the design values, rule by rule. It runs from the command line, or as an MCP server for AI agents.',
      result: 'Every scan gives a score and a report that names each mismatch, so a build can stop drift before it ships. The command-line tool is on npm in beta.', tools: 'TypeScript, Node.js, Playwright, MCP, Jest', link: ['atulknowsme.github.io/designlatch', 'https://atulknowsme.github.io/designlatch/'],
      pics: [{ img: '/img/designlatch-1.jpg', cap: 'The project site' }, { img: '/img/designlatch-2.jpg', cap: 'Two tools, one engine' }] },
    { slug: 'react-in-vue', name: 'React in Vue', year: '2023', role: 'Proof of concept', need: 'A Vue product wants to use React components', fix: 'Module Federation that loads React inside Vue',
      problem: 'The company built its product from micro-frontends in Vue. Then came the question: could React components live in there too?',
      built: 'Two apps that run separately. The React one publishes a component, and the Vue one fetches it while running and mounts it like its own.',
      result: 'A working pair that proved the idea, shared on GitHub with notes on the awkward parts of the setup.', tools: 'React, Vue, Webpack Module Federation', link: ['github.com/atulknowsme/ReactInVue', 'https://github.com/atulknowsme/ReactInVue'],
      pics: [{ art: 'nest', cap: 'React, sitting inside Vue' }] },
    { slug: 'trading-screens', name: 'Trading Screens', year: 'Since 2023', role: 'Credence Analytics', need: 'Traders work in heavy, dated screens full of data', fix: 'Lighter, responsive tables and charts',
      problem: 'Institutional trading tools show a great deal at once: live tables, charts, orders. Many grew heavy over the years.',
      built: 'Interfaces for FinTech dashboards, order management and ETF apps: real-time tables, interactive charts, and redesigns of older platforms.',
      result: 'More than three years of this work. Client names and numbers are left out on purpose.', tools: 'React, Vue 2 and 3, Redux, Pinia, Node.js, SQL', link: null,
      pics: [{ art: 'chart', cap: 'A drawing, not a client screen' }] },
    { slug: 'bhag-naruto-bhag', name: 'Bhag Naruto Bhag', year: '2023', role: 'Personal project',
      problem: 'The dinosaur game in Chrome is fun, but it does not have ninjas.',
      built: 'A running game in the browser, with characters to choose from, a score and a high score to beat.',
      result: 'You can play it now. On a phone, it asks you to turn the screen sideways.', tools: 'React, JavaScript, CSS', link: ['Play Bhag Naruto Bhag', 'https://atulknowsme.github.io/BhagNarutoBhag/'],
      pics: [{ img: '/img/naruto.jpg', cap: 'Ready to run' }] },
    { slug: 'fake-store', name: 'Fake Store', year: '2023', role: 'Practice project',
      problem: 'Learning state management from tutorials only goes so far.',
      built: 'A small shop with product pages, search, and a cart you can add to and empty, backed by a stand-in server.',
      result: 'A hands-on way to learn Redux Toolkit, loading states and routing.', tools: 'React, Redux Toolkit, React Router, Tailwind CSS', link: ['github.com/atulknowsme/fakeStore', 'https://github.com/atulknowsme/fakeStore'],
      pics: [{ art: 'shop', cap: 'A drawing of the idea' }] },
    { slug: 'this-office', name: 'This Office', year: '2026', role: 'Personal project',
      problem: 'Most portfolios are skimmed and forgotten.',
      built: 'The room you are standing in, with its rain, its cat and its old computer.',
      result: 'You are still here.', tools: 'Three.js, TypeScript, HTML, CSS', link: null,
      pics: [{ img: '/img/office.jpg', cap: 'You are here' }] }
  ],

  // shape and digit are the safe puzzle; the wall gives the order of the shapes
  books: [
    { title: 'Frontend', shape: '▲', digit: 7, colour: '#1f5fbf', skills: 'React, Vue 2 and 3, Redux, Pinia, Vuex, Tailwind CSS, Material UI, shadcn/ui, Bootstrap', used: 'Used in dashboards, redesigns and micro-frontends.' },
    { title: 'Tooling', shape: '●', digit: 4, colour: '#c4202f', skills: 'Node.js, Express, SQL, REST APIs, AWS, TypeScript, Playwright, Jest, GitHub Actions, NGINX, MCP', used: 'Used in DesignLatch, and behind the screens at work.' },
    { title: 'FinTech', shape: '■', digit: 2, colour: '#a87400', skills: 'Trading dashboards, order management systems, ETF apps, real-time tables, interactive charts', used: 'Used in day-to-day work.' }
  ],
  order: ['■', '▲', '●'],

  // Short lines: they are painted on the wall
  career: [
    ['2021', 'Computer Science', 'Nagindas Khandwala College'],
    ['2023', 'Assistant Software Consultant', 'Credence Analytics, Mumbai'],
    ['2026', 'DesignLatch', 'Open-source design checks'],
    ['Now', 'Assistant Software Developer', 'Credence Analytics']
  ],

  // Résumé view, from LinkedIn
  jobs: [
    ['Assistant Software Developer (A2), Credence Analytics', 'April 2026 to now. Mumbai, hybrid.'],
    ['Assistant Software Consultant (A1), Credence Analytics', 'May 2023 to April 2026. Modular applications across the stack: React and Vue in front, Node.js, Express and SQL behind, joined up with micro-frontends.']
  ],
  education: [['BSc, Computer Science', 'Nagindas Khandwala College, June 2021 to March 2023.']],
  certificates: [['Google AI Professional Certificate', 'Google, August 2026.']],

  how: [
    ['Measure, don\'t eyeball', 'If a screen should match its design, I compare values, not opinions.'],
    ['One source of truth', 'State lives in one place, so big apps stay predictable.'],
    ['Keep it light', 'Small bundles, lazy loading, cached requests, and no jumping layouts.'],
    ['Show it early', 'A demo you can click settles more than a long document.'],
    ['Learning now', 'AI-assisted engineering, with a Google AI certificate in 2026, and algorithms on NeetCode.']
  ],

  cat: { name: 'PIXEL', facts: [
    'Once built a running game because the Chrome dinosaur needed ninjas.',
    'Practises algorithm problems on NeetCode.',
    'Joined GitHub in March 2022 and put up a first shopping site that August.',
    'Published a tool whose whole job is noticing the wrong shade of green.'
  ] },

  next: { note: 'You looked in every corner. That is how I like to work too. Thank you for staying.', want: 'Freelance frontend contracts, SaaS MVP builds and part-time consulting.' },

  drafts: [] // approved by Atul, 2026-12-26
};
