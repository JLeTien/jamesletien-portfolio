// The Architecture page draws the site as a house over a waterfall: what visitors see is up in the light, and
// everything that keeps it running goes down into the rock. Scrolling takes you inside and down one level at a
// time. Levels are listed top to bottom; where each room sits in the drawing is in components/house/Scene.jsx.
//
// Each room needs:
//   id         where it's drawn (see components/house/Scene.jsx)
//   name       what the room is called in the building
//   tech       what it really is, shown under the name
//   does       what it does, in plain words
//   builtWith  the tools it's made from
//   cost       roughly what it costs to run
//   status     'open' once it's built and running; 'building' shows it under scaffolding
// And, while it's still being built:
//   today      how the job gets done in the meantime
//
// When a room is finished, set its status to 'open' and delete its `today`.

export const floors = [
    {
        level: 'R', name: 'Chimney top',
        rooms: [{
            id: 'edge', name: 'Antenna', tech: 'Vercel edge network', status: 'open',
            does: 'Every visit comes in here first. Vercel answers from the server nearest the visitor, and hands back a ready copy of the page when it has a fresh one, so most visits never go further down.',
            builtWith: ['Vercel', 'Edge network', 'HTTPS'],
            cost: 'Included in the Vercel plan.',
        }],
    },
    {
        level: '3', name: 'Upper terrace',
        rooms: [{
            id: 'pages', name: 'Galleries', tech: 'Next.js · React', status: 'open',
            does: 'The only level visitors walk through: Home, Projects, Journal, Reading, Photos, Films, Listening, Collection and About. The /admin editor I use from my phone is up here too.',
            builtWith: ['Next.js 16', 'React 19', 'Tailwind CSS 4'],
            cost: 'Included in the Vercel plan.',
            frames: ['Home', 'Projects', 'Journal', 'Reading', 'Photos', 'Films'],
        }],
    },
    {
        level: '2', name: 'Main terrace',
        rooms: [{
            id: 'desk', name: 'Front desk', tech: 'Next.js server', status: 'open',
            does: 'Puts each page together and keeps a ready copy of it for whoever’s next. It also checks who’s signing in to /admin: only my GitHub account gets a key.',
            builtWith: ['Vercel Functions', 'Cache Components', 'GitHub sign-in'],
            cost: 'Included in the Vercel plan.',
        }],
    },
    {
        level: '1', name: 'Under the terraces',
        rooms: [
            {
                id: 'darkroom', name: 'Darkroom', tech: 'AWS Lambda', status: 'building',
                does: 'Develops photos. When one lands in the vault, it reads the camera, date and colour, makes smaller copies for the page, and files the details in the archive.',
                today: 'This happens while the site is being built: every photo in the repo’s photos folder is read one by one. A new photo still needs a push and a rebuild.',
                builtWith: ['AWS Lambda', 'S3 events', 'sharp', 'exifr'],
                cost: 'Expected: free, well inside Lambda’s monthly allowance.',
            },
            {
                id: 'mailroom', name: 'Mailroom', tech: 'EventBridge · Lambda', status: 'building',
                does: 'Collects the post on a timer. Each night it fetches what I’ve watched and listened to and files it in the archive, so those pages keep themselves up to date.',
                today: 'Films are read straight from my Letterboxd feed, and the front desk refreshes them about once an hour. The Listening page is still empty.',
                builtWith: ['EventBridge Scheduler', 'AWS Lambda'],
                cost: 'Expected: free, well inside Lambda’s monthly allowance.',
            },
        ],
    },
    {
        level: 'B1', name: 'In the rock',
        rooms: [
            {
                id: 'archive', name: 'Archive', tech: 'Amazon DynamoDB', status: 'building',
                does: 'Filing cabinets for the words: books, journal entries, projects and page text. A save from my phone is filed here and live in seconds. If an entry changed somewhere else since I opened it, the save is refused rather than overwriting it.',
                today: 'The words are JSON files in the GitHub repo. Every save from /admin is a commit, and the site takes a minute or two to rebuild before it shows.',
                builtWith: ['Amazon DynamoDB', 'Conditional writes'],
                cost: 'Expected: well under $1 a month.',
            },
            {
                id: 'vault', name: 'Vault', tech: 'Amazon S3 · CloudFront', status: 'building',
                does: 'Keeps the original photos. My phone uploads straight into it with a one-time key, so photos go in at full size, and CloudFront delivers them quickly wherever the visitor is.',
                today: 'Images sit in the repo’s public folder. Photos uploaded from /admin are committed to GitHub, shrunk first to fit Vercel’s upload limit.',
                builtWith: ['Amazon S3', 'CloudFront', 'Presigned uploads'],
                cost: 'Expected: well under $1 a month.',
            },
        ],
    },
    {
        level: 'B2', name: 'Bedrock',
        rooms: [{
            id: 'foundations', name: 'Foundations', tech: 'AWS CDK · GitHub Actions', status: 'building',
            does: 'The blueprints. Every AWS part of the building is written down as TypeScript, so it can be reviewed like any other code and rebuilt exactly. GitHub deploys it without any stored keys, and a meter emails me if the bill passes $5.',
            today: 'Every push to the main branch on GitHub builds the site and puts it live on Vercel.',
            builtWith: ['AWS CDK', 'GitHub Actions', 'OIDC', 'AWS Budgets'],
            cost: 'Free.',
        }],
    },
]

// "3 of 8 rooms open", for under the page title.
const rooms = floors.flatMap((floor) => floor.rooms)
export const progress = `${rooms.filter((room) => room.status === 'open').length} of ${rooms.length} rooms open`
