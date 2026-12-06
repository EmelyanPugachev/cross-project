import { BookOpenCheck } from "lucide-react";
export function Brand() {
  return (
    <div className="brand">
      <BookOpenCheck size={32} strokeWidth={2.3} />
      Зачётка
    </div>
  );
}
export function Campus() {
  return (
    <svg className="campus" aria-hidden viewBox="0 0 600 440" fill="none">
      <defs>
        <g id="window">
          <path fill="#3056a3" d="M0 0h13v26H0z" />
          <path stroke="#afd3ff" strokeWidth="2" d="M6.5 0v26M0 9h13" />
          <path stroke="#739cec" strokeWidth="3" d="M-3 27h19" />
        </g>
        <g id="wing">
          <path fill="#95bbff" d="M0 0h190v151H0z" />
          <path
            fill="#e3f0ff"
            d="M-5-6h195v9H-5zM0 47h190v5H0zM0 90h190v5H0z"
          />
          <path fill="#507cdf" d="M-6-13h196v8H-6zM0 142h190v10H0z" />
          {[0, 1, 2].map((y) =>
            [0, 1, 2, 3, 4, 5].map((x) => (
              <use key={x} href="#window" x={11 + 29 * x} y={13 + 43 * y} />
            )),
          )}
        </g>
        <g id="tree">
          <path
            d="M0 0C-37 1-41-32-23-57Q-7-115 10-87Q53-8 0 0"
            fill="currentColor"
          />
          <path
            stroke="#244c9d"
            strokeWidth="3"
            d="M0 31v-95M0-12l17-20M0-30l-12-15"
          />
        </g>
        <g id="cloud">
          <path fill="white" d="M0 0q4-14 27-12c10-39 63-39 68 1q25-4 33 11z" />
        </g>
      </defs>
      <circle cx="414" cy="125" r="67" fill="#ffce65" />
      <use href="#cloud" x="47" y="110" />
      <use href="#cloud" x="443" y="153" />
      <use href="#cloud" transform="translate(190 49) scale(.55)" />
      <path
        stroke="#3563ba"
        strokeWidth="3"
        strokeLinecap="round"
        d="M137 163q9-2 15 6q4-10 14-11m-62-22q8-2 13 4q3-8 11-9M474 66q9 0 13 7q3-8 13-9"
      />
      <path
        fill="#abcafc"
        d="M0 328V205h34v-17h38v42h65v-41h19v-45h24v40h46v161h171V213h42v-32h39v61h68v-53h32v51h22v100z"
      />
      <use href="#wing" x="41" y="223" />
      <use href="#wing" transform="translate(559 223) scale(-1 1)" />
      <path d="M259 192v-81h82v81" fill="#fff" />
      <path fill="#386bd9" d="M249 114l51-42 51 42zM295 75V25h4v50z" />
      <path fill="#2564dc" d="M298 25q15-9 38 1v22q-20-10-38-1z" />
      <circle
        cx="300"
        cy="143"
        r="21"
        fill="white"
        stroke="#315db1"
        strokeWidth="5"
      />
      <path stroke="#315db1" strokeWidth="3" d="M300 128v15l11 6" />
      <path fill="#618ee3" d="M190 215h220v160H190z" />
      <path fill="#194995" d="M271 375v-75a29 29 0 0 1 58 0v75z" />
      <path stroke="#accfff" strokeWidth="3" d="M300 275v100m-29-68h58" />
      {[198, 235, 344, 381].map((x) => (
        <g key={x} transform={"translate(" + x + " 239)"}>
          <path fill="white" d="M0 0h20v124H0z" />
          <path
            fill="#cde3ff"
            d="M14 0h6v124h-6zM-4 0h28v9H-4zM-4 116h28v10H-4z"
          />
        </g>
      ))}
      <path
        fill="white"
        stroke="#3467cc"
        strokeWidth="5"
        d="M172 224l128-62 128 62z"
      />
      <path fill="#a4c6ff" d="M211 215l89-43 89 43z" />
      <path
        fill="#285bbf"
        d="M278 197l22-9 22 9-22 9zm8 6 14 6 14-6v7l-14 6-14-6z"
      />
      <path fill="white" d="M181 227h238v12H181zM176 363h248v13H176z" />
      <path
        stroke="#4274ce"
        strokeWidth="7"
        d="M170 377h260m-270 10h280m-293 10h306"
      />
      <path fill="#88b2f9" d="M0 371h160v30h280v-30h160v69H0z" />
      <path fill="#e9f4ff" d="M147 401h306l79 39H68z" />
      {[23, 89, 137, 472, 520, 582].map((x, i) => (
        <use
          key={x}
          href="#tree"
          color={["#3974db", "#2456b0", "#538ef0"][i % 3]}
          transform={
            "translate(" +
            x +
            " 367) scale(" +
            [1.36, 1, 0.72, 0.8, 1.45, 1][i] +
            ")"
          }
        />
      ))}
      <path
        fill="#2456ac"
        d="M0 440v-62q19-31 46-4 18-26 43 11 41-14 48 19 22-3 32 9L95 440zm600 0v-75q-34-15-47 14-31-23-47 6-27-6-39 16-20-1-34 13l74 26z"
      />
    </svg>
  );
}
