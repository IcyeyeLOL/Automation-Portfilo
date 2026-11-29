// The clock belongs to the player. Every view, including a manual seek, is
// projected from the same keyed records and the visitor's selected input.
(() => {
  const ns = "http://www.w3.org/2000/svg";
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function svg(tag, attrs) {
    const node = document.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    return node;
  }
  const glyphs = {
    inbox: "m3 13 3-8h12l3 8v6H3z M3 13h5l2 3h4l2-3h5",
    automation: "m14 2-9 12h6l-1 8 9-13h-6z",
    messages: "M3 5h18v12H9l-5 4v-4H3z M7 9h10 M7 13h7",
    crm: "M3 4h18v16H3z M3 9h18 M8 9v11 M8 14h13",
    calendar: "M4 6h16v15H4z M8 3v5 M16 3v5 M4 11h16 M8 15h3",
    campaign: "M3 9h6l10-5v16L9 15H3z M7 15l2 5h3l-2-5",
    reviews: "m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z",
  };

  function makeStation(spec) {
    const node = el("section", "system-station");
    node.dataset.kind = spec.kind;
    node.setAttribute("aria-label", spec.name);
    const head = el("div", "system-station__head");
    const icon = el("span", "system-icon");
    const drawing = svg("svg", {
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "1.6",
      "stroke-linejoin": "round",
      "stroke-linecap": "round",
      "aria-hidden": "true",
    });
    drawing.append(svg("path", { d: glyphs[spec.kind] || glyphs.crm }));
    icon.append(drawing);
    const state = el("div", "system-station__state", spec.initial);
    const rows = el("div", "system-records");
    head.append(icon, el("h4", "", spec.name));
    node.append(head, state, rows);
    return { node, state, rows, byId: new Map() };
  }

  function paintStation(station, data, changes, sorted) {
    if (station.state.textContent !== data.state) station.state.textContent = data.state;
    const records = Array.from(data.records.values());
    if (sorted) records.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
    for (const [key, row] of station.byId) {
      if (!data.records.has(key)) {
        row.node.remove();
        station.byId.delete(key);
      }
    }
    records.forEach((record, index) => {
      let row = station.byId.get(record.id);
      if (!row) {
        row = {
          node: el("div", "system-record"),
          label: el("div", "system-record__label"),
          value: el("div", "system-record__value"),
        };
        row.node.dataset.key = record.id;
        row.node.append(row.label, row.value);
        station.byId.set(record.id, row);
      }
      if (row.label.textContent !== record.label) row.label.textContent = record.label;
      if (row.value.textContent !== record.value) row.value.textContent = record.value;
      if (station.rows.children[index] !== row.node)
        station.rows.insertBefore(row.node, station.rows.children[index] || null);
      if (record.score !== undefined) row.node.style.setProperty("--lead-score", record.score + "%");
      row.node.toggleAttribute("data-changed", changes.has(record.id));
    });
    if (changes.size) {
      const changed = station.byId.get([...changes].at(-1));
      if (changed && station.rows.scrollHeight > station.rows.clientHeight) {
        const bounds = station.rows.getBoundingClientRect(),
          target = changed.node.getBoundingClientRect();
        if (target.bottom > bounds.bottom) station.rows.scrollTop += target.bottom - bounds.bottom;
        else if (target.top < bounds.top) station.rows.scrollTop += target.top - bounds.top;
      }
    }
    station.node.toggleAttribute("data-complete", data.records.size > 0);
  }

  // Join the two tools along an open gutter. A tool may now span several
  // rows or columns, and the shortest straight line can cross another tool.
  function wirePath(from, to, boxes, board) {
    const rects = boxes.map(r => ({
      left: r.left - board.left, right: r.right - board.left,
      top: r.top - board.top, bottom: r.bottom - board.top,
      x: (r.left + r.right) / 2 - board.left, y: (r.top + r.bottom) / 2 - board.top,
    }));
    const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
    function ports(rect, other) {
      const insetX = Math.min(22, (rect.right - rect.left) / 4);
      const insetY = Math.min(20, (rect.bottom - rect.top) / 4);
      // Align ports in the overlap between neighboring tools of different sizes.
      const x = clamp((Math.max(rect.left, other.left) + Math.min(rect.right, other.right)) / 2,
        rect.left + insetX, rect.right - insetX);
      const y = clamp((Math.max(rect.top, other.top) + Math.min(rect.bottom, other.bottom)) / 2,
        rect.top + insetY, rect.bottom - insetY);
      return [
        {x: rect.left, y, dx: -1, dy: 0}, {x: rect.right, y, dx: 1, dy: 0},
        {x, y: rect.top, dx: 0, dy: -1}, {x, y: rect.bottom, dx: 0, dy: 1},
      ];
    }
    function crosses(p, q, rect) {
      if (Math.abs(p.x - q.x) < .1) {
        return p.x > rect.left + .5 && p.x < rect.right - .5 &&
          Math.max(p.y, q.y) > rect.top + .5 && Math.min(p.y, q.y) < rect.bottom - .5;
      }
      return p.y > rect.top + .5 && p.y < rect.bottom - .5 &&
        Math.max(p.x, q.x) > rect.left + .5 && Math.min(p.x, q.x) < rect.right - .5;
    }
    // Include the outer rails for long transfers across a whole row.
    const xRails = [2, board.width - 3];
    const yRails = [2, board.height - 3];
    for (const a of rects) for (const b of rects) {
      if (b.left > a.right) xRails.push((a.right + b.left) / 2);
      if (b.top > a.bottom) yRails.push((a.bottom + b.top) / 2);
    }

    let best, bestCost = Infinity;
    const source = rects[from], destination = rects[to];
    for (const a of ports(source, destination)) for (const b of ports(destination, source)) {
      const start = {x: a.x + a.dx * 2, y: a.y + a.dy * 2};
      const end = {x: b.x + b.dx * 2, y: b.y + b.dy * 2};
      const paths = [
        [{x: start.x, y: end.y}], [{x: end.x, y: start.y}],
        ...xRails.map(x => [{x, y: start.y}, {x, y: end.y}]),
        ...yRails.map(y => [{x: start.x, y}, {x: end.x, y}]),
      ];
      for (const bends of paths) {
        const points = [start, ...bends, end];
        let cost = 0;
        for (let i = 1; i < points.length; i++) {
          const p = points[i - 1], q = points[i];
          const length = Math.abs(q.x - p.x) + Math.abs(q.y - p.y);
          if (length < .1) continue;
          cost += length + 4;
          if (rects.some(r => crosses(p, q, r))) cost += 1e5;
        }
        if (cost >= bestCost) continue;
        bestCost = cost;
        const inside = (port, rect) => ({
          x: port.x - port.dx * Math.min(40, (rect.right - rect.left) * .2),
          y: port.y - port.dy * Math.min(20, (rect.bottom - rect.top) * .2),
        });
        best = [inside(a, source), ...points, inside(b, destination)];
      }
    }
    return best.map((p, i) => (i ? "L" : "M") + p.x + " " + p.y).join(" ");
  }

  window.createPortfolioSystem = (config, onChoice, demoId, playStep) => {
    const board = el("div", "system-board");
    board.dataset.stations = config.stations.length;
    if (demoId) board.dataset.demo = demoId;
    board.setAttribute("role", "group");
    board.setAttribute("aria-label", "Connected workflow tools");
    const wires = svg("svg", { class: "system-wires", "aria-hidden": "true" });
    const active = svg("path", {
      class: "system-wire-active",
      pathLength: "1",
      "stroke-dasharray": "1",
      visibility: "hidden",
    });
    const packet = svg("circle", { class: "system-packet", r: "3.7", visibility: "hidden" });
    const edges = new Map();
    function registerRoute(route) {
      route.slice(1).forEach((to, i) => {
        const from = route[i],
          key = from + "-" + to;
        if (edges.has(key)) return;
        const path = svg("path", { class: "system-wire" });
        edges.set(key, { from, to, path, length: 0 });
        wires.append(path);
      });
    }
    for (const step of config.steps) {
      registerRoute(step.route);
      for (const v of Object.values(step.variants || {})) if (v.route) registerRoute(v.route);
    }
    wires.append(active, packet);
    const stations = config.stations.map(makeStation);
    const carrier = el("span", "system-transfer");
    carrier.setAttribute("aria-hidden", "true");
    carrier.hidden = true;
    const payloadName = el("span", "");
    carrier.append(payloadName);
    board.append(wires, ...stations.map((s) => s.node), carrier);

    const choice = config.choice;
    let selected = choice?.default;
    let index = -1,
      portion = 1,
      route = [],
      state = [],
      step,
      updates = [],
      drafts = [];
    let canvasWidth = 0, canvasHeight = 0;
    let choiceBox;
    if (choice) {
      choiceBox = el("div", "system-choice");
      choiceBox.setAttribute("role", "group");
      choiceBox.setAttribute("aria-label", choice.label);
      choiceBox.append(el("span", "system-choice__label", choice.label));
      const options = el("div", "system-choice__options");
      choice.options.forEach((option) => {
        const button = el("button", "", option.label);
        button.type = "button";
        button.value = option.value;
        button.addEventListener("click", () => {
          selected = option.value;
          onChoice(index);
        });
        options.append(button);
      });
      choiceBox.append(options);
      stations[choice.station].node.append(choiceBox);
      choiceBox.hidden = true;
    }

    const renderLayout = window.portfolioDemoLayouts?.[demoId]?.({board, stations, config, playStep});
    let lastFocus;
    let layoutDirty = true;

    function resolved(i) {
      const base = config.steps[i],
        variant = base.variants?.[selected];
      const patches = variant?.replace ? variant.updates : [...base.updates, ...(variant?.updates || [])];
      return {
        route: variant?.route || base.route,
        payloads: variant?.payloads || base.payloads || [],
        detail: variant?.detail || base.detail,
        patches,
      };
    }
    function patch(update) {
      const data = state[update.station];
      if (update.state !== undefined) data.state = update.state;
      for (const rec of update.records || [])
        data.records.set(rec.id, { ...data.records.get(rec.id), ...rec });
    }
    function renderWire() {
      const legs = route.length - 1;
      const travel = ((portion - 0.12) / 0.64) * legs;
      const fromIndex = Math.floor(travel);
      const edge =
        legs > 0 &&
        travel >= 0 &&
        fromIndex < legs &&
        edges.get(route[fromIndex] + "-" + route[fromIndex + 1]);
      if (!edge || !edge.length) {
        carrier.hidden = true;
        packet.setAttribute("visibility", "hidden");
        active.setAttribute("visibility", "hidden");
        return;
      }
      const progress = travel - fromIndex;
      const point = edge.path.getPointAtLength(progress * edge.length);
      const name = step.payloads[fromIndex] || config.stations[edge.to].name;
      if (payloadName.textContent !== name) payloadName.textContent = name;
      carrier.hidden = false;
      const margin = Math.min(canvasWidth / 2, carrier.offsetWidth / 2 + 2);
      const x = Math.min(canvasWidth - margin, Math.max(margin, point.x));
      const verticalMargin = carrier.offsetHeight / 2 + 2;
      const y = Math.min(canvasHeight - verticalMargin, Math.max(verticalMargin, point.y));
      carrier.style.transform = "translate(" + x + "px," + y + "px) translate(-50%,-50%)";
      carrier.style.opacity = Math.min(1, progress * 10, (1 - progress) * 10);
      active.setAttribute("d", edge.path.getAttribute("d"));
      active.setAttribute("visibility", "visible");
      active.setAttribute("stroke-dashoffset", 1 - progress);
      packet.setAttribute("cx", point.x);
      packet.setAttribute("cy", point.y);
      packet.setAttribute("visibility", "visible");
    }
    function geometry() {
      const bounds = board.getBoundingClientRect();
      if (!bounds.width) return;
      canvasWidth = bounds.width;
      canvasHeight = bounds.height;
      const boxes = stations.map((s) => s.node.getBoundingClientRect());
      for (const edge of edges.values()) {
        edge.path.setAttribute("d", wirePath(edge.from, edge.to, boxes, bounds));
        edge.length = edge.path.getTotalLength();
      }
      renderWire();
    }
    const observer = new ResizeObserver(geometry);
    observer.observe(board);
    stations.forEach((s) => observer.observe(s.node));

    function progress(fraction) {
      portion = Math.min(1, Math.max(0, fraction));
      let focus = route[0];
      for (let pos = 1; pos < route.length; pos++) {
        if (portion >= 0.12 + (0.64 * pos) / (route.length - 1)) focus = route[pos];
      }
      for (const job of updates) {
        if (job.done || portion < job.at) continue;
        patch(job.update);
        const panel = stations[job.station];
        const rec = job.update.records[0];
        paintStation(
          panel,
          state[job.station],
          new Set(rec ? [rec.id] : []),
          config.stations[job.station].sortBy === "score",
        );
        if (
          rec &&
          rec.value.length > 35 &&
          ["inbox", "messages"].includes(config.stations[job.station].kind) &&
          portion < 0.97
        ) {
          const value = panel.byId.get(rec.id).value;
          const written = document.createTextNode("");
          const rest = el("span", "system-unwritten", rec.value);
          value.replaceChildren(written, rest);
          drafts.push({ value, written, rest, text: rec.value, at: job.at });
        }
        job.done = true;
        layoutDirty = true;
      }
      drafts = drafts.filter((draft) => {
        const ratio = Math.min(1, (portion - draft.at) / 0.18);
        const chars = Math.max(0, Math.round(ratio * draft.text.length));
        if (draft.written.length !== chars) {
          draft.written.data = draft.text.slice(0, chars);
          draft.rest.textContent = draft.text.slice(chars);
        }
        if (ratio < 1) return true;
        draft.value.textContent = draft.text;
        return false;
      });
      stations.forEach((s, i) => s.node.toggleAttribute("data-active", i === focus));
      if (choiceBox) {
        choiceBox.hidden = index < choice.at || (index === choice.at && portion < 0.8);
        if (!choiceBox.hidden)
          for (const button of choiceBox.querySelectorAll("button")) {
            const pressed = String(button.value === selected);
            if (button.getAttribute("aria-pressed") !== pressed) button.setAttribute("aria-pressed", pressed);
          }
      }
      if (renderLayout && (layoutDirty || focus !== lastFocus || renderLayout.animateProgress)) {
        renderLayout({index, portion, route, focus, selected, state});
        layoutDirty = false;
        lastFocus = focus;
      }
      renderWire();
    }

    function select(nextIndex, settled) {
      for (const draft of drafts) draft.value.textContent = draft.text;
      drafts = [];
      index = nextIndex;
      layoutDirty = true;
      state = config.stations.map((s) => ({
        state: s.initial,
        records: new Map((s.items || []).map((r) => [r.id, r])),
      }));
      for (let i = 0; i < index; i++) resolved(i).patches.forEach(patch);
      state.forEach((data, i) =>
        paintStation(stations[i], data, new Set(), config.stations[i].sortBy === "score"),
      );
      step = index >= 0 ? resolved(index) : { route: [], patches: [], detail: "" };
      route = step.route;
      const groups = new Map();
      for (const update of step.patches) {
        const list = groups.get(update.station) || [];
        list.push(update);
        groups.set(update.station, list);
      }
      updates = Array.from(groups).flatMap(([station, patches]) => {
        // On a round trip, deliver a station's write on its last visit.
        const pos = route.lastIndexOf(station);
        const at = pos < 0 ? 0.76 : pos === 0 ? 0 : 0.12 + (0.64 * pos) / (route.length - 1);
        // Merge alternate inputs before showing fields, so a visitor never sees
        // a default answer flash through the alternate path.
        const fields = new Map();
        let status;
        for (const update of patches) {
          if (update.state !== undefined) status = update.state;
          for (const rec of update.records || []) fields.set(rec.id, rec);
        }
        const records = Array.from(fields.values());
        if (!records.length) return [{ station, at, update: { station, state: status, records: [] } }];
        const interval = Math.min(0.045, 0.12 / records.length);
        return records.map((rec, i) => ({
          station,
          at: at + i * interval,
          update: { station, state: i === records.length - 1 ? status : undefined, records: [rec] },
        }));
      });
      progress(settled ? 1 : 0);
      return step.detail;
    }
    select(-1, true);
    return {
      board,
      select,
      progress,
      stepCount: () =>
        choice?.endAt?.[selected] !== undefined ? choice.endAt[selected] + 1 : config.steps.length,
      stepTitle: (i) => config.steps[i].variants?.[selected]?.title,
      resetChoice: () => {
        selected = choice?.default;
      },
      originalSample: () => !choice || selected === choice.default,
    };
  };
})();
