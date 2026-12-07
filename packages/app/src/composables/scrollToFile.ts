import { scrollBehavior } from '../state/smooth-scroll'

export interface ScrollFixPausable {
  scrollFixPaused: boolean
}

const MAX_CORRECTIONS = 5
const TOLERANCE_PX = 2
const pendingScrolls = new WeakMap<EventTarget, () => void>()
const virtualizers = new WeakMap<EventTarget, ScrollFixPausable>()

/** Associates a virtualizer with its scroll root so programmatic jumps can pause anchor scroll-fix. */
export function registerScrollVirtualizer(target: EventTarget, virtualizer: ScrollFixPausable) {
  virtualizers.set(target, virtualizer)
  return () => {
    if (virtualizers.get(target) === virtualizer)
      virtualizers.delete(target)
  }
}

/**
 * Scrolls (smoothly, unless turned off in Settings) to an element while pausing the
 * virtualizer's anchor `scrollFix` so height updates along the way don't abort the
 * animation. Diffs above the target can still grow as they enter view, so each
 * `scrollend` re-aims until the element sits at its scroll-margin (or hits a scroll boundary).
 */
export function scrollToElement(element: Element | null | undefined) {
  if (!element || !element.isConnected || element.checkVisibility?.() === false)
    return
  // The embed scrolls within its drawer, below the toolbar. On the site, the
  // document scrollport starts at the viewport top instead.
  let scroller = element.parentElement
  while (scroller && scroller !== element.ownerDocument.scrollingElement && !/auto|scroll|overlay/.test(getComputedStyle(scroller).overflowY))
    scroller = scroller.parentElement
  if (scroller === element.ownerDocument.scrollingElement)
    scroller = null

  const scrollTarget: EventTarget = scroller ?? element.ownerDocument
  const stopPrevious = pendingScrolls.get(scrollTarget)
  stopPrevious?.()
  const margin = Number.parseFloat(getComputedStyle(element).scrollMarginTop)
  const getDelta = () => {
    const top = scroller ? scroller.getBoundingClientRect().top + scroller.clientTop : 0
    return element.getBoundingClientRect().top - top - margin
  }
  const isAtBoundary = (delta: number) => {
    if (!Number.isFinite(delta))
      return false
    const scrollEl = scroller ?? element.ownerDocument.scrollingElement
    if (!scrollEl)
      return false
    const maxScroll = scrollEl.scrollHeight - scrollEl.clientHeight
    if (maxScroll <= 0)
      return false
    return delta > 0
      ? scrollEl.scrollTop >= maxScroll - TOLERANCE_PX
      : scrollEl.scrollTop <= TOLERANCE_PX
  }
  const isSettled = () => {
    const delta = getDelta()
    return Math.abs(delta) <= TOLERANCE_PX || isAtBoundary(delta)
  }

  let corrections = 0
  const virtualizer = virtualizers.get(scrollTarget)
  function stop() {
    scrollTarget.removeEventListener('scrollend', onScrollEnd, { capture: true })
    scrollTarget.removeEventListener('wheel', stop, { capture: true })
    scrollTarget.removeEventListener('touchstart', stop, { capture: true })
    if (virtualizer)
      virtualizer.scrollFixPaused = false
    pendingScrolls.delete(scrollTarget)
  }
  function onScrollEnd() {
    if (isSettled() || corrections++ >= MAX_CORRECTIONS) {
      stop()
      return
    }
    element!.scrollIntoView({ behavior: scrollBehavior.value, block: 'start' })
  }

  if (isSettled()) {
    // A new command also aborts the previous native smooth-scroll animation.
    if (stopPrevious)
      element.scrollIntoView({ behavior: scrollBehavior.value, block: 'start' })
    return
  }
  if (virtualizer && scrollBehavior.value === 'smooth')
    virtualizer.scrollFixPaused = true
  pendingScrolls.set(scrollTarget, stop)
  scrollTarget.addEventListener('scrollend', onScrollEnd, { capture: true })
  scrollTarget.addEventListener('wheel', stop, { capture: true, passive: true })
  scrollTarget.addEventListener('touchstart', stop, { capture: true, passive: true })
  element.scrollIntoView({ behavior: scrollBehavior.value, block: 'start' })
}

/**
 * Scrolls to the non-sticky `[data-file-start]` marker of a file (its own header is
 * sticky, so its rect doesn't follow the file once stuck).
 */
export function scrollToFile(root: ParentNode, sha: string) {
  scrollToElement(root.querySelector(`[data-file-start="${sha}"]`))
}
