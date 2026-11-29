// Add motion hooks to the existing workflow evidence without running a second clock.
(() => {
  function prepareDraft(body) {
    if (!body) return;
    const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) nodes.push(node);
    const length = nodes.reduce((total, node) => total + node.length, 0);
    if (!length) return;

    // Keep the real words and line breaks in place so composing never shifts the layout.
    let offset = 0;
    for (const node of nodes) {
      const fragment = document.createDocumentFragment();
      for (const token of node.data.match(/\s+|\S+/gu) || []) {
        if (/^\s/u.test(token)) {
          fragment.append(token);
        } else {
          const word = document.createElement("span");
          word.className = "draft-word";
          word.style.setProperty("--word-at", Math.round(1080 * offset / length) + "ms");
          word.style.setProperty("--caret-hold", Math.ceil(1080 * (token.length + 1) / length) + "ms");
          word.textContent = token;
          fragment.append(word);
        }
        offset += token.length;
      }
      node.replaceWith(fragment);
    }
  }

  function markFields(body) {
    // The parsed inquiry stores field/value pairs in its first text node.
    const first = body.firstChild;
    if (first?.nodeType !== Node.TEXT_NODE) return;
    const fields = first.textContent.split(" · ");
    if (fields.length < 2 || !fields.every((field) => field.includes(":"))) return;

    const fragment = document.createDocumentFragment();
    fields.forEach((field, index) => {
      const chip = document.createElement("span");
      chip.className = "extracted-field";
      chip.style.setProperty("--row-at", (300 + index * 115) + "ms");
      chip.textContent = field;
      fragment.append(chip, " ");
    });
    first.replaceWith(fragment);
  }

  function wrapPhrase(element, phrase, className) {
    if (!element) return;
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    for (let text = walker.nextNode(); text; text = walker.nextNode()) {
      const index = text.data.indexOf(phrase);
      if (index === -1) continue;
      const span = document.createElement("span");
      span.className = className;
      span.textContent = phrase;
      text.replaceWith(text.data.slice(0, index), span, text.data.slice(index + phrase.length));
      return;
    }
  }

  function prepareWrittenStep(card, title, source) {
    if (!card.querySelector(".draft-word")) return;
    const count = card.querySelectorAll("[data-envelope='outgoing']").length;
    card.style.setProperty("--receipt-at", count > 1 ? "1620ms" : "1360ms");
    if (/\b(sent|delivered|firing)\b/i.test(title.textContent)) {
      title.dataset.whileDrafting = count > 1 ? "Composing emails…" : count ? "Composing email…" : "Composing reply…";
    }
    if (/\b(sent|delivered)\b/i.test(source.textContent)) source.dataset.whileDrafting = "Draft";
  }

  function prepare() {
    const section = document.querySelector("html[data-demo-embed] .demo-section");
    if (!section || !section.querySelector(".timeline, .qualifier-grid")) return;

    for (const envelope of section.querySelectorAll(".email-preview, .email-box, .email-mini, .mini-email")) {
      const address = envelope.querySelector(".email-field, .ef, .em-to, .me-to");
      const incoming = address?.textContent.trim().startsWith("From:");
      envelope.dataset.envelope = incoming ? "incoming" : "outgoing";
      if (!incoming) prepareDraft(envelope.querySelector(".email-body, .eb, .em-body, .me-body"));
    }
    for (const message of section.querySelectorAll(".bubble.outbound, .t-event .sms-bubble")) {
      prepareDraft(message);
    }

    const scanSources = new Set(["n8n workflow", "Buyer database scan", "Cold lead detected"]);
    for (const card of section.querySelectorAll(".t-card")) {
      const body = card.querySelector(".t-body");
      const title = card.querySelector(".t-title");
      const source = card.querySelector(".t-source");
      const channel = source?.textContent.trim();
      if (title && source) prepareWrittenStep(card, title, source);
      if (body && scanSources.has(channel)) {
        body.dataset.scan = "";
        markFields(body);
      }
      if (body?.textContent.trim().startsWith('"')) body.dataset.inbound = "";

      // Surface the particular change on the record that actually triggered the workflow.
      if (body && channel === "Trigger fired") {
        body.dataset.sourceRecord = "";
        wrapPhrase(body, "Closed", "workflow-stamp");
      }
      if (body && channel === "MLS / Manual trigger") {
        body.dataset.sourceRecord = "";
        const fields = body.textContent.split(" · ");
        body.replaceChildren();
        fields.forEach((value, index) => {
          const field = document.createElement("span");
          field.className = "listing-field";
          field.textContent = value;
          field.style.setProperty("--row-at", (100 + 85 * index) + "ms");
          body.append(field);
          if (index < fields.length - 1) body.append(" · ");
        });
        wrapPhrase(title, "ACTIVE", "workflow-stamp");
      }
      if (channel === "Pipeline updated") {
        wrapPhrase(title, "COLD", "previous-lead-state");
        wrapPhrase(title, "→", "lead-state-arrow");
        wrapPhrase(title, "HOT", "new-lead-state");
      }
      if (channel === "7-day sequence") wrapPhrase(body, "4 more reply", "workflow-stamp");

      // The CRM and campaign results use unclassed grids. Keep their actual cells.
      const cells = card.querySelectorAll(".t-body > div[style*='display:grid'] > div");
      cells.forEach((cell, index) => {
        cell.dataset.record = "";
        cell.style.setProperty("--row-at", (100 + index * 80) + "ms");
      });
    }
    section.querySelectorAll(".sheet-row, .cma-row").forEach((row, index) => {
      row.style.setProperty("--row-at", (180 + index * 125) + "ms");
    });
    for (const ring of section.querySelectorAll(".score-ring")) {
      const score = Number(ring.textContent.trim());
      if (Number.isFinite(score)) ring.style.setProperty("--score-arc", score * 3.6 + "deg");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", prepare, { once: true });
  } else {
    prepare();
  }
})();
