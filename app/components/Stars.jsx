// A rating out of 5 in halves, drawn as five stars: filled up to the rating, with half a star for a half,
// and the rest faint. They're sized by the text around them and filled in its colour.
const star = 'M8 1L9.88 6.01L15.23 6.25L11.04 9.59L12.47 14.75L8 11.8L3.53 14.75L4.96 9.59L0.77 6.25L6.12 6.01Z'

// `fill` is how much of the star is filled, from 0 to 1; the inner svg clips the filled star to that much of its width.
const Star = ({ fill }) => (
    <svg viewBox='0 0 16 16' aria-hidden='true' className='size-[1.1em] shrink-0'>
        <path d={star} className='fill-current opacity-20'/>
        {fill > 0 && (
            <svg width={16 * fill} height='16' viewBox={`0 0 ${16 * fill} 16`}>
                <path d={star} className='fill-current'/>
            </svg>
        )}
    </svg>
)

const Stars = ({ rating, className = '' }) => (
    <span role='img' aria-label={`Rated ${rating} out of 5`} className={`inline-flex items-center gap-px self-center ${className}`}>
        {[0, 1, 2, 3, 4].map((i) => <Star key={i} fill={Math.min(1, Math.max(0, rating - i))}/>)}
    </span>
)

export default Stars
