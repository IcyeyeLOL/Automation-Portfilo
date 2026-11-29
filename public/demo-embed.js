// Standalone pages use their original schedules. The popup plays those same records
// automatically, with controls for inspecting one step at a time.
(() => {
  const params = new URLSearchParams(location.search);
  if (params.get("embed") !== "1") return;

  const root = document.documentElement;
  root.dataset.demoEmbed = "";
  function loadStyle(href) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    document.head.append(link);
  }
  loadStyle("/demo-embed.css");

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const section = document.querySelector(".demo-section");
    const play = document.getElementById("playBtn");
    if (!section || !play) return;
    const autoplay = params.get("play") === "1";
    const appointment = section.querySelector("#demo-screen");
    if (appointment) {
      appointment.before(play);
      play.textContent = "Run demo";
      if (autoplay) {
        appointment.hidden = false;
        play.setAttribute("aria-expanded", "true");
      }
      return;
    }

    const timeline = section.querySelector(".timeline, .qualifier-grid");
    if (!timeline || typeof workflowSteps === "undefined") return;
    loadStyle("/demo-artifact-motion.css");
    loadStyle("/demo-system.css");
    loadStyle("/demo-system-player.css");
    const demoId = location.pathname.split("/")[1];
    const layouts = {
      demo: "conversations", demo2: "conversations", demo3: "conversations",
      demo4: "operations", demo5: "operations", demo8: "operations",
      demo7: "relationships", demo9: "relationships",
    };
    const layoutPath = "/demo-layout-" + layouts[demoId];
    loadStyle(layoutPath + ".css");

    const scene = document.createElement("div");
    scene.className = "demo-events";
    timeline.before(scene);
    scene.append(timeline);
    const notification = section.querySelector(".sms-alert");
    if (notification) scene.append(notification);

    const chapters = document.createElement("ol");
    chapters.className = "demo-chapters";
    chapters.setAttribute("aria-label", "Workflow steps");
    scene.before(chapters);
    const steps = workflowSteps.map((record, index) => {
      const artifact = document.getElementById(record.id);
      const title = artifact.querySelector(".t-title, .scored-name, .sms-alert-top").textContent.trim();
      const chapter = document.createElement("button");
      chapter.type = "button";
      chapter.setAttribute("aria-label", "Step " + (index + 1) + " of " + workflowSteps.length + ": " + title);
      const number = document.createElement("span");
      number.className = "chapter-number";
      number.textContent = String(index + 1);
      const label = document.createElement("span");
      label.className = "chapter-title";
      label.textContent = title;
      chapter.append(number, label);
      chapter.addEventListener("click", () => select(index, "review"));
      const item = document.createElement("li");
      item.append(chapter);
      chapters.append(item);
      return {
        ...record, artifact, chapter, title,
        incoming: record.raw ? document.getElementById(record.raw) : null,
        count: artifact.querySelector("[data-count-to]"),
      };
    });

    const controls = document.createElement("div");
    controls.className = "step-controls";
    controls.setAttribute("role", "group");
    controls.setAttribute("aria-label", "Review workflow steps");
    const previous = document.createElement("button");
    const next = document.createElement("button");
    const counter = document.createElement("span");
    previous.type = next.type = "button";
    previous.textContent = "Previous";
    next.textContent = "Next";
    controls.append(previous, counter, next);
    section.querySelector(".play-wrap").append(controls);
    const runStatus = document.createElement("span");
    runStatus.className = "demo-run-status";
    runStatus.textContent = "Running demo";
    runStatus.hidden = true;
    play.after(runStatus);
    const ticker = section.querySelector("#ticker");
    const fill = section.querySelector(".progress-fill");
    section.style.setProperty("--step-count", steps.length);

    let system;
    let details;
    let current = -1;
    let mode = "idle";
    let elapsed = 0;
    let lastFrame = 0;
    let frame = 0;
    let sendingUntil = 0;
    const readingTime = 3300;
    const scanTime = 1150;
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

    function setCount(step, ratio) {
      if (!step.count) return;
      const value = String(Math.round(Number(step.count.dataset.countTo) * ratio));
      if (step.count.textContent !== value) step.count.textContent = value;
    }

    function stepCount() { return system ? system.stepCount() : steps.length; }

    function updateControls() {
      const count = stepCount();
      section.style.setProperty("--step-count", count);
      root.dataset.playback = mode;
      const playing = mode === "playing";
      const moveFocus = playing && document.activeElement === play;
      root.toggleAttribute("data-paused", playing && document.hidden);
      play.hidden = playing;
      runStatus.hidden = !playing;
      if (!playing) {
        if (mode === "complete" || current === count - 1) play.textContent = "Replay";
        else play.textContent = mode === "review" ? "Continue" : "Run demo";
      }
      previous.disabled = current <= 0;
      next.disabled = current >= stepCount() - 1;
      counter.textContent = current < 0 ? "Ready" : (current + 1) + " / " + count;
      steps.forEach(({chapter, title}, index) => {
        chapter.parentElement.hidden = index >= count;
        chapter.setAttribute("aria-label", "Step " + (index + 1) + " of " + count + ": " + (system?.stepTitle(index) || title));
        chapter.toggleAttribute("data-past", index < current);
        if (index === current) chapter.setAttribute("aria-current", "step");
        else chapter.removeAttribute("aria-current");
      });
      if (moveFocus) {
        const target = system ? steps[current].chapter : (next.disabled ? previous : next);
        target.focus({ preventScroll: true });
      }
    }

    function reveal(step) {
      if (step.incoming) {
        step.incoming.removeAttribute("data-incoming");
        step.incoming.classList.remove("processing");
      }
      step.artifact.classList.add("visible");
      step.artifact.setAttribute("data-current", "");
      ticker.textContent = step.msg;
      if (step.incoming) {
        ticker.textContent = step.artifact.querySelector(".scored-action").textContent.trim();
      }
    }

    function select(index, nextMode) {
      cancelAnimationFrame(frame);
      const old = steps[current];
      if (old) {
        old.artifact.removeAttribute("data-current");
        old.artifact.classList.remove("visible");
        old.incoming?.removeAttribute("data-incoming");
        old.incoming?.classList.remove("processing");
      }
      current = index;
      mode = nextMode;
      elapsed = 0;
      sendingUntil = 0;
      const step = steps[current];
      updateControls();
      if (system) {
        reveal(step);
        setCount(step, 1);
        ticker.textContent = system.select(index, mode !== "playing" || reducedMotion.matches) || step.msg;
        details.hidden = !system.originalSample();
        fill.style.width = (mode === "playing" && !reducedMotion.matches ? index : index + 1) / stepCount() * 100 + "%";
        if (mode === "playing" && !document.hidden) startClock();
        return;
      }
      if (step.incoming && mode === "playing") {
        step.incoming.setAttribute("data-incoming", "");
        step.incoming.classList.add("processing");
        ticker.textContent = "Reading the inquiry from " + step.artifact.querySelector(".scored-name").textContent.trim();
      } else {
        reveal(step);
      }
      const drafts = step.artifact.querySelectorAll("[data-envelope='outgoing'], .bubble.outbound, .sms-bubble");
      if (mode === "playing" && !reducedMotion.matches && drafts.length) {
        sendingUntil = drafts.length > 1 ? 1800 : 1550;
        ticker.textContent = drafts.length > 1 ? "Preparing personalized messages…" : "Composing the message…";
      }
      setCount(step, mode === "playing" && !reducedMotion.matches ? 0 : 1);
      fill.style.width = (mode === "playing" && !reducedMotion.matches ? index : index + 1) / stepCount() * 100 + "%";
      if (mode === "playing" && !document.hidden) startClock();
    }

    function tick(now) {
      elapsed += now - lastFrame;
      lastFrame = now;
      const step = steps[current];
      if (!system && step.incoming?.hasAttribute("data-incoming") && elapsed >= scanTime) reveal(step);
      if (sendingUntil && elapsed >= sendingUntil) {
        ticker.textContent = step.msg;
        sendingUntil = 0;
      }
      if (!system && !reducedMotion.matches) setCount(step, Math.min(1, Math.max(0, (elapsed - 900) / 1100)));
      const portion = Math.min(elapsed / readingTime, 1);
      if (system && !reducedMotion.matches) system.progress(portion);
      if (!reducedMotion.matches) {
        fill.style.width = ((current + portion) / stepCount() * 100).toFixed(2) + "%";
      }
      if (portion < 1) {
        frame = requestAnimationFrame(tick);
      } else if (current < stepCount() - 1) {
        select(current + 1, "playing");
      } else {
        mode = "complete";
        updateControls();
      }
    }

    function startClock() {
      lastFrame = performance.now();
      frame = requestAnimationFrame(tick);
    }

    function stopClock() {
      cancelAnimationFrame(frame);
      elapsed += performance.now() - lastFrame;
    }

    // The native onclick starts the faster standalone simulation. Only the
    // popup's clock should drive this document while it is embedded.
    play.removeAttribute("onclick");
    play.addEventListener("click", () => {
      if (mode === "playing") return;
      const replay = current === stepCount() - 1 || mode === "complete";
      if (replay) system?.resetChoice();
      select(mode === "review" && !replay ? current + 1 : 0, "playing");
    });
    previous.addEventListener("click", () => select(current - 1, "review"));
    next.addEventListener("click", () => select(current + 1, "review"));
    document.addEventListener("visibilitychange", () => {
      if (mode !== "playing") return;
      if (document.hidden) stopClock();
      else startClock();
      updateControls();
    });
    reducedMotion.addEventListener("change", () => {
      if (system && reducedMotion.matches && current >= 0) {
        system.progress(1);
        fill.style.width = (current + 1) / stepCount() * 100 + "%";
      }
    });
    window.addEventListener("pagehide", () => cancelAnimationFrame(frame));
    updateControls();

    // The detailed original artifacts remain available below the connected tools.
    const scenarios = ["demo", "demo2", "demo3", "demo5"].includes(demoId) ? "outreach" : "operations";
    try {
      await Promise.all([
        loadScript("/demo-system.js"),
        loadScript("/demo-system-" + scenarios + ".js"),
        loadScript(layoutPath + ".js").catch(() => {}),
      ]);
      const config = window.portfolioSystems[demoId];
      if (!config || config.steps.length !== steps.length) throw new Error("Missing demo steps");
      system = window.createPortfolioSystem(config, (index) => {
        // Re-run the receiving step when changing a choice after delivery.
        const branch = config.steps.findIndex(step => step.variants);
        const resume = branch >= 0 && index >= branch ? branch : Math.max(index, config.choice.at + 1);
        select(Math.min(stepCount() - 1, resume), "playing");
      }, demoId, (index) => {
        select(index, "playing");
        steps[index].chapter.focus({ preventScroll: true });
      });
      section.classList.add("system-workspace");
      controls.before(chapters);
      previous.setAttribute("aria-label", "Previous step");
      next.setAttribute("aria-label", "Next step");
      previous.title = "Previous step";
      next.title = "Next step";
      previous.textContent = "←";
      next.textContent = "→";
      details = document.createElement("details");
      details.className = "system-original";
      const summary = document.createElement("summary");
      summary.textContent = "Inspect step details";
      scene.before(system.board, details);
      details.append(summary, scene);
      system.board.after(ticker);
      if (autoplay && mode === "idle") select(0, "playing");
      else if (current >= 0) select(current, mode);
      return;
    } catch (error) {
      console.error("Could not open the connected workspace.", error);
    }

    // Prepare the original evidence before starting its first animation.
    const motion = document.createElement("script");
    motion.src = "/demo-artifact-motion.js";
    if (autoplay) {
      const start = () => { if (mode === "idle") select(0, "playing"); };
      motion.onload = motion.onerror = start;
    }
    document.head.append(motion);
  }, { once: true });
})();
