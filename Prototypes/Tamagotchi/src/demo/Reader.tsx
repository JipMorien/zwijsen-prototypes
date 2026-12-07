import { Fragment, useState } from "react";
import type { PagiApi } from "../pagi";
import { demoText, type Lesson } from "./content";

interface ReaderProps {
  lesson: Lesson;
  send: PagiApi["emit"];
  onExit: () => void;
  onFinished: () => void;
}

function WordText({
  text,
  tapped,
  onTap,
}: {
  text: string;
  tapped: string[];
  onTap: (word: string) => void;
}) {
  const parts = text.split(/\[\[(.+?)\]\]/);
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <button
            key={index}
            type="button"
            className="word"
            data-done={tapped.includes(part) || undefined}
            onClick={() => onTap(part)}
          >
            {part}
          </button>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </>
  );
}

export function Reader({ lesson, send, onExit, onFinished }: ReaderProps) {
  const [pageIndex, setPageIndex] = useState(0);
  const [tapped, setTapped] = useState<string[]>([]);
  const pageCount = lesson.pages.length;
  const isLastPage = pageIndex === pageCount - 1;

  const tapWord = (word: string) => {
    if (!tapped.includes(word)) setTapped([...tapped, word]);
    send("word_tapped", { word });
  };

  const goToNextPage = () => {
    send("page_read");
    if (isLastPage) {
      onFinished();
      return;
    }
    setPageIndex(pageIndex + 1);
    send("page_opened");
  };

  return (
    <article>
      <div className="reader-bar">
        <button type="button" className="link" onClick={onExit}>
          {demoText.backToLessons}
        </button>
        <span className="meta">
          {demoText.pageOf(pageIndex + 1, pageCount)}
        </span>
      </div>
      <h1 className="page-title">{lesson.title}</h1>
      <progress
        className="progress"
        value={pageIndex + 1}
        max={pageCount}
        aria-label={demoText.pageOf(pageIndex + 1, pageCount)}
      />
      <div className="reading-text" data-pagi-perch="reading">
        <p>
          {lesson.pages[pageIndex].map(([id, text]) => (
            <Fragment key={id}>
              <WordText text={text} tapped={tapped} onTap={tapWord} />{" "}
            </Fragment>
          ))}
        </p>
      </div>
      <p className="meta word-help">{demoText.wordHelp}</p>
      <button type="button" className="button" onClick={goToNextPage}>
        {isLastPage ? demoText.toSearch : demoText.nextPage}
      </button>
    </article>
  );
}
