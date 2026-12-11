import Image from 'next/image'
import { books } from '@/app/data/home'

const Reading = () => {
    return (
        <section aria-label='Currently reading' className='px-[clamp(16px,5.5vw,88px)]'>

            <ul className='grid grid-cols-2 gap-x-[clamp(10px,1.4vw,22px)] gap-y-10 sm:grid-cols-4 lg:grid-cols-6'>
                {books.map(({ title, author, cover, progress }, i) => (
                    <li key={i}>
                        {cover
                            ? <Image src={cover} alt='' width={600} height={900} className='aspect-[2/3] h-auto w-full rounded-sm object-cover'/>
                            : <span className='block aspect-[2/3] w-full rounded-sm bg-step'/>}

                        <p className='pt-3.5 text-[13px] leading-[1.4]'>
                            <span className='block'>{title}</span>
                            <span className='block text-muted'>{author}</span>
                        </p>

                        {progress != null && (
                            <span role='progressbar' aria-label={`${Math.round(progress * 100)}% read`}
                            aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}
                            className='mt-2 block h-0.5 w-full bg-step'>
                                <span className='block h-full bg-blue-600' style={{ width: `${progress * 100}%` }}/>
                            </span>
                        )}
                    </li>
                ))}
            </ul>
        </section>
    )
}

export default Reading
