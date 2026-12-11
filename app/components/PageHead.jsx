// Large page title with an optional block (like the placard) beneath it.
const PageHead = ({ title, children }) => {
    return (
        <div className='grid items-end gap-[clamp(10px,1.4vw,22px)] px-[clamp(16px,5.5vw,88px)] pt-[16vh] pb-[5vh] min-[900px]:grid-cols-[5fr_3fr_4fr] min-[900px]:pt-[11vh]'>
            <h1 className='m-0 text-[clamp(2rem,1.2rem+2.6vw,3.75rem)] leading-none font-medium tracking-[-0.04em]'>{title}</h1>
            {children && <div className='mt-2.5 justify-self-start min-[900px]:col-start-1'>{children}</div>}
        </div>
    )
}

export default PageHead
