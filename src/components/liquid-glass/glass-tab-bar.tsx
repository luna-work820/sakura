'use client'

import { Tabs, TabsList, TabsPanel, TabsTab } from '@ui-sdk/react/tabs'
import { useEffect, useRef, type ComponentProps, type CSSProperties, type ReactNode } from 'react'

import { type GlassOptics } from './glass-layer'
import { type GlassSurface } from './glass-surface'
import { createTabBarMotion, type TabBarSize } from './glass-tab-bar-motion'
import { playSfx } from '../../utils/soundFx'

export type GlassTabBarItem<T extends string> = {
  value: T
  label: string
  icon: ReactNode
  disabled?: boolean
  featured?: boolean
}

export type GlassTabBarLens = 'frosted' | 'liquid'

export type GlassTabBarProps<T extends string> = {
  items: readonly GlassTabBarItem<T>[]
  value?: NoInfer<T>
  defaultValue?: NoInfer<T>
  onValueChange?: (value: NoInfer<T>) => void
  'aria-label': string
  surface?: GlassSurface
  lens?: GlassTabBarLens
  /** Bar background white opacity (0–1, default 0.1). */
  tint?: number
  blur?: number
  optics?: GlassOptics
  live?: boolean
  className?: string
  style?: CSSProperties
  children?: ReactNode
}

const ROW_IN = 5
const PILL_OVER = 2

/**
 * Pure GPU-composited Liquid Glass spring physics driver.
 * Uses the original moerat/Liquid Glass spring math (`createTabBarMotion`) directly
 * via rAF + CSS transforms — ZERO WebGL2 context conflict with MorphSlider and
 * ZERO main-thread `drawDom(document.body)` rasterization lag.
 */
