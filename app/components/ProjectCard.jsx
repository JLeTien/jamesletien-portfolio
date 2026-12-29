import Link from 'next/link'
import { ViewTransition } from 'react'
import ProjectCover from './ProjectCover'

// Surface-level view of a project — the whole card links through to its own page.
const ProjectCard = ({ project, index }) => {
    const { slug, title, summary, timeline, stack, cover, wip, draft } = project
    return (
        <Link href={`/projects/${slug}`}
        className='group block animate-tile-in key-name'
        style={{ animationDelay: `${index * 55}ms` }}>
            {/* named like the cover on the project's page, so moving between them the cover grows into place */}
            <ViewTransition name={`cover-${slug}`} share='morph' default='none'>
            <span className='block overflow-hidden rounded-sm'>
                {cover
                    ? <ProjectCover src={cover} alt={wip ? `${title}, work in progress` : ''} wip={wip} eager={index < 3} width={1200} height={900} sizes='(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw' className='aspect-[4/3] h-auto w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]'/>
                    : <span className='block aspect-[4/3] w-full bg-step transition-transform duration-500 ease-out group-hover:scale-[1.03]'/>}
            </span>
            </ViewTransition>

            <span className='block pt-3.5 text-[13px] leading-[1.4]'>
                <span className='flex items-baseline justify-between gap-4'>
                    <span>
                        <span className='underline decoration-transparent decoration-2 underline-offset-4 transition-[text-decoration-color] duration-200 group-hover:decoration-blue-600' data-key>{title}</span>
                        {/* still being written up, like a journal draft */}
                        {draft && <span className='ml-2 inline-block rounded-full bg-step px-2 py-0.5 align-middle text-[11px] leading-none text-muted'>TBC</span>}
                    </span>
                    <span className='shrink-0 text-muted'>{timeline}</span>
                </span>
                <span className='mt-1 block max-w-[38ch] text-muted'>{summary}</span>
                <span className='mt-2.5 flex flex-wrap gap-1.5'>
                    {stack.map((tool) => <span key={tool} className='rounded-full bg-step px-2 py-0.5 text-[12px] text-muted'>{tool}</span>)}
                </span>
            </span>
        </Link>
    )
}

export default ProjectCard
