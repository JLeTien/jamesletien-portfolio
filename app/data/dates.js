// A plain 'YYYY-MM-DD' day as "19 Dec 2026". It's read in UTC so it stays the same day in every time zone.
export const day = (date) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${date}T00:00:00Z`))
