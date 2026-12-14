import "./styles/portfolio.css";
import { useLayoutEffect, useRef, useState } from "react";
import { PROJECTS, PROFILE, MORE_WORK, STACK } from "./data";
import { ProjectPreview } from "./Papers";

function Contact() {
  const [status, setStatus] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setStatus("Copied");
    } catch {
      setStatus(
        "Couldn’t copy the email. Select the address above to copy it.",
      );
    }
  }
  return (
    <>
      <h2 id="contact" tabIndex={-1}>
        {PROFILE.name}{" "}
        <img className="seal" src="/crest.svg" width="36" height="36" alt="" />
      </h2>
      <nav aria-label="Contact">
        <a href={PROFILE.github}>GitHub ↗</a>
        <a href={PROFILE.linkedin}>LinkedIn ↗</a>
        <a href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
        <button onClick={copy}>Copy email</button>
        <span role="status">{status}</span>
      </nav>
    </>
  );
}

function TechStack() {
  return (
    <div className="stack">
      <h2 id="stack" tabIndex={-1}>
        My stack
      </h2>
      <dl>
        {STACK.map(([category, tools]) => (
          <div key={category}>
            <dt>{category}</dt>
            <dd>{tools.join(" · ")}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Entry({ project }) {
  const { name, id, preview, note, output, link } = project;
  return (
    <article>
      <h3 id={id} tabIndex={-1}>
        <span aria-hidden="true">{project.index}</span> {name}
      </h3>
      {preview && <ProjectPreview project={project} loading="lazy" />}
      <p>{note}</p>
      {output && (
        <details>
          <summary>See a sample run</summary>
          <pre>{output}</pre>
        </details>
      )}
      <div className="project-meta">
        <span className="tools">{project.stack.join(" · ")}</span>
        <a className="source" href={link} target="_blank" rel="noreferrer">
          View {name} on GitHub&nbsp;↗
        </a>
      </div>
    </article>
  );
}

export default function Portfolio({ target, fallback, backTo, onClose }) {
  const panel = useRef(null);
  function jump(id) {
    const heading = panel.current.querySelector("#" + id);
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({
      block: "start",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  useLayoutEffect(() => {
    const dialog = panel.current;
    dialog.showModal();
    const heading = dialog.querySelector("#" + target);
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({
      block: "start",
    });
    return () => dialog.close();
  }, [target]);
  return (
    <dialog
      ref={panel}
      aria-label="Keshav Bansal portfolio"
      onCancel={(event) => {
        event.preventDefault();
        if (!fallback) onClose();
      }}
    >
      <div className="panel-bar">
        {fallback ? (
          "3D unavailable · Portfolio"
        ) : (
          <button onClick={onClose}>← Back to {backTo}</button>
        )}
        <nav aria-label="Portfolio sections">
          <button onClick={() => jump("projects")}>Work</button>
          <button onClick={() => jump("stack")}>Stack</button>
          <button onClick={() => jump("about")}>About</button>
          <button onClick={() => jump("contact")}>Contact</button>
        </nav>
      </div>
      <div className="quick-content" tabIndex={0}>
        <Contact />
        <h2 id="projects" tabIndex={-1}>
          Selected projects
        </h2>
        {PROJECTS.map((project) => (
          <Entry key={project.id} project={project} />
        ))}
        <TechStack />
        <h2>More projects</h2>
        <ul className="more-work">
          {MORE_WORK.map(({ name, tagline, link, preview, alt, stack }) => (
            <li key={name}>
              {link ? (
                <a href={link} target="_blank" rel="noreferrer">
                  {name} ↗
                </a>
              ) : (
                <strong>{name}</strong>
              )}
              <div>
                {tagline}
                {stack && <div className="tools">{stack.join(" · ")}</div>}
                {preview && (
                  <details>
                    <summary>See the map</summary>
                    <img loading="lazy" src={preview} alt={alt} />
                    <a
                      className="credit"
                      href="https://www.openstreetmap.org/copyright"
                    >
                      © OpenStreetMap contributors
                    </a>
                  </details>
                )}
              </div>
            </li>
          ))}
        </ul>
        <a
          className="source"
          href={PROFILE.github + "?tab=repositories"}
          target="_blank"
          rel="noreferrer"
        >
          More on GitHub ↗
        </a>
        <h2 id="about" tabIndex={-1}>
          About me
        </h2>
        <p>{PROFILE.bio}</p>
        <p>
          These days I’m working on{" "}
          <a href={PROFILE.github + "/Rialto"}>Rialto</a>. Outside of code, I’m
          into video games, anime and art.
        </p>
        <a href={`mailto:${PROFILE.email}`}>Say hi ↗</a>
      </div>
    </dialog>
  );
}
