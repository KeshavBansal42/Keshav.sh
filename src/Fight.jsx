import { useEffect, useState, useRef, useLayoutEffect } from "react";
import "./fight.css";
import { controllers } from "./gamepads";

const actions = ["a", "d", "w", "s", "j", "k", "l", " "];
const labels = [
  "Left",
  "Right",
  "Jump",
  "Duck",
  "Cut",
  "Crush",
  "Sweep",
  "Guard",
];
const layouts = [
  ["a", "d", "w", "s", "j", "k", "l", " "],
  ["a", "d", "w", "s", "f", "g", "h", " "],
  ["arrowleft", "arrowright", "arrowup", "arrowdown", "i", "o", "p", "shift"],
];
const symbols = {
  arrowleft: "←",
  arrowright: "→",
  arrowup: "↑",
  arrowdown: "↓",
  " ": "Space",
};

function Bars({ name, hp, energy, stance }) {
  return (
    <div className={"bars" + (hp <= 25 ? " danger" : "")}>
      <div>
        {name}{" "}
        <span className={stance === "Parry" ? "parry" : undefined}>
          {stance}
        </span>{" "}
        <b key={hp}>{hp}</b>
      </div>
      <meter aria-label={name + " health"} min="0" max="100" value={hp} />
      <meter aria-label={name + " stamina"} min="0" max="100" value={energy} />
    </div>
  );
}

function Replay({ playback, fight, controller }) {
  const { frame, last, paused, slow } = playback;
  return (
    <div className="playback" role="group" aria-label="Finish replay">
      <button
        aria-label={paused ? "Play replay" : "Pause replay"}
        title={controller ? "Start" : "Enter"}
        onClick={() => fight.input("enter", true)}
      >
        {paused ? "▶" : "Ⅱ"}
      </button>
      <label>
        {paused ? `Frame ${frame + 1}` : slow ? "Slow motion" : "Replay"}
        <input
          aria-label="Replay frame"
          type="range"
          min={0}
          max={last}
          value={frame}
          onChange={(event) => {
            fight.replay.seek(event.target.valueAsNumber);
            fight.step(0);
          }}
        />
      </label>
      <button className="replay-exit" onClick={() => fight.input("v", true)}>
        <kbd>[{controller ? "Select" : "V"}]</kbd> Back to results
      </button>
    </div>
  );
}

const gamepadLabels = ["←", "→", "A", "↓", "X", "Y", "B", "LB"];
function Pad({ pressKey, side, local, pad, held, choices, linkTime }) {
  const keys = layouts[local ? side + 1 : 0];
  return (
    <div
      className="pad"
      style={linkTime ? { "--remaining": linkTime / 100 } : undefined}
      role="group"
      aria-label={local ? "Player " + (side + 1) : "Controls"}
    >
      {keys.map((key, i) => {
        const press = (down, pointerId) =>
          pressKey(actions[i], down, side, pointerId);
        return (
          <button
            key={key}
            className={
              held.includes(actions[i])
                ? "pressed"
                : choices.includes(actions[i])
                  ? "link"
                  : undefined
            }
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              press(true, e.pointerId);
            }}
            onLostPointerCapture={(e) => press(false, e.pointerId)}
            onClick={(e) => {
              if (e.detail === 0) {
                press(true, "button");
                press(false, "button");
              }
            }}
          >
            <kbd>{pad ? gamepadLabels[i] : symbols[key] || key}</kbd>
            {labels[i]}
          </button>
        );
      })}
    </div>
  );
}

