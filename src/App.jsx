import Fight from "./Fight";
import Papers from "./Papers";
import { useState, useEffect, useRef } from "react";
import { PROFILE as p, PROJECTS, SKILLS, LINKS } from "./data";
const chapters = ["Whoami", "Skills", "Projects", "Contact"];
import { sound, silence, openAudio, preload, combat, holdTone } from "./steel";
const questions = [
  "Who are you, stranger?",
  "What tools do you trust?",
  "And what have you built with them?",
  "Where can I find you after this duel?",
];
const lines = [
  "I’m Keshav Bansal, a student and developer at IIT Roorkee.",
  "I use React and TypeScript, with Go, Node.js and PostgreSQL behind them.",
  "Four projects. Let me show you.",
  "You can find me on GitHub and LinkedIn, or email me.",
];
function Contacts() {
  return (
    <nav className="contacts">
      {LINKS.map((l) => (
        <a key={l.label} href={l.href} target="_blank" rel="noreferrer">
          {l.label} ↗
        </a>
      ))}
    </nav>
  );
}
function Info({ i }) {
  return (
    <article>
      <h2>{chapters[i]}</h2>
      {
        [
          <>
            <strong>
              {p.name} · {p.role} · {p.location}
            </strong>
            <p>{p.bio}</p>13+ public repos
          </>,
          SKILLS.map((s) => (
            <p key={s.category}>
              <strong>{s.category}</strong>
              <br />
              {s.items.join(" · ")}
            </p>
          )),
          PROJECTS.map((s) => (
            <p key={s.id}>
              <a href={s.link} target="_blank" rel="noreferrer">
                {s.name} ↗
              </a>{" "}
              {s.team && "· Team project"}
              <br />
              {s.description}
              <br />
              <small>{s.stack.join(" · ")}</small>
            </p>
          )),
          LINKS.map((l) => (
            <p key={l.label}>
              <a href={l.href}>{l.label === "Email" ? p.email : l.label} ↗</a>
            </p>
          )),
        ][i]
      }
    </article>
  );
}
export default function App() {
  const muted = useRef(false),
    canvas = useRef(),
    arena = useRef(),
    [mode, set] = useState("home"),
    [ready, R] = useState(false),
    [mute, setMute] = useState(false),
    [i, I] = useState(0),
    [cue, C] = useState(""),
    [busy, B] = useState(false);
  useEffect(() => {
    if (mute) return;
    // Retry on a user gesture when autoplay is suspended.
    const events = ["click", "keydown", "touchend"];
    function cleanup() {
      for (const event of events) window.removeEventListener(event, start);
    }
    function start() {
      if (muted.current) return;
      openAudio()
        ?.then(cleanup)
        .catch(() => {});
    }
    for (const event of events) window.addEventListener(event, start);
    start();
    return cleanup;
  }, [mute]);
  muted.current = mute;
  const free = mode === "free",
    home = mode === "home",
    quick = mode === "quick",
    story = mode === "story";
  useEffect(() => {
    preload();
    let alive = true;
    function fail() {
      if (alive) {
        R(false);
        set("fallback");
      }
    }
    import("./arena")
      .then(({ create }) => {
        if (alive) {
          arena.current = create(canvas.current);
          R(true);
        }
      })
      .catch(fail);
    canvas.current.addEventListener("webglcontextlost", fail);
    return () => {
      alive = false;
      canvas.current?.removeEventListener("webglcontextlost", fail);
      arena.current?.dispose();
    };
  }, []);
  useEffect(() => {
    arena.current?.direct(mode, i, (event, variant = i) => {
      if (event === "lock") C("Locked");
      if (event === "release" || event === "lock")
        holdTone(event === "lock" && !muted.current);
      if (!muted.current && event !== "release") combat(event, variant);
    });
  }, [mode, ready, i]);
  const defense = story && (i === 0 || i === 2);

  useEffect(() => () => holdTone(false), [mode, i]);
  function attack(n) {
    B(true);
    arena.current.play(
      n,
      () => {
        if (!muted.current && !defense)
          combat(story && n === 3 ? "slash" : "hit", n);
      },
      () => {
        B(false);
        C("");
        I(i + 1);
      },
    );
  }
  function go(next) {
    if (!mute) sound("menu");
    set(next);
    I(0);
    C("");
  }
  function act(key) {
    if (busy) return;
    if (key === "escape") {
      if (ready) go("home");
      return;
    }
    if (!free && key === " ") {
      if (defense && cue !== "Locked") return;
      if (home && ready) go("story");
      else if (story) {
        if (i === 4) go("home");
        else attack(i);
      }
    }
  }
  useEffect(() => {
    function key(e) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      const input = e.key.toLowerCase();
      if (input === " ") {
        if (
          !ready ||
          quick ||
          e.target.closest?.(
            "header button, a, input, textarea, [contenteditable]",
          )
        )
          return;
        e.preventDefault();
      }
      if (!e.repeat) act(input);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <main>
      <canvas ref={canvas} />
      <header>
        <b>
          <em>KB</em> <span>KESHAV.SH</span>
        </b>
        <button
          aria-pressed={!mute}
          onClick={(event) => {
            event.currentTarget.blur();
            silence(!mute);
            if (mute) {
              sound("menu");
              if (arena.current?.bound()) holdTone(true);
            }
            setMute(!mute);
          }}
        >
          {mute ? "♪" : "♫"} Sound {mute ? "off" : "on"}
        </button>
        {ready && !home && (
          <button disabled={busy} onClick={() => go("home")}>
            Menu
          </button>
        )}
        {!quick && mode !== "fallback" && (
          <button
            className="outline"
            disabled={busy}
            onClick={() => go("quick")}
          >
            Quick view ↗
          </button>
        )}
      </header>
      {home && (
        <section>
          <h1>Keshav Bansal</h1>
          <label>{p.role}</label>
        </section>
      )}
      {story && i === 2 && <Papers flying={busy} />}
      {story && i < 4 && (!defense || cue === "Locked") && (
        <div
          key={i + "-" + busy}
          className={"speech " + (busy ? "answer" : "")}
          role="status"
        >
          <strong>
            {busy ? "KESHAV" : "THE WARDEN"}　 /　0{i + 1}　{chapters[i]}
          </strong>
          <blockquote>
            {(busy ? lines[i] : questions[i]).split(" ").map((word, j) => (
              <span
                key={j}
                style={{
                  animationDelay: (busy ? 320 + j * 148 : j * 50) + "ms",
                }}
              >
                {word}{" "}
              </span>
            ))}
          </blockquote>
          {busy && i === 3 && <Contacts />}
        </div>
      )}
      {(quick || mode === "fallback") && (
        <aside>
          {quick && (
            <button
              className="close"
              aria-label="Close quick view"
              onClick={() => go("home")}
            >
              ×
            </button>
          )}
          <div className="quick-content" tabIndex={0}>
            {mode === "fallback" && "3D unavailable · Portfolio view"}
            {chapters.map((_, j) => (
              <Info key={j} i={j} />
            ))}
          </div>
        </aside>
      )}
      <footer aria-live="polite">
        {home ? (
          <>
            <button
              className="red"
              disabled={!ready}
              onClick={() => go("story")}
            >
              {ready ? "Story mode" : "Loading…"}　→
            </button>
            <button
              disabled={!ready}
              onClick={(event) => {
                event.currentTarget.blur();
                go("free");
              }}
            >
              ◆　Free play　◆
            </button>
          </>
        ) : free ? (
          <Fight arena={arena.current} />
        ) : story && !busy && (!defense || cue === "Locked") ? (
          i === 4 ? (
            <>
              <div>Duel complete</div>
              <Contacts />
              <button className="red" onClick={() => go("home")}>
                [Space] Menu
              </button>
            </>
          ) : (
            <button className="red" onClick={() => act(" ")}>
              [Space]{" "}
              {["Push back", "Rising arc", "Paper storm", "Final surge"][i]}
            </button>
          )
        ) : null}
      </footer>
    </main>
  );
}
