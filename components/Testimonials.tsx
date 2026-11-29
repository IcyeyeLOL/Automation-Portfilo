"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { clientProofs, type ClientProof } from "./clientProofs";
import styles from "./Testimonials.module.css";

const count = clientProofs.length;
const dwellMs = 2000;
const slideMs = 620;

function wrap(index: number) {
  return (index % count + count) % count;
}

// Signed positions on the ring keep the preceding card on the left, including at the seam.
function offsetOf(index: number, center: number) {
  const middle = Math.floor(count / 2);
  return wrap(index - center + middle) - middle;
}

function ProofMedia({ proof, playing, onPlay }: { proof: ClientProof; playing: boolean; onPlay: () => void }) {
  const { media, name } = proof;
  const videoRef = useRef<HTMLVideoElement>(null);
  const embedRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (playing) (videoRef.current || embedRef.current)?.focus({ preventScroll: true });
  }, [playing]);

  if (media.kind === "project") {
    return (
      <div className={styles.projectMedia} data-person={proof.id}>
        <Image className={styles.projectImage} src={media.src} alt={media.alt} fill sizes="(max-width: 600px) 78vw, 490px" draggable={false} />
        {media.steps && (
          <div className={styles.projectTitle}>
            <strong>{media.title}</strong>
            <ol>{media.steps.map(step => <li key={step}>{step}</li>)}</ol>
          </div>
        )}
      </div>
    );
  }

  if (playing && media.kind === "youtube") {
    return <iframe ref={embedRef} title={name + " client testimonial"} src={media.src} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />;
  }

  if (playing && media.kind === "recording") {
    return (
      <video ref={videoRef} aria-label={name + " client testimonial"} autoPlay controls playsInline poster={media.poster} tabIndex={0}>
        <source src={media.src} type="video/mp4" />
        <track kind="captions" srcLang="en" label="English" src={media.captions} />
        <a href={media.src}>Watch {name}&apos;s video</a>
      </video>
    );
  }

  return (
    <button type="button" className={styles.poster} aria-label={`Play ${name}'s testimonial`} onClick={onPlay}>
      <span className={styles.posterBackdrop} aria-hidden="true" style={{ backgroundImage: `url(${media.poster})` }} />
      <span className={styles.portrait} aria-hidden="true" style={{ backgroundImage: `url(${media.poster})` }} />
      <span className={styles.playIcon} aria-hidden="true" />
    </button>
  );
}

