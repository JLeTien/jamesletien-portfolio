// A Letterboxd rating out of 5 as stars, with ½ for a half star: 3.5 → ★★★½.
export const stars = (rating) => '★'.repeat(Math.floor(rating)) + (rating % 1 ? '½' : '')
