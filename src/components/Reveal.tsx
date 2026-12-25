import { motion, useReducedMotion } from 'framer-motion'
import type { ElementType } from 'react'

/** Word-by-word masked reveal. Arabic joins letters, so we split on words only. */
export function Reveal({ text, as = 'h1', className, delay = 0, stagger = 0.07 }: { text: string; as?: ElementType; className?: string; delay?: number; stagger?: number }) {
  const reduce = useReducedMotion()
  const Tag = as
  const words = text.split(' ')
  return (
    <Tag className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} className="mask" aria-hidden>
          <motion.span
            initial={reduce ? false : { y: '108%' }}
            animate={{ y: 0 }}
            transition={{ duration: 0.95, delay: delay + i * stagger, ease: [0.16, 1, 0.3, 1] }}
          >
            {w}
            {i < words.length - 1 ? '\u00A0' : ''}
          </motion.span>
        </span>
      ))}
    </Tag>
  )
}
