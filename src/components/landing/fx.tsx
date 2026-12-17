'use client'

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import dynamic from 'next/dynamic'
import { MotionConfig } from 'motion/react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import AnimatedContent from '../react-bits/animated-content'
import BlurText from '../react-bits/blur-text'
import ClickSpark from '../react-bits/click-spark'
import Counter from '../react-bits/counter'
import GradualBlur from '../react-bits/gradual-blur'
import LogoLoop from '../react-bits/logo-loop'
import RotatingText from '../react-bits/rotating-text'
import ScrollReveal from '../react-bits/scroll-reveal'
import ScrollStack, { ScrollStackItem } from '../react-bits/scroll-stack'
import StarBorder from '../react-bits/star-border'
import TiltedCard from '../react-bits/tilted-card'

// Client-side effects for the landing page, built on free React Bits components (see README,
// Credits). Every effect has a still version: under prefers-reduced-motion, and for the WebGL
// background also on phones and with Save-Data, the plain content is shown instead.

function subscribeMedia(query: string) {
  return (onChange: () => void) => {
    const mq = window.matchMedia(query)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }
}

function useMedia(query: string, serverValue = false) {
  return useSyncExternalStore(
    subscribeMedia(query),
    () => window.matchMedia(query).matches,
    () => serverValue,
  )
}

export const useReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)')

// ---------- Hero background: Dark Veil (WebGL), loaded only when it will run ----------

const DarkVeil = dynamic(() => import('../react-bits/dark-veil'), { ssr: false })

export function HeroBackground() {
  const reduced = useReducedMotion()
  const small = useMedia('(max-width: 767px), (pointer: coarse)', true)
  const [saveData, setSaveData] = useState(false)
  useEffect(() => {
    const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once after mount, browser-only API
    setSaveData(Boolean(c?.saveData))
  }, [])
  const live = !reduced && !small && !saveData
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="landing-veil-still absolute inset-0" />
      {live && (
        <div className="absolute inset-0 animate-in duration-1000 fade-in-0">
          <DarkVeil color="#2a9ca1" speed={0.35} glow={0.5} brightness={0.9} quality={0.6} grain={0.04} warp={0.15} />
        </div>
      )}
      {/* Fades the veil into the page colour at the bottom and keeps the text readable. */}
      <div className="absolute inset-0 bg-[radial-gradient(70%_55%_at_50%_35%,transparent,rgba(6,8,9,0.55)_70%,#060809)]" />
      <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-b from-transparent to-[#060809]" />
    </div>
  )
}

// ---------- Headline: Blur Text, and Rotating Text for the four roles ----------

export function HeroHeadline({ line1, line2, className }: { line1: string; line2: string; className?: string }) {
  return (
    <MotionConfig reducedMotion="user">
      <h1 className={className}>
        <BlurText
          text={line1}
          animateBy="words"
          direction="bottom"
          delay={60}
          stepDuration={0.45}
          trigger="load"
          className="justify-center text-white"
        />
        <BlurText
          text={line2}
          animateBy="words"
          direction="bottom"
          delay={60}
          stepDuration={0.45}
          trigger="load"
          className="justify-center text-white/45"
        />
      </h1>
    </MotionConfig>
  )
}

export function RoleRotator({ prefix, roles }: { prefix: string; roles: string[] }) {
  return (
    <MotionConfig reducedMotion="user">
      <p className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-base text-white/70 sm:text-lg">
        <span>{prefix}</span>
        <span className="sr-only">{roles.join(', ')}</span>
        <RotatingText
          aria-hidden
          texts={roles}
          effect="slide"
          splitBy="words"
          rotationInterval={2400}
          staggerDuration={0.03}
          mainClassName="inline-flex overflow-hidden rounded-md border border-brand-300/30 bg-brand-500/15 px-2.5 py-0.5 font-medium text-brand-100"
        />
      </p>
    </MotionConfig>
  )
}

// ---------- Primary call to action: Star Border, with Click Spark ----------

export function PrimaryCta({ href, children }: { href: string; children: ReactNode }) {
  return (
    <ClickSpark sparkColor="#9fd6d8" sparkCount={10} sparkRadius={22} className="w-auto! h-auto! inline-flex">
      <StarBorder
        as="a"
        href={href}
        theme="dark"
        color="#7fd3d6"
        backgroundColor="#0f555b"
        textColor="#ffffff"
        radius={8}
        duration={5}
        className="min-h-11 px-6 text-[15px] font-medium"
      >
        {children}
      </StarBorder>
    </ClickSpark>
  )
}

