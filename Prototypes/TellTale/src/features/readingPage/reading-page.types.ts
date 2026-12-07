import type { Mark } from '../../engine/reading'
import type { Story, WordHelp } from '../../types/story'

export type ReadingPageProps = {
  story: Story
  /** The name the child gave, used for {naam} in the story. */
  reader: string
  /** Background sound per scene, off unless the child turned it on. */
  sound: boolean
  onBack: () => void
}

export type Marking = {
  nodeId: string
  marks: Mark[]
  highlighter: boolean
  onToggle: (text: string) => void
}

export type OpenWord = { help: WordHelp; text: string; paragraph: number }

export type WordHelpProps = {
  words: WordHelp[]
  open: OpenWord | null
  onOpen: (word: OpenWord | null) => void
}
