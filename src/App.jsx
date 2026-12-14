import Fight from "./Fight";
import Portfolio from "./Portfolio";
import Papers, { FeaturedPaper } from "./Papers";
import { useState, useEffect, useRef } from "react";
import { PROFILE as p, PROJECTS, LINKS } from "./data";
import { sound, silence, openAudio, preload, combat, holdTone } from "./steel";
const chapters = ["About me", "Tech stack", "Projects", "Contact"];
const questions = [
  "Who are you, stranger?",
  "You fight well. Can you code?",
  "Prove it. What have you built?",
  "Where can I find you after this duel?",
];
const lines = [
  "Keshav Bansal. I study at IIT Roorkee. I play a lot of games. Sometimes I make them, too.",
  "Better than I fight. Go and C++ for systems, React and TypeScript for the web, Flutter for mobile.",
  "Lords of Larceny, Rialto and goTorrent, for starters. Catch!",
  "You’ll find me in hell.",
];
function readMute() {
  try {
    return localStorage.getItem("keshav.muted") === "true";
  } catch {
    return false;
  }
}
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
function Dialogue({
  chapter,
  busy,
  finished,
  reading,
  suspended,
  revealed,
  onRead,
}) {
  const reply = busy || finished;
  const contact = reply && chapter === 3;
  const text = reply ? lines[chapter] : questions[chapter];
  return (
    <div
      className={[
        "speech",
        busy && "answer",
        contact && "closing",
        suspended && "suspended",
        revealed && "revealed",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <strong>
        {reply ? "Keshav" : "The Warden"} · 0{chapter + 1} {chapters[chapter]}
      </strong>
      {busy && !contact && (
        <button
          className="read"
          aria-label={reading ? "Resume story" : "Pause story"}
          title={reading ? "Resume story (Enter)" : "Pause story (Enter)"}
          onClick={onRead}
        >
          {reading ? "▶ Resume" : "Ⅱ Pause"}
        </button>
      )}
      <blockquote role="status">
        {text.split(" ").map((word, j) => (
          <span
            key={j}
            style={{
              animationDelay:
                (reply ? 240 + j * (contact ? 148 : 89) : j * 40) + "ms",
            }}
          >
            {word}{" "}
          </span>
        ))}
        {contact && (
          <span className="punchline">JK. You can reach me here.</span>
        )}
      </blockquote>
      {contact && <Contacts />}
    </div>
  );
}
export default function App() {
  const [mode, setMode] = useState("home");
  const [night, setNight] = useState(false);
  const [panel, setPanel] = useState(null);
  const panelOpen = panel !== null;
  const [lost, setLost] = useState(false);
  const [hidden, setHidden] = useState(document.hidden);
  const unavailable = lost || mode === "fallback";
  const [dialogue, setDialogue] = useState("playing");
  const reading = dialogue === "paused";
  const covered = panelOpen || hidden || unavailable;
  const suspended = covered || reading;
  const returnFocus = useRef(null);
  function openPortfolio(event, target) {
    if (!mute) sound("menu");
    setPanel(target);
    returnFocus.current = event.currentTarget;
  }
  useEffect(() => {
    if (!panelOpen && mode !== "fallback" && returnFocus.current) {
      returnFocus.current.focus();
      returnFocus.current = null;
    }
  }, [panelOpen, mode]);
  const muted = useRef(false),
    canvas = useRef(),
    arena = useRef(),
    [ready, setReady] = useState(false),
    [mute, setMute] = useState(readMute),
    [chapter, setChapter] = useState(0),
    [canAct, setCanAct] = useState(false),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    if (mute) return;
    preload();
    // Retry on a user gesture when autoplay is suspended.
    const events = ["click", "keydown", "touchend"];
    function cleanup() {
      for (const event of events) window.removeEventListener(event, start);
    }
    function start() {
      if (muted.current || document.hidden) return;
      openAudio()
        ?.then(cleanup)
        .catch(() => {});
    }
    for (const event of events) window.addEventListener(event, start);
    start();
    return cleanup;
  }, [mute]);
  muted.current = mute;
  const free = mode === "free" || mode === "versus",
    home = mode === "home",
    story = mode === "story";
  useEffect(() => {
    let alive = true;
    function fail() {
      if (alive) {
        setReady(false);
        setMode("fallback");
      }
    }
    import("./arena")
      .then(({ create }) => {
        if (alive) {
          arena.current = create(canvas.current);
          setReady(true);
        }
      })
      .catch(fail);
    const surface = canvas.current;
    function lose(event) {
      event.preventDefault();
      setPanel((current) => current || "contact");
      setLost(true);
    }
    function recover() {
      setLost(false);
    }
    function visibility() {
      setHidden(document.hidden);
    }
    document.addEventListener("visibilitychange", visibility);
    surface.addEventListener("webglcontextlost", lose);
    surface.addEventListener("webglcontextrestored", recover);
    return () => {
      alive = false;
      document.removeEventListener("visibilitychange", visibility);
      surface.removeEventListener("webglcontextlost", lose);
      surface.removeEventListener("webglcontextrestored", recover);
      arena.current?.dispose();
    };
  }, []);
  useEffect(() => {
    arena.current?.direct(mode, chapter, (event, variant = chapter, pan) => {
      if (event === "papersReady") {
        setCanAct(true);
        return;
      }
      if (story && chapter === 0 && event === "lock") setCanAct(true);
      if (!free && (event === "release" || event === "lock"))
        holdTone(event === "lock" && !muted.current);
      if (!muted.current && event !== "release") combat(event, variant, pan);
    });
  }, [mode, ready, chapter]);
  useEffect(() => {
    silence(mute || hidden || unavailable || reading);
    if (!ready) return;
    arena.current.suspend(suspended);
    if (arena.current.bound()) holdTone(!suspended && !mute);
  }, [suspended, ready, mute, hidden, unavailable, reading]);
  useEffect(() => {
    if (ready) arena.current?.setNight(night);
  }, [night, ready]);
  const defense = story && (chapter === 0 || chapter === 2);

  useEffect(() => () => holdTone(false), [mode, chapter]);
  function attack(n) {
    setBusy(true);
    arena.current.play(
      n,
      () => {
        if (!muted.current && !defense)
          combat(story && n === 3 ? "slash" : "hit", n);
      },
      () => {
        setDialogue("playing");
        setBusy(false);
        setCanAct(false);
        setChapter(chapter + 1);
      },
    );
  }
  function go(next) {
    if (!mute) sound("menu");
    setDialogue("playing");
    setBusy(false);
    setMode(next);
    setChapter(0);
    setCanAct(false);
  }
  function toggleReading() {
    setDialogue(reading ? "resumed" : "paused");
  }
  function act(key) {
    if (key === "escape") {
      if (ready) go("home");
      return;
    }
    if (busy) return;
    if (!free && key === " ") {
      if (defense && !canAct) return;
      if (home && ready) go("story");
      else if (story) {
        if (chapter === 4) go("home");
        else attack(chapter);
      }
    }
  }
  useEffect(() => {
    function key(e) {
      if (covered || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented)
        return;
      const input = e.key.toLowerCase();
      if (
        story &&
        busy &&
        chapter < 3 &&
        input === "enter" &&
        !e.target.closest?.("button,a")
      ) {
        if (!e.repeat) toggleReading();
        return;
      }
      if (input === " ") {
        if (
          !ready ||
          e.target.closest?.("button, a, input, textarea, [contenteditable]")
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
    <main className={night ? "night" : undefined}>
      <canvas ref={canvas} aria-hidden="true" />
      <header>
        <div className="brand" aria-label="Keshav.sh">
          <img src="/crest.svg" width="56" height="56" alt="Sunset ronin" />
          <span>KESHAV.SH</span>
        </div>
        {home && (
          <button
            className="sky-switch"
            aria-label={night ? "Switch to sunset" : "Switch to moonlight"}
            title={night ? "Switch to sunset" : "Switch to moonlight"}
            onClick={() => setNight((value) => !value)}
          >
            <svg
              width="21"
              height="21"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              aria-hidden="true"
            >
              {night ? (
                <>
                  <circle cx="12" cy="12" r="5" />
                  <path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2" />
                </>
              ) : (
                <path d="M21 14A9.3 9.3 0 0 1 10 3a9.3 9.3 0 1 0 11 11Z" />
              )}
            </svg>
          </button>
        )}
        <button
          aria-pressed={!mute}
          onClick={(event) => {
            event.currentTarget.blur();
            muted.current = !mute;
            try {
              localStorage.setItem("keshav.muted", String(!mute));
            } catch {
              // Keep the current choice even when storage is disabled.
            }
            if (mute) {
              sound("menu");
            }
            setMute(!mute);
          }}
        >
          {mute ? "♪" : "♫"} Sound {mute ? "off" : "on"}
        </button>
        {ready && !home && <button onClick={() => go("home")}>Menu</button>}
        {mode !== "fallback" && (
          <>
            <button onClick={(event) => openPortfolio(event, "contact")}>
              Contact
            </button>
            <button
              className="outline"
              onClick={(event) => openPortfolio(event, "projects")}
            >
              View projects
            </button>
          </>
        )}
      </header>
      {home && (
        <section>
          <h1>{p.name}</h1>
          <p>{p.intro}</p>
          <button
            className="stack-link"
            onClick={(event) => openPortfolio(event, "stack")}
            aria-label="Go, C++, TypeScript and Flutter. See my stack"
          >
            Go · C++ · TypeScript · Flutter <span aria-hidden="true">↗</span>
          </button>
          <FeaturedPaper
            project={PROJECTS[0]}
            onOpen={(event) => openPortfolio(event, PROJECTS[0].id)}
          />
        </section>
      )}
      {story && chapter === 2 && <Papers flying={busy || !canAct} />}
      {story && (!defense || canAct) && (
        <Dialogue
          key={Math.min(chapter, 3) + "-" + (busy || chapter === 4)}
          chapter={Math.min(chapter, 3)}
          busy={busy}
          finished={chapter === 4}
          reading={reading}
          suspended={suspended}
          revealed={dialogue !== "playing"}
          onRead={toggleReading}
        />
      )}
      {(panelOpen || mode === "fallback") && (
        <Portfolio
          target={panel || "contact"}
          fallback={unavailable}
          backTo={story ? "story" : free ? "match" : "menu"}
          onClose={() => setPanel(null)}
        />
      )}
      <footer
        aria-live={free ? "off" : "polite"}
        className={home ? "opening" : undefined}
      >
        {home ? (
          <>
            <p>Get to know me in four moves</p>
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
              Free play
            </button>
            <button disabled={!ready} onClick={() => go("versus")}>
              2 players
            </button>
          </>
        ) : free ? (
          <Fight
            arena={arena.current}
            local={mode === "versus"}
            covered={suspended}
          />
        ) : story && !busy && (!defense || canAct) ? (
          chapter === 4 ? (
            <button className="red" onClick={() => go("home")}>
              <kbd>[Space]</kbd> Menu
            </button>
          ) : (
            <button className="red" onClick={() => act(" ")}>
              <kbd>[Space]</kbd>{" "}
              {
                ["Push back", "Rising arc", "Paper storm", "Final surge"][
                  chapter
                ]
              }
            </button>
          )
        ) : null}
      </footer>
    </main>
  );
}
