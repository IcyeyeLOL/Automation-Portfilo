import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";

type Demo = {
  title: string;
  scenario: string;
  url: string;
  emoji: string;
  accentColor: string;
  accentRgb: string;
};

type PlayerProps = {
  demo: Demo;
  onClose: () => void;
};

function DemoFrame({ demo, onClose }: PlayerProps) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(320);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    let observer: ResizeObserver | undefined;
    let frameDocument: Document | null = null;

    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      onClose();
    }

    function bindWorkflow() {
      observer?.disconnect();
      frameDocument?.removeEventListener("keydown", handleEscape);
      frameDocument = frame?.contentDocument ?? null;
      if (!frameDocument || frameDocument.URL === "about:blank") return;

      const workflow = frameDocument.querySelector<HTMLElement>(".demo-section");
      if (!workflow) {
        if (frameDocument.readyState === "complete") setStatus("error");
        return;
      }
      frameDocument.documentElement.style.setProperty("--demo-accent", demo.accentColor);
      frameDocument.documentElement.style.setProperty("--demo-rgb", demo.accentRgb);
      frameDocument.addEventListener("keydown", handleEscape);

      const resize = () => {
        const size = Math.ceil(workflow.getBoundingClientRect().height);
        if (size > 0) setHeight(size);
      };
      resize();
      observer = new ResizeObserver(resize);
      observer.observe(workflow);
      setStatus("ready");
    }

    frame.addEventListener("load", bindWorkflow);
    bindWorkflow();
    return () => {
      observer?.disconnect();
      frameDocument?.removeEventListener("keydown", handleEscape);
      frame.removeEventListener("load", bindWorkflow);
    };
  }, [demo, onClose, attempt]);

  return (
    <div className="workflow-player__stage">
      {status === "loading" && <p className="workflow-player__loading" role="status">Loading demo…</p>}
      {status === "error" && (
        <div className="workflow-player__error" role="status">
          <p>The demo couldn’t load.</p>
          <button type="button" onClick={() => { setStatus("loading"); setAttempt(attempt + 1); }}>Try again</button>
        </div>
      )}
      <iframe
        key={attempt}
        ref={frameRef}
        hidden={status === "error"}
        title={demo.title + " interactive demo"}
        src={demo.url + "?embed=1&play=1"}
        height={height}
      />
    </div>
  );
}

export default function WorkflowDemo({ demo, onClose }: PlayerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedBackdrop = useRef(false);
  const dismiss = useCallback(() => dialogRef.current?.close(), []);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  function isOutside(event: React.MouseEvent<HTMLDialogElement>) {
    if (event.target !== event.currentTarget) return false;
    const bounds = event.currentTarget.getBoundingClientRect();
    return event.clientX < bounds.left || event.clientX > bounds.right
      || event.clientY < bounds.top || event.clientY > bounds.bottom;
  }

  return (
    <dialog
      ref={dialogRef}
      id="project-demo-player"
      className="workflow-player"
      data-layout={demo.url.includes("/demo6/") ? "appointment" : "system"}
      aria-labelledby="project-demo-heading"
      aria-describedby="project-demo-scenario"
      style={{
        "--demo-accent": demo.accentColor,
        "--demo-rgb": demo.accentRgb,
      } as CSSProperties}
      onClose={(event) => { if (!event.currentTarget.open) onClose(); }}
      onPointerDown={(event) => { pressedBackdrop.current = isOutside(event); }}
      onPointerCancel={() => { pressedBackdrop.current = false; }}
      onClick={(event) => {
        if (pressedBackdrop.current && isOutside(event)) dismiss();
        pressedBackdrop.current = false;
      }}
    >
      <header className="workflow-player__header">
        <span className="workflow-player__emoji" aria-hidden="true">{demo.emoji}</span>
        <div className="workflow-player__intro">
          <span className="workflow-player__label">Sample workflow</span>
          <h3 id="project-demo-heading">{demo.title}</h3>
          <p id="project-demo-scenario">{demo.scenario}</p>
        </div>
        <button type="button" className="workflow-player__close" onClick={dismiss} aria-label="Close demo">
          <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="m5 5 10 10M15 5 5 15" strokeLinecap="round" />
          </svg>
          <span>Close</span>
        </button>
      </header>
      <DemoFrame demo={demo} onClose={dismiss} />
    </dialog>
  );
}
