import { copy } from "../copy";
import type { PanelAction } from "../types";

interface WordsTabProps {
  words: string[];
  send: (action: PanelAction) => void;
}

export function WordsTab({ words, send }: WordsTabProps) {
  if (words.length === 0) {
    return <p className="pagi-muted">{copy.panel.noWords}</p>;
  }
  return (
    <>
      <ul className="pagi-words">
        {words.map((word) => (
          <li key={word}>
            <button
              type="button"
              className="pagi-word"
              onClick={() => send({ type: "word_chosen", word })}
            >
              {word}
            </button>
          </li>
        ))}
      </ul>
      <p className="pagi-muted">{copy.panel.wordsHelp}</p>
    </>
  );
}