export default function Fight({ arena, local, covered }) {
  const [ui, setUI] = useState(null);
  const [paused, setPaused] = useState(false);
  const [tempo, setTempo] = useState("standard");
  const [pads, setPads] = useState([]);
  const active = useRef(null);
  const sources = useRef(new Map());
  const statusBar = useRef(null);
  const controls = useRef(null);
  const playing = ui !== null && !ui.over && !paused;
  useLayoutEffect(() => {
    if (!playing) return;
    const bar = statusBar.current;
    const pad = controls.current;
    const measure = () => {
      const height = Math.max(1, window.innerHeight);
      arena.setFightBounds(
        bar.getBoundingClientRect().bottom / height,
        pad.getBoundingClientRect().top / height,
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(bar);
    observer.observe(pad.parentElement);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [arena, playing]);
  // One source releasing a button must not cancel a second source holding it.
  function pressKey(key, down, side, source) {
    const fight = active.current;
    if (!fight || fight.paused) return;
    const id = side + key;
    const held = sources.current.get(id) || new Set();
    if (down) held.add(source);
    else held.delete(source);
    if (held.size) sources.current.set(id, held);
    else sources.current.delete(id);
    fight.input(key, held.size > 0, side);
  }
  function nextRound() {
    const fight = active.current;
    if (!fight?.finished) return;
    sources.current.clear();
    fight.input("r", true);
  }
  function pause(value) {
    const fight = active.current;
    if (!fight || fight.finished) return;
    sources.current.clear();
    fight.clear();
    fight.paused = value;
    fight.impact = null;
    setPaused(value);
  }
  const coveredRef = useRef(false);
  useLayoutEffect(() => {
    coveredRef.current = covered;
    if (covered) pause(true);
  }, [covered]);
  useEffect(() => {
    const fight = arena.startFight(setUI, local);
    active.current = fight;
    const poll = controllers(
      local,
      (...args) => pressKey(...args, "controller"),
      () => {
        if (fight.replay.playing) fight.input("enter", true);
        else if (fight.finished) nextRound();
        else pause(!fight.paused);
      },
      setPads,
      () => pause(true),
      () => {
        if (fight.finished) fight.input("v", true);
      },
    );
    let frame;
    function sample() {
      if (!navigator.getGamepads) return;
      let connected;
      try {
        connected = navigator.getGamepads();
      } catch {
        return;
      }
      if (!coveredRef.current && document.hasFocus())
        poll(connected, fight.paused || fight.finished);
      frame = requestAnimationFrame(sample);
    }
    sample();
    function handle(e) {
      if (coveredRef.current) return;
      if (e.type === "keydown" && (e.ctrlKey || e.altKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      const down = e.type === "keydown";
      if (fight.replay.playing && (k === "enter" || k === " ")) {
        if (e.target.closest?.("button,a")) return;
        e.preventDefault();
        if (down && !e.repeat) fight.input("enter", true);
        return;
      }
      if (fight.replay.playing && k.startsWith("arrow")) {
        if (e.target.matches?.("input")) return;
        if (k !== "arrowleft" && k !== "arrowright") return;
        e.preventDefault();
        if (down)
          fight.replay.seek(fight.replay.frame + (k === "arrowleft" ? -1 : 1));
        return;
      }
      if (k === "enter" && !e.target.closest?.("button,a")) {
        if (down && !e.repeat) pause(!fight.paused);
        return;
      }
      if (fight.paused || (down && k === " " && e.target.closest?.("button,a")))
        return;
      const side = local && layouts[2].includes(k) ? 1 : 0;
      const index = layouts[local ? side + 1 : 0].indexOf(k);
      if (k === "v" && down && !e.repeat && fight.finished)
        fight.input("v", true);
      if (index < 0 && k !== "r") return;
      e.preventDefault();
      if (e.repeat) return;
      if (k === "r") {
        if (down) nextRound();
        return;
      }
      pressKey(actions[index], down, side, "keyboard");
    }
    const blur = () => pause(true);
    window.addEventListener("keydown", handle);
    window.addEventListener("keyup", handle);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", handle);
      window.removeEventListener("keyup", handle);
      window.removeEventListener("blur", blur);
      cancelAnimationFrame(frame);
      active.current = null;
      arena.stopFight();
    };
  }, [arena, local]);
  if (!ui) return null;
  return (
    <div
      className={
        "fight" + (local ? " versus" : "") + (ui.watching ? " watching" : "")
      }
    >
      <div className="hud" ref={statusBar}>
        <Bars
          name={local ? "P1" : "Keshav"}
          hp={ui.hp}
          energy={ui.energy}
          stance={ui.stance[0]}
        />
        <button
          className="round"
          aria-label={paused ? "Resume match" : "Pause match"}
          disabled={!!ui.over}
          onClick={(e) => {
            e.currentTarget.blur();
            pause(!paused);
          }}
        >
          Round {ui.round}
          <div>
            {ui.wins} <span className="pause-icon">{paused ? "▶" : "Ⅱ"}</span>{" "}
            {ui.losses}
          </div>
        </button>
        <Bars
          name={local ? "P2" : tempo === "standard" ? "Warden" : tempo}
          hp={ui.foe}
          energy={ui.guard}
          stance={ui.stance[1]}
        />
      </div>
      {ui.watching ? (
        <Replay
          playback={ui.playback}
          fight={active.current}
          controller={pads.length > 0}
        />
      ) : ui.over ? (
        <div className="result" role="status">
          {local && (ui.matchOver ? "Match complete" : "First to two")}
          <h2>{ui.over}</h2>
          <div className="results-grid">
            {["Hits", "Parries", "Best combo"].map((label, i) => {
              const field = ["hits", "parries", "best"][i];
              return (
                <div key={field}>
                  {ui.summary[0][field]} <span>{label}</span>{" "}
                  {ui.summary[1][field]}
                </div>
              );
            })}
          </div>
          <button
            className="replay"
            onClick={() => active.current.input("v", true)}
          >
            <kbd>[{pads.length ? "Select" : "V"}]</kbd> Replay finish
          </button>
          <button className="red" onClick={nextRound}>
            <kbd>[{pads.length ? "Start" : "R"}]</kbd>{" "}
            {local && !ui.matchOver ? "Next round" : "Rematch"}
          </button>
        </div>
      ) : paused ? (
        <div className="result">
          <h2>Paused</h2>
          {!local && (
            <div className="tempo" role="group" aria-label="Warden difficulty">
              {["practice", "standard", "expert"].map((level) => (
                <button
                  key={level}
                  aria-pressed={level === tempo}
                  onClick={(e) => {
                    active.current.setTempo(level);
                    setTempo(level);
                    e.currentTarget.blur();
                  }}
                >
                  {level}
                </button>
              ))}
            </div>
          )}
          <p>
            After a hit, use a glowing move before its gold line runs out to
            strike sooner and save 6 stamina.
          </p>
          <p>Double-tap left or right to dash · Tap guard at impact to parry</p>
          <p>Duck under Cut · Jump over Sweep · Crush breaks guard</p>
          {pads.length > 0 && (
            <p>
              Stick to move · A to jump · X / Y / B to attack · Bumpers to guard
            </p>
          )}
          <button className="red" onClick={() => pause(false)}>
            Resume
          </button>
        </div>
      ) : (
        <>
          {ui.hint && (
            <div
              className="signal"
              data-event={ui.hint}
              key={ui.credited + ui.hint}
            >
              {ui.credited && <b data-player={ui.credited}>{ui.credited} · </b>}
              {ui.hint}
            </div>
          )}
          <div className="controls" ref={controls}>
            <Pad
              pressKey={pressKey}
              side={0}
              local={local}
              pad={pads.includes(0)}
              held={ui.inputs[0]}
              choices={ui.choices[0]}
              linkTime={ui.linkTime[0]}
            />
            {local && (
              <Pad
                pressKey={pressKey}
                side={1}
                local
                pad={pads.includes(1)}
                held={ui.inputs[1]}
                choices={ui.choices[1]}
                linkTime={ui.linkTime[1]}
              />
            )}
          </div>
          <div className="tip">
            {pads.length
              ? "Controller · " +
                pads.map((n) => "P" + (n + 1)).join(" + ") +
                " · Start to pause"
              : local
                ? "Double-tap left or right to dash · Tap guard to parry · Enter to pause"
                : "Double-tap to dash · Tap guard to parry · Pause to change difficulty"}
          </div>
        </>
      )}
    </div>
  );
}
