import { demoText, lessons, type Lesson, type Pupil } from "./content";

interface OverviewProps {
  pupil: Pupil;
  finished: string[];
  onStartLesson: (lesson: Lesson) => void;
  onStartToets: () => void;
}

export function Overview({
  pupil,
  finished,
  onStartLesson,
  onStartToets,
}: OverviewProps) {
  const recommended = lessons.find((lesson) => !finished.includes(lesson.id));

  return (
    <>
      <h1 className="page-title">{demoText.greeting(pupil)}</h1>
      <div className="cards">
        {lessons.map((lesson) => {
          const done = finished.includes(lesson.id);
          return (
            <section
              key={lesson.id}
              className="card"
              data-pagi-perch={lesson === recommended ? "recommend" : undefined}
            >
              <p className="card-meta">
                <span className="meta">{demoText.lessonMeta(lesson)}</span>
                <span className="tag">{lesson.genreLabel}</span>
                {done && (
                  <span className="tag" data-tone="ok">
                    {demoText.finished}
                  </span>
                )}
              </p>
              <h2>{lesson.title}</h2>
              <p className="meta">{demoText.lessonSummary(lesson)}</p>
              <button
                type="button"
                className="button"
                data-variant={done ? "secondary" : undefined}
                aria-label={`${done ? demoText.readAgain : demoText.startLesson}: ${lesson.title}`}
                onClick={() => onStartLesson(lesson)}
              >
                {done ? demoText.readAgain : demoText.startLesson}
              </button>
            </section>
          );
        })}
        <section className="card">
          <p className="meta">{demoText.toetsMeta}</p>
          <h2>{demoText.toetsTitle}</h2>
          <button
            type="button"
            className="button"
            data-variant="secondary"
            onClick={onStartToets}
          >
            {demoText.startToets}
          </button>
        </section>
      </div>
    </>
  );
}
