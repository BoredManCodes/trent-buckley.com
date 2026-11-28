/* trent-buckley.com - terminal portfolio */
(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const output = $("#output");
  const input = $("#cmd");
  const form = $("#prompt-form");
  const caret = $(".caret");
  const promptPrefix = $("#prompt-prefix");
  const terminal = $("#terminal");

  const PROMPT_TEXT = "guest@trent-buckley:~$ ";
  promptPrefix.textContent = PROMPT_TEXT;

  const state = {
    history: [],
    historyIndex: -1,
    typing: null,           // active typing controller
    skipRequested: false,
    booted: false,
    theme: localStorage.getItem("tb.theme") || "green",
    elizaSession: null,     // active ElizaBot instance
    top: null,              // active `top` view ({ stop })
  };

  applyTheme(state.theme);

  const LOG_ENDPOINT = "https://trent-term-log.bordertechsolutions.workers.dev/";
  let visitorId = localStorage.getItem("tb.visitorId");
  if (!visitorId) {
    visitorId = (crypto.randomUUID && crypto.randomUUID()) ||
      (Date.now().toString(36) + Math.random().toString(36).slice(2));
    localStorage.setItem("tb.visitorId", visitorId);
  }
  function logToWorker(type, cmd) {
    try {
      fetch(LOG_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, cmd, visitorId, referrer: document.referrer || "" }),
        keepalive: true,
      }).catch(() => {});
    } catch {}
  }

  // ---------- ASCII banner ----------
  const BANNER_FULL = String.raw`
████████╗██████╗ ███████╗███╗   ██╗████████╗
╚══██╔══╝██╔══██╗██╔════╝████╗  ██║╚══██╔══╝
   ██║   ██████╔╝█████╗  ██╔██╗ ██║   ██║
   ██║   ██╔══██╗██╔══╝  ██║╚██╗██║   ██║
   ██║   ██║  ██║███████╗██║ ╚████║   ██║
   ╚═╝   ╚═╝  ╚═╝╚══════╝╚═╝  ╚═══╝   ╚═╝
██████╗ ██╗   ██╗ ██████╗██╗  ██╗██╗     ███████╗██╗   ██╗
██╔══██╗██║   ██║██╔════╝██║ ██╔╝██║     ██╔════╝╚██╗ ██╔╝
██████╔╝██║   ██║██║     █████╔╝ ██║     █████╗   ╚████╔╝
██╔══██╗██║   ██║██║     ██╔═██╗ ██║     ██╔══╝    ╚██╔╝
██████╔╝╚██████╔╝╚██████╗██║  ██╗███████╗███████╗   ██║
╚═════╝  ╚═════╝  ╚═════╝╚═╝  ╚═╝╚══════╝╚══════╝   ╚═╝
`;

  const BANNER_COMPACT = "[ trent-buckley ]";

  // ---------- Content ----------
  const ABOUT = {
    trent: [
      "Hi! My name is Trent, and I'm someone who's always been driven by curiosity and creativity. I have a wide range of hobbies, from programming and gaming to reading, experimenting, and constantly learning new things.",
      "I'm entirely self-taught and confident in my ability to work across several programming languages, including Python, HTML, CSS, JavaScript, Java, C, C++, and VB. Over the years, I've built up a toolkit that lets me explore everything from web development and automation to software design and creative coding projects.",
      "Try `about skills`, `about service`, `about philosophy`, or `about roots` for more.",
    ],
    skills: [
      "{section}Programming languages",
      "  Python  ·  JavaScript  ·  TypeScript  ·  HTML  ·  CSS  ·  Java  ·  C  ·  C++  ·  VB",
      "",
      "{section}Frontends",
      "  React (TypeScript) + Vite + Tailwind, vanilla JS/CSS, accessible UI patterns.",
      "",
      "{section}Backends",
      "  Python (FastAPI) services, Java (custom Minecraft plugins), Node, REST API design.",
      "",
      "{section}Data & integrations",
      "  MySQL, SQLite, Discord API, payment gateways, webhooks, automation pipelines.",
      "",
      "{section}Tooling & ops",
      "  Electron desktop apps, Vite, Caddy, Git, CI workflows, hardware/repair work.",
      "",
      "{section}Interests",
      "  Web · Automation · Creative coding · Hardware · Games · Emergency-services tech",
    ],
    roots: [
      "{section}Roots",
      "I grew up in the south-eastern suburbs of Melbourne before moving to country New South Wales, and now I call country Victoria home.",
      "Growing up in different parts of Australia has given me a deep appreciation for how diverse and interconnected people and communities can be. It has also shaped how I approach my work: practical, adaptable, and always focused on learning from my environment and the people around me.",
    ],
    service: [
      "{section}Service",
      "For the past ten years, I've dedicated a significant part of my life to working in emergency services, both in volunteer and paid roles.",
      "During that time, I've served with Fire and Rescue NSW, the NSW Rural Fire Service, NSW Ambulance, and now my latest venture, the Country Fire Authority in Victoria.",
      "These experiences have taught me the value of teamwork, resilience, leadership, and staying calm under pressure. They've also given me a strong sense of purpose and community, qualities I bring into every aspect of my professional and personal life.",
    ],
    philosophy: [
      "{section}Philosophy",
      "I was raised in the care of the state, and that experience taught me a powerful lesson early on: if you want something out of life, you have to build it yourself. That philosophy has stuck with me and continues to guide everything I do.",
      "I take pride in being driven, resourceful, and determined to keep improving. Whether I'm developing a new program, debugging a tricky problem, or experimenting with an idea that's a little outside the box, I approach it all with enthusiasm and persistence.",
      "As a ward of the state, money was scarce, but from as young as 9 I was deeply invested in technology. I would ride my bicycle around the suburbs during hard-waste collections, pick up discarded computers from nature strips, bring them home to diagnose and repair, reformat drives and re-install Windows, and then resell the working machines through my local op shop. It taught me resourcefulness, customer empathy, and the value of making old hardware useful again.",
    ],
    beyond: [
      "{section}Beyond the screen",
      "I've only recently started sharing some of my past work, so when you visit my portfolio, it might seem a bit bare at first glance, but that's only the beginning. I have a backlog of projects, concepts, and experiments that I plan to refine and publish over time.",
      "My goal is to create not just for the sake of it, but to build things that make a difference, solve problems, and hopefully inspire others to learn and explore as well.",
      "When I'm not coding, you'll usually find me gaming, reading, tinkering with hardware, or diving into something completely new just to see how it works. I believe that staying curious is one of the best ways to keep growing, both personally and professionally.",
    ],
    quickfacts: [
      "{section}Quick facts",
      "  location     Country Victoria, Australia (AEST/AEDT)",
      "  experience   20+ years working with IT",
      "               10+ years in emergency services",
      "  business     owner/operator - Border Tech Solutions (bordertechsolutions.com.au)",
      "  comfortable  Python · JavaScript · TypeScript · HTML · CSS · Java · C/C++ · VB",
      "  interests    Web · Automation · Creative Coding · Hardware · Games",
    ],
  };

  const PORTFOLIO_INDEX = [
    // ---- Border Tech Solutions: the business, and client case studies ----
    { id: "bordertech", group: "client", title: "Border Tech Solutions", blurb: "My IT & web services business in Albury-Wodonga. Live at bordertechsolutions.com.au." },
    { id: "printerwizards", group: "client", title: "Printer Wizards - field service app", blurb: "Offline-first job app for field techs. Flutter, syncs to their existing CRM." },
    { id: "hustlehub", group: "client", title: "The Hustle Hub - booking & payments", blurb: "Custom booking site on top of the client's existing Square account. Pakenham, VIC." },
    { id: "pizzeria54", group: "client", title: "Pizzeria54 - ordering app", blurb: "iOS/Android ordering app with a topping customiser and live delivery tracking." },
    { id: "tocumwal", group: "client", title: "Tocumwal caravan park - access control", blurb: "ANPR boom-gate system built for a fraction of a vendor quote. NSW." },
    { id: "posrescue", group: "client", title: "Albury restaurant - POS rescue", blurb: "Dead POS and eftpos mid dinner-service, fixed remotely in ~20 minutes." },
    { id: "dales", group: "client", title: "Dale's Electrical - POS rebuild", blurb: "Migrated 26 years of Windows 2000 POS data off a dying hard drive. Henty, NSW." },
    { id: "redknights", group: "client", title: "Red Knights MC Charter 14", blurb: "Sponsored site + admin portal for a volunteer firefighter motorcycle club." },
    { id: "jakesrural", group: "client", title: "Jake's Rural Contracting", blurb: "Website, SEO, Google Business Profile and Ads to help a trade business hire." },
    { id: "wodongashow", group: "client", title: "Wodonga Show", blurb: "Sponsored build: ticketing, QR gate scanning, volunteer induction. React Router + Cloudflare." },
    { id: "payments", group: "client", title: "Payments Platform", blurb: "Web checkout, automated reminders, Electron POS, accounting sync, secure API." },

    // ---- Products BTS builds and sells/gives away ----
    { id: "scanwright", group: "product", title: "ScanWright", blurb: "Windows service that OCRs, classifies and files scanned paperwork automatically." },
    { id: "printerdetector", group: "product", title: "Printer Detector", blurb: "Portable Windows tool: lists every printer on a PC with status, toner and IP." },
    { id: "sharppwtool", group: "product", title: "Sharp Password Reset Tool", blurb: "Recovers locked-out admin access on Sharp MFPs via their own config export." },

    // ---- Personal projects and open-source work ----
    { id: "ferrule", group: "personal", title: "Ferrule (ITFlow mobile)", blurb: "Cross-platform Flutter client for the ITFlow MSP backend. Live in Play Store closed testing." },
    { id: "possums", group: "personal", title: "Possums", blurb: "Self-hosted baby tracker for two parents. Cloudflare Workers + KV, $0/mo." },
    { id: "incidents", group: "personal", title: "Border Incidents", blurb: "Live map of CFA/FRV/RFS pager traffic across 132 Albury-Wodonga border towns." },
    { id: "tether", group: "personal", title: "Tether", blurb: "Self-hosted parental control for a kid's phone: location, app rules, DNS log." },
    { id: "tonypos", group: "personal", title: "Tony POS", blurb: "Single-till restaurant POS: Android tablet app, web admin, Workers + D1 API." },
    { id: "hollow", group: "personal", title: "Hollow", blurb: "Personal health journal. Express + vanilla JS web app with a Flutter Android client." },
    { id: "homelab", group: "personal", title: "Homelab orchestration", blurb: "Dashboard and self-healer for a Sonarr/Radarr/*arr media stack." },
    { id: "refract", group: "personal", title: "Refract SMP bot", blurb: "Discord bot: staff applications, quarterly elections, tickets, moderation." },
    { id: "tvadmute", group: "personal", title: "tv-admute", blurb: "Mutes a Google TV during 7plus ad breaks by reading the on-screen countdown." },
    { id: "prism", group: "personal", title: "Prism SMP Platform", blurb: "Retired Minecraft network. Custom Java plugins, FastAPI backend, React frontend." },
  ];

  const PORTFOLIO_GROUPS = [
    { key: "client", label: "Border Tech Solutions - client work" },
    { key: "product", label: "Products" },
    { key: "personal", label: "Personal projects & open source" },
  ];

  const PORTFOLIO = {
    bordertech: [
      "{section}Border Tech Solutions",
      "Live:    https://bordertechsolutions.com.au",
      "Status:  https://bordertechsolutions.com.au/status",
      "Email:   support@bordertechsolutions.com.au",
      "Based:   West Wodonga - serving NSW & VIC, both sides of the Murray.",
      "Hours:   Mon-Fri, 8am-5:30pm (24/7 emergency for managed-IT clients).",
      "",
      "I own and operate Border Tech Solutions - a solo IT and web services business looking after small businesses across the Albury-Wodonga border region. One inbox, one person, every time. Tagline: \"We take the hassle out of your IT.\"",
      "",
      "{section}Websites for small business",
      "Three fixed packages with copywriting, hosting, and ongoing care included:",
      "  - The Shopfront    from $995   single sharp page, contact form, Google Business setup, first year hosting.",
      "  - The Local        from $2,800 4-6 pages, copywriting help, booking forms, SEO foundations, hosting & care.",
      "  - The Workhorse    from $5,400 The Local + ecommerce / bookings / members, payments wired up, team training.",
      "Every site: real Australian copy, sub-second load on a country mobile signal, Australian-hosted, looked after by me.",
      "",
      "{section}IT services",
      "  - Managed IT       monitoring, patching, backups, security. Suits 5+ machines that can't afford downtime.",
      "  - Break-fix        on-site or remote, no contract required. The \"it was working yesterday\" calls.",
      "  - Hosting/domains  Australian-hosted, properly backed up, no creative renewal pricing.",
      "  - Business email   Microsoft 365 or Google Workspace on a domain that's actually yours.",
      "",
      "{section}Notable build",
      "Automated ANPR boom-gate access control for a caravan park in Tocumwal, NSW - full write-up at `portfolio tocumwal`.",
      "",
      "{section}Stack used across BTS work",
      "  - Frontend       hand-written HTML/CSS/JS, vanilla and React/TypeScript when scale calls for it.",
      "  - Backend        Python (FastAPI), Node, custom services per job.",
      "  - Infra          Cloudflare Workers, Australian hosting, status page, monitoring.",
      "  - Hardware       PC/laptop repair, networking, POS, peripherals, occasional bespoke kit (cameras, gates, sensors).",
      "",
      "{section}How I work",
      "  Big Ears.  Listen first. Most of the time you already know what's wrong.",
      "  No Bull.   No acronym soup, no upsell, no invoicing for the chat about your kid's footy.",
      "",
      "{muted}25+ websites and projects shipped. 20+ years in IT. One person you'll ever speak to.",
    ],
    ferrule: [
      "{section}Ferrule - ITFlow mobile client",
      "App:     Ferrule (au.com.bordertechsolutions.ferrule)",
      "Repo:    github.com/BoredManCodes/ferrule (Flutter app)",
      "Fork:    github.com/BoredManCodes/itflow (PHP backend additions)",
      "Status:  Play Store closed testing - alpha",
      "Stack:   Flutter, Dart, Riverpod, GoRouter, Dio, html parser, PHP 8 / MySQL",
      "",
      "Ferrule is a cross-platform mobile client for ITFlow, the open-source MSP/PSA system I use to run my own IT business. The web app is a working tool but it's not a phone-friendly tool, so I built one. The app talks to a user-hosted ITFlow instance over its REST API where one exists and politely scrapes the agent web UI everywhere else - all paths, both REST and scraped, are pinned behind a single Dio client with cookie + CSRF handling.",
      "",
      "{section}Why \"Ferrule\"?",
      "A ferrule is the metal sleeve crimped onto the end of a cable, pencil, or umbrella to keep the strands bound and stop them fraying. The app is a thin metal cap over an ITFlow backend - it binds the loose ends (REST endpoints, agent CSRF flows, PDF exports, guest links) into one client surface without changing what's inside.",
      "",
      "{section}Architecture",
      "  - Flutter app for Android, iOS, and Windows from a single Dart codebase.",
      "  - Riverpod 3 for state and async caching; GoRouter for type-safe deep links.",
      "  - Dio + html parser to talk to two surfaces of the same backend:",
      "      REST   /api/v1/*  for module reads (clients, contacts, assets, tickets, invoices, quotes, expenses, credentials, products, vendors, ...).",
      "      Agent  /agent/*   for things the REST API doesn't cover - scraped with proper CSRF token handling and session retry on lapse.",
      "  - Local secure storage for API keys and agent credentials, optional biometric unlock at launch.",
      "  - Sentry for opt-in crash reporting; all network egress goes to the user's own ITFlow instance.",
      "",
      "{section}Features shipped",
      "  - Read all the things: clients, contacts, assets, credentials, tickets, invoices, quotes, expenses, products, vendors, locations, networks, certificates, software, documents, domains.",
      "  - Detail screens cross-link related records - tap a client on an invoice, a contact on an asset, a credential on a ticket, and so on. Linked IDs render as names, not numbers.",
      "  - Invoice screen with Bill-To, line items, amounts, notes, guest-view shareable link, and an in-app Make Payment form that scrapes the agent payment modal for CSRF, balance, accounts, and methods.",
      "  - Quote screen mirroring invoices: line items, guest link, and PDF download. Required a new /api/v1/quote_items/read.php endpoint on the PHP fork.",
      "  - PDF exports for both invoices and quotes, fetched through the same authenticated session and shared via the OS share sheet.",
      "  - Expense creation with receipt upload from camera or files (jpg, png, gif, webp, pdf) - multipart POST to add_expense.",
      "  - In-app privacy policy rendered from PRIVACY.md so the page works offline and survives a GitHub outage.",
      "",
      "{section}Backend contributions (PHP fork)",
      "I maintain a small fork of ITFlow for API additions the app needs:",
      "  - /api/v1/quote_items/read.php - line items for a quote, JOINed to quotes for client scope.",
      "  - /api/v1/ticket_replies/* - read and create endpoints for ticket conversations.",
      "  - All upstreamable; pinned to the same fork so the app can pull the changes cleanly.",
      "",
      "{section}Release pipeline",
      "Closed-testing releases ship through a self-contained PowerShell + Node pipeline:",
      "  - release-internal.ps1 - builds the AAB, uploads to Play Console via the Android Publisher API, manages version codes, attaches release notes.",
      "  - promote-closed-testing.mjs - Playwright-driven Chromium that clicks Edit Release -> Next -> Save on the review page, then Send for Review on Publishing overview (the part Google's API doesn't expose for the closed-testing track).",
      "  - One command from `git push` to \"in front of Google reviewers\". Took an afternoon to write, saves twenty minutes per release.",
      "",
      "{section}Numbers",
      "  - ~25k lines of Dart across the Flutter app.",
      "  - 10 modules with full read/list/detail coverage.",
      "  - Three release tracks wired up: internal, alpha (closed testing), production-ready.",
      "  - Zero dependencies on third-party backend services - your ITFlow, your data, your phone.",
    ],
    prism: [
      "{section}Prism SMP Platform",
      "{muted}Retired - the network and site are no longer online. Kept here as a write-up of the work.",
      "",
      "Prism SMP was a Minecraft community I built end-to-end: the server-side plugins that ran the gameplay, the FastAPI backend that aggregated data, and the React site that fronted it all. Most of the interesting code lived in the custom Java plugins running inside the Minecraft server itself.",
      "",
      "{section}Custom API plugin (Java)",
      "A bespoke server-side plugin that exposed a controlled HTTP interface from inside the Minecraft JVM. It let the FastAPI backend pull live gameplay data (online players, world state, moderation events, economy figures) without scraping logs or touching the world files directly.",
      "  - Embedded HTTP listener with auth-scoped endpoints.",
      "  - Event hooks for joins/leaves, deaths, chat, and moderation actions.",
      "  - Async-safe so server tick performance stayed clean.",
      "",
      "{section}Custom NPC system (Java)",
      "A from-scratch NPC framework for quest givers, shopkeepers, and ambient characters - no off-the-shelf NPC plugin. Each NPC was data-defined: appearance, dialogue trees, interaction handlers, and per-player state were all configurable without recompiling.",
      "  - Packet-level entity spawning so NPCs were lightweight and didn't count as real mobs.",
      "  - Click and proximity triggers wired into a dialogue/quest engine.",
      "  - Per-player visibility and state tracking (who's seen what, who's completed which step).",
      "",
      "{section}Voting & rewards integration",
      "Tied the community's vote sites into in-game rewards and leaderboards. Built around the VotingPlugin schema in MySQL, with a custom layer on top for streaks, monthly resets, and the Rankings page on the website.",
      "  - MySQL-backed vote history and leaderboards.",
      "  - Reward delivery on next login with offline-safe queueing.",
      "  - Public Rankings page on the site fed by the same data.",
      "",
      "{section}Other server-side plugins",
      "  - Moderation/audit plugin - structured logs of bans, mutes, and staff actions, surfaced through the API.",
      "  - Economy hooks - tied shop and quest payouts into a shared balance source.",
      "  - Scheduled tasks - daily resets, vote streak checks, world maintenance jobs.",
      "  - Account linking - mapped Discord IDs to Minecraft usernames via a /link flow + SQLite store.",
      "",
      "{section}Prism API backend (Python / FastAPI)",
      "A Python FastAPI service sat between the Minecraft server and the website. It normalised data from several sources, did light caching, and served JSON to the React frontend and the Discord bot.",
      "  - Pulled from the custom API plugin (live server data) and MySQL (VotingPlugin).",
      "  - discord.py integration for guild stats, message metrics, and moderation data.",
      "  - SQLite for account linking and lightweight persistence.",
      "  - External HTTP checks for server status and uptime.",
      "",
      "{section}Frontend - TypeScript + React (Vite)",
      "A React app in TypeScript with Tailwind, client-side routing, dark/light theme, and pages like Rankings, FAQ, and Map fetching live data from the API. Built with Vite, TanStack Query for caching, and a small custom component library.",
      "",
      "{section}Custom Space Invaders (404 easter egg)",
      "The 404 page was a lightweight Space Invaders clone in TypeScript on a canvas - keyboard + touch controls, AABB collision, SFX, music loop that stops on unmount. No game engine, just requestAnimationFrame.",
    ],
    payments: [
      "{section}Payments Platform - David Walsh Gas",
      "",
      "{section}Online payment processing",
      "Secure web-based checkout supporting card payments and immediate reconciliation.",
      "  - PCI-aware design with tokenized payments through a gateway provider.",
      "  - Webhook-driven status updates for success, failure, and refunds.",
      "  - Signed requests and idempotent operations to prevent double-charging.",
      "",
      "{section}Automated \"debt collecting\" reminders",
      "A scheduler monitors overdue accounts and automatically sends reminders via SMS and email.",
      "  - Configurable templates for different overdue times and outstanding amounts.",
      "  - SMS delivery respects upstream gateway API rate limits and handles throttling gracefully.",
      "  - Delivery providers abstracted for SMS and SMTP; failures auto-retry with exponential backoff.",
      "  - All contact attempts are audit-logged and linked to the account record.",
      "",
      "{section}Virtual EFTPOS terminal (Electron)",
      "A desktop app built with Electron provides a cashier-friendly EFTPOS interface for office staff.",
      "  - Electron front end for over-the-phone payment workflows without dedicated hardware.",
      "  - Secure IPC bridging to a local service that talks to the payment gateway.",
      "  - Printable receipts and automatic email copies to customers.",
      "  - Payment processing and reconciliation with existing accounting software.",
      "  - Click any transaction row for full details, refunds, or receipt re-prints.",
      "",
      "{section}Backend integration with accounting software",
      "Payment events synchronize with the accounting system to keep invoices and balances accurate.",
      "  - Two-way sync for invoices, payments, and customer records.",
      "  - Background workers process webhooks and update ledgers in near real time.",
      "  - Graceful handling of partial payments, reversals, and chargebacks.",
      "",
      "{section}Secure payments API",
      "An internal API mediates all payment operations and account updates.",
      "  - JWT-based auth, scoped API keys, and request signing for internal services.",
      "  - Role-based access controls and audit trails for administrative actions.",
      "  - Rate limiting and input validation to protect endpoints.",
    ],

    printerwizards: [
      "{section}Printer Wizards - field service app",
      "Client:  The Printer Wizards (printer sales, service & management)",
      "Built:   custom Android/iOS app (one Flutter codebase), Node.js backend, office dashboard, customer portal",
      "",
      "Their techs work out of vans and back rooms with no signal, on top of an office-built CRM. The billing timer needed a live CRM call to start, so on a bad connection it started late or not at all, and hours were wrong.",
      "",
      "{section}What changed",
      "  - Everything the tech needs (jobs, schedule, stock, job details) is cached on the phone, so no signal shows the last known copy instead of a blank screen.",
      "  - Every offline action - comments, timers, stock, serials, sign-off emails - goes into a write queue that syncs in order once signal returns. Thirteen action types covered.",
      "  - Failed syncs back off to a 15-minute ceiling; after 8 failures the action is flagged in an Offline Outbox with retry count and last error, instead of failing silently.",
      "  - The timer now starts on the tap, on the phone, and the start time syncs through the same queue - no more waiting on a live call that could take 14 seconds.",
      "",
      "{muted}CRM stays the system of record throughout - this sits in front of it, not instead of it.",
    ],

    hustlehub: [
      "{section}The Hustle Hub - booking & payments",
      "Client:  The Hustle Hub, basketball training facility (Pakenham, VIC)",
      "Live:    thehustlehub.com.au",
      "Built:   custom site on Cloudflare, wired into their existing Square account",
      "",
      "They were running bookings and payments through Square already, but their template site's booking form only emailed a request - it couldn't check whether a court was actually free, so a slot could be double-booked.",
      "",
      "{section}What changed",
      "  - A real calendar built from their actual opening hours (different every day of the week), checked live against Square availability.",
      "  - Bookable services create the appointment directly in Square; everything else goes to staff as a request, so nothing silently overbooks.",
      "  - Card payments for gym sessions and the shop, with prices re-checked server-side against the Square catalogue before charging.",
      "  - Square stays the system of record for services, bookings, customers and payments - the site just gives it a front door that matches the real timetable.",
    ],

    pizzeria54: [
      "{section}Pizzeria54 - ordering app",
      "Client:  Pizzeria54 (food ordering)",
      "Built:   one Flutter codebase for iOS, Android & browser, Square POS integration",
      "",
      "A full ordering app: menu with search and filters, a topping customiser that updates price live, cart with promo codes, checkout, and order tracking through four stages with a live delivery map.",
      "",
      "{section}What changed",
      "  - Orders land directly in the POS the moment a customer taps Place order - size, crust, toppings and all - and show up in the kitchen and existing reports with no re-typing.",
      "  - Built to re-skin: menu, prices, photos, colours, logo, POS connection and promo codes are all configurable per business, not hardcoded.",
      "  - \"Nearly any POS on request\" - Square here, but the integration layer isn't tied to one vendor.",
    ],

    tocumwal: [
      "{section}Tocumwal caravan park - access control",
      "Client:  caravan park, Tocumwal, NSW (2025)",
      "Built:   custom ANPR access control + management software, plus an ongoing managed-IT retainer",
      "",
      "Guests were driving in unpaid, or paying for two nights and staying five. A national vendor quoted a six-figure system: locked proprietary hardware, an annual licence, support from a queue in Sydney. The owner asked if someone could just build one instead.",
      "",
      "{section}What was built",
      "  - Off-the-shelf mid-tier ANPR cameras at entry/exit, wired into the existing boom-gate relays.",
      "  - Plate reads check live against the bookings table and open or hold the gate; false positives get flagged for staff, and the system never traps anyone behind a closed gate.",
      "  - Custom web app for bookings, plate associations, payment state, overstay flags and manual override - Python, PostgreSQL, Redis for the real-time event queue.",
      "  - A phone-first dashboard with push alerts: a known overstay approaching the gate, an unrecognised plate, a payment lapsing while the guest is on site.",
      "  - Half a day of on-site training plus a one-page cheat sheet on the office wall.",
      "",
      "{muted}Capital cost a fraction of the vendor quote, no annual licence - the park owns the software and data and pays a small monthly retainer instead.",
    ],

    posrescue: [
      "{section}Albury restaurant - POS rescue",
      "Client:  a central Albury restaurant (referred by an existing managed-IT client)",
      "What happened: Friday 7:08pm, full dining room. All four POS tills show \"no connection\", eftpos fails every transaction, the kitchen printer gets nothing, staff are taking orders on paper. The POS vendor's after-hours queue: 47 minutes.",
      "",
      "First contact was an email: \"Mate, our POS is dead, restaurant's full, can you help?\"",
      "",
      "{section}The fix, remote, about 20 minutes",
      "  - A photo of the modem showed the WAN light slow-blinking - internet was fine, but the router's LAN side had locked up and DHCP leases had expired mid-service.",
      "  - Cleared the exhausted DHCP pool and restarted just that service - not the whole router, which would've killed eftpos for 90 seconds during service.",
      "  - Walked the manager through ipconfig /release and /renew on each till over the phone. eftpos came back first, then the kitchen printer, then the tills.",
      "  - A $1 test transaction confirmed the full round trip before hanging up.",
      "",
      "{muted}No card payments lost, no customers turned away. The owner moved to a managed-IT retainer the following week.",
    ],

    dales: [
      "{section}Dale's Electrical - POS rebuild",
      "Client:  Dale's Electrical, Henty, NSW (electrical retail)",
      "Built:   from-scratch POS, migrating 26 years of history off a dying machine",
      "",
      "Their POS had run on a Windows 2000 PC since day one, and the hard drive was failing. The software was MYOB RetailManager, storing data in a Jet 3.x Access database too old for any current MYOB version to import, and too old itself to run on anything modern. No upgrade path existed.",
      "",
      "{section}What was built",
      "  - Dumped every table (dockets, stock, customers, payments, laybys) out of the Jet 3.x database under 32-bit PowerShell, since the 64-bit Access ODBC driver couldn't open it at all.",
      "  - Loaded the extracted data into a fresh, indexed SQLite database, validating relationships and record counts on the way in.",
      "  - Built a local web POS in Python/Flask on the shop PC: barcode scan, keyword search, customer accounts and lay-by, cash/card tender, receipt and tax-invoice printing, with Linkly handling the EFTPOS pinpad directly.",
      "  - Docket numbering continues from the last RetailManager docket; GST is now shown inclusive while both figures are recorded on each line.",
      "",
      "{muted}209,011 dockets in, 209,011 dockets out. 13,987 stock items and 3,020 customers carried across, 26 years of history intact.",
    ],

    redknights: [
      "{section}Red Knights MC Charter 14",
      "Client:  Red Knights Australia Charter 14, a chapter of firefighters who ride (Rushworth, VIC)",
      "Live:    redknightsmc.com.au",
      "Built:   hand-written site with its own events system, join pipeline and admin portal - sponsored, $0 to the club",
      "",
      "A volunteer club with no website budget, and generic motorcycle-club templates that didn't fit twenty patched firefighters riding Battenburg-liveried bikes.",
      "",
      "{section}What changed",
      "  - Visual identity pulled straight from the trucks they crew: Battenburg checkerboard, reflective-tape sheen, the club crest.",
      "  - A password-gated admin screen lets the committee add and promote events, and toggle sections (events, gallery, merch, open applications) without a developer.",
      "  - Join-form submissions are stored first, then emailed, so a mail failure never loses an applicant; a honeypot field keeps bots out.",
      "  - BTS sponsors the build and hosting at no cost to the club, in exchange for a spot in the site's sponsor rotation.",
    ],

    jakesrural: [
      "{section}Jake's Rural Contracting",
      "Client:  Jake's Rural Contracting, Alice Springs, NT (concreting, fencing, yard building)",
      "Live:    jakesrc.com.au",
      "Built:   website, local SEO, Google Business Profile, Google Ads",
      "",
      "Jake had more work booked than he could crew, but almost nobody applied - the business only existed as a Facebook page, which read as unverified to anyone considering a labouring job.",
      "",
      "{section}What changed",
      "  - A real website covering the services, a hiring section aimed at labourers, and a quote form.",
      "  - SEO targeted at local rural contracting and fencing/concreting searches, plus a verified Google Business Profile.",
      "  - An active Google Ads campaign pointed specifically at the hiring push.",
    ],

    wodongashow: [
      "{section}Wodonga Show",
      "Client:  Wodonga Show (sponsored build)",
      "Live:    wodonga-show.bordertechsolutions.workers.dev",
      "Stack:   React Router 8 on Cloudflare Workers, D1 + Drizzle, Better Auth, R2, a Flutter gate-scanner app",
      "",
      "Three systems going in one at a time: a base site with accounts, an online ticketing shop, and a volunteer induction portal.",
      "",
      "{section}What's built",
      "  - Ticketing: a three-step shop, tickets as rows in D1, QR codes carrying an HMAC-signed ticket ID, emailed out with the QR inline. Admin view shows totals, entries per gate, duplicates and resends.",
      "  - Gate scanning: a Flutter Android app that keeps the whole ticket list on the phone, decides entry locally with no signal needed, and syncs deltas back by sequence number when it has one.",
      "  - Induction: uploaded certificates (type + expiry) land in R2, admins accept or reject them, and a daily cron emails expiry reminders automatically.",
      "  - A 2027 photography competition with EXIF-based hints, Turnstile spam gating, and an admin review queue with map-plotted shot locations.",
    ],

    scanwright: [
      "{section}ScanWright",
      "Product: in-house document-automation software, built and supported by BTS",
      "Live:    scanwright.com.au - free 14-day trial on every install",
      "",
      "Runs as a Windows service watching a scanner hot folder, network share, FTP/SFTP drop, or an IMAP/OAuth2 mailbox. Paperwork (referral letters, job sheets, service reports) stops being typed in by hand.",
      "",
      "{section}Pipeline",
      "  - Auto-deskew, rotate, enhance and blank-page removal, then OCR or barcode/QR reads.",
      "  - Keyword classification extracts one field with a plain pattern - a serial number, patient ID, rego, invoice number - no coding required to set up.",
      "  - That value is looked up against the business's own database or API to find the matching record.",
      "  - On a match: rename/move the file, log it, call a webhook, or email the right person with the document attached. No match: flagged for a person, nothing is silently dropped.",
      "  - A visual flow designer lets a flow be built by dragging and wiring nodes, tested against a real sample file, with every run logged.",
      "",
      "{muted}Usual fits: GP clinics, mechanical workshops, service technicians.",
    ],

    printerdetector: [
      "{section}Printer Detector",
      "Product: free Windows tool for field techs, built by BTS",
      "",
      "One exe, nothing installed. Lists every printer configured on a machine - name, driver, status, connection type, IP/port, warning flags and toner level - read from WMI (Win32_Printer, Win32_TCPIPPrinterPort) with toner pulled over SNMP against the Printer MIB.",
      "",
      "{section}What it does beyond listing",
      "  - Per-printer actions: open the web GUI, print a test page, pause/resume/cancel jobs, ping, port-9100 test, Wake-on-LAN, launch a VNC viewer, restart the spooler, clear a stuck queue.",
      "  - Scan Network finds devices answering on 9100/631/515 that aren't added yet, capped at a /22 so a VPN adapter can't hang the scan.",
      "  - Configure as network scanning host turns the PC into a scan destination: sets up sharing, a dedicated local account with a policy-checked password, and prints the host/share/username to key into the scanner.",
      "  - Bundles let a whole set of print queues be copied from one PC to another.",
    ],

    sharppwtool: [
      "{section}Sharp Password Reset Tool",
      "Product: BTS tool for recovering locked-out admin access on Sharp MFPs",
      "",
      "Sharp's SIM 56-2 utility can import a settings file back onto the same unit with no check that the file actually came from it. This tool takes a unit's own SIM 56-2 export, patches just the Administrator password fields to a known value, and leaves every other byte untouched - so re-importing it on the same machine hands admin access back.",
      "",
      "{section}Why it's two profiles",
      "  - Older MX-series firmware: password encoding isn't device-bound, so it resets straight to a plain known value.",
      "  - Newer CR5/BP-series firmware enforces a password policy on import, so the reset value is chosen to already meet it.",
      "  - A full write-up of the underlying mechanism was prepared for Sharp, so the issue gets fixed rather than just worked around.",
      "",
      "{muted}For recovering access to hardware you administer - not for anyone else's machine.",
    ],

    possums: [
      "{section}Possums",
      "Kind:    personal side project, self-hosted, open source",
      "Source:  github.com/BoredManCodes/possums",
      "Stack:   Cloudflare Workers + KV, vanilla JS/CSS, no framework, no build step",
      "",
      "A baby tracker for two parents - feeds, nappies, sleep, pumping, meds, growth, baths, tummy time, milestones - built because every tracker I looked at wanted a subscription, paywalled the export, or asked for contacts and location permissions it had no business needing.",
      "",
      "{section}Notes",
      "  - Two named logins per household; every entry is tagged with who logged it.",
      "  - The sleep timer runs server-side, so it survives a closed tab and the other parent sees it live.",
      "  - Passwords hashed with salted PBKDF2 (SHA-256, 100k iterations). Each record is one small JSON blob in KV.",
      "",
      "{muted}$0/mo at family scale - the only real cost is a domain I already had.",
    ],

    incidents: [
      "{section}Border Incidents",
      "Kind:    self-hosted live app, hobby project",
      "Live:    incidents.bordertechsolutions.com.au",
      "",
      "Reads CFA/FRV and NSW RFS pager traffic plus VicEmergency and state traffic feeds, parses the dispatch text, and plots it on a live map covering 132 towns either side of the Albury-Wodonga border, polling every 45 seconds.",
      "",
      "{section}Notes",
      "  - Raw pager messages are published against each pin, since brigade-code and status inference is pattern matching and sometimes wrong - the raw text is the actual record.",
      "  - Medical response pages are dropped before anything is written to disk; patient age, gender and condition never reach the site, even though the underlying Pushover feed still gets them unfiltered.",
      "  - Not affiliated with any emergency service and not a substitute for one - the site says so, and so do I: call 000 in an emergency.",
    ],

    tether: [
      "{section}Tether",
      "Kind:    self-hosted parental control, personal project",
      "Stack:   Node/Fastify + SQLite server, Kotlin Android app, .NET 8 Windows service",
      "",
      "Built for a phone and laptop I'm legally responsible for monitoring, with a dashboard instead of a vendor's cloud holding the data.",
      "",
      "{section}What it covers",
      "  - Location, battery, SMS, call log, notifications and per-app screen time, synced to a self-hosted server.",
      "  - App rules (daily limits, block, block + uninstall that survives a reinstall), a bedtime schedule, remote lock to phone/SMS only.",
      "  - A DNS-only local VPN logging which domains the phone looks up - domain and app, never page content.",
      "  - Keyword, geofence, offline and tamper alerts by email; Device Owner mode unlocks suspend, uninstall, browser policy and the always-on VPN.",
    ],

    tonypos: [
      "{section}Tony POS",
      "Kind:    single-till restaurant POS, personal/client build",
      "Stack:   Android tablet app (Capacitor + React), web admin, Hono API on Cloudflare Workers + D1",
      "",
      "A till app where business name, owner account and PIN are set on first run - no per-business fork needed to stand up a new venue.",
      "  - `apps/pos` the tablet till app, `apps/admin` the web admin panel, `api` the Workers + D1 backend, `packages/shared` types/schemas/ESC-POS receipt builder shared across both.",
    ],

    hollow: [
      "{section}Hollow",
      "Kind:    personal health journal",
      "Stack:   Express + vanilla JS web app, Flutter Android client",
      "",
      "A private day-to-day health log, built as a web app first with a native Android client for logging on the go.",
    ],

    homelab: [
      "{section}Homelab orchestration",
      "Kind:    personal infrastructure project",
      "Stack:   Node.js dashboard, self-healing pipeline, scheduled-task bridges",
      "",
      "Orchestration layer over a Sonarr/Radarr/Readarr/Lidarr/Prowlarr/Bazarr/Cleanuparr media stack - dashboard, self-healer, and cross-service bridges, with every API key read live from disk rather than hardcoded.",
      "  - One self-healing pass root-caused a \"missing episode\" complaint to the Trakt bridge silently un-monitoring watched-but-missing episodes, instead of just re-triggering a search each time.",
      "  - Documented as a disaster-recovery runbook: the repo is deliberately orchestration-only, so a dead machine can be rebuilt from the notes rather than from memory.",
    ],

    refract: [
      "{section}Refract SMP bot",
      "Kind:    Discord bot for a Minecraft server community",
      "Stack:   Python, discord.py",
      "",
      "Runs staff applications, quarterly Head Admin elections (with scheduled runoffs on a tie), a ticket system, moderation logging and member suggestions for the Refract SMP community.",
      "  - Elections auto-schedule the next cycle after one closes with a winner.",
      "  - Posts a themed welcome/goodbye GIF with the member's avatar on join and leave.",
    ],

    tvadmute: [
      "{section}tv-admute",
      "Kind:    personal utility",
      "Stack:   Android accessibility service, PowerShell build scripts (no Gradle)",
      "",
      "Mutes a Google TV/Android TV and covers the picture while the 7plus app (Australia) plays an ad break, then clears it when the show returns - 7plus has no API that exposes ad state, so the only signal is the on-screen ad countdown, read through Android's accessibility tree.",
      "  - Only unmutes if it did the muting, so a manual mute stays; remote buttons still work normally outside a break.",
      "  - Runs entirely on the TV - the PC is only used once, to install it.",
    ],
  };

  const CONTACT = [
    "{section}Contact",
    "I'd love to hear from you - opportunities, collaboration, or just a hello.",
    "",
    "  email   email [at] trent-buckley [dot] com",
    "          (run `contact reveal` to copy a clickable address to your clipboard)",
    "  based   Australia (AEST/AEDT)",
    "  reply   usually within 1-2 business days",
    "",
    "Use email for:",
    "  - freelance or collaboration inquiries",
    "  - interesting problems, tools, or projects to discuss",
    "  - job offers, support requests, or general inquiries",
  ];

  const FORTUNES = [
    "There are 2 hard problems in computer science: cache invalidation, naming things, and off-by-one errors.",
    "It works on my machine. Ship the machine.",
    "99 little bugs in the code, 99 little bugs. Take one down, patch it around. 127 little bugs in the code.",
    "The best thing about a boolean is even if you are wrong, you are only off by a bit.",
    "A user interface is like a joke. If you have to explain it, it's not that good.",
    "Programming is 10% writing code and 90% figuring out why it doesn't work.",
    "Have you tried turning it off and on again?",
    "The most disruptive technology of the 21st century is a deadline.",
    "// TODO: write better fortunes",
  ];

  const HELP = [
    "{section}Available commands",
    "  about <topic>     learn about Trent",
    "                    topics: trent · skills · service · philosophy · roots · beyond · all",
    "  portfolio         list portfolio projects",
    "  portfolio <id>    show project details - run `portfolio` for the full list",
    "  contact           how to get in touch",
    "  contact reveal    copy email address to clipboard",
    "  games             list playable games",
    "  play <game>       launch a game (asteroids, invaders, snake, tetris, 2048, pong, chess, mines)",
    "  eliza             talk to ELIZA (Weizenbaum, 1966) · type 'quit' to end",
    "  neofetch          system info card",
    "  git log           this site's commit history (--oneline for all)",
    "  top               live process list · q to quit (alias: htop)",
    "  whoami            who's there?",
    "  ls                list browseable topics",
    "  cat <topic>       alias for about/portfolio",
    "  banner            reprint the ascii banner",
    "  theme <name>      green | amber | mono",
    "  history           show command history",
    "  date              current date and time",
    "  echo <text>       echo text back",
    "  clear             clear the screen (alias: cls, Ctrl+L)",
    "  help              show this menu (aliases: /help, ?)",
    "  exit              ...are you sure?",
    "",
    "{muted}Tip: use Tab to autocomplete, Up/Down for history, Esc to skip typing.",
  ];

  // ---------- Output helpers ----------
  function el(tag, opts = {}) {
    const e = document.createElement(tag);
    if (opts.cls) e.className = opts.cls;
    if (opts.text != null) e.textContent = opts.text;
    if (opts.html != null) e.innerHTML = opts.html;
    return e;
  }

  function scrollToBottom() {
    terminal.scrollTop = terminal.scrollHeight;
  }

  function appendNode(node) {
    output.appendChild(node);
    scrollToBottom();
  }

  function printRaw(html, cls = "line") {
    const div = el("div", { cls, html });
    appendNode(div);
    return div;
  }

  function printText(text, cls = "line") {
    const div = el("div", { cls, text });
    appendNode(div);
    return div;
  }

  function printEcho(commandText) {
    const div = el("div", { cls: "echo" });
    const p = el("span", { cls: "prompt", text: PROMPT_TEXT });
    const c = el("span", { text: commandText });
    div.appendChild(p);
    div.appendChild(c);
    appendNode(div);
  }

  function printBlankLine() {
    appendNode(el("div", { cls: "line", html: "&nbsp;" }));
  }

  // Marker-aware line: supports {section}, {muted}, {warn}, {err}, {accent}
  function decorateLine(line) {
    const map = {
      "{section}": "section-title",
      "{muted}":   "muted",
      "{warn}":    "warn",
      "{err}":     "err",
      "{accent}":  "accent",
    };
    for (const tag in map) {
      if (line.startsWith(tag)) {
        return { cls: `line ${map[tag]}`, text: line.slice(tag.length) };
      }
    }
    return { cls: "line", text: line };
  }

  // ---------- Fallout-style typing audio ----------
  let _audioCtx = null;
  function getAudioCtx() {
    if (!_audioCtx) {
      try { _audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch {}
    }
    if (_audioCtx && _audioCtx.state === "suspended") {
      _audioCtx.resume().catch(() => {});
    }
    return _audioCtx;
  }

  // Unlock AudioContext on first user gesture
  ["keydown", "pointerdown", "touchstart"].forEach(evt => {
    document.addEventListener(evt, () => getAudioCtx(), { once: true, passive: true });
  });

  // Pre-bake a noise buffer once rather than allocating on every keypress
  let _noiseBuffer = null;
  function getNoiseBuffer(ctx) {
    if (_noiseBuffer) return _noiseBuffer;
    const len = Math.ceil(ctx.sampleRate * 0.06);
    _noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = _noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return _noiseBuffer;
  }

  function playKeyClick() {
    const ctx = getAudioCtx();
    if (!ctx || ctx.state !== "running") return;
    try {
      const noise = ctx.createBufferSource();
      noise.buffer = getNoiseBuffer(ctx);

      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 1100 + Math.random() * 300;
      hp.Q.value = 0.6;

      const gain = ctx.createGain();
      const t = ctx.currentTime;
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);

      noise.connect(hp);
      hp.connect(gain);
      gain.connect(ctx.destination);
      noise.start(t);
      noise.stop(t + 0.06);
    } catch {}
  }

  function playTypingBeep() {
    const ctx = getAudioCtx();
    if (!ctx || ctx.state !== "running") return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "square";
      osc.frequency.value = 700 + Math.random() * 120;
      const t = ctx.currentTime;
      gain.gain.setValueAtTime(0.035, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.038);
      osc.start(t);
      osc.stop(t + 0.038);
    } catch {}
  }

  // ---------- Typewriter ----------
  function typeLines(lines, opts = {}) {
    const speed = opts.speed ?? 8;       // ms per char
    const linePause = opts.linePause ?? 25;
    const cancellable = opts.cancellable ?? true;

    return new Promise((resolve) => {
      let i = 0;
      let cancelled = false;
      state.skipRequested = false;

      const controller = {
        cancel() { cancelled = true; },
        finishImmediately() { state.skipRequested = true; },
      };
      state.typing = controller;

      const writeNext = () => {
        if (cancelled) { state.typing = null; resolve(); return; }
        if (i >= lines.length) { state.typing = null; resolve(); return; }
        const raw = lines[i++];
        if (raw === "" || raw == null) {
          printBlankLine();
          setTimeout(writeNext, linePause);
          return;
        }
        const { cls, text } = decorateLine(raw);
        const lineEl = el("div", { cls });
        appendNode(lineEl);

        if (state.skipRequested || speed <= 0 || opts.instant) {
          lineEl.textContent = text;
          scrollToBottom();
          setTimeout(writeNext, 0);
          return;
        }

        let pos = 0;
        const tick = () => {
          if (cancelled) { state.typing = null; resolve(); return; }
          if (state.skipRequested) {
            lineEl.textContent = text;
            scrollToBottom();
            setTimeout(writeNext, 0);
            return;
          }
          pos = Math.min(text.length, pos + 1);
          lineEl.textContent = text.slice(0, pos);
          scrollToBottom();

          const ch = text[pos - 1];
          if (ch && ch.trim()) playTypingBeep();

          if (pos < text.length) {
            // jitter + punctuation pauses for that Fallout terminal feel
            const jitter = speed * 0.45 * (Math.random() - 0.5);
            let delay = Math.max(1, speed + jitter);
            if (".!?".includes(ch)) delay += 80 + Math.random() * 60;
            else if (",;:".includes(ch)) delay += 30 + Math.random() * 25;
            setTimeout(tick, delay);
          } else {
            setTimeout(writeNext, linePause);
          }
        };
        tick();
      };
      writeNext();
    });
  }

  // ---------- Caret positioning ----------
  function updateCaret() {
    // Position caret at the end of the input's text using a measuring span.
    const measure = document.createElement("span");
    measure.style.cssText = `
      position:absolute;visibility:hidden;white-space:pre;
      font:${getComputedStyle(input).font};letter-spacing:${getComputedStyle(input).letterSpacing};
    `;
    measure.textContent = input.value;
    document.body.appendChild(measure);
    const w = measure.getBoundingClientRect().width;
    document.body.removeChild(measure);
    caret.style.transform = `translateX(${w}px)`;
  }

  input.addEventListener("input", updateCaret);
  input.addEventListener("focus", () => caret.classList.remove("hidden"));
  input.addEventListener("blur", () => caret.classList.add("hidden"));

  const SILENT_KEYS = new Set([
    "Shift","Control","Alt","Meta","CapsLock","NumLock","ScrollLock",
    "Dead","Unidentified","AudioVolumeMute","AudioVolumeDown","AudioVolumeUp",
    "MediaTrackNext","MediaTrackPrevious","MediaPlayPause","MediaStop",
  ]);
  input.addEventListener("keydown", (e) => {
    if (SILENT_KEYS.has(e.key)) return;
    if (document.querySelector(".game-overlay")) return;
    playKeyClick();
  });
  window.addEventListener("resize", updateCaret);

  // Refocus input whenever the user clicks anywhere (unless they're selecting text)
  document.addEventListener("mousedown", (e) => {
    if (window.getSelection().toString()) return;
    if (e.target.closest("a")) return;
    setTimeout(() => input.focus(), 0);
  });

  // ---------- neofetch / git log / top helpers ----------
  // Snapshot of this repo's history (hash, author date, subject). Refresh by hand when it matters.
  const GIT_LOG = [
    ["0fc5bea6cf090c5bc488e23dd6a41a24ee9573ed", "Sat May 30 22:47:45 2026 +1000", "Add OG image dimensions and type for Discord embed"],
    ["f045f31f50e9212877dba8209421d34b7780e71a", "Sat May 30 22:37:09 2026 +1000", "Add synthesized sound effects to all 8 arcade games"],
    ["e529d7a47b536dfba0c65e8597a7b0ccaf95a510", "Fri May 29 15:20:33 2026 +1000", "Log ELIZA exchanges to cmd session webhook"],
    ["5f5888086673ef844b0b10295675f6cf5ed2ccb6", "Fri May 29 15:17:46 2026 +1000", "Add ELIZA command using Weizenbaum's original DOCTOR script"],
    ["f7d1a32825d16b264583b49207a873598871680d", "Wed May 27 11:41:45 2026 +1000", "Add press any key boot splash screen"],
    ["26cd7955611dfc7c81147d9f67c524ea3f046b7e", "Tue May 26 15:33:52 2026 +1000", "Add Fallout-style audio: typewriter beeps and mechanical keyboard clicks"],
    ["2470ec1207cae8b93dbdb70e42284325c3b6437a", "Tue May 26 00:47:51 2026 +1000", "Log Konami code activation to Discord"],
    ["d2c9c65123e905d4db8bfcafeb01018f98869ab9", "Tue May 26 00:33:40 2026 +1000", "Play 8-bit power-up sound on Konami code"],
    ["41339450044e6a4077263cd0d392357004a04e10", "Tue May 26 00:24:19 2026 +1000", "Add 10 easter eggs: Konami code, hack, xyzzy, vim, matrix, coffee, fortune, reboot, nmap, sudo make me a sandwich"],
    ["46681047b226d661a1e765b7fac95ca3b8c625a3", "Sat May 16 21:58:47 2026 +1000", "Update worker endpoint to bordertechsolutions subdomain"],
    ["2c7b100cc522f94363844bddab7e590a91f7ee61", "Sat May 16 13:25:04 2026 +1000", "Add Ferrule portfolio entry"],
    ["d687c3b0164a22d28301ee92699afa2eeddef64f", "Wed May 13 23:17:02 2026 +1000", "Include referrer in cmd session log header"],
    ["ce32bbb39162ff09849675f38ad62804eeda6e6c", "Wed May 13 23:09:09 2026 +1000", "Group per-visitor command logs into a single edited Discord message"],
    ["26c06080ba38166d674884b4e537b55abbc59ccd", "Wed May 13 22:59:27 2026 +1000", "Harden worker error handling and surface rejection reasons"],
    ["eb762800b647c0b19bdbba9b6feecfe7a477b7c7", "Wed May 13 22:56:34 2026 +1000", "Fix worker 204 body and log site-loaded event after banner"],
    ["20da600dc3848a488bfd073d003af27f1f38015b", "Wed May 13 22:50:55 2026 +1000", "Log terminal activity through a Cloudflare Worker proxy"],
    ["e8faba0b8dd202b4d6baf64a21ea76af2ae1c431", "Wed May 13 22:22:20 2026 +1000", "Add meta tags for SEO, Open Graph, Twitter cards, and mobile/PWA"],
    ["d7599ab63684b015a206f7443d90b844bc71b28c", "Sun May 10 22:26:22 2026 +1000", "Add terminal arcade with 8 games and Stockfish chess"],
    ["11fc881c97d5c6acf3ec6d43ea9c5fc03e65a189", "Sun May 10 20:07:42 2026 +1000", "Fix banner garbling on mobile"],
    ["525c8c84cc3362f84dadef04ebe9c2c5cbaad559", "Sun May 10 19:40:49 2026 +1000", "Initial commit - terminal portfolio site"],
  ];

  const NEOFETCH_LOGO = [
    "  .-------------.  ",
    "  | > _         |  ",
    "  |             |  ",
    "  |  trent      |  ",
    "  |  buckley    |  ",
    "  '-------------'  ",
    "     /_______\\     ",
  ];

  function describeClient() {
    const ua = navigator.userAgent || "";
    const ver = (re) => { const m = ua.match(re); return m ? m[1] : "?"; };
    let browser = "Unknown browser", engine = "Unknown";
    if (/Edg\//.test(ua)) { browser = "Edge " + ver(/Edg\/(\d+)/); engine = "Blink"; }
    else if (/OPR\//.test(ua)) { browser = "Opera " + ver(/OPR\/(\d+)/); engine = "Blink"; }
    else if (/Firefox\//.test(ua)) { browser = "Firefox " + ver(/Firefox\/(\d+)/); engine = "Gecko"; }
    else if (/Chrome\//.test(ua)) { browser = "Chrome " + ver(/Chrome\/(\d+)/); engine = "Blink"; }
    else if (/Safari\//.test(ua)) { browser = "Safari " + ver(/Version\/(\d+)/); engine = "WebKit"; }

    let os = "Unknown OS";
    if (/iPhone|iPad|iPod/.test(ua)) os = "iOS";
    else if (/Android/.test(ua)) os = "Android";
    else if (/Windows/.test(ua)) os = "Windows";
    else if (/Mac OS X/.test(ua)) os = "macOS";
    else if (/CrOS/.test(ua)) os = "ChromeOS";
    else if (/Linux/.test(ua)) os = "Linux";
    return { browser, engine, os };
  }

  function formatUptime(ms) {
    const s = Math.floor(ms / 1000);
    if (s < 60) return `${s} sec${s === 1 ? "" : "s"}`;
    const m = Math.floor(s / 60);
    if (m < 60) return `${m} min${m === 1 ? "" : "s"}, ${s % 60} secs`;
    return `${Math.floor(m / 60)} hours, ${m % 60} mins`;
  }

  function neofetchInfo() {
    const { browser, engine, os } = describeClient();
    const user = "guest@trent-buckley";
    const rows = [
      user,
      "-".repeat(user.length),
      ["OS", "trent-buckley.com terminal v2.0"],
      ["Host", `${browser} on ${os}`],
      ["Kernel", engine],
      ["Uptime", formatUptime(performance.now())],
      ["Shell", "tb-sh 2.0"],
      ["Resolution", `${window.screen.width}x${window.screen.height}`],
      ["Theme", state.theme],
      ["CPU", `${navigator.hardwareConcurrency || "?"} threads`],
    ];
    if (navigator.deviceMemory) rows.push(["Memory", `${navigator.deviceMemory}+ GB`]);
    const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone) || "?";
    rows.push(["Locale", `${navigator.language || "?"} · ${tz}`]);
    rows.push(["Packages", `${window.Games ? window.Games.list.length : 0} games, 1 therapist`]);
    return rows.map((r) => (typeof r === "string" ? r : `${r[0].padEnd(11)}${r[1]}`));
  }

  function gitLogFull(count) {
    const lines = [];
    GIT_LOG.slice(0, count).forEach(([hash, date, msg], i) => {
      lines.push(`{warn}commit ${hash}${i === 0 ? " (HEAD -> main)" : ""}`);
      lines.push("Author: Trent Buckley");
      lines.push(`Date:   ${date}`);
      lines.push("");
      lines.push(`    ${msg}`);
      lines.push("");
    });
    return lines;
  }

  // Fake `top`: redraws a <pre> once a second until q / Esc / Ctrl+C / Enter / tap.
  function runTop() {
    return new Promise((resolve) => {
      const started = performance.now();
      const view = el("pre", { cls: "line top-view" });
      view.style.whiteSpace = "pre";
      view.style.overflowX = "auto";
      view.style.cursor = "pointer";
      appendNode(view);

      // base: typical CPU %, mem: resident MB
      const procs = [
        { pid: 1,    user: "root",  name: "init",              base: 0.0,  mem: 4.2 },
        { pid: 88,   user: "root",  name: "cron",              base: 0.1,  mem: 3.1 },
        { pid: 101,  user: "root",  name: "sudo-logger",       base: 0.3,  mem: 11.4 },
        { pid: 418,  user: "root",  name: "coffee-daemon",     base: 0.0,  mem: 0.4,  stopped: true },
        { pid: 640,  user: "guest", name: "typewriter",        base: 1.4,  mem: 6.8 },
        { pid: 641,  user: "guest", name: "crt-glow",          base: 2.2,  mem: 9.5 },
        { pid: 642,  user: "guest", name: "caret-blink",       base: 0.7,  mem: 1.2,  running: true },
        { pid: 777,  user: "guest", name: "stockfish.js",      base: 0.2,  mem: 38.6 },
        { pid: 1337, user: "guest", name: "curiosity",         base: 14.0, mem: 52.3, running: true },
        { pid: 1966, user: "guest", name: "eliza",             base: 0.1,  mem: 2.4,  eliza: true },
        { pid: 2048, user: "guest", name: "arcade",            base: 0.3,  mem: 21.0, arcade: true },
        { pid: 4004, user: "guest", name: "stackoverflow.tab", base: 3.5,  mem: 140.0 },
      ];

      const load = [0.42, 0.37, 0.31];
      let stopped = false;
      let timer = null;

      const pad = (s, n) => String(s).padStart(n);
      const clock = () => new Date().toTimeString().slice(0, 8);

      function frame() {
        const gameOpen = !!document.querySelector(".game-overlay");
        const rows = procs.map((p) => {
          let st = p.stopped ? "T" : (p.running ? "R" : "S");
          let cpu = p.base * (0.6 + Math.random() * 0.8);
          if (p.eliza && state.elizaSession) { st = "R"; cpu = 4 + Math.random() * 6; }
          if (p.arcade && gameOpen) { st = "R"; cpu = 28 + Math.random() * 30; }
          if (p.stopped) cpu = 0;
          return { ...p, st, cpu: Math.min(cpu, 99.9) };
        });
        rows.sort((a, b) => b.cpu - a.cpu);

        const total = rows.reduce((s, r) => s + r.cpu, 0);
        const sys = Math.min(total * 0.25, 20);
        const usr = Math.min(total, 95);
        const idle = Math.max(0, 100 - usr - sys);
        const running = rows.filter((r) => r.st === "R").length;
        const sleeping = rows.filter((r) => r.st === "S").length;
        const stoppedN = rows.filter((r) => r.st === "T").length;
        const memTotal = (navigator.deviceMemory || 8) * 1024;
        const memUsed = rows.reduce((s, r) => s + r.mem, 0) + 380 + Math.random() * 12;

        // load average drifts with CPU use
        load[0] = load[0] * 0.8 + (total / 40) * 0.2;
        load[1] = load[1] * 0.95 + (total / 40) * 0.05;
        load[2] = load[2] * 0.99 + (total / 40) * 0.01;

        const mins = Math.floor((performance.now() - started) / 60000);
        const out = [
          `top - ${clock()} up ${mins} min,  1 user,  load average: ${load.map((l) => l.toFixed(2)).join(", ")}`,
          `Tasks: ${pad(rows.length, 3)} total, ${pad(running, 2)} running, ${pad(sleeping, 2)} sleeping, ${pad(stoppedN, 2)} stopped`,
          `%Cpu(s): ${usr.toFixed(1)} us, ${sys.toFixed(1)} sy, ${idle.toFixed(1)} id`,
          `MiB Mem: ${memTotal.toFixed(0)} total, ${(memTotal - memUsed).toFixed(0)} free, ${memUsed.toFixed(0)} used`,
          "",
          "  PID USER   S  %CPU  %MEM COMMAND",
          ...rows.map((r) =>
            `${pad(r.pid, 5)} ${r.user.padEnd(6)} ${r.st} ${pad(r.cpu.toFixed(1), 5)} ${pad((r.mem / memTotal * 100).toFixed(1), 5)} ${r.name}`
          ),
          "",
          "press q (or tap) to quit",
        ];
        view.textContent = out.join("\n");
      }

      function stop() {
        if (stopped) return;
        stopped = true;
        clearInterval(timer);
        window.removeEventListener("keydown", onKey, true);
        view.removeEventListener("click", stop);
        view.style.cursor = "";
        state.top = null;
        printText("[top exited]", "line muted");
        resolve();
      }

      function onKey(e) {
        if (e.ctrlKey || e.metaKey || e.altKey) {
          if (e.ctrlKey && (e.key === "c" || e.key === "C")) { e.preventDefault(); stop(); }
          return;
        }
        if (e.key === "q" || e.key === "Q" || e.key === "Escape" || e.key === "Enter") stop();
        // keep stray keystrokes out of the prompt while top is running
        if (e.key.length === 1 || e.key === "Backspace" || e.key === "Enter" || e.key === "Tab") {
          e.preventDefault();
          e.stopPropagation();
        }
      }

      state.top = { stop };
      window.addEventListener("keydown", onKey, true);
      view.addEventListener("click", stop);
      frame();
      timer = setInterval(frame, 1000);
    });
  }

  // ---------- Commands ----------
  const COMMANDS = {
    help: { run: () => typeLines(HELP) },
    "/help": { run: () => typeLines(HELP) },
    "?": { run: () => typeLines(HELP) },

    about: {
      run: (args) => {
        const topic = (args[0] || "trent").toLowerCase();
        if (topic === "all") {
          return typeLines([
            ...ABOUT.trent, "",
            ...ABOUT.roots, "",
            ...ABOUT.service, "",
            ...ABOUT.philosophy, "",
            ...ABOUT.skills, "",
            ...ABOUT.beyond, "",
            ...ABOUT.quickfacts,
          ]);
        }
        if (topic === "me" || topic === "trent" || topic === "background") return typeLines(ABOUT.trent);
        if (topic === "skills" || topic === "tech" || topic === "stack") return typeLines(ABOUT.skills);
        if (topic === "service" || topic === "emergency") return typeLines(ABOUT.service);
        if (topic === "philosophy" || topic === "story") return typeLines(ABOUT.philosophy);
        if (topic === "roots" || topic === "location") return typeLines(ABOUT.roots);
        if (topic === "beyond" || topic === "hobbies") return typeLines(ABOUT.beyond);
        if (topic === "quickfacts" || topic === "facts") return typeLines(ABOUT.quickfacts);
        return typeLines([
          `{err}unknown topic: ${topic}`,
          "topics: trent, skills, service, philosophy, roots, beyond, quickfacts, all",
        ]);
      },
    },

    portfolio: {
      run: (args) => {
        const id = (args[0] || "").toLowerCase();
        if (!id || id === "list") {
          const lines = ["{section}Portfolio", ""];
          PORTFOLIO_GROUPS.forEach((g, gi) => {
            const items = PORTFOLIO_INDEX.filter((p) => p.group === g.key);
            if (!items.length) return;
            if (gi > 0) lines.push("");
            lines.push(`{section}${g.label}`);
            items.forEach((p) => {
              lines.push(`  {accent}${p.id.padEnd(15)}{/accent}${p.title}`);
              lines.push(`                 ${p.blurb}`);
            });
          });
          lines.push("");
          lines.push("{muted}run `portfolio <id>` for the full write-up.");
          // Strip the inline {accent}{/accent} markers because decorateLine only handles whole-line tags
          return typeLines(lines.map(l => l.replace("{accent}", "").replace("{/accent}", "")));
        }
        if (PORTFOLIO[id]) return typeLines(PORTFOLIO[id]);
        return typeLines([`{err}no project: ${id}`, "try `portfolio` for the list"]);
      },
    },

    contact: {
      run: async (args) => {
        if ((args[0] || "").toLowerCase() === "reveal") {
          const addr = String.fromCharCode(101,109,97,105,108,64,116,114,101,110,116,45,98,117,99,107,108,101,121,46,99,111,109);
          try {
            await navigator.clipboard.writeText(addr);
            return typeLines([
              `{accent}${addr}`,
              `{muted}copied to clipboard. opening mail client...`,
            ]).then(() => {
              window.location.href = `mailto:${addr}`;
            });
          } catch {
            return typeLines([`{accent}${addr}`, "{warn}clipboard blocked - select and copy the line above."]);
          }
        }
        return typeLines(CONTACT);
      },
    },

    ls: {
      run: () => typeLines([
        "about/      portfolio/    contact",
        "{muted}use `about <topic>` or `portfolio <project>` to read more.",
      ]),
    },

    cat: {
      run: (args) => {
        const t = (args[0] || "").toLowerCase();
        if (!t) return typeLines(["usage: cat <topic>"]);
        if (PORTFOLIO[t]) return typeLines(PORTFOLIO[t]);
        if (ABOUT[t]) return typeLines(ABOUT[t]);
        return typeLines([`{err}cat: ${t}: No such file or topic`]);
      },
    },

    whoami: { run: () => typeLines(["guest"]) },

    date: {
      run: () => typeLines([new Date().toString()]),
    },

    echo: {
      run: (args) => typeLines([args.join(" ")]),
    },

    clear: { run: () => { output.innerHTML = ""; return Promise.resolve(); } },
    cls:   { run: () => { output.innerHTML = ""; return Promise.resolve(); } },

    history: {
      run: () => {
        if (!state.history.length) return typeLines(["{muted}(no history yet)"]);
        return typeLines(state.history.map((h, i) => `  ${String(i + 1).padStart(3)}  ${h}`));
      },
    },

    banner: { run: () => printBanner() },

    theme: {
      run: (args) => {
        const next = (args[0] || "").toLowerCase();
        if (!next) return typeLines([`current theme: ${state.theme}`, "options: green, amber, mono"]);
        if (!["green", "amber", "mono"].includes(next)) {
          return typeLines([`{err}unknown theme: ${next}`, "options: green, amber, mono"]);
        }
        applyTheme(next);
        state.theme = next;
        localStorage.setItem("tb.theme", next);
        return typeLines([`theme set to ${next}.`]);
      },
    },

    exit: {
      run: () => typeLines([
        "{warn}you can't exit. you live here now.",
        "{muted}(try `about trent` instead)",
      ], { speed: 14 }),
    },

    sudo: {
      run: (args) => {
        if (args.join(" ").toLowerCase() === "make me a sandwich") {
          return typeLines(["{accent}okay."]);
        }
        const attempted = ["sudo", ...args].join(" ").trim();
        logToWorker("sudo", attempted);
        return typeLines([
          "{err}guest is not in the sudoers file. This incident will be reported.",
        ]);
      },
    },

    // ---------- Easter eggs (not in help) ----------
    xyzzy: { run: () => typeLines(["{muted}A hollow voice says 'fool.'"]) },

    hack: {
      run: async () => {
        await typeLines([
          "{accent}INITIATING HACK SEQUENCE...",
          "{muted}pinging 93.184.216.34................. ok",
          "{muted}scanning open ports: 22, 80, 443..... ok",
          "{muted}loading wordlist: rockyou.txt........ ok",
          "",
          "{warn}attempting login...",
          "{warn}  admin:admin            FAIL",
          "{warn}  root:toor              FAIL",
          "{warn}  trent:password123      FAIL",
          "",
          "{muted}wordlist exhausted. deploying zero-day...",
          "{err}FileNotFoundError: /usr/share/zero-days: No such file or directory",
          "",
          "{muted}hack failed. maybe try `help` instead.",
        ], { speed: 8, linePause: 55 });
      },
    },

    vim: {
      run: () => typeLines([
        "",
        "{muted}~",
        "{muted}~",
        "{muted}~",
        "{muted}~",
        "{accent}-- INSERT --",
        "",
        "{warn}E37: No write since last change (add ! to override)",
        "{muted}hint: :q is unavailable here. type `clear` to escape.",
      ], { speed: 6 }),
    },

    matrix: {
      run: () => typeLines([
        "{muted}Wake up, Neo...",
        "{muted}The Matrix has you.",
        "{muted}Follow the white rabbit.",
        "",
        "{accent}knock knock",
      ], { speed: 18, linePause: 220 }),
    },

    coffee: {
      run: () => typeLines([
        "    ( (",
        "     ) )",
        "  ........",
        "  |      |]",
        "  \\      /",
        "   `----'",
        "",
        "{muted}HTCPCP/1.0 418 I'm a Teapot",
        "{muted}Content-Type: message/coffeepot",
        "",
        "{err}error: brew failed. this is a terminal, not a coffee pot.",
        "{muted}(RFC 2324)",
      ], { speed: 12 }),
    },

    fortune: {
      run: () => {
        const f = FORTUNES[Math.floor(Math.random() * FORTUNES.length)];
        return typeLines([`{muted}${f}`]);
      },
    },

    reboot: {
      run: async () => {
        await typeLines([
          "{warn}Broadcast message from root@trent-buckley (pts/0):",
          "{warn}The system is going down for reboot NOW!",
          "",
          "{muted}Syncing filesystems...",
          "{muted}Unmounting filesystems...",
          "{muted}Sending SIGTERM to all processes...",
        ], { speed: 10, linePause: 120 });
        await new Promise(r => setTimeout(r, 700));
        return typeLines([
          "",
          "{muted}just kidding. you can't leave.",
          "{muted}(try `about trent` instead)",
        ], { speed: 14 });
      },
    },

    nmap: {
      run: (args) => {
        const target = args[0] || "trent-buckley.com";
        return typeLines([
          "{accent}Starting Nmap 7.94",
          `{muted}Nmap scan report for ${target}`,
          "{muted}Host is up (0.011s latency).",
          "",
          "{muted}PORT      STATE   SERVICE",
          "{muted}22/tcp    closed  ssh",
          "{muted}80/tcp    open    http  (-> 301 https)",
          "{muted}443/tcp   open    https",
          "{muted}1337/tcp  open    curiosity",
          "",
          "{muted}1 host scanned in 0.38 seconds",
        ], { speed: 8 });
      },
    },

    "rm": {
      run: (args) => {
        if (args.includes("-rf") && args.includes("/")) {
          return typeLines([
            "{warn}nice try.",
            "{muted}simulation aborted - filesystem write-protected.",
          ]);
        }
        return typeLines(["rm: missing operand"]);
      },
    },

    open: {
      run: (args) => {
        const target = (args[0] || "").toLowerCase();
        const map = {
          bordertech: "https://bordertechsolutions.com.au",
          "border-tech": "https://bordertechsolutions.com.au",
          bordertechsolutions: "https://bordertechsolutions.com.au",
          ferrule: "https://github.com/BoredManCodes/ferrule",
          itflow: "https://github.com/BoredManCodes/itflow",
        };
        const url = map[target];
        if (!url) return typeLines([`{err}open: nothing to open for "${target}"`]);
        window.open(url, "_blank", "noopener");
        return typeLines([`opening ${url} ...`]);
      },
    },

    games: {
      run: () => {
        if (!window.Games) return typeLines(["{err}games module failed to load"]);
        const lines = ["{section}Arcade", ""];
        window.Games.list.forEach((g) => {
          const id = g.id.padEnd(10);
          lines.push(`  ${id}${g.title}`);
          if (g.subtitle) lines.push(`            {muted}${g.subtitle}`);
        });
        // {muted} marker only takes effect at the start of a line, so map muted second-lines now
        lines.push("");
        lines.push("{muted}run `play <id>` to launch. Esc closes any game.");
        return typeLines(lines.map(l => l.startsWith("            {muted}") ? l.replace("            {muted}", "            ") : l));
      },
    },

    play: {
      run: (args) => {
        if (!window.Games) return typeLines(["{err}games module failed to load"]);
        const id = (args[0] || "").toLowerCase();
        if (!id) {
          return typeLines([
            "usage: play <game>",
            `available: ${window.Games.list.map(g => g.id).join(", ")}`,
          ]);
        }
        if (!window.Games.byId[id]) {
          return typeLines([
            `{err}no game: ${id}`,
            `available: ${window.Games.list.map(g => g.id).join(", ")}`,
          ]);
        }
        window.Games.launch(id);
        return typeLines([`{muted}launching ${id}... (Esc to exit)`]);
      },
    },

    eliza: {
      run: () => {
        if (!window.ElizaBot) {
          return typeLines(["{err}eliza module failed to load"]);
        }
        if (state.elizaSession) {
          return typeLines(["{muted}already in session. type 'quit' to end."]);
        }
        state.elizaSession = new ElizaBot();
        const greeting = state.elizaSession.getInitial();
        printBlankLine();
        const greetEl = document.createElement("div");
        greetEl.className = "line";
        const greetLabel = document.createElement("span");
        greetLabel.className = "accent";
        greetLabel.textContent = "ELIZA: ";
        greetEl.appendChild(greetLabel);
        greetEl.appendChild(document.createTextNode(greeting));
        output.appendChild(greetEl);
        terminal.scrollTop = terminal.scrollHeight;
        return typeLines(["{muted}(type 'quit' to end the session)"]);
      },
    },

    neofetch: {
      run: async () => {
        const info = neofetchInfo();
        const narrow = shouldUseCompactBanner();
        const lines = [];
        if (narrow) {
          lines.push(...NEOFETCH_LOGO.map((l) => l.trimEnd()), "", ...info);
        } else {
          const logoW = Math.max(...NEOFETCH_LOGO.map((l) => l.length));
          const rows = Math.max(info.length, NEOFETCH_LOGO.length);
          for (let i = 0; i < rows; i++) {
            const left = (NEOFETCH_LOGO[i] || "").padEnd(logoW);
            lines.push((left + (info[i] || "")).trimEnd());
          }
        }
        await typeLines(lines, { speed: 3, linePause: 15 });
        const swatch = ["--fg", "--fg-dim", "--accent", "--warn", "--err", "--link"]
          .map((v) => `<span style="color:var(${v})">███</span>`).join("");
        printBlankLine();
        printRaw(swatch);
      },
    },

    git: {
      run: (args) => {
        const sub = (args[0] || "").toLowerCase();
        if (sub === "log") {
          if (args.includes("--oneline")) {
            return typeLines(GIT_LOG.map(([h, , m]) => `${h.slice(0, 7)} ${m}`), { speed: 3, linePause: 15 });
          }
          const shown = 5;
          return typeLines([
            ...gitLogFull(shown),
            `{muted}${shown} of ${GIT_LOG.length} commits shown. try \`git log --oneline\` for all of them.`,
          ], { speed: 4, linePause: 20 });
        }
        if (sub === "status") {
          return typeLines(["On branch main", "nothing to commit, working tree clean"]);
        }
        if (!sub) return typeLines(["usage: git <log|status>"]);
        return typeLines([`{err}git: '${sub}' is not available here.`, "{muted}try `git log`."]);
      },
    },

    top: {
      run: () => runTop(),
    },
  };

  // command aliases
  const ALIASES = {
    "skills": ["about", "skills"],
    "projects": ["portfolio"],
    "work": ["portfolio"],
    "me": ["about", "trent"],
    "bio": ["about", "trent"],
    "ferrule": ["portfolio", "ferrule"],
    "itflow": ["portfolio", "ferrule"],
    "arcade": ["games"],
    "htop": ["top"],
    "asteroids": ["play", "asteroids"],
    "invaders": ["play", "invaders"],
    "snake": ["play", "snake"],
    "tetris": ["play", "tetris"],
    "2048": ["play", "2048"],
    "pong": ["play", "pong"],
    "chess": ["play", "chess"],
    "mines": ["play", "mines"],
    "minesweeper": ["play", "mines"],
  };

  // ---------- Parser / dispatcher ----------
  function parseCommand(raw) {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const parts = trimmed.match(/(?:[^\s"]+|"[^"]*")+/g) || [];
    const tokens = parts.map(t => t.replace(/^"|"$/g, ""));
    return { name: tokens[0].toLowerCase(), args: tokens.slice(1), raw: trimmed };
  }

  async function runCommand(raw) {
    const parsed = parseCommand(raw);
    if (!parsed) return;

    state.history.push(parsed.raw);
    state.historyIndex = state.history.length;

    logToWorker("cmd", parsed.raw);

    printEcho(parsed.raw);

    let { name, args } = parsed;

    if (ALIASES[name]) {
      const [alias, ...extra] = ALIASES[name];
      name = alias;
      args = [...extra, ...args];
    }

    // strip leading slash for slash-command style
    if (name.startsWith("/") && COMMANDS[name.slice(1)]) {
      name = name.slice(1);
    }

    const cmd = COMMANDS[name];
    if (!cmd) {
      await typeLines([
        `{err}command not found: ${name}`,
        "{muted}type `help` for the list of commands.",
      ]);
      return;
    }

    try {
      await cmd.run(args);
    } catch (err) {
      await typeLines([`{err}error running command: ${err && err.message || err}`]);
    }
  }

  // ---------- Tab completion ----------
  function completionsFor(text) {
    const tokens = text.split(/\s+/);
    const baseCommands = Object.keys(COMMANDS).concat(Object.keys(ALIASES))
      .filter(k => !k.startsWith("/") && k !== "?");

    if (tokens.length <= 1) {
      const prefix = tokens[0] || "";
      return baseCommands.filter(c => c.startsWith(prefix.toLowerCase())).sort();
    }

    const cmd = tokens[0].toLowerCase();
    const arg = tokens.slice(1).join(" ");
    const argTopics = {
      about: ["trent", "skills", "service", "philosophy", "roots", "beyond", "quickfacts", "all"],
      portfolio: PORTFOLIO_INDEX.map((p) => p.id),
      cat: [...Object.keys(ABOUT), ...Object.keys(PORTFOLIO)],
      theme: ["green", "amber", "mono"],
      contact: ["reveal"],
      git: ["log", "status"],
      open: ["bordertech", "ferrule", "itflow"],
      play: window.Games ? window.Games.list.map(g => g.id) : ["asteroids","invaders","snake","tetris","2048","pong","chess","mines"],
    };
    const list = argTopics[cmd] || [];
    return list.filter(t => t.startsWith(arg.toLowerCase()));
  }

  function commonPrefix(arr) {
    if (!arr.length) return "";
    let p = arr[0];
    for (const s of arr) {
      while (!s.startsWith(p)) p = p.slice(0, -1);
      if (!p) return "";
    }
    return p;
  }

  // ---------- Input handling ----------
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const value = input.value;
    input.value = "";
    updateCaret();

    if (state.top) {
      state.top.stop();
      return;
    }

    if (state.typing) {
      // user submitted while typing - skip current animation
      state.typing.finishImmediately();
      return;
    }

    if (!value.trim()) {
      printEcho("");
      return;
    }

    // Route to ELIZA when a session is active
    if (state.elizaSession) {
      printEcho(value);
      logToWorker("cmd", "[eliza] " + value);
      const response = state.elizaSession.transform(value);
      logToWorker("cmd", "[ELIZA] " + response);
      const div = document.createElement("div");
      div.className = "line";
      const label = document.createElement("span");
      label.className = "accent";
      label.textContent = "ELIZA: ";
      div.appendChild(label);
      div.appendChild(document.createTextNode(response));
      output.appendChild(div);
      terminal.scrollTop = terminal.scrollHeight;
      if (state.elizaSession.quit) {
        state.elizaSession = null;
        printBlankLine();
        printText("{muted}[session ended]", "line muted");
      }
      return;
    }

    await runCommand(value);
  });

  input.addEventListener("keydown", (e) => {
    // Esc skips active typing
    if (e.key === "Escape") {
      if (state.typing) state.typing.finishImmediately();
      return;
    }

    // Ctrl+L to clear
    if (e.ctrlKey && (e.key === "l" || e.key === "L")) {
      e.preventDefault();
      output.innerHTML = "";
      return;
    }

    // Ctrl+C cancel current line / typing
    if (e.ctrlKey && (e.key === "c" || e.key === "C")) {
      if (state.typing) {
        e.preventDefault();
        state.typing.finishImmediately();
        return;
      }
      if (input.value) {
        e.preventDefault();
        printEcho(input.value + "^C");
        input.value = "";
        updateCaret();
        return;
      }
    }

    // History navigation
    if (e.key === "ArrowUp") {
      if (!state.history.length) return;
      e.preventDefault();
      state.historyIndex = Math.max(0, state.historyIndex - 1);
      input.value = state.history[state.historyIndex] || "";
      // place caret at end
      requestAnimationFrame(() => { input.setSelectionRange(input.value.length, input.value.length); updateCaret(); });
      return;
    }
    if (e.key === "ArrowDown") {
      if (!state.history.length) return;
      e.preventDefault();
      state.historyIndex = Math.min(state.history.length, state.historyIndex + 1);
      input.value = state.history[state.historyIndex] || "";
      requestAnimationFrame(() => { input.setSelectionRange(input.value.length, input.value.length); updateCaret(); });
      return;
    }

    // Tab completion
    if (e.key === "Tab") {
      e.preventDefault();
      const text = input.value;
      const matches = completionsFor(text);
      if (!matches.length) return;
      const tokens = text.split(/\s+/);
      if (matches.length === 1) {
        if (tokens.length <= 1) {
          input.value = matches[0] + " ";
        } else {
          tokens[tokens.length - 1] = matches[0];
          input.value = tokens.join(" ") + " ";
        }
        updateCaret();
      } else {
        const prefix = commonPrefix(matches);
        const lastTok = tokens[tokens.length - 1] || "";
        if (prefix && prefix.length > lastTok.length) {
          if (tokens.length <= 1) input.value = prefix;
          else { tokens[tokens.length - 1] = prefix; input.value = tokens.join(" "); }
          updateCaret();
        } else {
          // Show the available completions above the (still-active) prompt line, bash-style
          printText("  " + matches.join("    "), "line muted");
        }
      }
      return;
    }
  });

  // ---------- Banner / boot ----------
  const NARROW_BREAKPOINT = 720;
  let lastBannerEl = null;

  function shouldUseCompactBanner() {
    return window.innerWidth < NARROW_BREAKPOINT;
  }

  function printBanner() {
    const isNarrow = shouldUseCompactBanner();
    const bannerEl = el("pre", { cls: "banner" + (isNarrow ? " compact" : "") });
    bannerEl.textContent = isNarrow ? BANNER_COMPACT : BANNER_FULL;
    appendNode(bannerEl);
    lastBannerEl = bannerEl;
    return Promise.resolve();
  }

  // Re-render the most recent banner on resize / rotation so the layout stays sane.
  let bannerResizeTimer = null;
  window.addEventListener("resize", () => {
    if (!lastBannerEl || !lastBannerEl.isConnected) return;
    clearTimeout(bannerResizeTimer);
    bannerResizeTimer = setTimeout(() => {
      const isNarrow = shouldUseCompactBanner();
      const wantsCompact = lastBannerEl.classList.contains("compact");
      if (isNarrow === wantsCompact) return;
      lastBannerEl.classList.toggle("compact", isNarrow);
      lastBannerEl.textContent = isNarrow ? BANNER_COMPACT : BANNER_FULL;
    }, 120);
  });

  async function bootSequence() {
    await typeLines([
      "{muted}[boot] trent-buckley.com terminal v2.0",
      "{muted}[boot] checking systems........ ok",
      "{muted}[boot] loading portfolio modules ok",
      "{muted}[boot] mounting /home/guest..... ok",
      "{muted}[boot] ready.",
    ], { speed: 4, linePause: 60 });
    printBlankLine();
    await printBanner();
    logToWorker("cmd", "[site loaded]");
    printBlankLine();
    await typeLines([
      "Welcome to trent-buckley.com.",
      "{muted}Self-taught developer, maker, and lifelong tinkerer based in country Victoria, Australia.",
      "",
      "Enter a command, or type /help for a list of commands.",
    ], { speed: 10 });
    printBlankLine();
    state.booted = true;
  }

  function applyTheme(name) {
    if (name === "green") {
      document.documentElement.removeAttribute("data-theme");
    } else {
      document.documentElement.setAttribute("data-theme", name);
    }
  }

  // ---------- Konami code ----------
  const KONAMI_SEQ = ["ArrowUp","ArrowUp","ArrowDown","ArrowDown","ArrowLeft","ArrowRight","ArrowLeft","ArrowRight","b","a"];
  let konamiIdx = 0;

  window.addEventListener("keydown", (e) => {
    if (e.key === KONAMI_SEQ[konamiIdx]) {
      konamiIdx++;
      if (konamiIdx === KONAMI_SEQ.length) {
        konamiIdx = 0;
        triggerKonami();
      }
    } else {
      konamiIdx = e.key === KONAMI_SEQ[0] ? 1 : 0;
    }
  }, true);

  function playKonamiSound() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      // C5 E5 G5 C6 E6 - classic 8-bit power-up arpeggio
      const notes = [
        [523.25, 0.00, 0.10],
        [659.25, 0.09, 0.10],
        [783.99, 0.18, 0.10],
        [1046.50, 0.27, 0.10],
        [1318.51, 0.37, 0.32],
      ];
      notes.forEach(([freq, delay, dur]) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = "square";
        osc.frequency.value = freq;
        const t = ctx.currentTime + delay;
        gain.gain.setValueAtTime(0.12, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.start(t);
        osc.stop(t + dur);
      });
    } catch {}
  }

  function triggerKonami() {
    document.documentElement.classList.add("konami-flash");
    setTimeout(() => document.documentElement.classList.remove("konami-flash"), 700);
    playKonamiSound();
    logToWorker("cmd", "[konami]");
    input.value = "";
    updateCaret();
    typeLines([
      "{accent}↑ ↑ ↓ ↓ ← → ← → B A",
      "",
      "{accent}+30 LIVES",
      "{muted}cheat code accepted.",
      "{muted}god mode: ON",
      "{muted}(this changes absolutely nothing)",
    ], { speed: 14 });
  }

  // ---------- Init ----------
  window.addEventListener("load", () => {
    const splash = document.getElementById("boot-splash");
    const anyKeyLink = document.getElementById("any-key-link");

    function dismissSplash() {
      if (!splash || splash.classList.contains("fade-out")) return;
      // Counts as a user gesture — unlock the AudioContext now so sounds
      // play immediately when the boot sequence starts typing.
      getAudioCtx();
      splash.classList.add("fade-out");
      splash.addEventListener("animationend", () => {
        splash.remove();
        input.focus();
        updateCaret();
        bootSequence();
      }, { once: true });
    }

    // Physical key press → boot
    window.addEventListener("keydown", dismissSplash, { once: true });

    // Click anywhere on the splash except the link itself → boot
    splash.addEventListener("pointerdown", (e) => {
      if (e.target === anyKeyLink || e.target.closest("#any-key-link")) return;
      dismissSplash();
    });

    // Clicking the "any key" link opens YouTube AND boots
    anyKeyLink.addEventListener("click", () => {
      setTimeout(dismissSplash, 80);
    });
  });

  // Friendly fallback if focus is lost on touch devices
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) input.focus();
  });
})();
