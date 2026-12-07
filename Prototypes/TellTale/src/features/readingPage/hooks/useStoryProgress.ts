import { useState } from 'react'
import {
  createPlaythrough,
  type Decision,
  type Playthrough,
} from '../../../engine/story'
import { loadProgress, type StoryProgress } from '../../../engine/progress'
import type { Story } from '../../../types/story'

export function useStoryProgress(story: Story, startAt?: string) {
  const firstNode = startAt && story.nodes[startAt] ? startAt : story.startNode
  const [playthrough, setPlaythrough] = useState<Playthrough>(() =>
    createPlaythrough(story, Math.random, loadProgress(story.id)?.lastVariants),
  )

  const [currentNodeId, setCurrentNodeId] = useState(firstNode)
  const [visited, setVisited] = useState<string[]>([firstNode])
  const [decisions, setDecisions] = useState<Decision[]>([])
  const [previousRead, setPreviousRead] = useState<StoryProgress | undefined>(
    () => loadProgress(story.id),
  )

  const goTo = (nodeId: string | undefined) => {
    if (!nodeId || !story.nodes[nodeId]) return

    setCurrentNodeId(nodeId)
    setVisited(previous => [...previous, nodeId])
  }

  const restart = () => {
    setPreviousRead(loadProgress(story.id))
    setPlaythrough(createPlaythrough(story, Math.random, playthrough))
    setCurrentNodeId(story.startNode)
    setVisited([story.startNode])
    setDecisions([])
  }

  return {
    playthrough,
    setPlaythrough,
    currentNodeId,
    setCurrentNodeId,
    visited,
    setVisited,
    decisions,
    setDecisions,
    previousRead,
    setPreviousRead,
    goTo,
    restart,
  }
}