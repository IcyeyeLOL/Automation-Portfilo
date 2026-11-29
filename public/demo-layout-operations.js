(() => {
  function element(tag, className, text) {
    const item = document.createElement(tag);
    item.className = className;
    if (text !== undefined) item.textContent = text;
    return item;
  }

  function value(station, key) {
    return station.records.get(key)?.value;
  }

  function write(node, text) {
    if (node.textContent !== text) node.textContent = text;
  }

  function mark(stations, names) {
    stations.forEach(({ node }, index) => node.classList.add('ops-' + names[index]));
  }

  function qualifier({ stations }) {
    mark(stations, ['inquiry', 'analysis', 'ranking', 'alert']);
    const caption = element('div', 'ops-columns');
    for (const label of ['Rank', 'Lead', 'Score']) caption.append(element('span', '', label));
    stations[2].rows.before(caption);
    const meter = element('div', 'ops-meter');
    const number = element('strong', '', '—');
    const bar = element('i', '');
    meter.append(number, element('small', '', '/ 100'), bar);
    stations[1].rows.before(meter);
    return ({ state }) => {
      const score = state[1].state.match(/(\d+)\/100/);
      write(number, score?.[1] || '—');
      meter.style.setProperty('--score', (score?.[1] || 0) + '%');
      for (const lead of state[2].records.values()) {
        stations[2].byId.get(lead.id)?.node.style.setProperty('--score', lead.score + '%');
      }
    };
  }

  function offer({ stations, config }) {
    mark(stations, ['listing', 'audience', 'campaign', 'requests']);
    const listing = element('div', 'ops-listing-title');
    const address = element('strong', '', 'Awaiting listing');
    const facts = element('span', '');
    const photo = element('img', 'ops-listing-photo');
    photo.src = '/demo5/northview.webp';
    photo.alt = 'Illustrative exterior of the Northview sample listing';
    listing.append(photo, address, facts);
    stations[0].rows.before(listing);
    const total = Number(config.stations[1].items.find(item => item.id === 'audience').value);
    const graphic = element('div', 'ops-audience-map');
    graphic.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < total; i++) graphic.append(element('i', ''));
    stations[1].rows.before(graphic);
    const results = element('div', 'ops-results');
    const metrics = ['Delivered', 'Opened', 'Requests'].map(label => {
      const tile = element('div', '');
      const amount = element('strong', '', '—');
      tile.append(amount, element('span', '', label));
      results.append(tile);
      return amount;
    });
    stations[2].rows.before(results);
    let previous = 0;
    return ({ state }) => {
      write(address, value(state[0], 'address') || 'Awaiting listing');
      write(facts, [value(state[0], 'listing'), value(state[0], 'area')].filter(Boolean).join(' · '));
      const matched = parseInt(value(state[1], 'qualified'), 10) || 0;
      if (previous !== matched) {
        for (let i = Math.min(previous, matched); i < Math.max(previous, matched); i++)
          graphic.children[i]?.toggleAttribute('data-match', i < matched);
        previous = matched;
      }
      const opened = value(state[2], 'opened');
      const requests = value(state[2], 'requests') || String(state[3].records.size);
      [value(state[2], 'sent') || '0', opened?.split(' ')[0] || '—', requests]
        .forEach((count, i) => write(metrics[i], count));
    };
  }

  function event({ stations }) {
    mark(stations, ['guestbook', 'dispatch', 'letters', 'booking']);
    const eventTitle = element('div', 'ops-event-title');
    eventTitle.append(element('span', '', 'Northview'), element('strong', '', 'Open house'));
    stations[0].node.prepend(eventTitle);
    const count = element('strong', 'ops-count', '—');
    const attendance = element('div', 'ops-attendance');
    attendance.append(count, element('span', '', 'Visitors signed in'));
    eventTitle.append(attendance);
    const headings = element('div', 'ops-register-columns');
    headings.append(element('span', '', 'Guest'), element('span', '', 'Sign-in note'));
    stations[0].rows.before(headings);
    const all = element('button', 'ops-all-emails', 'Show all emails');
    all.type = 'button';
    all.hidden = true;
    stations[2].state.after(all);
    const emails = { sarah: ['kitchen'], maria: ['listings', 'maria-reply'] };
    let selectedGuest = null;

    function filterGuest(guest) {
      const changed = selectedGuest !== guest;
      selectedGuest = guest;
      all.hidden = !guest;
      for (const [id, row] of stations[2].byId) row.node.hidden = Boolean(guest && !emails[guest].includes(id));
      if (changed && guest) stations[2].rows.scrollTop = 0;
      for (const [id, row] of stations[0].byId) {
        const button = row.node.querySelector('.ops-guest-select');
        if (button) button.setAttribute('aria-pressed', String(id === guest));
      }
    }
    all.addEventListener('click', () => filterGuest(null));
    const appointment = element('div', 'ops-appointment');
    const day = element('strong', '', '—');
    const time = element('small', '', '');
    appointment.append(day, time);
    stations[3].rows.before(appointment);
    return ({ state }) => {
      const currentState = state[2].records;
      for (const [id, ids] of Object.entries(emails)) {
        const row = stations[0].byId.get(id);
        if (!row) continue;
        let button = row.node.querySelector('.ops-guest-select');
        if (!currentState.has(ids[0])) {
          button?.remove();
          row.label.hidden = false;
          continue;
        }
        if (!button) {
          button = element('button', 'ops-guest-select', row.label.textContent);
          button.type = 'button';
          button.setAttribute('aria-label', 'View email for ' + row.label.textContent);
          button.addEventListener('click', () => filterGuest(selectedGuest === id ? null : id));
          row.label.hidden = true;
          row.label.after(button);
        }
      }
      filterGuest(selectedGuest && currentState.has(emails[selectedGuest][0]) ? selectedGuest : null);
      write(count, state[0].state.match(/^\d+/)?.[0] || '—');
      const showing = state[3].records.get('showing');
      const [weekday, hour] = showing?.label.split(' · ') || ['—', ''];
      write(day, weekday);
      write(time, hour || '');
    };
  }

  window.portfolioDemoLayouts = Object.assign(window.portfolioDemoLayouts || {}, {
    demo4: qualifier, demo5: offer, demo8: event,
  });
})();
