import { demoText, pupils, type Pupil } from "./content";

export function Login({ onChoose }: { onChoose: (pupil: Pupil) => void }) {
  return (
    <section className="login">
      <h1 className="page-title">{demoText.loginTitle}</h1>
      <p className="meta">{demoText.loginHelp}</p>
      <ul className="pupils">
        {pupils.map((pupil) => (
          <li key={pupil.id}>
            <button
              type="button"
              className="pupil-button"
              onClick={() => onChoose(pupil)}
            >
              <span className="pupil-initial" aria-hidden="true">
                {pupil.name.charAt(0)}
              </span>
              <span className="pupil-name">{pupil.name}</span>
              <span className="meta">{demoText.loginProfile(pupil)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
