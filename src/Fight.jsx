import { useEffect, useState } from "react";
import "./fight.css";
const keys = [
  ["a", "Left"],
  ["d", "Right"],
  ["w", "Jump"],
  ["s", "Duck"],
  ["j", "Cut"],
  ["k", "Crush"],
  ["l", "Sweep"],
  [" ", "Guard"],
];
function Bars({ name, hp, energy }) {
  return (
    <div className="bars">
      <div>
        {name} <b>{hp}</b>
      </div>
      <meter aria-label={name + " health"} min="0" max="100" value={hp} />
      <meter aria-label={name + " stamina"} min="0" max="100" value={energy} />
    </div>
  );
}
export default function Fight({ arena }) {
  const [ui, setUI] = useState(null);
  useEffect(() => {
    const fight = arena.startFight(setUI);
    function handle(e) {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const k = e.key.toLowerCase();
      if (!keys.some(([code]) => code === k) && k !== "r") return;
      e.preventDefault();
      if (!e.repeat) fight.input(k, e.type === "keydown");
    }
    window.addEventListener("keydown", handle);
    window.addEventListener("keyup", handle);
    window.addEventListener("blur", fight.clear);
    return () => {
      window.removeEventListener("keydown", handle);
      window.removeEventListener("keyup", handle);
      window.removeEventListener("blur", fight.clear);
      arena.stopFight();
    };
  }, [arena]);
  if (!ui) return null;
  return (
    <div className="fight">
      <div className="hud">
        <Bars name="Keshav" hp={ui.hp} energy={ui.energy} />
        <div className="round">
          Round {ui.round}
          <div>
            {ui.wins} ◆ {ui.losses}
          </div>
        </div>
        <Bars name="Warden" hp={ui.foe} energy={ui.guard} />
      </div>
      {ui.over ? (
        <div className="result">
          <h2>{ui.over}</h2>
          <button className="red" onClick={() => arena.input("r", true)}>
            [R] Rematch
          </button>
        </div>
      ) : (
        <>
          <div className="signal">{ui.hint}</div>
          <div className="pad">
            {keys.map(([key, name]) => (
              <button
                key={key}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  arena.input(key, true);
                }}
                onLostPointerCapture={() => arena.input(key, false)}
                onClick={(e) => {
                  if (e.detail === 0) {
                    arena.input(key, true);
                    arena.input(key, false);
                  }
                }}
              >
                <kbd>{key === " " ? "Space" : key}</kbd>
                {name}
              </button>
            ))}
          </div>
          <div className="tip">
            Hold guard to block · Tap at impact to parry · Crush breaks guard
          </div>
        </>
      )}
    </div>
  );
}
