import { useLayoutEffect, useRef } from "react";

import portrait from "../assets/textures/explorer-portrait.png";

export default function ExploreDialog({
  sensitivity,
  onSensitivity,
  thirdPerson, onPerspective, capture, onCapture,
  onStart,
  onClose,
  locking,
  error,
}) {
  const dialog = useRef(null);
  const start = useRef(null);

  useLayoutEffect(() => {
    const element = dialog.current;
    element.showModal();
    start.current.focus({ preventScroll: true });
    return () => element.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="mc-explore-start"
      aria-labelledby="mc-explore-title"
      aria-describedby="mc-explore-instructions"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="mc-explore-heading">
        <img className="mc-explorer-portrait" src={portrait} alt="Blue-armored explorer with a shield and trident" />
        <h2 id="mc-explore-title">Explore freely</h2>
      </div>
      <p id="mc-explore-instructions">
        {capture ? "Move the mouse to look. Your browser will show its pointer-capture notice." : "Hold and drag to look around. Your cursor stays free."} Press Escape to return to the tour.
      </p>
      <div className="mc-explore-keys">
        <span aria-hidden="true"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span>
        <span aria-hidden="true">Walk</span>
        <span className="mc-sr-only">Use W, A, S, and D to walk.</span>
        <kbd>Space</kbd><span>Jump</span>
      </div>
      <fieldset className="mc-perspective">
        <legend>Camera view</legend>
        <div>
          <button type="button" aria-pressed={!thirdPerson} onClick={() => onPerspective(false)}>First person</button>
          <button type="button" aria-pressed={thirdPerson} onClick={() => onPerspective(true)}>Third person</button>
        </div>
      </fieldset>
      <label className="mc-capture-option">
        <input type="checkbox" checked={capture} onChange={event => onCapture(event.target.checked)} />
        Capture mouse to look without dragging
      </label>
      <label htmlFor="mc-sensitivity">
        Mouse sensitivity <output aria-hidden="true" htmlFor="mc-sensitivity">{sensitivity.toFixed(1)}</output>
      </label>
      <input
        id="mc-sensitivity"
        type="range"
        min="0.4"
        max="2"
        step="0.1"
        value={sensitivity}
        onChange={(event) => onSensitivity(Number(event.target.value))}
      />
      {error && <p className="mc-explore-error" role="alert">{error}</p>}
      <div className="mc-explore-actions">
        <button ref={start} className="mc-explore-confirm" onClick={onStart} aria-disabled={locking}>
          {locking ? "Starting…" : "Start exploring"}
        </button>
        <button className="mc-explore-cancel" onClick={onClose}>Stay on tour</button>
      </div>
    </dialog>
  );
}
