import { Link } from 'react-router-dom'
import { longDate } from '../components/landing/Reading'
import { Cover } from './Cover'
import { postPath, type Post } from './posts'

const PICTURE = { small: 'grid-cols-[clamp(108px,26%,150px)_minmax(0,1fr)]', medium: 'grid-cols-[clamp(108px,32%,190px)_minmax(0,1fr)]', large: 'grid-cols-[clamp(108px,44%,270px)_minmax(0,1fr)]' }

/** One article in a list. The whole card opens it; only the title is read out as the link. */
export function PostCard({ post, large, row, level = 3 }: { post: Post; large?: boolean; /** Beside the first article: the picture on the left, as large as the length of the list allows. */ row?: keyof typeof PICTURE; level?: 2 | 3 }) {
  const Title = `h${level}` as 'h2' | 'h3'
  return (
    <article className={`group relative ${row ? `grid ${PICTURE[row]} items-center gap-5 sm:gap-7` : ''}`}>
      <Cover kind={post.cover} className={row ? '!rounded-[18px]' : ''} />
      <div className={row ? '' : 'mt-5'}>
        <p className="text-[14.5px] tracking-[-.01em] text-[#6e6240]">{post.category}</p>
        <Title className={`mt-1.5 text-balance font-medium ${large ? 'text-[clamp(28px,3vw,46px)] leading-[1.06] tracking-[-.045em]' : row ? 'text-[clamp(18px,1.6vw,24px)] leading-[1.16] tracking-[-.03em]' : 'text-[clamp(21px,1.75vw,26px)] leading-[1.15] tracking-[-.035em]'}`}>
          <Link to={postPath(post)} className="decoration-[#f2b705] decoration-2 underline-offset-[5px] after:absolute after:inset-0 after:content-[''] group-hover:underline">{post.heading}</Link>
        </Title>
        {large && <p className="mt-4 max-w-[56ch] text-pretty text-[17px] leading-[1.55] text-[#4d4636]">{post.description}</p>}
        <p className={`text-[14.5px] tracking-[-.01em] text-[#6e6240] ${large ? 'mt-4' : 'mt-2.5'}`}><time dateTime={post.published}>{longDate(post.published)}</time>, {post.minutes} min</p>
      </div>
    </article>
  )
}
