'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { motion, useReducedMotion, useScroll, useSpring } from 'framer-motion'
import { ITimelineEntry } from '@/models/Team'

interface TeamTimelineProps {
  entries: ITimelineEntry[]
}

/** Vertical scroll timeline: a rail that fills as you scroll, with a card (and photos) per period. */
export default function TeamTimeline({ entries }: TeamTimelineProps) {
  const railRef = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()
  const [lightbox, setLightbox] = useState<{ photos: string[]; index: number; title: string } | null>(null)

  const { scrollYProgress } = useScroll({
    target: railRef,
    offset: ['start 70%', 'end 85%'],
  })
  const fill = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 })

  if (entries.length === 0) return null

  return (
    <>
      <div ref={railRef} className="relative max-w-5xl mx-auto">
        {/* Rail */}
        <div className="absolute left-[15px] md:left-1/2 md:-translate-x-1/2 top-0 bottom-0 w-px bg-neon-green/15" aria-hidden />
        <motion.div
          className="absolute left-[15px] md:left-1/2 md:-translate-x-1/2 top-0 bottom-0 w-0.5 -ml-px md:ml-0 origin-top bg-neon-green shadow-[0_0_12px_rgba(100,255,218,0.7)]"
          style={{ scaleY: reduceMotion ? 1 : fill }}
          aria-hidden
        />

        <ol className="space-y-12 md:space-y-14">
          {entries.map((entry, index) => {
            const isLeft = index % 2 === 0
            return (
              <li key={entry.id} className="relative pl-12 md:pl-0">
                {/* Node */}
                <motion.span
                  className="absolute left-[15px] md:left-1/2 top-6 -translate-x-1/2 w-4 h-4 rounded-full border-2 border-neon-green bg-cyber-dark z-10"
                  initial={reduceMotion ? false : { scale: 0.4, backgroundColor: '#0a192f' }}
                  whileInView={{ scale: 1, backgroundColor: '#64ffda' }}
                  viewport={{ once: true, margin: '0px 0px -25% 0px' }}
                  transition={{ duration: 0.4 }}
                  aria-hidden
                />

                <div className={`md:w-1/2 ${isLeft ? 'md:pr-12' : 'md:ml-auto md:pl-12'}`}>
                  <motion.article
                    className="code-block rounded-lg overflow-hidden"
                    initial={reduceMotion ? false : { opacity: 0, y: 32 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-12% 0px' }}
                    transition={{ duration: 0.6, ease: 'easeOut' }}
                  >
                    <header className="px-5 pt-5">
                      <p className="font-mono text-sm text-neon-blue">
                        <span className="text-cyber-gray">// </span>
                        {entry.label || entry.year}
                      </p>
                      <h3 className="mt-1 font-mono text-xl font-bold text-neon-green break-words">{entry.title}</h3>
                      {entry.description && (
                        <p className="mt-3 font-mono text-sm leading-relaxed text-cyber-light-gray whitespace-pre-line">
                          {entry.description}
                        </p>
                      )}
                    </header>

                    {entry.photos.length > 0 ? (
                      <PhotoGrid
                        photos={entry.photos}
                        title={entry.title}
                        onOpen={(i) => setLightbox({ photos: entry.photos, index: i, title: entry.title })}
                      />
                    ) : (
                      <div className="h-5" />
                    )}
                  </motion.article>
                </div>
              </li>
            )
          })}
        </ol>
      </div>

      {lightbox && <Lightbox state={lightbox} onChange={setLightbox} />}
    </>
  )
}

const MAX_VISIBLE = 4

function PhotoGrid({ photos, title, onOpen }: { photos: string[]; title: string; onOpen: (index: number) => void }) {
  const visible = photos.slice(0, MAX_VISIBLE)
  const extra = photos.length - MAX_VISIBLE

  // 1 photo: wide. 2: side by side. 3: one wide + two. 4+: one wide + three (last shows +N).
  const layout = visible.length === 1 ? 'grid-cols-1' : visible.length <= 3 ? 'grid-cols-2' : 'grid-cols-3'
  const heroSpan = visible.length === 3 ? 'col-span-2' : 'col-span-3'

  return (
    <div className={`mt-5 p-2 grid gap-2 ${layout}`}>
      {visible.map((url, i) => {
        const isHero = visible.length >= 3 && i === 0
        return (
          <button
            key={url}
            type="button"
            onClick={() => onOpen(i)}
            aria-label={`Open photo ${i + 1} of ${photos.length}: ${title}`}
            className={`group relative overflow-hidden rounded border border-neon-green/20 hover:border-neon-green transition-colors duration-300 ${
              isHero ? `${heroSpan} aspect-video` : visible.length === 1 ? 'aspect-video' : 'aspect-square'
            }`}
          >
            <Image
              src={url}
              alt={`${title} (${i + 1})`}
              fill
              sizes="(min-width: 768px) 480px, 90vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
            {extra > 0 && i === visible.length - 1 && (
              <span className="absolute inset-0 bg-cyber-dark/70 flex items-center justify-center font-mono text-2xl text-neon-green">
                +{extra}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

function Lightbox({
  state,
  onChange,
}: {
  state: { photos: string[]; index: number; title: string }
  onChange: (next: { photos: string[]; index: number; title: string } | null) => void
}) {
  const { photos, index, title } = state
  const go = useCallback(
    (delta: number) => onChange({ ...state, index: (index + delta + photos.length) % photos.length }),
    [state, index, photos.length, onChange]
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onChange(null)
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
    }
  }, [go, onChange])

  const buttonClass =
    'absolute w-10 h-10 rounded border border-neon-green/40 bg-cyber-dark/80 text-neon-green font-mono hover:bg-neon-green hover:text-cyber-dark transition-colors duration-300'

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-4"
      onClick={() => onChange(null)}
    >
      <div className="relative w-full max-w-5xl h-[80vh]" onClick={(e) => e.stopPropagation()}>
        <Image src={photos[index]} alt={`${title} (${index + 1})`} fill sizes="100vw" className="object-contain" priority />
      </div>
      <button type="button" autoFocus onClick={() => onChange(null)} aria-label="Close" className={`${buttonClass} top-4 right-4`}>
        ✕
      </button>
      {photos.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); go(-1) }}
            aria-label="Previous photo"
            className={`${buttonClass} left-4 top-1/2 -translate-y-1/2`}
          >
            ←
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); go(1) }}
            aria-label="Next photo"
            className={`${buttonClass} right-4 top-1/2 -translate-y-1/2`}
          >
            →
          </button>
        </>
      )}
      <p className="absolute bottom-4 left-1/2 -translate-x-1/2 font-mono text-sm text-cyber-gray">
        {title} · {index + 1}/{photos.length}
      </p>
    </div>
  )
}
