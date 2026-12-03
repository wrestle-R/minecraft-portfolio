import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { MAIN_PORTFOLIO_URL } from "../src/lib/domain-utils";
import { useTheme } from "../src/context/ThemeContext";
import { chapters } from "./data/layout";
import { restoreVisit, saveVisit } from "./controls/visit";
import PortfolioContent from "./components/PortfolioContent";
import portfolio from "./data/content";
import Footsteps from "./components/Footsteps";
import bandagedHeart from "./assets/textures/bandaged-heart.png";
import SceneBoundary from "./components/SceneBoundary";
import LoadingScreen from "./components/LoadingScreen";
import "./minecraft.css";
const HouseScene = lazy(() => import("./scene/HouseScene"));

function PondCaption({ hidden }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="mc-chapter-caption mc-pond-caption" hidden={hidden}>
      <button
        type="button"
        className="mc-pond-toggle"
        aria-expanded={expanded}
        aria-controls="mc-pond-bio"
        onClick={() => setExpanded(!expanded)}
      >
        About Russel <span aria-hidden="true">{expanded ? "−" : "+"}</span>
      </button>
      <div id="mc-pond-bio">
        <h2>{chapters[1].title}</h2>
        <p>{portfolio.identity.bio}</p>
      </div>
    </div>
  );
}

