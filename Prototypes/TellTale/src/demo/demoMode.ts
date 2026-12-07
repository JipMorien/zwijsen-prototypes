import { create } from 'zustand'
import type { Story } from '../types/story'

/*
 * Demo mode: a few shortcuts for presenting TellTale, never seen by a child.
 * Turn it on with ?demo in the address bar, off again with ?demo=off. It is remembered in this browser.
 */
const DEMO_KEY = 'telltale-demo'
/** What "Nieuw kind" clears: the reading progress, the reader's name and Pagi. Sound and demo mode stay. */
const CHILD_KEYS = ['telltale-progress-v1', 'telltale-reader', 'pagi-state-v1']

function readDemoSwitch(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const params = new URLSearchParams(window.location.search)
    if (params.has('demo')) {
      const on = params.get('demo') !== 'off'
      if (on) localStorage.setItem(DEMO_KEY, 'on')
      else localStorage.removeItem(DEMO_KEY)
      return on
    }
    return localStorage.getItem(DEMO_KEY) === 'on'
  } catch {
    return false
  }
}

/** Read once when the app loads: switching demo mode reloads the page. */
export const demoMode = readDemoSwitch()

interface DemoState {
  /** Shows the right choice and the proving sentence, so the presenter need not play the story first. */
  hints: boolean
  setHints: (on: boolean) => void
}

export const useDemo = create<DemoState>(set => ({
  hints: true,
  setHints: hints => set({ hints }),
}))

/** The first page of every chapter, in story order. */
export function chapterStarts(story: Story): { chapter: string; nodeId: string }[] {
  const starts: { chapter: string; nodeId: string }[] = []
  for (const [nodeId, node] of Object.entries(story.nodes)) {
    if (!starts.some(start => start.chapter === node.chapter)) starts.push({ chapter: node.chapter, nodeId })
  }
  return starts
}

/** Starts over as a child who never used the app. */
export function newChild() {
  for (const key of CHILD_KEYS) localStorage.removeItem(key)
  window.location.reload()
}

export function leaveDemo() {
  localStorage.removeItem(DEMO_KEY)
  window.location.assign(window.location.pathname)
}
