import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { cn } from '@/lib/utils'

/**
 * Story text written in Markdown, styled like the website's article pages.
 * Raw HTML in the text is not rendered (react-markdown escapes it), so editors can't inject scripts.
 */
const components: Components = {
  p: ({ node: _node, ...props }) => <p className="leading-relaxed text-base md:text-lg" {...props} />,
  h1: ({ node: _node, ...props }) => <h2 className="text-2xl font-bold text-[#1a3a52] mb-3" {...props} />,
  h2: ({ node: _node, ...props }) => <h2 className="text-xl font-bold text-[#1a3a52] mb-3" {...props} />,
  h3: ({ node: _node, ...props }) => <h3 className="text-lg font-bold text-[#1a3a52] mb-2" {...props} />,
  ul: ({ node: _node, ...props }) => <ul className="list-disc pl-6 space-y-2 text-base md:text-lg leading-relaxed" {...props} />,
  ol: ({ node: _node, ...props }) => <ol className="list-decimal pl-6 space-y-2 text-base md:text-lg leading-relaxed" {...props} />,
  a: ({ node: _node, ...props }) => (
    <a className="text-[#2d9c4a] font-semibold hover:underline" target="_blank" rel="noopener noreferrer" {...props} />
  ),
  blockquote: ({ node: _node, ...props }) => (
    <blockquote className="border-l-4 border-[#2d9c4a] pl-4 italic text-gray-600" {...props} />
  ),
  img: ({ node: _node, alt, ...props }) => (
    // Plain <img>: images in the text can come from any host and are sized by the text column.
    <img alt={alt ?? ''} className="w-full rounded-lg" loading="lazy" {...props} />
  ),
  table: ({ node: _node, ...props }) => (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm md:text-base" {...props} />
    </div>
  ),
  th: ({ node: _node, ...props }) => <th className="border-b-2 border-gray-200 px-3 py-2 font-bold" {...props} />,
  td: ({ node: _node, ...props }) => <td className="border-b border-gray-100 px-3 py-2" {...props} />,
}

export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={cn('space-y-6 text-gray-700', className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  )
}
