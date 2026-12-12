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
        links: [
            { label: 'Instagram', href: 'https://www.instagram.com/fortus.fit/' },
            { label: 'LinkedIn', href: 'https://www.linkedin.com/company/96279723/' },
        ],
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
        slug: 'dermalens',
        title: 'DermaLens',
        summary: 'My honours thesis: a neural network that identifies ten skin conditions from a photo.',
        role: 'Honours thesis, UQ',
        timeline: '2024',
        stack: ['Python', 'TensorFlow', 'Keras', 'scikit-learn', 'Jupyter'],
        cover: null,
        links: [{ label: 'Source on GitHub', href: 'https://github.com/JLeTien/REIT4841' }],
        sections: [
            { heading: 'Overview', body: 'For my honours thesis I trained an image classifier to recognise common skin conditions from photos, exploring how far a compact convolutional neural network can go as a first-pass screening aid.' },
            { heading: 'Pilot study', body: 'A prototype trained on 2,392 images across six conditions (acne, carcinoma, eczema, keratosis, milia and rosacea) to test the pipeline and model design before scaling up.' },
            { heading: 'Principal study', body: 'The full model was trained on 27,146 images across ten conditions, from melanoma and basal cell carcinoma to eczema, psoriasis and fungal infections. It is a three-layer CNN in Keras on 180×180 images, using random flips, rotation, zoom and contrast for augmentation, L2 regularisation and dropout to curb overfitting, and a learning rate that halves whenever progress stalls, over 50 epochs.' },
            { heading: 'Results', body: 'The model reached 64% accuracy on 5,429 held-out validation images (weighted F1 score 0.64), with precision, recall and F1 reported for each condition alongside a confusion matrix.' },
        ],
    },
    {
        slug: 'ark-energy',
        title: 'Ark Energy',
        summary: 'A tool that builds Ark Energy’s monthly market report automatically, made through 180 Degrees Consulting.',
        role: 'Team lead, 180 Degrees Consulting',
        timeline: 'Mar – Jul 2024',
        stack: ['Python', 'Scrapy', 'python-pptx', 'yfinance', 'Gemini API'],
        cover: '/project-ark-energy-cover.jpg',
        links: [{ label: 'Source on GitHub', href: 'https://github.com/JLeTien/ArkEnergy' }],
        sections: [
            { heading: 'Overview', body: 'Ark Energy, an Australian renewable energy company, was a client of 180 Degrees Consulting. I led a team of three building a tool that turns a month of industry news and market data into a ready-to-present PowerPoint report with one command.' },
            { heading: 'How it works', body: 'Scrapy spiders collect the latest articles from Energy Magazine and RenewEconomy, and Google’s Gemini model summarises each one into five dot points (an earlier version used OpenAI). Share prices for five peer companies come from Yahoo Finance via yfinance, with week-on-week and month-on-month changes and market cap.' },
            { heading: 'The report', body: 'python-pptx assembles it all into a branded deck: a title slide, two news slides, a competitor table, key commodities, projects, grants, a disclaimer and references, saved straight to a Monthly Reports folder.' },
        ],
    },
]