export default function MinecraftPage() {
  const { theme } = useTheme();
  const [controller] = useState(restoreVisit);
  useEffect(() => {
    const save = () => saveVisit(controller);
    const hidden = () => { if (document.hidden) save(); };
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      save();
      window.removeEventListener("pagehide", save);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [controller]);
  const [locked, setLocked] = useState(false);
  const [dragExplore, setDragExplore] = useState(controller.mode === "explore");
  const [resumeMouse, setResumeMouse] = useState(controller.mode === "explore");
  const [canFeed, setCanFeed] = useState(false);
  const [jumpWarning, setJumpWarning] = useState(false);
  const warnJumper = useCallback(() => setJumpWarning(true), []);
  useEffect(() => {
    if (!jumpWarning) return;
    const timer = setTimeout(() => setJumpWarning(false), 4500);
    return () => clearTimeout(timer);
  }, [jumpWarning]);
  const lockPending = useRef(false);
  const reloadOnRetry = useRef(false);
  const readerHeading = useRef(null);
  const focusReader = useRef(false);
  const focusWorld = useRef(false);
  const scene = useRef(null);
  const [staticView, setStaticView] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const mode = locked || dragExplore ? "explore" : "tour";
  const [chapter, setChapter] = useState(0);
  const [exhibit, setExhibit] = useState(-1);
  const [readerSection, setReaderSection] = useState(null);
  const entry = (chapter === 2 ? portfolio.projects : chapter === 3 ? portfolio.experiences : [])[exhibit];
  const
    [ready, setReady] = useState(false),
    [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [download, setDownload] = useState({ loaded: 0, total: 0 });
  const downloadCallback = useCallback(({ loaded, total }) => {
    setDownload({ loaded, total });
  }, []);
  const [canExplore, setCanExplore] = useState(() => window.matchMedia("(any-pointer: fine)").matches);
  useEffect(() => {
    const query = window.matchMedia("(any-pointer: fine)");
    const update = () => {
      setCanExplore(query.matches);
      if (!query.matches) {
        lockPending.current = false;
        if (document.pointerLockElement) document.exitPointerLock();
        setDragExplore(false);

        controller.paused = false;
        controller.mode = "tour";
        controller.lookTouch = false;
        controller.keys.clear();
        controller.drag = null;
      }
    };
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [controller]);
  const enterDragExplore = useCallback(() => {
    controller.mode = "explore";
    focusWorld.current = true;
    setResumeMouse(false);
    setDragExplore(true);
  }, [controller]);
  const handleLockFailure = useCallback(() => {
    if (!lockPending.current) return;
    lockPending.current = false;
    enterDragExplore();
  }, [enterDragExplore]);
  useEffect(() => {
    let lostFocus = false;
    const blur = () => { if (controller.locked) lostFocus = true; };
    const focus = () => { if (document.pointerLockElement) lostFocus = false; };
    window.addEventListener("blur", blur);
    window.addEventListener("focus", focus);
    const update = () => {
      const canvas = scene.current?.querySelector("canvas");
      const active = !!canvas && document.pointerLockElement === canvas;
      if (!active && !controller.locked) return;
      if (active && !lockPending.current) {
        document.exitPointerLock();
        return;
      }
      lockPending.current = false;
      if (active) canvas.focus({ preventScroll: true });
      controller.locked = active;
      setLocked(active);

      controller.paused = false;
      if (!active) controller.keys.clear();
      controller.drag = null;
      const interrupted = !active && (document.hidden || !document.hasFocus() || lostFocus);
      setResumeMouse(interrupted);
      setDragExplore(interrupted);
      controller.mode = active || interrupted ? "explore" : "tour";
      lostFocus = false;
      focusWorld.current = true;
    };
    document.addEventListener("pointerlockchange", update);
    document.addEventListener("pointerlockerror", handleLockFailure);
    return () => {
      window.removeEventListener("blur", blur);
      window.removeEventListener("focus", focus);
      document.removeEventListener("pointerlockchange", update);
      document.removeEventListener("pointerlockerror", handleLockFailure);
      if (document.pointerLockElement) document.exitPointerLock();
    };
  }, [controller, handleLockFailure]);
  function returnToTour() {
    lockPending.current = false;
    if (document.pointerLockElement) document.exitPointerLock();
    controller.mode = "tour";
    controller.keys.clear();
    controller.drag = null;
    setDragExplore(false);
    focusWorld.current = true;
  }
  useEffect(() => {
    if (!dragExplore) return;
    const escape = event => {
      if (event.key === "Escape") returnToTour();
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [dragExplore, controller]);
  const startExploring = useCallback(async () => {
    if (lockPending.current) return;
    const canvas = scene.current?.querySelector("canvas");
    lockPending.current = true;
    if (!canvas?.requestPointerLock) {
      handleLockFailure();
      return;
    }
    try {
      await canvas.requestPointerLock();
    } catch {
      handleLockFailure();
    }
  }, [handleLockFailure]);
  const startKeyboardExplore = useCallback(() => {
    controller.keys.clear();
    enterDragExplore();
    void startExploring();
  }, [controller, enterDragExplore, startExploring]);
  const readyCallback = useCallback(() => setReady(true), []);
  const failure = useCallback((message, reload = false) => {
    reloadOnRetry.current = reload;
    setError(message);
    setStaticView(true);
  }, []);
  useEffect(() => {
    const title = document.title;
    document.title = "A little world · Russel Daniel Paul";
    const previous = [
      document.body.style.overflow,
      document.documentElement.style.overflow,
    ];
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.title = title;
      document.body.style.overflow = previous[0];
      document.documentElement.style.overflow = previous[1];
    };
  }, []);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      if (mq.matches) setStaticView(true);
    };
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (staticView || ready) return;
    const timeout = setTimeout(
      () =>
        failure(
          "The world is taking longer than expected. Read the portfolio here, or retry the 3D view.",
        ),
      25000,
    );
    return () => clearTimeout(timeout);
  }, [staticView, ready, attempt, failure]);
  function readPortfolio(section) {
    setReaderSection(typeof section === "string" ? section : null);
    focusReader.current = true;
    setStaticView(true);
  }
  useEffect(() => {
    if (staticView && focusReader.current) {
      const heading = document.getElementById("static-" + readerSection) || readerHeading.current;
      heading?.focus({ preventScroll: true });
      heading?.scrollIntoView({ block: "start" });
      focusReader.current = false;
    }
  }, [staticView, readerSection]);
  function showWorld() {
    if (reloadOnRetry.current) {
      window.location.reload();
      return;
    }
    focusWorld.current = true;
    setError("");
    setReady(false);
    setDownload({ loaded: 0, total: 0 });
    setAttempt((a) => a + 1);
    setStaticView(false);
  }
  useEffect(() => {
    if (!ready || staticView || !focusWorld.current) return;
    scene.current?.querySelector("canvas")?.focus({ preventScroll: true });
    focusWorld.current = false;
  }, [ready, staticView, mode]);
  useEffect(() => {
    if (staticView) {
      lockPending.current = false;
      if (document.pointerLockElement) document.exitPointerLock();
      setDragExplore(false);
      controller.mode = "tour";
    }
  }, [staticView, controller]);
  return (
    <main
      className={`mc-root ${staticView ? "mc-is-static" : ""} ${locked ? "mc-pointer-locked" : ""}`}
      data-minecraft-theme={theme}
    >
      {!staticView && (
        <>
          <h1 className="mc-sr-only">Russel Daniel Paul’s Minecraft portfolio</h1>
          <button className="mc-reader-shortcut" onClick={readPortfolio}>
            Read an accessible version
          </button>
        </>
      )}
      {staticView ? (
        <div className="mc-static" tabIndex={-1}>
          {error && (
            <div role="status" className="mc-error">
              {error} <button onClick={showWorld}>Retry 3D ↗</button>
            </div>
          )}
          <div className="mc-static-intro">
            <span className="mc-eyebrow">THE PERSON BEHIND THE BLOCKS</span>
            <h1 ref={readerHeading} tabIndex={-1}>
              Russel
              <br />
              Daniel Paul<span>.</span>
            </h1>
            <p>Fourth-year engineering student. Builder. Curious by default.</p>
            <button className="mc-primary" onClick={showWorld}>
              Take the house tour ↗
            </button>
          </div>
          {["about", "projects", "experience", "contact"].map((section, i) => (
            <section
              className="mc-static-section"
              key={section}
              aria-labelledby={`static-${section}`}
            >
              <span className="mc-eyebrow">
                0{i + 1} / {section.toUpperCase()}
              </span>
              <h2 tabIndex={-1} id={`static-${section}`}>{chapters[i + 1].title}</h2>
              <PortfolioContent section={section} theme={theme} />
            </section>
          ))}
          <footer>
            Built one block at a time.{" "}
            <a href={MAIN_PORTFOLIO_URL}>Back to the main portfolio ↗</a>
          </footer>
        </div>
      ) : (
        <>
          <div ref={scene} onClick={dragExplore && resumeMouse ? startExploring : undefined} className="mc-scene" data-mode={mode} inert={!ready}>
            <SceneBoundary key={attempt} onFailure={failure}>
              <Suspense fallback={null}>
                <HouseScene
                  onFeedRange={setCanFeed}
                  exploring={mode === "explore"}
                  controller={controller}
                  onChapter={setChapter}
                  onReady={readyCallback}
                  onProgress={downloadCallback}
                  onFailure={failure}
                  onExhibit={setExhibit}
                  onJumpWarning={warnJumper}
                  onKeyboardExplore={startKeyboardExplore}
                  theme={theme}
                />
              </Suspense>
            </SceneBoundary>
          </div>
          {!ready && (
            <LoadingScreen download={download} onRead={readPortfolio} />
          )}
          {ready && <>
          {canExplore && <button
            className="mc-explore-toggle"
            onClick={dragExplore ? returnToTour : startExploring}
          >
            {dragExplore ? "Back to tour" : "Explore freely"}
          </button>}
          {jumpWarning && <aside className="mc-jump-warning" role="status">
            <img src={bandagedHeart} alt="" width="39" height="33" />
            <div><strong>ACL tear!</strong><span>Easy on the jumps.</span></div>
          </aside>}
          {locked && <div className="mc-crosshair" aria-hidden="true">+</div>}
          {chapter === 1 ? <PondCaption hidden={dragExplore} /> : <div className="mc-chapter-caption" hidden={dragExplore}>
            <span>{entry ? (chapter === 2 ? "PROJECT" : "INTERNSHIP") + " " + String(exhibit + 1).padStart(2,"0") : chapters[chapter].label}</span>
            <h2>{entry?.name || entry?.company || chapters[chapter].title}</h2>
            {entry?.period && <small>{entry.role} · {entry.period}</small>}
            <p>{entry?.summary || chapters[chapter].detail}</p>
            {entry?.github && <div className="mc-exhibit-links">
              <a href={entry.url} target="_blank" rel="noreferrer">{entry.primaryLabel || "Live demo"}</a>
              <a href={entry.github} target="_blank" rel="noreferrer">Source code</a>
            </div>}
            {chapter === 4 && <button onClick={() => readPortfolio("contact")}>Contact &amp; tools ↗</button>}
          </div>}
          <p className="mc-gesture-hint">
            {mode === "explore" ? (dragExplore ? (resumeMouse ? "Click to resume mouse look · " : "Drag to look · ") : "") + (canFeed ? "F to throw breadcrumbs · Esc return" : "WASD walk · V camera · Esc return") : <>
              <span className="mc-mouse-hint">Scroll to tour · WASD or arrows to explore</span>
              <span className="mc-swipe-hint">Swipe up to follow the story</span>
            </>}
          </p>
          <Footsteps controller={controller} />
          <span className="mc-sr-only" aria-live="polite">
            Chapter {chapter + 1}: {chapters[chapter].label}
          </span>
          </>}
        </>
      )}
    </main>
  );
}
