(() => {
  const layouts = window.portfolioDemoLayouts ||= {};
  function part(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  function setText(node, value) {
    if (node.textContent !== value) node.textContent = value;
  }
  function insert(station, node) {
    station.node.insertBefore(node, station.state);
  }

  layouts.demo = ({stations}) => {
    const contact = part("div", "reply-contact");
    const initials = part("span", "reply-avatar", "JM");
    initials.setAttribute("aria-hidden", "true");
    const name = part("strong", "", "James M.");
    const address = part("span", "", "2847 Oak");
    contact.append(initials, name, address);
    insert(stations[0], contact);
    const timer = part("div", "reply-timer");
    const value = part("strong", "", "0:00");
    const dial = part("i", "reply-dial");
    dial.setAttribute("aria-hidden", "true");
    timer.append(dial, part("span", "", "First reply time"), value);
    contact.before(timer);
    let previous = -1;
    function render({state, index, portion}) {
      const delivered = state[0].records.has("offer");
      // The sample supplies the delivery timestamp. Interpolate the preceding
      // simulated seconds across the inquiry, parsing and reply chapters.
      let elapsed = 0;
      if (delivered) elapsed = 47;
      else if (index === 1) elapsed = Math.floor(3 * portion);
      else if (index === 2) elapsed = 3 + Math.min(43, Math.floor(44 * portion / .76));
      if (previous === elapsed) return;
      previous = elapsed;
      setText(value, "0:" + String(elapsed).padStart(2, "0"));
      dial.style.setProperty("--elapsed", elapsed * 6 + "deg");
    }
    render.animateProgress = true;
    return render;
  };

  layouts.demo2 = ({stations}) => {
    const envelope = part("div", "follow-envelope");
    const sender = part("div", "follow-sender");
    sender.append(part("span", "follow-avatar", "SR"), part("strong", "", "Sarah R."), part("span", "", "sarah.r@gmail.com"));
    envelope.append(part("h5", "", "Interested in 412 Northview Drive"), sender);
    insert(stations[2], envelope);
    const sequence = part("ol", "follow-cadence");
    sequence.setAttribute("aria-label", "Scheduled emails");
    const days = [["Day 1","Reply","first"],["Day 3","Listings","similar"],["Day 5","Market update","market"]];
    const points = days.map(([day, subject]) => {
      const item = part("li", "");
      item.append(part("span", "", day), part("strong", "", subject));
      sequence.append(item);
      return item;
    });
    insert(stations[1], sequence);
    return ({state}) => {
      const thread = state[2].records;
      days.forEach(([, , key], i) => {
        const phase = thread.has(key) ? "sent" : thread.has("reply") ? "cancelled" : "scheduled";
        if (points[i].dataset.phase !== phase) {
          points[i].dataset.phase = phase;
          points[i].setAttribute("aria-label", days[i][0] + " " + days[i][1] + ", " + phase);
        }
      });
    };
  };

  layouts.demo3 = ({stations}) => {
    const profile = part("div", "review-profile");
    profile.append(part("span", "review-monogram", "SR"), part("strong", "", "Sarah R."), part("span", "", "Buyer · 412 Northview Drive"));
    insert(stations[0], profile);
    const receipt = part("div", "review-receipt");
    receipt.append(part("span", "", "Buyer referrals"));
    const count = part("strong", "", "0");
    receipt.append(count);
    stations[0].node.append(receipt);
    const paper = stations[3];
    const waiting = part("div", "review-awaiting", "Awaiting Sarah’s review");
    paper.node.append(waiting);
    return ({state}) => {
      const published = state[3].records.get("stars")?.value === "★★★★★";
      paper.node.toggleAttribute("data-published", published);
      waiting.hidden = published;
      setText(count, state[0].records.has("lead") ? "1" : "0");
    };
  };
})();