// ---------- Product preview: Tilted Card, with Gradual Blur on its lower edge ----------

export function PreviewTilt({ children, label }: { children: ReactNode; label: string }) {
  const inner = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState(560)
  useEffect(() => {
    const el = inner.current
    if (!el) return
    const ro = new ResizeObserver(() => setHeight(Math.ceil(el.offsetHeight)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div className="relative" role="img" aria-label={label}>
      <TiltedCard
        containerWidth="100%"
        imageWidth="100%"
        containerHeight={height}
        imageHeight={height}
        rotateAmplitude={4}
        scaleOnHover={1.01}
        showTooltip={false}
        flipOnClick={false}
        glare={0.25}
        shadow={0.6}
        radius={12}
        perspective={1400}
        floating
      >
        <div ref={inner} className="relative">
          {children}
        </div>
      </TiltedCard>
      <GradualBlur position="bottom" height="5rem" strength={2} layers={5} curve="bezier" exponential opacity={1} />
    </div>
  )
}

// ---------- Section reveals: Animated Content and Scroll Reveal ----------

// Scroll-triggered reveals measure their positions once. The page still changes height after
// that (fonts, the preview's measured height, a language switch), so re-measure when it does.
export function ScrollRefresh() {
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined
    const ro = new ResizeObserver(() => {
      clearTimeout(t)
      t = setTimeout(() => ScrollTrigger.refresh(), 150)
    })
    ro.observe(document.body)
    return () => {
      clearTimeout(t)
      ro.disconnect()
    }
  }, [])
  return null
}

export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode
  className?: string
  delay?: number
}) {
  return (
    <AnimatedContent distance={40} duration={0.8} blur={6} delay={delay} threshold={0.15} className={className}>
      {children}
    </AnimatedContent>
  )
}

export function Statement({ text, className }: { text: string; className?: string }) {
  return (
    <ScrollReveal
      baseOpacity={0.12}
      enableBlur
      blurStrength={4}
      baseRotation={0}
      splitBy="words"
      containerClassName={className}
      textClassName="text-balance"
    >
      {text}
    </ScrollReveal>
  )
}

// ---------- Counter: counts up from 0 when it scrolls into view ----------

export function Stat({ value, size = 56, className }: { value: number; size?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setShown(value)
          io.disconnect()
        }
      },
      { threshold: 0.6 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [value])
  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{value}</span>
      <span aria-hidden>
        <Counter value={shown} fontSize={size} fontWeight={600} textColor="currentColor" tabular duration={1.1} />
      </span>
    </span>
  )
}

// ---------- Workflow: Scroll Stack on wide screens, a plain list on phones ----------

export function WorkflowStack({ cards }: { cards: ReactNode[] }) {
  const reduced = useReducedMotion()
  const wide = useMedia('(min-width: 1024px)')
  if (!wide || reduced)
    return (
      <ol className="flex flex-col gap-4">
        {cards.map((c, i) => (
          <li key={i} className="landing-card rounded-2xl p-5 sm:p-8">
            {c}
          </li>
        ))}
      </ol>
    )
  return (
    <ScrollStack
      useWindowScroll
      smoothScroll={false}
      itemDistance={120}
      itemStackDistance={28}
      stackPosition="14%"
      itemScale={0.035}
      baseScale={0.9}
      dimAmount={0.35}
      holdDistance={120}
    >
      {cards.map((c, i) => (
        <ScrollStackItem key={i} itemClassName="landing-card h-auto! rounded-2xl! p-8! xl:p-10!">
          {c}
        </ScrollStackItem>
      ))}
    </ScrollStack>
  )
}

// ---------- Built with: Logo Loop of plain wordmarks ----------

export function StackLoop({ items, label }: { items: string[]; label: string }) {
  return (
    <LogoLoop
      logos={items.map((name) => ({
        node: (
          <span className="text-xl font-semibold tracking-tight whitespace-nowrap text-white/70 sm:text-2xl">
            {name}
          </span>
        ),
        title: name,
      }))}
      speed={40}
      gap={56}
      logoHeight={32}
      pauseOnHover
      fadeOut
      fadeOutColor="#060809"
      ariaLabel={label}
    />
  )
}
