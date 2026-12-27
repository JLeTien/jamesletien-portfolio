// Large page title with an optional block (like the placard) beneath it.
// `inline` sits the block right beside the title on wide screens instead, its bottom level with the title's.
// `compact` leaves less room above and below, for a page that should fit a screen (like Listening).
const PageHead = ({ title, inline = false, compact = false, children }) => {
    const heading = <h1 className='m-0 text-[clamp(2rem,1.2rem+2.6vw,3.75rem)] leading-none font-medium tracking-[-0.04em]'>{title}</h1>
    return (
        <div className={`grid items-end gap-[clamp(10px,1.4vw,22px)] px-[clamp(16px,5.5vw,88px)] min-[900px]:grid-cols-[5fr_3fr_4fr] ${compact ? 'pt-[10vh] pb-[4vh] min-[900px]:pt-[5vh] min-[900px]:pb-[3.5vh]' : 'pt-[16vh] pb-[5vh] min-[900px]:pt-[11vh]'}`}>
            {inline && children
                ? <div className='min-[900px]:col-span-3 min-[900px]:flex min-[900px]:items-end min-[900px]:gap-[clamp(16px,2vw,32px)]'>
                    {heading}
                    <div className='mt-2.5 min-[900px]:mt-0'>{children}</div>
                </div>
                : <>
                    {heading}
                    {children && <div className='mt-2.5 justify-self-start min-[900px]:col-start-1'>{children}</div>}
                </>}
        </div>
    )
}

export default PageHead
