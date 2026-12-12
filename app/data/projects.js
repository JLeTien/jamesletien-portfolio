// Projects I've built outside of my day job — each gets a card on /projects and its own page at /projects/[slug].
// Add a screenshot to /public and set `cover` to its path (an .mp4 plays as a silent loop). `sections` are the write-up on the project's own page.
export const projects = [
    {
        slug: 'fortus',
        title: 'Fortus',
        summary: 'A social fitness app I co-founded and built, from first requirements through to the App Store.',
        role: 'Co-founder & CTO',
        timeline: 'Nov 2023 – present',
        stack: ['React Native', 'Expo', 'TypeScript', 'Firebase', 'PostgreSQL', 'Google Cloud'],
        cover: '/project-fortus-cover-2x.jpg',
        links: [
            { label: 'Instagram', href: 'https://www.instagram.com/fortus.fit/' },
            { label: 'LinkedIn', href: 'https://www.linkedin.com/company/96279723/' },
        ],
        sections: [
            { heading: 'Overview', body: 'Fortus is a start-up I co-founded in 2023. As CTO I own the technical side end to end, from gathering requirements through to deploying to production.' },
            { heading: 'The app', body: 'A React Native app built with Expo and written in TypeScript. React Navigation handles the screens, TanStack Query fetches and caches data so it still works offline, and Zustand holds app state. People sign in with Apple or Google through Firebase Auth, search runs on Algolia, and photos and videos are compressed before uploading to Firebase Storage. Builds ship through Expo’s EAS, with over-the-air updates and push notifications.' },
            { heading: 'The backend', body: 'TypeScript Cloud Functions on Firebase, backed by PostgreSQL 16 on Google Cloud SQL in Sydney. Queries are written in SQL and turned into type-safe TypeScript with sqlc, schema changes run as versioned migrations, and a Jest test suite runs against a Postgres database in Docker, with GitHub Actions and Codecov checking every change.' },
            { heading: 'The team', body: 'I’ve written most of the code, around 1,200 of the app’s 1,900+ commits, and review pull requests alongside a team of around ten contributors.' },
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
        cover: '/project-portfolio-cover-v4.png',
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
        cover: '/project-dermalens-cover.png',
        links: [{ label: 'Source on GitHub', href: 'https://github.com/JLeTien/REIT4841' }],
        sections: [
            { heading: 'Overview', body: 'For my honours thesis I trained an image classifier to recognise common skin conditions from photos, exploring how far a compact convolutional neural network can go as a first-pass screening aid.' },
            {
                heading: 'How it works',
                diagram: {
                    title: 'From labelled photos to a trained and evaluated classifier.',
                    columns: [
                        { label: 'Data', nodes: [{ title: 'Skin photos', detail: '27,146 images in ten labelled folders' }] },
                        { label: 'Prepare', nodes: [{ title: 'Resize and split', detail: '180×180 pixels, 80% training and 20% validation' }] },
                        { label: 'Augment', nodes: [{ title: 'Random changes', detail: 'Flips, rotation, zoom and contrast during training' }] },
                        { label: 'Model', nodes: [{ title: 'CNN in Keras', detail: 'Three convolution blocks, dropout and L2, ten outputs', accent: true }] },
                        { label: 'Train', nodes: [{ title: '50 epochs', detail: 'Learning rate halves when validation loss stalls' }] },
                        { label: 'Evaluate', nodes: [{ title: '64% accuracy', detail: 'Precision, recall, F1 and a confusion matrix' }] },
                    ],
                },
            },
            { heading: 'Pilot study', body: 'A prototype trained on 2,392 images across six conditions (acne, carcinoma, eczema, keratosis, milia and rosacea) to test the pipeline and model design before scaling up.' },
            { heading: 'Principal study', body: 'The full model was trained on 27,146 images across ten conditions, from melanoma and basal cell carcinoma to eczema, psoriasis and fungal infections. It is a three-layer CNN in Keras on 180×180 images, using random flips, rotation, zoom and contrast for augmentation, L2 regularisation and dropout to curb overfitting, and a learning rate that halves whenever progress stalls, over 50 epochs.' },
            { heading: 'Results', body: 'The model reached 64% accuracy on 5,429 held-out validation images (weighted F1 score 0.64), with precision, recall and F1 reported for each condition alongside a confusion matrix.' },
        ],
    },
    {
        slug: 'ark-energy',
        title: 'Ark Energy',
        summary: 'Automating the monthly market report Ark Energy’s board uses to decide where to invest, as 180DC UQ’s first tech consulting project.',
        role: 'Tech team lead, 180 Degrees Consulting UQ',
        timeline: 'Mar – Jul 2024',
        stack: ['Python', 'Scrapy', 'python-pptx', 'yfinance', 'Gemini API'],
        cover: '/project-ark-energy-cover-2x.png',
        links: [{ label: 'Source on GitHub', href: 'https://github.com/JLeTien/ArkEnergy' }],
        sections: [
            { heading: 'The problem', body: 'Every month, Ark Energy’s board meets to decide where to put its money next: which projects to fund, which partnerships to pursue, and where to invest. To prepare, the company paid an analyst to collect the latest industry news and market data by hand and turn it into a presentation, a slow and costly job repeated every month.' },
            { heading: 'My role', body: 'I took this on with 180 Degrees Consulting at UQ, a student society that does pro bono consulting for organisations. As its first tech team lead, I led the society’s first technical engagement, opening the door for 180DC UQ to take on tech consulting projects alongside its usual strategy work. I led a team of six that scoped, built and handed over the tool.' },
            { heading: 'What we built', body: 'A tool that turns a month of industry news and market data into a ready-to-present PowerPoint report with a single command, replacing the manual research behind each board meeting.' },
            {
                heading: 'How it fits together',
                diagram: {
                    title: 'One command runs the whole pipeline, from scraping the news to a finished deck.',
                    columns: [
                        { label: 'Sources', nodes: [
                            { lane: 0, title: 'News sites', detail: 'Energy Magazine and RenewEconomy' },
                            { lane: 1, title: 'Yahoo Finance', detail: 'Share prices for five peer companies' },
                            { lane: 2, title: 'Report template', detail: 'Commodities, projects and grants' },
                        ] },
                        { label: 'Collect', nodes: [
                            { lane: 0, title: 'Scrapy + Splash', detail: 'Two spiders crawl both sites and render each article' },
                            { lane: 1, title: 'yfinance', detail: 'Prices now, a week ago and a month ago' },
                        ] },
                        { label: 'Process', nodes: [
                            { lane: 0, title: 'Gemini', detail: 'Summarises each article into five dot points', accent: true },
                            { lane: 1, title: 'Price changes', detail: 'Week and month change, and market cap' },
                        ] },
                        { label: 'Build', nodes: [
                            { span: true, title: 'python-pptx', detail: 'Lays out the branded deck: news, competitors, commodities, projects and grants' },
                        ] },
                        { label: 'Present', nodes: [
                            { span: true, title: 'Monthly report', detail: 'A ready-to-present deck for the board’s investment meeting' },
                        ] },
                    ],
                },
            },
            { heading: 'How it works', body: 'Scrapy spiders collect the latest articles from Energy Magazine and RenewEconomy, and Google’s Gemini model summarises each one into five dot points (an earlier version used OpenAI). Share prices for five peer companies come from Yahoo Finance via yfinance, with week-on-week and month-on-month changes and market cap.' },
            { heading: 'The report', body: 'python-pptx assembles it all into a branded deck: a title slide, two news slides, a competitor table, key commodities, projects, grants, a disclaimer and references, saved straight to a Monthly Reports folder.' },
        ],
    },
    {
        slug: 'asciify',
        title: 'asciify',
        summary: 'Turn any video into coloured ASCII art, in the browser or from the command line.',
        role: 'Personal project',
        timeline: 'Feb 2026 – present',
        stack: ['JavaScript', 'Vite', 'WebCodecs', 'Python', 'OpenCV', 'NumPy'],
        cover: '/project-asciify-site-v2.mp4',
        links: [
            { label: 'Try it in your browser', href: 'https://asciify-murex.vercel.app' },
            { label: 'Source on GitHub', href: 'https://github.com/JLeTien/asciify' },
        ],
        sections: [
            { heading: 'Overview', body: 'asciify turns a video into the same clip drawn entirely in ASCII characters, each one coloured to match the original footage. It started as a Python script and is now also a website: drop in a video, tune the look with a live preview, and download the result as an MP4 or GIF.' },
            {
                heading: 'How it fits together',
                diagram: {
                    title: 'Every frame takes the same path, from pixels to coloured characters and back to video.',
                    columns: [
                        { label: 'Read', nodes: [
                            { span: true, title: 'Frames', detail: 'Each frame of the video, at its own frame rate' },
                        ] },
                        { label: 'Shrink', nodes: [
                            { span: true, title: 'Pixelate', detail: 'One pixel per character, 75 columns by default' },
                        ] },
                        { label: 'Map', nodes: [
                            { lane: 0, title: 'Brightness', detail: 'Lifted, then picks a character from space . : - = + * # % @ &' },
                            { lane: 1, title: 'Colour', detail: 'Keeps each pixel’s colour for its character' },
                        ] },
                        { label: 'Draw', nodes: [
                            { span: true, title: 'Glyphs', detail: 'Pre-drawn character stamps, tinted and placed on black', accent: true },
                        ] },
                        { label: 'Export', nodes: [
                            { span: true, title: 'MP4 or GIF', detail: 'H.264 through WebCodecs or imageio-ffmpeg, or a GIF' },
                        ] },
                    ],
                },
            },
            { heading: 'The website', body: 'Everything runs in the browser, so videos are never uploaded. A JavaScript port of the algorithm draws each frame onto a canvas for a live preview, with sliders for columns, lift and glow, a choice of character sets, and a split view beside the original. Exports are encoded on the device: MP4 through the browser’s WebCodecs encoder and mp4-muxer, and GIF through gifenc.' },
            { heading: 'The command line', body: 'The original Python script now draws frames directly with Pillow and NumPy instead of rendering HTML through wkhtmltoimage, which removed its temporary folders and system dependency and made it far faster: a 7-second clip converts in about 8 seconds. It takes the same options as flags, such as --columns, --lift, --glow and --split.' },
        ],
    },
]
