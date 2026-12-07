import type { Item, Mood, Stage, Structure } from "../types";

interface AvatarProps {
  mood: Mood;
  lookingDown: boolean;
  stage: Stage;
  worn: Item[];
  powers: Structure[];
}

export function Avatar({
  mood,
  lookingDown,
  stage,
  worn,
  powers,
}: AvatarProps) {
  const wears = (item: Item) => worn.includes(item);
  const has = (power: Structure) => powers.includes(power);
  const awake = mood !== "slaapt";

  return (
    <svg
      className="pagi-svg"
      viewBox="28 -4 144 194"
      aria-hidden="true"
      focusable="false"
      data-mood={mood}
      data-stage={stage}
      data-look={lookingDown ? "down" : undefined}
    >
      <ellipse className="pagi-ground" cx="100" cy="184" rx="50" ry="6" />
      <g className="pagi-zzz">
        <text x="146" y="34" fontSize="24">
          z
        </text>
        <text x="160" y="14" fontSize="17">
          z
        </text>
      </g>
      <path className="pagi-tail" d="M70 42 V18 L78 26 L86 18 V42" />
      <ellipse className="pagi-foot" cx="78" cy="176" rx="15" ry="8" />
      <ellipse className="pagi-foot" cx="122" cy="176" rx="15" ry="8" />
      {stage === "boekling" && (
        <path
          className="pagi-back"
          d="M54 46 H131 L161 76 V156 Q161 180 137 180 H63 Q39 180 39 156 V61 Q39 46 54 46 Z"
        />
      )}
      <path
        className="pagi-body"
        d="M60 40 H125 L155 70 V150 Q155 174 131 174 H69 Q45 174 45 150 V55 Q45 40 60 40 Z"
      />
      <path className="pagi-fold" d="M125 40 V60 Q125 70 135 70 H155 Z" />
      <line className="pagi-belly" x1="76" y1="142" x2="124" y2="142" />
      <line className="pagi-belly" x1="76" y1="155" x2="112" y2="155" />
      <g className="pagi-eyes-open">
        <circle className="pagi-eye" cx="80" cy="96" r="15" />
        <circle className="pagi-eye" cx="120" cy="96" r="15" />
        <g className="pagi-pupils">
          <circle className="pagi-pupil" cx="82" cy="98" r="7" />
          <circle className="pagi-pupil" cx="122" cy="98" r="7" />
          <circle className="pagi-shine" cx="85" cy="95" r="2.5" />
          <circle className="pagi-shine" cx="125" cy="95" r="2.5" />
        </g>
      </g>
      <path
        className="pagi-eyes-closed"
        d="M66 96 Q80 106 94 96 M106 96 Q120 106 134 96"
      />
      <ellipse className="pagi-cheek" cx="64" cy="119" rx="8" ry="5" />
      <ellipse className="pagi-cheek" cx="136" cy="119" rx="8" ry="5" />
      <path className="pagi-mouth-happy" d="M91 118 Q100 128 109 118" />
      <ellipse className="pagi-mouth-o" cx="100" cy="123" rx="6" ry="7" />
      {stage === "boekling" && (
        <path
          className="pagi-scarf"
          d="M47 140 Q100 158 153 140 V153 Q100 171 47 153 Z"
        />
      )}
      {wears("muts") && (
        <g className="pagi-hat">
          <path d="M54 48 Q100 2 146 48 Z" />
          <rect x="50" y="42" width="100" height="12" rx="6" />
          <circle className="pagi-hat-pompom" cx="100" cy="12" r="7" />
        </g>
      )}
      {wears("bril") && awake && (
        <g className="pagi-glasses">
          <circle cx="80" cy="96" r="19" />
          <circle cx="120" cy="96" r="19" />
          <path d="M99 96 H101" />
        </g>
      )}
      {wears("strik") && (
        <g className="pagi-bow">
          <path d="M140 52 L126 42 V62 Z M140 52 L154 42 V62 Z" />
          <circle className="pagi-bow-knot" cx="140" cy="52" r="4" />
        </g>
      )}
      {has("oorzaak") && (
        <g className="pagi-power" data-power="oorzaak">
          <line x1="158" y1="140" x2="168" y2="156" />
          <circle cx="150" cy="128" r="14" />
        </g>
      )}
      {has("tijd") && (
        <g className="pagi-power" data-power="tijd">
          <circle cx="46" cy="132" r="12" />
          <path d="M46 124 V132 H52" />
        </g>
      )}
      {has("vergelijk") && (
        <g className="pagi-power" data-power="vergelijk">
          <path d="M32 14 H62 M47 8 V36 M40 36 H54" />
          <path d="M32 14 L27 26 H37 Z M62 14 L57 26 H67 Z" />
        </g>
      )}
      {has("probleem") && (
        <g className="pagi-power" data-power="probleem">
          <rect x="30" y="160" width="28" height="16" rx="3" />
          <path d="M38 160 V154 H50 V160" />
        </g>
      )}
    </svg>
  );
}
