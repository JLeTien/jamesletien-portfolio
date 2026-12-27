// Projects I've built outside of my day job — each gets a card on /projects and its own page at /projects/[slug].
// Add a screenshot to /public and set `cover` to its path (an .mp4 plays as a silent loop). `sections` are the write-up on the project's own page.
// `kind` sorts a project into a group on /projects: 'engineering' (the default) or 'design', for design and product work.
// The projects themselves are in /content/projects.json, so they can be edited at /admin.
import list from '../../content/projects.json'

export const kinds = [
    { key: 'engineering', label: 'Software engineering' },
    { key: 'design', label: 'Design & product', description: 'Outside of software engineering: designing things and shaping products' },
]

const kindOf = (project) => kinds.some(({ key }) => key === project.kind) ? project.kind : 'engineering'

// Each group in order, with its projects in the order they're listed.
export const groups = kinds.map((kind) => ({ ...kind, projects: list.filter((project) => kindOf(project) === kind.key) }))

// Every project, grouped the same way as on /projects, so "Next project" follows the page's order.
export const projects = groups.flatMap((group) => group.projects.map((project) => ({ ...project, kind: group.key })))
