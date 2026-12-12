// Projects I've built outside of my day job — each gets a card on /projects and its own page at /projects/[slug].
// Add a screenshot to /public and set `cover` to its path. `sections` are the write-up on the project's own page.
export const projects = [
    {
        slug: 'fortus',
        title: 'Fortus',
        summary: 'A mobile app I co-founded and built, from first requirements through to production.',
        role: 'Co-founder & CTO',
        timeline: 'Nov 2023 – present',
        stack: ['React Native', 'JavaScript', 'CSS', 'AWS'],
        cover: null,
        links: [],
        sections: [
            { heading: 'Overview', body: 'Fortus is a start-up I co-founded in 2023. As CTO I own the technical side end to end, from gathering requirements through to deploying to production.' },
            { heading: 'What I built', body: 'A mobile app written in React Native, JavaScript and CSS, hosted on AWS.' },
            { heading: 'Along the way', body: 'Fortus has been through three venture programs: UQ Ventures Validate (2023) for market research and pitch refinement, Blackbird Giants Cohort 7 (2023) for mentorship from founders and VCs, and Folklore Ventures (2024) on a pre-Series A funding track.' },
        ],
    },
    {
        slug: 'portfolio',
        title: 'This portfolio',
        summary: 'A wall of everyday objects, each opening a different corner of what I do.',
        role: 'Design & development',
        timeline: '2025 – present',
        stack: ['Next.js', 'React', 'Tailwind CSS', 'Vercel'],
        cover: '/project-portfolio-cover.jpg',
        links: [{ label: 'Source on GitHub', href: 'https://github.com/JLeTien/jamesletien-portfolio' }],
        sections: [
            { heading: 'Overview', body: 'Instead of a list of links, the home page is a wall of objects I use every day. Each one opens a section of the site and has its own small interaction: the journal opens, the record spins out of its sleeve, and an ID slides out of the card holder.' },
            { heading: 'How it’s built', body: 'Next.js and React with Tailwind CSS, deployed on Vercel. Each object is a cut-out photo on a transparent background, and the interactions are CSS transforms and transitions.' },
        ],
    },
    {
        slug: 'ark-energy',
        title: 'Ark Energy',
        summary: 'A tool that builds Ark Energy’s monthly market report automatically, made through 180 Degrees Consulting.',
        role: 'Team lead, 180 Degrees Consulting',
        timeline: 'Mar – Jul 2024',
        stack: ['Python', 'Scrapy', 'python-pptx', 'yfinance', 'Gemini API'],
        cover: null,
        links: [{ label: 'Source on GitHub', href: 'https://github.com/JLeTien/ArkEnergy' }],
        sections: [
            { heading: 'Overview', body: 'Ark Energy, an Australian renewable energy company, was a client of 180 Degrees Consulting. I led a team of three building a tool that turns a month of industry news and market data into a ready-to-present PowerPoint report with one command.' },
            { heading: 'How it works', body: 'Scrapy spiders collect the latest articles from Energy Magazine and RenewEconomy, and Google’s Gemini model summarises each one into five dot points (an earlier version used OpenAI). Share prices for five peer companies come from Yahoo Finance via yfinance, with week-on-week and month-on-month changes and market cap.' },
            { heading: 'The report', body: 'python-pptx assembles it all into a branded deck: a title slide, two news slides, a competitor table, key commodities, projects, grants, a disclaimer and references, saved straight to a Monthly Reports folder.' },
        ],
    },
    {
        slug: 'luxe-sneakers',
        title: 'Luxe Sneakers',
        summary: 'A digital marketplace for sneakers, built for UQ’s Web Information Systems course.',
        role: 'University project',
        timeline: 'Jun – Nov 2023',
        stack: ['PHP', 'CodeIgniter', 'MySQL', 'JavaScript', 'Bootstrap', 'jQuery'],
        cover: null,
        links: [],
        sections: [
            { heading: 'Overview', body: 'An online marketplace for sneakers, built as the main project for the Web Information Systems course at the University of Queensland.' },
            { heading: 'How it’s built', body: 'The front end uses HTML, CSS and JavaScript with Bootstrap and jQuery. The back end is built on the CodeIgniter PHP framework following an MVC architecture, with MySQL for data.' },
        ],
    },
]
