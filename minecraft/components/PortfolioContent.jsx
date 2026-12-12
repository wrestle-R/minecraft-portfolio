import portfolio, { preview } from "../data/content";
import { MAIN_PORTFOLIO_URL } from "../../src/lib/domain-utils";
import { Code2, PanelsTopLeft, Server, Database, Cloud, Wrench } from "lucide-react";

const toolIcons = { Languages: Code2, Frontend: PanelsTopLeft, Backend: Server, Databases: Database, "Cloud & Infra": Cloud, "Dev Tools": Wrench };
export function Project({ project, theme }) {
  return (
    <article className="mc-project-detail">
      <img
        src={preview(project, theme)}
        alt={`${project.name} application preview`}
        onError={(e) => {
          e.currentTarget.hidden = true;
        }}
      />
      <h3>{project.name}</h3>
      <p>{project.description}</p>
      <div className="mc-tags">
        {project.tech.map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>
      <div className="mc-links">
        <a href={project.url} target="_blank" rel="noreferrer">
          {project.primaryLabel || "Live demo"}
        </a>
        <a href={project.github} target="_blank" rel="noreferrer">
          Source code
        </a>
      </div>
    </article>
  );
}
export default function PortfolioContent({ section, theme }) {
  if (section.startsWith("project-"))
    return (
      <Project
        project={portfolio.projects.find((p) => `project-${p.id}` === section)}
        theme={theme}
      />
    );
  if (section === "projects")
    return (
      <div className="mc-project-list">
        {portfolio.projects.map((p) => (
          <Project key={p.id} project={p} theme={theme} />
        ))}
      </div>
    );
  if (section === "experience" || section.startsWith("experience-"))
    return (
      <>
        <ol className="mc-experiences" aria-label="Experience timeline">
          {portfolio.experiences.filter((e) => section === "experience" || e.id === section).map((e) => (
            <li className="mc-experience-step" key={`${e.company}-${e.period}`}>
              <span className="mc-timeline-node" aria-hidden="true">
                0{portfolio.experiences.indexOf(e) + 1}
              </span>
              <article>
                <div className="mc-experience-heading">
                  <div className="mc-experience-logo"><img className="mc-company-logo" src={e.logoDark} alt={`${e.company} logo`} /></div>
                  <div><span className="mc-eyebrow">{e.period}</span>
                    <h3>{e.company}</h3>
                    <p className="mc-role">{e.role} · Intern</p>
                  </div>
                </div>
                <h4 className="mc-ledger-label">WHAT I WORKED ON</h4>
                <ul className="mc-contributions">
                  {e.achievements.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
                <h4 className="mc-ledger-label">ON THE WORKBENCH</h4>
                <div className="mc-tags">
                  {e.tech.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
              </article>
            </li>
          ))}
        </ol>
      </>
    );
  if (section === "contact")
    return (
      <div className="mc-contact-content">
        <div className="mc-skills">
          {portfolio.skills.map((skill, index) => {
            const Icon = toolIcons[skill.category] || Wrench;
            return (
              <section className="mc-tool-group" key={skill.category}>
                <div className="mc-tool-label">
                  <span className="mc-tool-symbol" aria-hidden="true"><Icon size={18} strokeWidth={1.5} /></span>
                  <div><span className="mc-tool-number">{String(index + 1).padStart(2, "0")}</span><h3>{skill.category}</h3></div>
                </div>
                <ul className="mc-tool-items">{skill.items.map((item) => <li key={item}>{item}</li>)}</ul>
              </section>
            );
          })}
        </div>
        <section className="mc-contact-invite" aria-labelledby="mc-contact-title">
          <div className="mc-contact-copy">
            <span className="mc-eyebrow">NEXT UP / YOUR IDEA</span>
            <h3 id="mc-contact-title">Let’s build something.</h3>
            <p>
              Have an idea, a project, or something interesting to talk about? I’d
              love to hear it.
            </p>
          </div>
          <div className="mc-contact-actions">
            <a className="mc-contact-email" href={`mailto:${portfolio.identity.email}`}>
              <span>{portfolio.identity.email}</span>
            </a>
            <div className="mc-links">
              <a href={portfolio.identity.github} target="_blank" rel="noreferrer">GitHub</a>
              <a href={portfolio.identity.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
              <a href={`${MAIN_PORTFOLIO_URL}/resume`}>Résumé</a>
            </div>
          </div>
        </section>
      </div>
    );
  if (section === "help")
    return (
      <div className="mc-help-content">
        <p>
          A small house tour, at your pace. Use the speaker button to turn footsteps on or off.
        </p>
        <dl>
          <dt>Guided tour</dt>
          <dd>Swipe up on a phone or tablet. Page Up and Page Down change chapters when a keyboard is connected.</dd>
          <dt>Explore</dt>
          <dd>
            On desktop, click the scene to capture the mouse. Use WASD to walk, Space to jump, Ctrl
            to sprint, Shift to crouch, and V to switch camera views. Press Escape to release the mouse.
          </dd>
          <dt>Wall of Interests</dt>
          <dd>Click the guitar strings or walk into the football. Click a sleeve or press 1–4 to play a record. Walk away and the music fades.</dd>
          <dt>Prefer reading?</dt>
          <dd>
            The accessible version has the same projects, experience, and
            contact links without the 3D scene.
          </dd>
        </dl>
      </div>
    );
  return (
    <div className="mc-about-content">
      <div className="mc-profile-banner">
        <div className="mc-profile-monogram" aria-hidden="true">R<span>DP</span></div>
        <div><span className="mc-eyebrow">ENGINEER / BUILDER / EXPLORER</span><h3>From a first idea<br />to the last block.</h3><span className="mc-profile-caption">Full-stack development · AI / ML · IoT</span></div>
      </div>
      <p className="mc-lead">{portfolio.identity.bio}</p>
      <p>
        I’m a fourth-year computer engineering student working across full-stack
        development, AI / ML, and IoT. I like taking an idea all the way to
        something people can use.
      </p>
      <div className="mc-about-inventory" aria-label="Inside this portfolio">
        <div><span>{String(portfolio.projects.length).padStart(2, "0")}</span><p>Selected builds</p></div>
        <div><span>{String(portfolio.experiences.length).padStart(2, "0")}</span><p>Experience chapters</p></div>
        <div><span>∞</span><p>Things to learn</p></div>
      </div>
      <div className="mc-about-note">
        <h3>Wall of Interests</h3>
        <p>Football, running, guitar, Arch Linux, writing, music, and sitcoms.</p>
        <div className="mc-links">
          <a href="https://blog.russel.is-a.dev/guitar" target="_blank" rel="noreferrer">Guitar room</a>
          <a href="https://runny.russel.is-a.dev/" target="_blank" rel="noreferrer">Running journal</a>
          <a href="https://blog.russel.is-a.dev/blog/linux-experience" target="_blank" rel="noreferrer">The Linux Experience</a>
          <a href="https://blog.russel.is-a.dev/spotify" target="_blank" rel="noreferrer">My music</a>
          <a href="https://blog.russel.is-a.dev/blog" target="_blank" rel="noreferrer">Blog</a>
        </div>
      </div>
      <p>
        This little house is inspired by my Minecraft world. Look for the project frames and lecterns in the hall.
      </p>
    </div>
  );
}
