/**
 * Accessible resizable separator helper and component.
 *
 * Provides consistent ARIA range semantics (`role="separator"`, `tabIndex={0}`,
 * `aria-orientation`, `aria-label`, `aria-valuenow/min/max/valuetext`) and
 * keyboard resizing (Arrow, Shift+Arrow, Home, End, Enter/Backspace) while
 * keeping existing pointer drag and double-click handlers intact.
 */
import type { HTMLAttributes, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'

export interface ResizableSeparatorOptions {
  readonly className: string
  readonly orientation: 'horizontal' | 'vertical'
  readonly label: string
  readonly title?: string
  readonly value: number
  readonly min: number
  readonly max: number
  readonly valueText: string
  readonly step: number
  readonly largeStep: number
  /** Flip arrow key direction (e.g. left edge where ArrowLeft widens, or top edge where ArrowUp grows). */
  readonly invertKeys?: boolean
  readonly onChange: (nextValue: number) => void
  readonly onReset?: () => void
  readonly onPointerDown?: (event: ReactPointerEvent<HTMLDivElement>) => void
  readonly onDoubleClick?: () => void
}

function clampValue(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

/**
 * Build host `<div>` props for a keyboard-accessible resizable separator.
 * Pure function (no hooks), so it can be called inside `.map()` loops as well.
 */
export function resizableSeparatorProps(options: ResizableSeparatorOptions): HTMLAttributes<HTMLDivElement> {
  const {
    className,
    orientation,
    label,
    title,
    value,
    min,
    max,
    valueText,
    step,
    largeStep,
    invertKeys = false,
    onChange,
    onReset,
    onPointerDown,
    onDoubleClick,
  } = options

  const safeMin = Math.round(Math.min(min, max))
  const safeMax = Math.round(Math.max(min, max))
  const safeValue = Math.round(clampValue(value, safeMin, safeMax))

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    const delta = event.shiftKey ? largeStep : step
    const sign = invertKeys ? -1 : 1
    let next: number | undefined

    if (orientation === 'vertical') {
      if (event.key === 'ArrowRight') next = clampValue(safeValue + delta * sign, safeMin, safeMax)
      else if (event.key === 'ArrowLeft') next = clampValue(safeValue - delta * sign, safeMin, safeMax)
    } else {
      if (event.key === 'ArrowDown') next = clampValue(safeValue + delta * sign, safeMin, safeMax)
      else if (event.key === 'ArrowUp') next = clampValue(safeValue - delta * sign, safeMin, safeMax)
    }

    if (event.key === 'Home') {
      next = safeMin
    } else if (event.key === 'End') {
      next = safeMax
    } else if ((event.key === 'Enter' || event.key === 'Backspace') && onReset !== undefined) {
      event.preventDefault()
      event.stopPropagation()
      onReset()
      return
    }

    if (next !== undefined) {
      event.preventDefault()
      event.stopPropagation()
      onChange(Math.round(next))
    }
  }

  return {
    className,
    role: 'separator',
    tabIndex: 0,
    'aria-orientation': orientation,
    'aria-label': label,
    'aria-valuenow': safeValue,
    'aria-valuemin': safeMin,
    'aria-valuemax': safeMax,
    'aria-valuetext': valueText,
    title: title ?? label,
    onKeyDown,
    onPointerDown,
    onDoubleClick,
  }
}

/** Shared focusable separator component wrapping `resizableSeparatorProps`. */
export function ResizableSeparator(props: ResizableSeparatorOptions) {
  return <div {...resizableSeparatorProps(props)} />
}
