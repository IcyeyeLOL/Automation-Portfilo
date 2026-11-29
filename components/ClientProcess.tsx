"use client";

import { useEffect, useRef } from "react";
import "../app/process-art-motion.css";

const stages = [
  {
    phase: "First call",
    artwork: "audit",
    title: "Audit how you work",
    description:
      "We review your tools, handoffs, and manual work to find where time is lost or revenue opportunities are missed. We record the starting point.",
  },
  {
    phase: "The plan",
    artwork: "plan",
    title: "Decide what to change",
    description:
      "We recommend changes that fit your business. Together we choose what to tackle first and how we’ll measure it.",
    decisions: [
      "Keep or connect tools",
      "Simplify or remove steps",
      "Replace software or build what’s missing",
    ],
  },
  {
    phase: "Implementation",
    artwork: "launch",
    title: "Build, test, and launch",
    description:
      "We make the agreed changes, test real scenarios with your team, and launch once you approve. Your team gets a walkthrough and documentation.",
  },
  {
    phase: "After launch",
    artwork: "review",
    title: "Review the impact",
    description:
      "We compare results with your starting point. Depending on the project, we might measure hours saved, faster turnaround, or revenue tied to the change.",
  },
] as const;

const artworkLayers = {
  audit: ["audit-rear", "audit-middle", "audit-map"],
  plan: ["plan-options", "plan-route", "plan-junction", "plan-choice"],
  launch: ["launch-rail", "launch-build", "launch-test", "launch-ready", "launch-signal"],
  review: ["review-baseline", "review-bracket", "review-arrow", "review-result"],
};

const clientNotes = [
  "We handle the technical setup.",
  "Your team approves customer-facing messages and decides when a person steps in.",
  "We can start with one workflow and expand when it makes sense.",
];

export default function ClientProcess() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !("IntersectionObserver" in window)) return;

    const steps = Array.from(section.querySelectorAll(".process-flow__stage"));
    const isVisible = (step: Element) => step.hasAttribute("data-art-visible");
    let activeIndex = -1;

    function playNextStep() {
      const followingIndex = steps.findIndex((step, index) => index > activeIndex && isVisible(step));
      const nextIndex = followingIndex === -1 ? steps.findIndex(isVisible) : followingIndex;
      if (nextIndex === activeIndex) return;

      steps[activeIndex]?.removeAttribute("data-art-active");
      activeIndex = nextIndex;
      steps[activeIndex]?.setAttribute("data-art-active", "");
      steps[activeIndex]?.setAttribute("data-entered", "");
    }

    function handleArtIteration({ target }: AnimationEvent) {
      if (!(target instanceof Element) || !target.matches(".process-art use")) return;
      if (target.closest(".process-flow__stage") === steps[activeIndex]) playNextStep();
    }

    const visibleFraction = 0.45;
    const observer = new IntersectionObserver((entries) => {
      for (const { intersectionRatio, target } of entries) {
        const stage = target.closest(".process-flow__stage");
        if (!stage) continue;
        const visible = intersectionRatio >= visibleFraction;
        stage.toggleAttribute("data-art-visible", visible);
      }
      const activeStep = steps[activeIndex];
      if (!activeStep || !isVisible(activeStep)) playNextStep();
    }, { threshold: visibleFraction });

    section.querySelectorAll(".process-flow__media").forEach((media) => observer.observe(media));
    section.addEventListener("animationiteration", handleArtIteration);
    return () => {
      observer.disconnect();
      section.removeEventListener("animationiteration", handleArtIteration);
      steps[activeIndex]?.removeAttribute("data-art-active");
      steps.forEach((step) => step.removeAttribute("data-art-visible"));
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className="client-process"
      id="process"
      aria-labelledby="process-title"
    >
      <header className="client-process__heading">
        <p className="tag client-process__tag">How it works</p>
        <h2 id="process-title">
          From the first call to <span>launch.</span>
        </h2>
        <p>
          Every business runs differently. We start by understanding yours, then
          find where a change could save time or help grow revenue.
        </p>
      </header>

      <ol id="client-process-flow" className="process-flow" role="list" aria-label="Client process">
        {stages.map((stage, index) => (
          <li className="process-flow__stage" key={stage.phase}>
            <div className="process-flow__track" aria-hidden="true">
              <span className="process-flow__marker">{String(index + 1).padStart(2, "0")}</span>
              {index < stages.length - 1 && <span className="process-flow__connector" />}
            </div>
            <div className="process-flow__content">
              <p className="process-flow__phase">{stage.phase}</p>
              <h3>{stage.title}</h3>
              <div className="process-flow__media">
                <svg
                  className="process-flow__illustration process-art"
                  width="320"
                  height="180"
                  viewBox="0 0 320 180"
                  fill="none"
                  aria-hidden="true"
                  focusable="false"
                >
                  <use href={`/process/${stage.artwork}.svg#canvas`} />
                  {artworkLayers[stage.artwork].map((layer) => (
                    <use
                      key={layer}
                      className={`process-art__${layer}`}
                      href={`/process/${stage.artwork}.svg#${layer}`}
                    />
                  ))}
                </svg>
              </div>
              <p>{stage.description}</p>
              {"decisions" in stage && (
                <ul className="process-flow__decisions" role="list" aria-label="Possible changes">
                  {stage.decisions.map((decision) => <li key={decision}>{decision}</li>)}
                </ul>
              )}
            </div>
          </li>
        ))}
      </ol>

      <ul className="client-process__notes" role="list" aria-label="Working with us">
        {clientNotes.map((note) => <li key={note}>{note}</li>)}
      </ul>
    </section>
  );
}
