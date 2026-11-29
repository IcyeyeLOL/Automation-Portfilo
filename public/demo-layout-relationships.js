(() => {
  const layouts = window.portfolioDemoLayouts ||= {};

  function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  layouts.demo7 = ({ stations, board, config, playStep }) => {
    const [profile, , mail, calendar] = stations;
    const contact = config.stations[0].items.find(record => record.id === "contact");
    const lastContact = config.stations[0].items.find(record => record.id === "activity");
    const days = lastContact.value.split(" ")[0];
    const initials = element("span", "revival-initials", contact.label.match(/\b[A-Z]/g).join(""));
    initials.setAttribute("aria-hidden", "true");

    const interval = element("strong", "revival-interval", days);
    const caption = element("span", "revival-caption", "days since last contact");
    const status = element("div", "revival-status");
    status.append(interval, caption);
    profile.node.append(initials, status);

    const stage = element("div", "revival-mail-stage");
    const lining = element("div", "revival-lining");
    const flap = element("div", "revival-flap");
    const envelope = element("div", "revival-envelope");
    for (const layer of [lining, flap, envelope]) layer.setAttribute("aria-hidden", "true");
    const address = element("span", "revival-addressee", "To " + contact.label);
    const postmark = element("span", "revival-postmark", "10 AM");
    envelope.append(address, postmark);
    const open = element("button", "revival-open");
    open.type = "button";
    open.setAttribute("aria-label", "Open the email to " + contact.label);
    open.append(element("span", "revival-open-label", "Open ›"));
    open.addEventListener("click", () => playStep(1));
    const letter = element("article", "revival-letter");
    const subject = element("h5", "revival-subject", "Saw something you might want to know");
    mail.rows.before(stage);
    letter.append(subject, mail.rows);
    stage.append(lining, flap, letter, envelope, open);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const check = element("span", "revival-receipt-check", "✓");
    check.setAttribute("aria-hidden", "true");
    calendar.node.append(check);

    let lastIndex;
    let lastPose;
    let lastReplied;
    function render({ index, portion, state }) {
      const messages = state[2].records;
      const sent = messages.has("outbound");
      const reply = messages.get("reply");
      const replied = Boolean(reply);
      // The paper is fully open when the existing email writer receives its record at .76.
      const opening = index === 1 && !sent;
      const pose = opening && !motion.matches ? Math.min(1, portion / .76) : Number(sent);
      if (index !== lastIndex) {
        stage.toggleAttribute("data-open-on-seek", lastIndex === 0 && index === 1 && portion === 1);
        open.hidden = index >= 1;
        lastIndex = index;
      }
      if (pose !== lastPose) {
        stage.style.setProperty("--revival-mail-pose", String(pose));
        lastPose = pose;
      }
      if (opening && mail.state.textContent !== "Opening the follow-up…") {
        mail.state.textContent = "Opening the follow-up…";
      }
      letter.toggleAttribute("inert", !sent);
      stage.toggleAttribute("data-postmarked", state[1].records.has("delivery"));
      board.toggleAttribute("data-revival-sent", sent);
      board.toggleAttribute("data-revival-booked", state[3].records.has("walkthrough"));
      if (lastReplied !== replied) {
        board.toggleAttribute("data-reengaged", replied);
        interval.textContent = replied ? "Re-engaged" : days;
        caption.textContent = replied ? reply.label : "days since last contact";
        lastReplied = replied;
      }
    }
    render.animateProgress = true;
    return render;
  };

  layouts.demo9 = ({ stations, config }) => {
    const schedule = element("ol", "seller-schedule");
    schedule.setAttribute("aria-label", "Scheduled seller outreach");
    const milestones = config.steps.flatMap(step => {
      const campaign = step.updates.find(update => update.station === 1);
      if (!campaign) return [];
      const progress = campaign.records.find(record => record.id === "progress");
      const message = step.updates.find(update => update.station === 2).records[0];
      const day = campaign.state.split(" of ")[0];
      const item = element("li", "seller-milestone");
      item.append(element("span", "seller-day", day), element("span", "seller-topic", progress.label));
      schedule.append(item);
      return [{ item, messageId: message.id, status: campaign.state }];
    });
    stations[1].node.insertBefore(schedule, stations[1].rows);
    return ({ state }) => {
      for (const milestone of milestones) {
        milestone.item.toggleAttribute("data-delivered", state[2].records.has(milestone.messageId));
        if (state[1].state === milestone.status) {
          if (!milestone.item.hasAttribute("aria-current")) milestone.item.setAttribute("aria-current", "step");
        } else milestone.item.removeAttribute("aria-current");
      }
    };
  };
})();
