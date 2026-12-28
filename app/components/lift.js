// How a cover, poster or record rises when the link or button it sits in (marked `group`) is hovered: up 4px, its
// shadow growing as if it came off the page. The same everywhere, so every picture feels like the same kind of object.
// Small thumbnails in a list don't lift; their row lights up instead.
export const lift = 'transition-[translate,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1 group-hover:shadow-lift motion-reduce:transition-none'
