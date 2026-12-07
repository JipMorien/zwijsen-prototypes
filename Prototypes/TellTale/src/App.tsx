import { House, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { READER_DEFAULT } from './engine/story'
import { loadName, loadSound, saveName, saveSound } from './engine/settings'
import HomePage from './features/home/Homepage'
import ReadingPage from './features/readingPage/ReadingPage'
import TeacherPage from './features/teacher/TeacherPage'
import { DemoBar } from './demo/DemoBar'
import { demoMode } from './demo/demoMode'
import { emitPagiEvent } from './pagi/bus'
import { getStoryById, stories } from './prototype-data/stories'
import './styles/app-shell.css'
import './styles/responsive.css'

function App() {
  const [selectedStoryId, setSelectedStoryId] = useState<string | null>(null)
  const [name, setName] = useState(() => loadName())
  const [sound, setSound] = useState(() => loadSound())
  const [teacher, setTeacher] = useState(false)
  /** Demo mode: a chapter jump opens the story fresh at that page. The id makes every jump a new read. */
  const [demoStart, setDemoStart] = useState<{ nodeId: string; id: number } | null>(null)
  const selectedStory = selectedStoryId ? getStoryById(selectedStoryId) : undefined
  // Pagi sits on the story page while reading, waits in the corner otherwise, and hides for the teacher.
  const pagiQuiet = useRef(false)
  useEffect(() => {
    emitPagiEvent('view_changed', { view: selectedStory ? 'reading' : 'overview' })
    if (pagiQuiet.current !== teacher) emitPagiEvent('quiet', { on: teacher })
    pagiQuiet.current = teacher
  }, [selectedStory, teacher])

  const goHome = () => {
    setSelectedStoryId(null)
    setTeacher(false)
    setDemoStart(null)
  }

  const toggleSound = () => {
    setSound(on => {
      saveSound(!on)
      return !on
    })
  }

  return (
    <div className="app">
      <header className="topbar">
        <button className="icon-button" onClick={goHome} aria-label="Naar alle verhalen" disabled={!selectedStory && !teacher}>
          <House size={22} strokeWidth={2.25} />
        </button>
        {selectedStory && <span className="level-badge">{selectedStory.level}</span>}
        <span className="topbar-title">
          {selectedStory ? (
            <>
              <span className="topbar-crumb">Leesavonturen</span>
              <span className="topbar-sep" aria-hidden="true">
                /
              </span>
              {selectedStory.title}
            </>
          ) : teacher ? (
            'Overzicht voor de leerkracht'
          ) : (
            'Leesavonturen'
          )}
        </span>
        <span className="wordmark" aria-hidden="true">
          tell<span>tale</span>
        </span>
        {selectedStory && (
          <button
            className={`sound-button ${sound ? 'is-on' : ''}`}
            onClick={toggleSound}
            aria-pressed={sound}
            aria-label={sound ? 'Geluid uitzetten' : 'Geluid aanzetten'}
            title={sound ? 'Geluid uitzetten' : 'Geluid aanzetten'}
          >
            {sound ? <Volume2 size={22} /> : <VolumeX size={22} />}
          </button>
        )}
      </header>

      {selectedStory ? (
        <ReadingPage
          key={`${selectedStory.id}-${demoStart?.id ?? 0}`}
          startAt={demoStart?.nodeId}
          story={selectedStory}
          reader={name || READER_DEFAULT}
          sound={sound}
          onBack={goHome}
        />
      ) : teacher ? (
        <TeacherPage stories={stories} onBack={goHome} />
      ) : (
        <HomePage
          stories={stories}
          name={name}
          onNameChange={value => setName(saveName(value))}
          onSelectStory={setSelectedStoryId}
          onTeacher={() => setTeacher(true)}
        />
      )}

      {demoMode && (
        <DemoBar
          stories={stories}
          onJump={(storyId, nodeId) => {
            setTeacher(false)
            setSelectedStoryId(storyId)
            setDemoStart(previous => ({ nodeId, id: (previous?.id ?? 0) + 1 }))
          }}
        />
      )}
    </div>
  )
}

export default App
