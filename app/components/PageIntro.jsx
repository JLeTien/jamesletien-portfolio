// One-line description under a page title, with a status for pages that aren't filled in yet.
const PageIntro = ({ description, status = '' }) => {
    return (
        <div className='text-[13px] leading-[1.45]'>
            <p className='text-muted'>{description}</p>
            {status && (
                <p className='mt-2 inline-flex items-center gap-2'>
                    <span aria-hidden='true' className='size-1.5 rounded-full bg-blue-600'/>
                    {status}
                </p>
            )}
        </div>
    )
}

export default PageIntro
