import { PROJECTS } from "./data";
export default function Papers({ flying }) {
  return (
    <div
      className="papers"
      aria-label="Project papers"
      inert={flying ? "" : undefined}
    >
      {PROJECTS.map((project) => (
        <a
          key={project.id}
          href={project.link}
          target="_blank"
          rel="noreferrer"
          className="paper"
          aria-label={project.name + " on GitHub"}
        >
          <div className="ink">
            <b>{project.index}</b>
            <h3>{project.name}</h3>
            <p>{project.tagline}</p>
            <small>{project.stack.slice(0, 3).join(" · ")}</small>
            <strong>GitHub ↗</strong>
          </div>
          <div className="creases" />
          <div className="flaps" aria-hidden="true">
            {[0, 1, 2, 3].map((j) => (
              <i key={j} />
            ))}
          </div>
        </a>
      ))}
    </div>
  );
}