function Bar<T extends string>({
  items,
  value,
  tint = 0.1,
  'aria-label': label,
}: Pick<GlassTabBarProps<T>, 'items' | 'surface' | 'lens' | 'tint' | 'blur' | 'optics' | 'live' | 'aria-label'> & {
  value: T | null
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const pillRef = useRef<HTMLSpanElement>(null)
  const selectRef = useRef<((i: number) => void) | null>(null)
  const index = items.findIndex((item) => item.value === value)
  const isFeaturedActive = index >= 0 && Boolean(items[index]?.featured)
  const clampedTint = Math.min(1, Math.max(0, tint))
  const count = Math.max(1, items.length)

  useEffect(() => {
    const host = hostRef.current
    const pill = pillRef.current
    if (!host || !pill) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const getTabs = () => [...host.querySelectorAll<HTMLElement>('[role="tab"]')]
    const getChosen = () => getTabs().findIndex((el) => el.getAttribute('aria-selected') === 'true')

    const measure = (): TabBarSize => ({
      w: host.offsetWidth,
      h: host.offsetHeight,
      slots: getTabs().map((el) => ({
        x: el.offsetLeft + el.offsetWidth / 2,
        w: el.offsetWidth + 2 * PILL_OVER,
        off: el.matches(':disabled, [aria-disabled="true"]'),
      })),
    })

    let size = measure()
    const motion = createTabBarMotion(size, Math.max(0, getChosen()))
    let rafId: number | null = null
    let lastTime = 0

    const applyRest = () => {
      const idx = Math.max(0, motion.selected)
      const slot = size.slots[idx]
      const h = Math.max(0, size.h - 2 * ROW_IN)
      const w = slot ? slot.w : size.w / count
      const cx = slot ? slot.x : size.w / 2
      host.style.transform = ''
      pill.style.width = `${w.toFixed(2)}px`
      pill.style.height = `${h.toFixed(2)}px`
      pill.style.transform = `translate3d(${(cx - w / 2).toFixed(2)}px, ${((size.h - h) / 2).toFixed(2)}px, 0)`
      pill.style.backgroundColor = 'rgba(255, 255, 255, 0.16)'
      pill.style.borderColor = 'rgba(255, 255, 255, 0.44)'
      pill.style.boxShadow =
        'inset 0 1px 1px rgba(255, 255, 255, 0.60), inset 0 -0.5px 1px rgba(255, 255, 255, 0.22)'
      pill.style.backdropFilter = 'blur(4px) saturate(125%)'
      ;(pill.style as CSSStyleDeclaration & { webkitBackdropFilter?: string }).webkitBackdropFilter =
        'blur(4px) saturate(125%)'
      delete host.dataset.glassLifted
    }

    const tick = (now: number) => {
      rafId = null
      const dt = lastTime ? Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000)) : 1 / 60
      lastTime = now

      const f = motion.step(dt)
      const { bar, lens, up } = f

      // Whole bar swells gently under press and stretches elastically when pulled past ends
      host.style.transform = `translate3d(${bar.x.toFixed(2)}px, ${bar.y.toFixed(2)}px, 0) scale(${bar.sx.toFixed(4)}, ${bar.sy.toFixed(4)})`

      // Liquid glass droplet lens lifts, thickens, thins/elongates with velocity, and settles with bounce
      const h = (size.h - 2 * ROW_IN + lens.grow) * lens.sy
      const left = lens.x - lens.w / 2
      const top = (size.h - h) / 2

      pill.style.width = `${lens.w.toFixed(2)}px`
      pill.style.height = `${h.toFixed(2)}px`
      pill.style.transform = `translate3d(${left.toFixed(2)}px, ${top.toFixed(2)}px, 0)`

      const lift = Math.max(0, Math.min(1, up))
      const bgAlpha = 0.16 - lift * 0.08
      const borderAlpha = 0.44 + lift * 0.44
      const topSpec = 0.60 + lift * 0.35
      const pinkRim = lift * 0.32
      const shadowAlpha = lift * 0.26

      pill.style.backgroundColor = `rgba(255, 255, 255, ${bgAlpha.toFixed(3)})`
      pill.style.borderColor = `rgba(255, 255, 255, ${borderAlpha.toFixed(3)})`
      pill.style.boxShadow =
        lift > 0.01
          ? `inset 0 1.4px 1.6px rgba(255, 255, 255, ${topSpec.toFixed(3)}), inset 0 -1.2px 2.4px rgba(255, 130, 180, ${pinkRim.toFixed(3)}), inset 1px 0 1.2px rgba(255, 255, 255, ${(lift * 0.42).toFixed(3)}), inset -1px 0 1.2px rgba(175, 225, 255, ${(lift * 0.32).toFixed(3)}), 0 ${(lift * 10).toFixed(1)}px ${(lift * 24).toFixed(1)}px -6px rgba(33, 28, 30, ${shadowAlpha.toFixed(3)})`
          : 'inset 0 1px 1px rgba(255, 255, 255, 0.60), inset 0 -0.5px 1px rgba(255, 255, 255, 0.22)'

      const blurPx = 4 + lift * 5
      const satPct = 125 + lift * 55
      const bright = 1 + lift * 0.08
      const filterStr = `blur(${blurPx.toFixed(1)}px) saturate(${Math.round(satPct)}%) brightness(${bright.toFixed(2)})`
      pill.style.backdropFilter = filterStr
      ;(pill.style as CSSStyleDeclaration & { webkitBackdropFilter?: string }).webkitBackdropFilter = filterStr

      if (lift > 0.12) host.dataset.glassLifted = 'true'
      else delete host.dataset.glassLifted

      if (f.moving) {
        rafId = requestAnimationFrame(tick)
      } else {
        lastTime = 0
        applyRest()
      }
    }

    const startLoop = () => {
      if (rafId === null) {
        lastTime = 0
        rafId = requestAnimationFrame(tick)
      }
    }

    // Initialize resting geometry once layout settles
    applyRest()

    selectRef.current = (i) => {
      if (i < 0 || motion.held || i === motion.selected) return
      size = measure()
      motion.layout(size)
      if (reduced.matches) {
        motion.rest(i)
        applyRest()
        return
      }
      motion.select(i)
      startLoop()
    }

    let finger = -1
    let restOrigin = { left: 0, top: 0 }
    let letGoAt = -Infinity

    const getRestOrigin = () => {
      const r = host.getBoundingClientRect()
      return {
        left: r.left + r.width / 2 - size.w / 2,
        top: r.top + r.height / 2 - size.h / 2,
      }
    }
    const localPoint = (e: PointerEvent) => ({
      x: e.clientX - restOrigin.left,
      y: e.clientY - restOrigin.top,
    })

    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== finger) return
      motion.move(localPoint(e))
      startLoop()
    }

    const letGo = () => {
      finger = -1
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }

    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== finger) return
      letGo()
      const chose = e.type === 'pointerup'
      const targetIdx = motion.release(chose)
      startLoop()
      if (!chose) return
      letGoAt = performance.now()
      const targetTab = getTabs()[targetIdx]
      if (targetTab && targetIdx !== getChosen()) {
        targetTab.click()
        requestAnimationFrame(() => selectRef.current?.(getChosen()))
      }
    }

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || finger !== -1 || reduced.matches) return
      size = measure()
      motion.layout(size)
      if (rafId === null) {
        motion.rest(Math.max(0, getChosen()))
      }
      restOrigin = getRestOrigin()
      if (!motion.press(localPoint(e))) return
      finger = e.pointerId
      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp)
      window.addEventListener('pointercancel', onUp)
      startLoop()
    }

    const onClick = (e: MouseEvent) => {
      if (!e.isTrusted || e.detail === 0 || performance.now() - letGoAt > 500) return
      e.preventDefault()
      e.stopPropagation()
    }

    const onDragStart = (e: DragEvent) => {
      if (finger !== -1) e.preventDefault()
    }

    const ro = new ResizeObserver(() => {
      const next = measure()
      if (next.w === size.w && next.h === size.h) return
      size = next
      motion.layout(size)
      if (rafId === null) {
        motion.rest(Math.max(0, getChosen()))
        applyRest()
      }
    })
    ro.observe(host)

    host.addEventListener('pointerdown', onDown)
    host.addEventListener('click', onClick, { capture: true })
    host.addEventListener('dragstart', onDragStart)

    return () => {
      letGo()
      if (rafId !== null) cancelAnimationFrame(rafId)
      ro.disconnect()
      host.removeEventListener('pointerdown', onDown)
      host.removeEventListener('click', onClick, { capture: true })
      host.removeEventListener('dragstart', onDragStart)
      selectRef.current = null
    }
  }, [count])

  useEffect(() => {
    selectRef.current?.(index)
  }, [index])

  return (
    <TabsList
      ref={hostRef}
      aria-label={label}
      className="relative isolate flex h-[50px] w-full touch-none rounded-full border-[0.5px] border-white/40 backdrop-blur-md shadow-[0_10px_28px_-12px_rgba(33,28,30,0.24),inset_0_1px_0.5px_rgba(255,255,255,0.52),inset_0_-0.5px_1px_rgba(255,255,255,0.20)] select-none [-webkit-tap-highlight-color:transparent] will-change-transform"
      style={{
        padding: `${ROW_IN}px`,
        backgroundColor: `rgba(255, 255, 255, ${clampedTint.toFixed(2)})`,
      }}
    >
      {/* Dynamic Q弹 Liquid Glass Lens Droplet */}
      <span
        ref={pillRef}
        aria-hidden
        className="pointer-events-none absolute top-0 left-0 z-20 rounded-full border-[0.5px] will-change-[transform,width,height] transition-opacity duration-200 ease-out"
        style={{
          opacity: index < 0 || isFeaturedActive ? 0 : 1,
        }}
      />

      {items.map((item) => {
        const active = item.value === value
        return (
          <TabsTab
            key={item.value}
            value={item.value}
            aria-label={item.label}
            disabled={item.disabled}
            className={`relative z-10 flex min-w-0 flex-1 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-1 focus-visible:ring-[#FF6DA3]/70 disabled:cursor-default disabled:opacity-40 transition-colors duration-200 ease-out ${
              active
                ? 'text-[color:var(--tab-bar-accent,#FF6DA3)]'
                : 'text-white'
            }`}
            style={{
              filter: active
                ? 'drop-shadow(0 1px 4px rgba(255, 109, 163, 0.38))'
                : 'drop-shadow(0 1px 3px rgba(33, 28, 30, 0.32))',
            }}
          >
            {item.featured ? (
              <span
                aria-hidden
                className={`flex items-center justify-center max-h-[28px] max-w-full overflow-hidden transition-transform duration-200 ease-out ${
                  active ? 'scale-108 opacity-100' : 'opacity-95'
                }`}
              >
                {item.icon}
              </span>
            ) : (
              <span
                aria-hidden
                className={`grid size-[19px] shrink-0 place-items-center [&>*]:size-full transition-transform duration-200 ease-out ${
                  active ? 'scale-110 opacity-100' : 'scale-100 opacity-95'
                }`}
              >
                {item.icon}
              </span>
            )}
            <span className="sr-only">{item.label}</span>
          </TabsTab>
        )
      })}
    </TabsList>
  )
}

export function GlassTabBar<T extends string>({
  items,
  value,
  defaultValue,
  onValueChange,
  className = '',
  style,
  children,
  ...bar
}: GlassTabBarProps<T>) {
  return (
    <Tabs<T>
      value={value}
      defaultValue={defaultValue ?? items[0]?.value}
      onValueChange={(next) => {
        if (next !== null) {
          const picked = items.find((item) => item.value === next)
          playSfx(picked?.featured ? 'card' : 'nav')
          onValueChange?.(next)
        }
      }}
      className="contents"
    >
      {({ value: chosen }) => (
        <>
          {children}
          <div
            className={`max-w-full ${className}`}
            style={{ width: items.length * 86 + 2 * ROW_IN, ...style }}
          >
            <Bar items={items} value={chosen} {...bar} />
          </div>
        </>
      )}
    </Tabs>
  )
}

export function GlassTabBarPanel({ keepMounted = true, ...rest }: ComponentProps<typeof TabsPanel>) {
  return <TabsPanel keepMounted={keepMounted} {...rest} />
}

export default GlassTabBar
