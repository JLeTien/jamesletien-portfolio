'use client'

import { Children, cloneElement, isValidElement, useEffect, useRef } from 'react'

// Wrap every word of the text inside in its own span, keeping elements like links intact around them.
const splitWords = (node) => Children.map(node, (child) => {
    if (typeof child === 'string') {
        return child.split(/(\s+)/).map((part, i) => /^\s*$/.test(part)
            ? part
            : <span key={i} data-word className='text-muted transition-colors duration-500 data-[lit]:text-ink'>{part}</span>)
    }
    if (isValidElement(child) && child.props.children) {
        return cloneElement(child, {}, splitWords(child.props.children))
    }
    return child
})

// Words start grey and darken one after another in reading order, so the text reads as if it's being written.
// Writing waits for `delay`, and pauses at any word that hasn't scrolled into view yet.
const ScrollLit = ({ className, delay = 900, pace = 28, children }) => {
    const ref = useRef(null)

    useEffect(() => {
        const words = [...ref.current.querySelectorAll('[data-word]')]
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            words.forEach((word) => word.setAttribute('data-lit', ''))
            return
        }

        // A word counts as seen once it's above the bottom fifth of the screen.
        const seen = new Set()
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => { if (entry.isIntersecting) seen.add(entry.target) })
        }, { rootMargin: '0px 0px -20% 0px' })
        words.forEach((word) => observer.observe(word))

        let next = 0
        let ticker = 0
        const start = setTimeout(() => {
            ticker = setInterval(() => {
                if (next >= words.length) return clearInterval(ticker)
                if (seen.has(words[next])) words[next++].setAttribute('data-lit', '')
            }, pace)
        }, delay)

        return () => {
            clearTimeout(start)
            clearInterval(ticker)
            observer.disconnect()
        }
    }, [delay, pace])

    return <div ref={ref} className={className}>{splitWords(children)}</div>
}

export default ScrollLit
