(() => {
  function record(id, label, value) {
    return { id, label, value };
  }

  function update(station, state, ...records) {
    return { station, state, records };
  }

  const inquiries = [
    {
      id: 'maria', name: 'Maria T.', score: 94,
      message: 'Need to sell my current home and buy in Northside ASAP. Relocating for work in 6 weeks.',
      signals: 'Buying and selling · relocating in 6 weeks', action: 'Replied in 38s',
    },
    {
      id: 'sarah', name: 'Sarah R.', score: 91,
      message: 'Looking for a 2BR at 412 Northview. Budget $375k. Need to move by April.',
      signals: '$375k budget · 2BR · April move', action: 'Showing request sent in 47s',
    },
    {
      id: 'james', name: 'James M.', score: 87,
      message: 'Is 2847 Oak still available? Need 3,000 sq ft by the end of the month.',
      signals: 'Specific property · 3,000 sq ft · month-end deadline', action: 'Replied in 52s · call scheduled',
    },
    {
      id: 'david', name: 'David K.', score: 61,
      message: 'Saw your listing. Interested maybe. Not sure on budget yet.',
      signals: 'Interest expressed · budget and timing unknown', action: 'Enrolled in 7-day follow-up',
    },
    {
      id: 'williams', name: 'P. Williams', score: 18,
      message: 'Just browsing, no rush.',
      signals: 'Early research · no deadline', action: 'Added to monthly newsletter',
    },
    {
      id: 'visitor', name: 'Anonymous', score: 4,
      message: 'hi',
      signals: 'No property, budget, or timing supplied', action: 'Sent property list',
    },
  ];

  function qualify(lead, index) {
    const priority = lead.score >= 85 ? 'Hot' : lead.score >= 50 ? 'Warm' : 'Cold';
    const remaining = inquiries.length - index - 1;
    return {
      route: [0, 1, 2], payloads: ['Inquiry', 'Scored lead'],
      updates: [
        update(0, remaining ? `${remaining} waiting` : 'Inbox cleared',
          record('message', lead.name, lead.message)),
        update(1, `${priority} · ${lead.score}/100`,
          record('criteria', 'Signals detected', lead.signals),
          record('action', 'Follow-up', lead.action)),
        update(2, `${index + 1} of ${inquiries.length} scored`,
          { ...record(lead.id, lead.name, `${lead.score} · ${priority}`), score: lead.score }),
      ],
    };
  }

  function notifyAgent(leads) {
    const hot = leads.filter(lead => lead.score >= 85).sort((a, b) => b.score - a.score);
    return {
      route: [2, 3], payloads: ['Priority alert'],
      updates: [
        update(2, `${leads.length} scored · ${hot.length} hot`),
        update(3, 'SMS delivered',
          record('sms', `${hot.length} hot leads scored 85+`, hot.map(lead => `${lead.name} (${lead.score})`).join(' · ')),
          record('delivery', 'Follow-up', 'Each hot lead received an automatic reply.')),
      ],
    };
  }

  // The visitor can supply the same buying signals as the original commercial lead.
  const commercialVisitor = {
    ...inquiries[2], id: 'visitor', name: 'Anonymous',
    message: 'I need a 3,000 sq ft space by month end. Could I tour 2847 Oak?',
    action: 'Priority reply sent · tour requested',
  };
  const qualifierSteps = inquiries.map(qualify);
  const lastInquiry = inquiries.length - 1;
  qualifierSteps[lastInquiry].variants = {
    urgent: {
      ...qualify(commercialVisitor, lastInquiry),
      detail: 'A property, space requirement, and firm deadline put this inquiry in the hot queue at 87.',
    },
  };
  const alert = notifyAgent(inquiries);
  alert.variants = {
    urgent: {
      ...notifyAgent([...inquiries.slice(0, lastInquiry), commercialVisitor]),
      detail: 'The agent receives four names, including the visitor who requested a tour.',
    },
  };

  const qualifier = {
    choice: {
      at: 4, station: 0, label: 'Sixth inquiry', default: 'hello',
      options: [
        { label: 'Just saying hi', value: 'hello' },
        { label: 'Needs a space this month', value: 'urgent' },
      ],
    },
    stations: [
      { name: 'Inquiry inbox', kind: 'inbox', initial: '6 waiting', items: [] },
      { name: 'Lead scoring', kind: 'automation', initial: 'Ready', items: [] },
      { name: 'Priority queue', kind: 'crm', initial: '0 of 6 scored', items: [], sortBy: 'score' },
      { name: 'Agent phone', kind: 'messages', initial: 'Awaiting hot leads', items: [] },
    ],
    steps: [...qualifierSteps, alert],
  };

  const revival = {
    stations: [
      { name: 'Contact record', kind: 'crm', initial: 'Cold lead',
        items: [record('contact', 'James M.', '3,000 sq ft commercial'), record('activity', 'Last contact', '91 days ago')] },
      { name: 'Revival campaign', kind: 'campaign', initial: 'Watching contacts', items: [] },
      { name: 'Email thread', kind: 'messages', initial: 'No new messages', items: [] },
      { name: 'Agent calendar', kind: 'calendar', initial: 'No walkthrough', items: [] },
    ],
    steps: [
      { route: [0, 1], payloads: ['Inactive contact'], updates: [
        update(0, 'Flagged for follow-up'),
        update(1, 'James enrolled',
          record('search', 'Inventory match', '2847 Oak · 1190 Commerce Blvd'),
          record('delivery', 'Personal email', 'Queued for 10 AM')),
      ] },
      { route: [1, 2], payloads: ['Listing matches'], updates: [
        update(1, 'Email sent', record('delivery', 'Personal email', 'Day 91 · 10 AM')),
        update(2, 'Opened at 10:47 AM',
          record('outbound', 'To James · 10 AM', 'Two spaces just opened at 2847 Oak and 1190 Commerce Blvd. Both are around 3,000 sq ft and move-in ready.')),
      ] },
      { route: [2, 1], payloads: ['James’s reply'], updates: [
        update(2, 'Reply received', record('reply', 'James · 11:12 AM', 'The Commerce Blvd one sounds interesting. Can we set up a walkthrough this week?')),
        update(1, 'Lead re-engaged', record('delivery', 'Personal email', 'Opened and replied')),
      ] },
      { route: [2, 0, 3], payloads: ['Walkthrough request', 'Walkthrough booking'], updates: [
        update(0, 'Hot lead', record('activity', 'Last contact', 'Today · requested walkthrough')),
        update(3, 'Walkthrough booked', record('walkthrough', 'James M.', '1190 Commerce Blvd'), record('booking', 'Booking recorded', 'Day 91 · 11:14 AM')),
      ] },
    ],
  };

  const openHouse = {
    stations: [
      { name: 'iPad sign-in', kind: 'inbox', initial: 'Open house in progress', items: [] },
      { name: 'Visitor follow-up', kind: 'campaign', initial: 'Awaiting sign-ins', items: [] },
      { name: 'Visitor emails', kind: 'messages', initial: 'No messages sent', items: [] },
      { name: 'Showing calendar', kind: 'calendar', initial: 'No showing booked', items: [] },
    ],
    steps: [
      { route: [0, 1], payloads: ['Visitor list'], updates: [
        update(0, '24 visitors signed in',
          record('sarah', 'Sarah R.', 'Loved the kitchen'), record('david', 'David K.', 'Asked about schools'),
          record('maria', 'Maria T.', 'Relocating soon'), record('other', '21 other visitors', 'Signed in on iPad')),
        update(1, '24 contacts imported', record('event', 'Northview open house', 'Closed at 1 PM')),
      ] },
      { route: [0, 1, 2], payloads: ['Visitor notes', 'Personal emails'], updates: [
        update(1, '24 personalized emails', record('batch', 'First follow-up', 'Started at 1:03 PM')),
        update(2, 'Follow-ups sent',
          record('kitchen', 'To Sarah · 1:12 PM', 'The kitchen you loved was renovated in 2024. Would you like the spec sheet?'),
          record('listings', 'To Maria · 1:18 PM', 'I pulled three listings that fit your relocation timeline. Want me to send them?')),
      ] },
      { route: [2, 3], payloads: ['Showing request'], updates: [
        update(2, 'Maria replied', record('maria-reply', 'Maria · 1:44 PM', 'We need to close by end of next month. Can we schedule a private showing this week?')),
        update(3, 'Private showing booked', record('showing', 'Monday · 10 AM', 'Maria T. · Northview')),
      ] },
      { route: [1, 2], payloads: ['Similar listings'], updates: [
        update(1, 'Day 3 follow-up', record('unanswered', '16 unanswered contacts', 'Sarah and 15 others')),
        update(2, '4 more replies', record('second-email', 'Day 3 · 16 recipients', 'Still thinking about it? Here are two similar listings.'), record('replies', 'Following week', '4 more visitors replied')),
      ] },
    ],
  };

  const seller = {
    stations: [
      { name: 'Seller record', kind: 'crm', initial: 'Valuation requested', items: [record('property', 'Marcus P.', '318 Elmwood Ave')] },
      { name: 'Seller campaign', kind: 'campaign', initial: 'Ready to enroll', items: [] },
      { name: 'Email thread', kind: 'messages', initial: 'No email sent', items: [] },
      { name: 'Listing calendar', kind: 'calendar', initial: 'No appointment', items: [] },
    ],
    steps: [
      { route: [0, 1, 2], payloads: ['Valuation request', 'Home estimate'], updates: [
        update(0, 'Valuation prepared', record('estimate', 'Estimated value', '$412,000–$428,000'), record('comp', 'Comparable sale', '$419,000 · two blocks away')),
        update(1, 'Day 0 of 14', record('progress', 'Valuation email', 'Sent on request')),
        update(2, 'Opened at 9:47 AM', record('valuation', 'To Marcus · Day 0', '318 Elmwood is worth $412k–$428k. Nearby homes average 11 days on the market.')),
      ] },
      { route: [1, 2, 0], payloads: ['Market report', 'Report opened'], updates: [
        update(1, 'Day 3 of 14', record('progress', 'Market report', 'Sent at 10 AM')),
        update(2, 'Report opened', record('report', 'To Marcus · Day 3', 'Four homes in your ZIP code sold above asking last week.')),
        update(0, 'Engaged seller', record('activity', 'Latest activity', 'Clicked market report')),
      ] },
      { route: [1, 2, 0], payloads: ['Seller story', 'Marcus’s reply'], updates: [
        update(1, 'Day 7 of 14', record('progress', 'Birchwood case study', 'Sent at 10 AM')),
        update(2, 'Marcus replied', record('sale', 'To Marcus · Day 7', 'Birchwood listed at $389k and sold for $411k after six offers in four days.'), record('reply-seven', 'From Marcus', 'That’s interesting.')),
        update(0, 'In conversation', record('activity', 'Latest activity', 'Replied to case study')),
      ] },
      { route: [1, 2], payloads: ['Appointment invitation'], updates: [
        update(1, 'Day 14 of 14', record('progress', 'Walkthrough invitation', 'Sent at 10 AM')),
        update(2, 'Thursday requested', record('invitation', 'To Marcus · Day 14', 'Could we do a 20-minute walkthrough on Thursday or Friday?'), record('reply-fourteen', 'From Marcus', 'Thursday works. What time?')),
      ] },
      { route: [2, 3, 0], payloads: ['Preferred day', 'Booking receipt'], updates: [
        update(3, 'Appointment confirmed', record('appointment', 'Thursday · 11 AM', '20-minute listing walkthrough'), record('location', 'Marcus P.', '318 Elmwood Ave')),
        update(0, 'Appointment booked', record('activity', 'Latest activity', 'Walkthrough confirmed · Day 14, 2:30 PM')),
      ] },
    ],
  };

  window.portfolioSystems = Object.assign(window.portfolioSystems || {}, {
    demo4: qualifier,
    demo7: revival,
    demo8: openHouse,
    demo9: seller,
  });
})();