export default function Testimonials() {
  const [position, setPosition] = useState({ previous: 0, current: 0 });
  const [rotating, setRotating] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [inView, setInView] = useState(false);
  const [visiblePage, setVisiblePage] = useState(false);
  const stage = useRef<HTMLOListElement>(null);
  const selectors = useRef<(HTMLButtonElement | null)[]>([]);
  const press = useRef<{ x: number; y: number; id: number } | null>(null);
  const suppressClick = useRef(false);
  const { previous, current } = position;

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const respectMotion = () => { if (motion.matches) setRotating(false); };
    const updateVisibility = () => setVisiblePage(!document.hidden);
    respectMotion();
    updateVisibility();
    motion.addEventListener("change", respectMotion);
    document.addEventListener("visibilitychange", updateVisibility);
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting && entry.intersectionRatio >= .25), { threshold: [0, .25] });
    if (stage.current) observer.observe(stage.current);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", respectMotion);
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, []);

  useEffect(() => {
    if (!rotating || hovered || !inView || !visiblePage) return;
    const delay = dwellMs + (previous === current ? 0 : slideMs);
    const timer = window.setTimeout(() => {
      setPosition(last => ({ previous: last.current, current: wrap(last.current + 1) }));
    }, delay);
    return () => window.clearTimeout(timer);
  }, [rotating, hovered, inView, visiblePage, previous, current]);

  function select(index: number) {
    setRotating(false);
    const next = wrap(index);
    if (current !== next) {
      setPlaying(false);
      setPosition({ previous: current, current: next });
    }
  }

  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || (event.target as Element).closest("video, iframe")) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next = wrap(current + (event.key === "ArrowLeft" ? -1 : 1));
    select(next);
    selectors.current[next]?.focus({ preventScroll: true });
  }

  function startSwipe(event: PointerEvent<HTMLOListElement>) {
    if (!event.isPrimary || event.button !== 0 || (event.target as Element).closest("video, iframe")) return;
    suppressClick.current = false;
    press.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
  }

  function finishSwipe(event: PointerEvent<HTMLOListElement>) {
    const start = press.current;
    press.current = null;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      suppressClick.current = true;
      select(current + (dx < 0 ? 1 : -1));
    }
  }

  return (
    <section id="testimonials" className={styles.section} aria-labelledby="testimonial-heading">
      <header className={styles.header}>
        <span className={styles.eyebrow}>◎ Social Proof</span>
        <h2 id="testimonial-heading">Real results, real clients</h2>
        <p>Hear from three clients and explore two projects we built.</p>
      </header>

      <div
        className={styles.carousel}
        role="region"
        aria-roledescription="carousel"
        aria-label="Client stories"
        data-carousel-state={rotating && !hovered ? "rotating" : "paused"}
        onKeyDown={handleKeys}
        onPointerEnter={event => { if (event.pointerType === "mouse") setHovered(true); }}
        onPointerLeave={event => { if (event.pointerType === "mouse") setHovered(false); }}
        onFocusCapture={event => {
          if (!event.currentTarget.contains(event.relatedTarget) && event.target.matches(":focus-visible")) setRotating(false);
        }}
      >
        <ol
          id="client-stories"
          ref={stage}
          className={styles.stage}
          aria-label="Five client stories"
          onPointerDown={startSwipe}
          onPointerUp={finishSwipe}
          onPointerCancel={() => { press.current = null; }}
          onClickCapture={event => {
            if (suppressClick.current && event.detail > 0) {
              suppressClick.current = false;
              event.preventDefault();
              event.stopPropagation();
            } else {
              setRotating(false);
            }
          }}
        >
          {clientProofs.map((proof, index) => {
            const offset = offsetOf(index, current);
            const from = offsetOf(index, previous);
            const front = offset === 0;
            const wrapDirection = Math.abs(from - offset) > count / 2 ? (from < offset ? "forward" : "backward") : undefined;
            return (
              <li key={proof.id} className={styles.slot} data-offset={offset} data-from={from} data-wrap={wrapDirection}>
                <article className={styles.card} inert={!front} aria-labelledby={`proof-${proof.id}`}>
                  <div className={styles.media}>
                    <ProofMedia proof={proof} playing={front && playing} onPlay={() => {
                      setRotating(false);
                      setPlaying(true);
                    }} />
                    {!(front && playing) && <span className={styles.badge}>{proof.label}</span>}
                  </div>
                  <div className={styles.body}>
                    <div className={styles.identity}>
                      <span className={styles.initial} aria-hidden="true">{proof.name[0]}</span>
                      <div>
                        <h3 id={`proof-${proof.id}`}>{proof.name}</h3>
                        <p>{proof.role}</p>
                      </div>
                      {proof.media.kind === "recording" && <span className={styles.duration}>{proof.media.duration}</span>}
                    </div>
                    {proof.quote ? <blockquote className={styles.quote}>{proof.quote}</blockquote> : <p className={styles.summary}>{proof.summary}</p>}
                    <dl className={styles.context}>
                      {proof.details.map(detail => <div key={detail.label}><dt>{detail.label}</dt><dd>{detail.value}</dd></div>)}
                    </dl>
                    {proof.link && <a className={styles.projectLink} href={proof.link.href} target="_blank" rel="noreferrer">{proof.link.label} ↗</a>}
                  </div>
                </article>
                {!front && (
                  <button type="button" className={styles.selectCard} tabIndex={-1} aria-label={`Center ${proof.name}'s story`} onClick={() => select(index)} />
                )}
              </li>
            );
          })}
        </ol>

        <div className={styles.controls}>
          <button type="button" className={styles.arrow} aria-label="Previous client story" aria-controls="client-stories" onClick={() => select(current - 1)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m14 6-6 6 6 6" />
            </svg>
          </button>
          <div className={styles.dots} role="group" aria-label="Choose a client">
            {clientProofs.map((proof, index) => (
              <button key={proof.id} ref={button => { selectors.current[index] = button; }} type="button" aria-current={current === index || undefined} aria-controls="client-stories" onClick={() => select(index)}>
                <span>{proof.name}</span>
              </button>
            ))}
          </div>
          <button type="button" className={styles.arrow} aria-label="Next client story" aria-controls="client-stories" onClick={() => select(current + 1)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m10 6 6 6-6 6" />
            </svg>
          </button>
        </div>
        <span className={styles.srOnly} aria-live="polite" aria-atomic="true">{rotating ? "" : `${current + 1} of ${count}, ${clientProofs[current].name}`}</span>
      </div>
    </section>
  );
}
