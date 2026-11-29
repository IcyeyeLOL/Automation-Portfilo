// Each step patches records in the same workspaces. Reusing an id edits the
// existing message, contact, schedule, or campaign metric.
(() => {
  const record = (id, label, value) => ({ id, label, value });

  window.portfolioSystems = Object.assign(window.portfolioSystems || {}, {
    demo: {
      stations: [
        { name: "LoopNet inbox", kind: "inbox", initial: "Listening", items: [] },
        { name: "n8n workflow", kind: "automation", initial: "Waiting for inquiry", items: [
          record("property", "Property", "—"),
          record("size", "Space needed", "—"),
          record("timing", "Move by", "—"),
        ] },
        { name: "Team SMS", kind: "messages", initial: "No alerts", items: [] },
        { name: "Lead sheet", kind: "crm", initial: "No lead logged", items: [
          record("contact", "Contact", "—"),
          record("property", "Property", "—"),
          record("status", "Status", "—"),
        ] },
      ],
      choice: {
        at: 2,
        station: 0,
        label: "Reply as James",
        options: [
          { label: "Thursday, 2 p.m.", value: "thursday" },
          { label: "Friday morning", value: "friday" },
        ],
        default: "thursday",
      },
      steps: [
        {
          route: [0],
          payloads: [],
          updates: [
            { station: 0, state: "1 new inquiry", records: [
              record("inquiry", "James M.", "Is 2847 Oak still available? We need about 3,000 sq ft by the end of the month."),
            ] },
          ],
          detail: "James starts a conversation about 2847 Oak.",
        },
        {
          route: [0, 1],
          payloads: ["James’s inquiry"],
          updates: [
            { station: 1, state: "Inquiry parsed", records: [
              record("property", "Property", "2847 Oak"),
              record("size", "Space needed", "3,000 sq ft"),
              record("timing", "Move by", "End of month"),
            ] },
          ],
          detail: "The workflow extracts the property, space requirement, and move date.",
        },
        {
          route: [1, 0],
          payloads: ["Listing reply"],
          updates: [
            { station: 1, state: "Reply prepared", records: [] },
            { station: 0, state: "Reply delivered", records: [
              record("offer", "Agent · 0:47", "3,200 sq ft, move-in ready. Thursday at 2 p.m. or Friday morning for a walkthrough?"),
            ] },
          ],
          detail: "James receives the listing details and two available walkthrough times.",
        },
        {
          route: [1, 2],
          payloads: ["Agent alert"],
          updates: [
            { station: 2, state: "Alert delivered", records: [
              record("alert", "Twilio · 0:48", "James M. asked about 2847 Oak on LoopNet. First reply sent."),
            ] },
          ],
          detail: "The agent gets a text with James’s inquiry while out at a showing.",
        },
        {
          route: [1, 3],
          payloads: ["Lead record"],
          updates: [
            { station: 1, state: "Lead recorded", records: [] },
            { station: 3, state: "1 lead", records: [
              record("contact", "Contact", "James M."),
              record("property", "Property", "2847 Oak"),
              record("status", "Status", "Replied in 47 seconds"),
            ] },
          ],
          detail: "Google Sheets records James’s name, property, and response time.",
        },
        {
          route: [0, 3],
          payloads: ["Walkthrough time"],
          updates: [
            { station: 0, state: "Time confirmed", records: [
              record("confirmation", "James M. · 8:23", "Thursday 2 p.m. works great. See you then."),
            ] },
            { station: 3, state: "Walkthrough booked", records: [
              record("status", "Showing", "Thursday, 2 p.m."),
            ] },
          ],
          variants: {
            friday: { updates: [
              { station: 0, state: "Time confirmed", records: [
                record("confirmation", "James M. · 8:23", "Friday morning works for me. See you then."),
              ] },
              { station: 3, state: "Walkthrough booked", records: [
                record("status", "Showing", "Friday morning"),
              ] },
            ] },
          },
          detail: "James’s chosen walkthrough time appears on his lead record.",
        },
      ],
    },

    demo2: {
      stations: [
        { name: "Website form", kind: "inbox", initial: "Ready for inquiries", items: [] },
        { name: "Follow-up schedule", kind: "automation", initial: "No active sequence", items: [] },
        { name: "Email thread", kind: "messages", initial: "No messages sent", items: [] },
        { name: "Showing calendar", kind: "calendar", initial: "Open times", items: [
          record("appointment", "Saturday · 11 a.m.", "Available"),
          record("sunday", "Sunday · 2 p.m.", "Available"),
        ] },
      ],
      choice: {
        at: 1,
        station: 2,
        label: "Respond as Sarah",
        options: [
          { label: "Wait for follow-up", value: "wait" },
          { label: "Book Sunday at 2", value: "sunday" },
        ],
        default: "wait",
        endAt: { sunday: 2 },
      },
      steps: [
        {
          route: [0, 1],
          payloads: ["Sarah’s inquiry"],
          updates: [
            { station: 0, state: "Form submitted", records: [
              record("name", "Contact", "Sarah R."),
              record("property", "Interested in", "2BR · 412 Northview Drive"),
              record("budget", "Budget", "Around $375,000"),
            ] },
            { station: 1, state: "Sequence active", records: [
              record("timing", "Next action", "Send first reply"),
            ] },
          ],
          detail: "Sarah’s inquiry starts a follow-up schedule tied to her property search.",
        },
        {
          route: [1, 2],
          payloads: ["Showing times"],
          updates: [
            { station: 1, state: "Waiting for reply", records: [
              record("timing", "Next check", "Day 3 · 10 a.m."),
            ] },
            { station: 2, state: "First reply sent", records: [
              record("first", "Day 1 · To Sarah", "$369k, within your range. Saturday at 11 a.m. or Sunday at 2 p.m. for a showing?"),
            ] },
          ],
          detail: "The email answers Sarah’s price question and offers two showing times.",
        },
        {
          route: [2, 1, 2],
          payloads: ["Reply check", "Similar listings"],
          updates: [
            { station: 1, state: "No reply yet", records: [
              record("timing", "Next check", "Day 5 · 10 a.m."),
            ] },
            { station: 2, state: "Day 3 email opened", records: [
              record("similar", "Day 3 · To Sarah", "Still thinking about Northview? Two similar listings just came up under $380k."),
            ] },
          ],
          detail: "With no reply on the thread, the schedule sends Sarah two more options.",
          variants: {
            sunday: {
              title: "Sarah books Sunday and the follow-up stops",
              replace: true,
              route: [2, 1, 3],
              payloads: ["Sarah’s reply", "Sunday booking"],
              updates: [
                { station: 2, state: "Sarah replied", records: [
                  record("reply", "Sarah · Day 1", "Sunday at 2 p.m. works for me. See you at Northview!"),
                ] },
                { station: 1, state: "Sequence stopped", records: [
                  record("timing", "Remaining emails", "Cancelled when Sarah replied"),
                ] },
                { station: 3, state: "Showing booked", records: [
                  record("sunday", "Sunday · 2 p.m.", "Sarah R. · 412 Northview Drive"),
                ] },
              ],
              detail: "Sarah booked Sunday at 2 p.m. Her reply cancelled the remaining follow-ups.",
            },
          },
        },
        {
          route: [1, 2],
          payloads: ["Market update"],
          updates: [
            { station: 1, state: "Waiting for reply", records: [
              record("timing", "Next action", "Check for Sarah’s reply"),
            ] },
            { station: 2, state: "Market update sent", records: [
              record("market", "Day 5 · To Sarah", "Northside homes average 11 days on market. Any questions about Northview?"),
            ] },
          ],
          detail: "Sarah receives a market update in the same conversation.",
        },
        {
          route: [2, 1, 3],
          payloads: ["Sarah’s reply", "Showing time"],
          updates: [
            { station: 2, state: "Sarah replied", records: [
              record("reply", "Sarah · Day 5, 2:44 p.m.", "Yes, I’m still interested. Can we do Saturday 11 a.m.?"),
            ] },
            { station: 1, state: "Sequence stopped", records: [
              record("timing", "Next action", "None · Sarah replied"),
            ] },
            { station: 3, state: "Showing booked", records: [
              record("appointment", "Saturday · 11 a.m.", "Sarah R. · 412 Northview Drive"),
            ] },
          ],
          detail: "Sarah’s reply stops the scheduled emails and books her showing.",
        },
      ],
    },

    demo3: {
      stations: [
        { name: "Deal pipeline", kind: "crm", initial: "Awaiting closing", items: [] },
        { name: "Client follow-up", kind: "automation", initial: "No scheduled follow-up", items: [] },
        { name: "Client messages", kind: "messages", initial: "No messages sent", items: [] },
        { name: "Google Reviews", kind: "reviews", initial: "Awaiting review", items: [
          record("stars", "Sarah R.", "☆☆☆☆☆"),
        ] },
      ],
      steps: [
        {
          route: [0, 1],
          payloads: ["Closed deal"],
          updates: [
            { station: 0, state: "Deal closed", records: [
              record("client", "Buyer", "Sarah R."),
              record("deal", "412 Northview Drive", "Closed · $369,000"),
            ] },
            { station: 1, state: "Follow-up started", records: [
              record("next", "Next action", "Send a thank-you"),
            ] },
          ],
          detail: "Closing Sarah’s deal starts the post-closing follow-up.",
        },
        {
          route: [1, 2],
          payloads: ["Thank-you text"],
          updates: [
            { station: 1, state: "Thank-you sent", records: [
              record("next", "Next action", "Day 2 · Request a review"),
            ] },
            { station: 2, state: "Delivered", records: [
              record("thanks", "Closing day · SMS", "Sarah, it was a pleasure helping you find your home at 412 Northview!"),
            ] },
          ],
          detail: "Sarah receives a personal thank-you on closing day.",
        },
        {
          route: [1, 2],
          payloads: ["Review link"],
          updates: [
            { station: 1, state: "Review requested", records: [
              record("next", "Next action", "Day 30 · Check in"),
            ] },
            { station: 2, state: "Review link sent", records: [
              record("review", "Day 2 · Email to Sarah", "Quick favor — would mean a lot. Leave a Google review."),
            ] },
          ],
          detail: "A direct review link reaches Sarah two days after closing.",
        },
        {
          route: [2, 3],
          payloads: ["Sarah’s review"],
          updates: [
            { station: 3, state: "Review published", records: [
              record("stars", "Sarah R.", "★★★★★"),
              record("excerpt", "Review", "Olakunle was incredibly responsive. Got back to me within the hour."),
            ] },
          ],
          detail: "Sarah posts a five-star review through the link in her email.",
        },
        {
          route: [1, 2],
          payloads: ["Referral request"],
          updates: [
            { station: 1, state: "Referral requested", records: [
              record("next", "Last action", "Day 30 · Referral email"),
            ] },
            { station: 2, state: "Forwarded to 2 friends", records: [
              record("referral", "Day 30 · Email to Sarah", "Know anyone thinking about buying or selling in the area?"),
            ] },
          ],
          detail: "Sarah forwards the check-in to two friends.",
        },
        {
          route: [2, 0],
          payloads: ["Buyer referral"],
          updates: [
            { station: 0, state: "Referral received", records: [
              record("lead", "New buyer · Referred by Sarah", "Northside · $350k–$400k · Requested a call"),
            ] },
          ],
          detail: "A referred buyer contacts the agent. Sarah’s closed deal and published review stay in view.",
        },
      ],
    },

    demo5: {
      stations: [
        { name: "MLS listing", kind: "crm", initial: "Awaiting activation", items: [] },
        { name: "Buyer database", kind: "automation", initial: "Ready to match", items: [
          record("audience", "Buyer profiles", "312"),
          record("qualified", "Matched", "—"),
        ] },
        { name: "Email campaign", kind: "campaign", initial: "No campaign sent", items: [
          record("sent", "Delivered", "0"),
        ] },
        { name: "Showing requests", kind: "inbox", initial: "No requests yet", items: [] },
      ],
      steps: [
        {
          route: [0],
          payloads: [],
          updates: [
            { station: 0, state: "Active", records: [
              record("address", "Address", "412 Northview Drive"),
              record("listing", "Listing", "3BR · 2BA · $369,000"),
              record("area", "District", "Northside"),
            ] },
          ],
          detail: "The listing goes live at 9 a.m.",
        },
        {
          route: [0, 1],
          payloads: ["New listing"],
          updates: [
            { station: 1, state: "47 matches", records: [
              record("audience", "Buyer profiles", "312"),
              record("filter", "Filters", "Price, bedrooms, area, timeline"),
              record("qualified", "Matched", "47 buyers"),
            ] },
          ],
          detail: "The database filters 312 buyers to the 47 who match this listing.",
        },
        {
          route: [1, 2],
          payloads: ["47 buyer matches"],
          updates: [
            { station: 2, state: "47 delivered", records: [
              record("sent", "Delivered", "47"),
              record("sarah", "Sarah R.", "A 3BR just listed in Northside at $369k, right in your range."),
              record("james", "James M.", "412 Northview just hit the market. Based on your search, it’s worth a look."),
            ] },
          ],
          detail: "Each matched buyer receives an email tailored to their search.",
        },
        {
          route: [2, 3],
          payloads: ["Sarah’s reply"],
          updates: [
            { station: 3, state: "First request", records: [
              record("sarah", "Sarah R. · 9:05 a.m.", "This looks perfect! Can we do Saturday morning?"),
            ] },
          ],
          detail: "Sarah requests a showing five minutes after the listing went live.",
        },
        {
          route: [3, 2],
          payloads: ["Showing requests"],
          updates: [
            { station: 3, state: "4 showing requests", records: [] },
            { station: 2, state: "31 opened", records: [
              record("opened", "Opened", "31 of 47"),
              record("requests", "Showing requests", "4"),
            ] },
          ],
          detail: "At 9:31 a.m. the campaign shows 47 deliveries, 31 opens, and four showing requests.",
        },
      ],
    },
  });
})();
