// Text that rises into place word by word on load, so each line lifts in after the one above it.
const RiseIn = ({ text, delay = 120, stagger = 40 }) => {
    const words = text.split(' ')
    return words.map((word, i) => (
        <span key={i}>
            <span className='inline-block animate-rise motion-reduce:animate-none' style={{ animationDelay: `${delay + i * stagger}ms` }}>{word}</span>
            {i < words.length - 1 && ' '}
        </span>
    ))
}

export default RiseIn
