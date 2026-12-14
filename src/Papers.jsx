import { PAPERS } from "./data";
export function ProjectPreview({ project, loading }) {
  return (
    <img
      loading={loading}
      src={project.preview}
      alt={project.alt}
      onError={(event) => {
        event.currentTarget.hidden = true;
      }}
    />
  );
}

export function FeaturedPaper({ project, onOpen }) {
  return (
    <button
      className="sheet featured"
      onClick={onOpen}
      aria-label={`Explore ${project.name}`}
    >
      <ProjectPreview project={project} />
      <span>Explore {project.name} ↗</span>
      <small>{project.tagline}</small>
    </button>
  );
}

export default function Papers({ flying }) {
  return (
    <div
      className="papers"
      aria-label="Project papers"
      inert={flying ? "" : undefined}
    >
      {PAPERS.map((project) => (
        <a
          key={project.id}
          href={project.link}
          target="_blank"
          rel="noreferrer"
          className="paper sheet"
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
