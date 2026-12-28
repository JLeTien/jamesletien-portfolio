// The services this site's data comes from, listed on the Credits page.
// The list itself is in /content/credits.json, so it can be edited at /admin.
//   name   the service, linking to `href`
//   what   what it supplies
//   how    how the site gets it (an API, a feed, …)
//   page   the page it's used on, one of `pages` below
//   note   any attribution the service asks for, in small print
//   soon   true while it isn't in use yet; it's marked "Coming soon"
//   kind   'inspiration' for a site I took ideas from, listed in its own section (only name, href and what)
import credits from '../../content/credits.json'

export const pages = [
    { value: '/films', label: 'Films' },
    { value: '/reading', label: 'Reading' },
    { value: '/listening', label: 'Listening' },
    { value: '/photos', label: 'Photos' },
    { value: '/journal', label: 'Journal' },
    { value: '/projects', label: 'Projects' },
]

export default credits
