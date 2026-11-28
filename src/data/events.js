// ===========================================================================
// Events page content — transcribed from the Events design screenshots.
// Edit copy here, not inline in JSX (per project convention).
//
// Each event: date + location (shown as "20 Jul 2024 · Mumbai"), the title as
// it breaks onto two lines in the design, and the recap shown after "Read More".
// `images`: the event's photos, shown as a slider with ‹ › buttons. Put the files in
// public/images/events/ and list them here. An empty list draws a blue placeholder.
// ===========================================================================

const events = {
  // ---- Hero -------------------------------------------------------------
  // The headline is split so the middle word can be set in blue italics:
  // "Learn from the people / securing privileged access."
  // `cards`: the four status tiles under the intro. Update `detail` as the
  // numbers change. `icon` is one of: live, upcoming, past, podcast.
  hero: {
    eyebrow: "Iraje Events",
    headingLine1: "Learn from the people",
    headingAccent: "securing",
    headingRest: "privileged access.",
    intro:
      "Join live webinars and hands-on workshops, catch up on past sessions, or listen to conversations with security leaders on our podcast.",
    cards: [
      { icon: "live", label: "Live now", detail: "No live session right now" },
      { icon: "upcoming", label: "Upcoming", detail: "2 events · register free" },
      { icon: "past", label: "Past events", detail: "Recordings & slides" },
      { icon: "podcast", label: "Podcast", detail: "3 episodes" },
    ],
  },

  // ---- Featured event ("Live now" block) ---------------------------------
  // `youtubeId`: the ID from the YouTube link (https://youtu.be/<ID>). The video
  // plays in the dark panel on the left. To change the video, paste the new ID.
  featured: {
    youtubeId: "ndsYcj6YRLM",
    videoTitle: "Iraje at GISEC Global 2026, Dubai",
    venue: "Dubai Exhibition Centre, Expo City",
    tags: ["Exhibition", "In person", "PAM", "EPM"],
    title: "Iraje at GISEC Global 2026, Dubai",
    description:
      "Privileged accounts are still the easiest way into a network. See how Iraje PAM vaults credentials, approves access just in time and records every session. Bring your toughest audit question to our stand.",
    people: [
      { initials: "KM", name: "Kaushal Mehta", role: "Senior Vice President, Iraje" },
      { initials: "UAE", name: "Iraje UAE team", role: "Global Distribution Center, Dubai" },
    ],
    primaryCta: { label: "Book a meeting", href: "/contact" },
    shareLabel: "Share",
  },

  // ---- Video podcast (below the archive) ----------------------------------
  // `episodes`: the first one is shown in the big player when the page opens
  // (labelled "Latest episode"); the rest appear as cards under "More
  // episodes". Clicking a card moves that episode into the big player.
  // `youtubeId`: the ID from the episode's YouTube link
  // (https://www.youtube.com/watch?v=<ID>).
  // `tag`: the pill next to "Video podcast"; `show`: the show name in the
  // eyebrow and on the card; `badge`: the small pill on the card.
  podcast: {
    heading: "Video podcast",
    intro: "Short conversations with Iraje leaders on identity, access and trust.",
    latestLabel: "Latest episode",
    moreHeading: "More episodes",
    watchLabel: "Watch full episode",
    shareLabel: "Share",
    playLabel: "Play",
    subscribe: {
      label: "Subscribe on YouTube",
      href: "https://www.youtube.com/@IrajeSoftware?sub_confirmation=1",
    },
    allVideos: {
      label: "All videos",
      href: "https://www.youtube.com/@IrajeSoftware/videos",
    },
    episodes: [
      {
        youtubeId: "ZIEsmLA9kQA",
        tag: "ET CISO Bytes",
        show: "ET CISO Bytes",
        badge: "Mumbai",
        title: "Elevated access is the missing piece in endpoint security",
        speaker: { initials: "KM", name: "Kaushal Mehta", role: "Senior Vice President, Iraje" },
        description:
          "MFA, EDR and antivirus protect the endpoint, but elevated access on it often goes unmanaged. Kaushal explains why the insider is the new perimeter and lays out a 3-year identity roadmap: PAM and IAM for users, EPM for endpoints, and control of non-human identities across both.",
        date: "4 Nov 2026",
        duration: "2:32",
        place: "ET CISO, Mumbai",
      },
      {
        youtubeId: "6pJstM3rg7I",
        tag: "Cyberwaze · GISEC 2026",
        show: "Cyberwaze Podcast",
        badge: "GISEC 2026",
        title: "AI agents are the next privileged users",
        speaker: { initials: "KM", name: "Kaushal Mehta", role: "Senior Vice President, Iraje" },
        description:
          "Agentic AI took centre stage at GISEC 2026. Kaushal explains why AI agents should get privileged access the way admins do, only after approval and pre-checks. He also shares why compliance must secure the business, not just earn a check mark, and introduces Iraje EPM.",
        date: "4 Nov 2026",
        duration: "8:14",
        place: "GISEC 2026, Dubai",
      },
      {
        youtubeId: "_Luu13tk1_4",
        tag: "The GB Show · Season 2",
        show: "The GB Show",
        badge: "Season 2",
        title: "Policing the policeman: why privileged users need PAM",
        speaker: { initials: "KM", name: "Kaushal Mehta", role: "Senior Vice President, Iraje" },
        description:
          "Privileged users run every critical system. So who watches them? Kaushal explains how PAM polices the policeman, why even the super admin should not be trusted, and why PAM projects stall at integration, adoption and enforcement.",
        // No date shown for this episode. Add `date: "…"` to show one.
        duration: "42 min",
        place: "The GB Show",
      },
    ],
  },

  // ---- Archive ----------------------------------------------------------
  archive: {
    eyebrow: "The Archive",
    heading: "Events that happened",
    intro:
      "Talks, booths, roundtables and training — a look back at where Iraje showed up. Tap any card for the full recap and gallery.",
    readMore: "Read More...",
    readLess: "Show less",
    // The tab selected when the page opens.
    defaultTab: "2026",
    // Tabs appear in this order: newest year first, Upcoming Event last.
    tabs: [
      { id: "2026", label: "2026" },
      { id: "2025", label: "2025" },
      { id: "2024", label: "2024" },
      { id: "upcoming", label: "Upcoming Event" },
    ],
  },

  // ---- Events, by tab id ------------------------------------------------
  byTab: {
    // Empty until the next event is announced; the tab then shows "No events here yet."
    // When an event happens, move it into its year's list and rewrite the text in past tense.
    upcoming: [
      {
        date: "12 Dec 2026",
        location: "Delhi",
        titleLines: ["ETL Delhi Chapter", "Inaugural Event"],
        images: ["/images/events/2026-12-12-etl-delhi-1.jpg"],
        description:
          "Iraje Software will be at the Emerging Tech Leaders (ETL) Delhi Chapter Inaugural Event on 12 December 2026 at Pride Plaza, Aerocity, Delhi. ETL is a non-profit forum founded by senior CIOs, bringing together CIOs, CISOs and IT leaders to connect, learn and grow. Meet our team to see how Iraje PAM delivers Zero Trust privileged access, where even a super admin cannot delete logs or recordings, and how Iraje EPM becomes your first line of defence, right at the endpoint. We can also show you how to move from your current PAM tool to Iraje PAM in under 4 weeks and stay audit-ready for DPDP, CERT-In, RBI and SEBI.",
      },
      {
        date: "06 Feb 2027",
        location: "Hyderabad",
        titleLines: ["Aspiring CXO Awards", "Hyderabad"],
        images: ["/images/events/2027-02-06-aca-hyderabad-1.jpg"],
        description:
          "Iraje Software is proud to partner once again with The Aspiring CXOs Awards (ACA) as it opens a new chapter in Hyderabad on Saturday, 6 February 2027, from 3:00 PM to 10:00 PM IST. An initiative by CXO Junction, ACA recognises and nurtures rising talent in cybersecurity, risk management and emerging technologies. Senior CIOs, CISOs and CTOs mentor the next generation of leaders, and nominees are judged on real projects submitted as case studies. Attending ACA Hyderabad? Meet the Iraje team to see how Iraje PAM and Iraje EPM secure privileged access and every endpoint. Reach out through www.iraje.com to set up a time.",
      },
    ],

    2026: [
      {
        date: "30-31 Jan 2026",
        location: "Manesar",
        titleLines: ["Digital CXOs Horizon", "Manesar"],
        images: ["/images/events/2026-01-30-digital-cxos-horizon-manesar-1.png"],
        description:
          "Iraje Software participated in Digital CXOs Horizon in Manesar, connecting with senior technology and business leaders to discuss the changing digital landscape. The event provided a valuable platform to exchange ideas on digital transformation, cybersecurity, and enterprise technology, while building meaningful connections with industry peers.",
      },
      {
        date: "06 Feb 2026",
        location: "Chennai",
        titleLines: ["Cybersecurity & AI", "Conference"],
        images: [
          "/images/events/2026-02-06-cybersecurity-ai-chennai-1.jpg",
          "/images/events/2026-02-06-cybersecurity-ai-chennai-2.jpg",
          "/images/events/2026-02-06-cybersecurity-ai-chennai-3.jpg",
          "/images/events/2026-02-06-cybersecurity-ai-chennai-4.jpg",
          "/images/events/2026-02-06-cybersecurity-ai-chennai-5.jpg",
        ],
        description:
          "Iraje Software participated in the Cybersecurity and AI Conference 2026 in Chennai, engaging with CXOs, CISOs, and technology leaders on the convergence of AI and cybersecurity. The event offered an excellent opportunity to explore emerging security challenges, share industry insights, and connect with the wider cybersecurity community.",
      },
      {
        date: "08 May 2026",
        location: "Mumbai",
        titleLines: ["IDAM Summit ETCISO", "Mumbai"],
        images: [
          "/images/events/2026-05-08-etciso-idam-mumbai-1.jpg",
          "/images/events/2026-05-08-etciso-idam-mumbai-2.jpg",
          "/images/events/2026-05-08-etciso-idam-mumbai-3.jpg",
          "/images/events/2026-05-08-etciso-idam-mumbai-4.jpg",
          "/images/events/2026-05-08-etciso-idam-mumbai-5.jpg",
          "/images/events/2026-05-08-etciso-idam-mumbai-6.jpg",
          "/images/events/2026-05-08-etciso-idam-mumbai-7.jpg",
          "/images/events/2026-05-08-etciso-idam-mumbai-8.jpg",
          "/images/events/2026-05-08-etciso-idam-mumbai-9.jpg",
          "/images/events/2026-05-08-etciso-idam-mumbai-10.jpg",
        ],
        description:
          "Iraje Software participated in the ETCISO IDAM Summit 2026 in Mumbai, engaging with industry leaders on the evolving role of Identity and Access Management in modern enterprises. The event brought valuable conversations around identity security, access governance, digital trust, and securing the enterprise in an AI-driven world.",
      },
      {
        date: "16 May 2026",
        location: "Bangalore",
        titleLines: ["Aspiring CXO Awards", "South Bangalore"],
        images: [
          "/images/events/2026-05-16-aca-south-bangalore-1.jpg",
          "/images/events/2026-05-16-aca-south-bangalore-2.jpg",
          "/images/events/2026-05-16-aca-south-bangalore-3.jpg",
          "/images/events/2026-05-16-aca-south-bangalore-4.jpg",
          "/images/events/2026-05-16-aca-south-bangalore-5.jpg",
          "/images/events/2026-05-16-aca-south-bangalore-6.jpg",
          "/images/events/2026-05-16-aca-south-bangalore-7.jpg",
          "/images/events/2026-05-16-aca-south-bangalore-8.jpg",
          "/images/events/2026-05-16-aca-south-bangalore-9.jpg",
          "/images/events/2026-05-16-aca-south-bangalore-10.jpg",
          "/images/events/2026-05-16-aca-south-bangalore-11.jpg",
        ],
        description:
          "Iraje Software participated in ACA - South 2026 in Bangalore, continuing its engagement with cybersecurity and technology leaders across the region. The event offered an opportunity to discuss emerging security priorities, including Privileged Access Management, Endpoint Privilege Management, and Identity Security, while building meaningful connections with enterprise decision-makers.",
      },
      {
        date: "08 Aug 2026",
        location: "Delhi",
        titleLines: ["Aspiring CXO Awards", "North Delhi"],
        images: [
          "/images/events/2026-08-aca-north-delhi-1.jpg",
          "/images/events/2026-08-aca-north-delhi-2.jpg",
          "/images/events/2026-08-aca-north-delhi-3.jpg",
          "/images/events/2026-08-aca-north-delhi-4.jpg",
          "/images/events/2026-08-aca-north-delhi-5.jpg",
          "/images/events/2026-08-aca-north-delhi-6.jpg",
          "/images/events/2026-08-aca-north-delhi-7.jpg",
          "/images/events/2026-08-aca-north-delhi-8.jpg",
          "/images/events/2026-08-aca-north-delhi-9.jpg",
          "/images/events/2026-08-aca-north-delhi-10.jpg",
          "/images/events/2026-08-aca-north-delhi-11.jpg",
          "/images/events/2026-08-aca-north-delhi-12.jpg",
        ],
        description:
          "Iraje Software was delighted to be part of ACA - North 2026 in Delhi, connecting with leading technology and cybersecurity professionals. The event brought valuable conversations around identity-driven security, privileged access, and endpoint protection, allowing Iraje Software to share its vision for helping enterprises achieve greater control, visibility, and security.",
      },
      {
        date: "16-18 Sep 2026",
        location: "Dubai",
        titleLines: ["GISEC DWTC", "Dubai"],
        images: [
          "/images/events/2026-09-16-gisec-dubai-1.jpg",
          "/images/events/2026-09-16-gisec-dubai-2.jpg",
          "/images/events/2026-09-16-gisec-dubai-3.jpg",
          "/images/events/2026-09-16-gisec-dubai-4.jpg",
          "/images/events/2026-09-16-gisec-dubai-5.jpg",
          "/images/events/2026-09-16-gisec-dubai-6.jpg",
          "/images/events/2026-09-16-gisec-dubai-7.jpg",
          "/images/events/2026-09-16-gisec-dubai-8.jpg",
          "/images/events/2026-09-16-gisec-dubai-9.jpg",
          "/images/events/2026-09-16-gisec-dubai-10.jpg",
          "/images/events/2026-09-16-gisec-dubai-11.jpg",
          "/images/events/2026-09-16-gisec-dubai-12.jpg",
          "/images/events/2026-09-16-gisec-dubai-13.jpg",
          "/images/events/2026-09-16-gisec-dubai-14.jpg",
        ],
        description:
          "Iraje Software participated in GISEC GLOBAL 2026 in Dubai, connecting with cybersecurity leaders, technology innovators, and industry professionals from around the world. The event provided a global platform to showcase Iraje Software's approach to PAM, EPM, and Identity Security, while engaging in conversations shaping the future of enterprise cybersecurity.",
      },
      {
        date: "31 Oct 2026",
        location: "Mumbai",
        titleLines: ["Aspiring CXO Awards", "West Mumbai"],
        images: [
          "/images/events/2026-10-31-aca-west-mumbai-1.jpg",
          "/images/events/2026-10-31-aca-west-mumbai-2.jpg",
          "/images/events/2026-10-31-aca-west-mumbai-3.jpg",
          "/images/events/2026-10-31-aca-west-mumbai-4.jpg",
          "/images/events/2026-10-31-aca-west-mumbai-5.jpg",
          "/images/events/2026-10-31-aca-west-mumbai-6.jpg",
          "/images/events/2026-10-31-aca-west-mumbai-7.jpg",
          "/images/events/2026-10-31-aca-west-mumbai-8.jpg",
          "/images/events/2026-10-31-aca-west-mumbai-9.jpg",
          "/images/events/2026-10-31-aca-west-mumbai-10.jpg",
          "/images/events/2026-10-31-aca-west-mumbai-11.jpg",
        ],
        description:
          "Iraje Software participated in ACA - West 2026 in Mumbai, bringing its expertise in Privileged Access Management, Endpoint Privilege Management, and Identity Security to an audience of technology leaders and cybersecurity professionals. The event offered a valuable opportunity to engage with industry peers, exchange insights, and explore the evolving security challenges facing modern enterprises.",
      },
    ],

    2025: [
      {
        date: "19 Apr 2025",
        location: "Ludhiana",
        titleLines: ["Punjab Chapter Event CIO", "Association Ludhiana"],
        images: [
          "/images/events/2025-04-19-cio-punjab-ludhiana-1.jpg",
          "/images/events/2025-04-19-cio-punjab-ludhiana-2.jpg",
          "/images/events/2025-04-19-cio-punjab-ludhiana-3.jpg",
          "/images/events/2025-04-19-cio-punjab-ludhiana-4.jpg",
          "/images/events/2025-04-19-cio-punjab-ludhiana-5.jpg",
        ],
        description:
          "Iraje Software was part of the CIO Association Punjab Chapter Event in Ludhiana, connecting with technology leaders and decision-makers from the region. The event fostered valuable discussions around enterprise technology, cybersecurity, and digital transformation while creating opportunities for meaningful industry engagement.",
      },
      {
        date: "10 May 2025",
        location: "Bangalore",
        titleLines: ["Aspiring CXO Awards", "South Bangalore"],
        images: [
          "/images/events/2025-05-10-aca-south-bangalore-1.png",
          "/images/events/2025-05-10-aca-south-bangalore-2.png",
          "/images/events/2025-05-10-aca-south-bangalore-3.png",
          "/images/events/2025-05-10-aca-south-bangalore-4.png",
          "/images/events/2025-05-10-aca-south-bangalore-5.png",
        ],
        description:
          "Iraje Software was proud to participate in ACA - South 2025 in Bangalore, connecting with technology and cybersecurity leaders from across South India. The event enabled meaningful discussions around privileged access, endpoint security, and identity protection, while providing an opportunity to exchange industry insights and explore the changing security requirements of modern enterprises.",
      },
      {
        date: "02 Aug 2025",
        location: "Delhi",
        titleLines: ["Aspiring CXO Awards", "North Delhi"],
        images: [
          "/images/events/2025-08-02-aca-north-delhi-1.jpg",
          "/images/events/2025-08-02-aca-north-delhi-2.jpg",
          "/images/events/2025-08-02-aca-north-delhi-3.jpg",
          "/images/events/2025-08-02-aca-north-delhi-4.jpg",
          "/images/events/2025-08-02-aca-north-delhi-5.jpg",
          "/images/events/2025-08-02-aca-north-delhi-6.jpg",
          "/images/events/2025-08-02-aca-north-delhi-7.jpg",
          "/images/events/2025-08-02-aca-north-delhi-8.jpg",
          "/images/events/2025-08-02-aca-north-delhi-9.jpg",
          "/images/events/2025-08-02-aca-north-delhi-10.jpg",
        ],
        description:
          "At ACA - North 2025 in Delhi, Iraje Software engaged with cybersecurity professionals, technology leaders, and enterprise decision-makers to discuss the evolving identity and access security landscape. The event created valuable opportunities to exchange perspectives on PAM, EPM, and Identity Security and explore practical approaches to strengthening enterprise security.",
      },
      {
        date: "09 Aug 2025",
        location: "Bangalore",
        titleLines: ["Empowering CXOs", "Cywayz Bangalore"],
        images: [
          "/images/events/2025-08-09-empowering-cxos-bangalore-1.jpg",
          "/images/events/2025-08-09-empowering-cxos-bangalore-2.jpg",
          "/images/events/2025-08-09-empowering-cxos-bangalore-3.jpg",
          "/images/events/2025-08-09-empowering-cxos-bangalore-4.jpg",
          "/images/events/2025-08-09-empowering-cxos-bangalore-5.jpg",
          "/images/events/2025-08-09-empowering-cxos-bangalore-6.jpg",
          "/images/events/2025-08-09-empowering-cxos-bangalore-7.jpg",
        ],
        description:
          "Iraje Software participated in Empowering CXOs 2025 in Bangalore, connecting with cybersecurity and technology leaders to exchange perspectives on leadership, digital transformation, and enterprise security. The event provided a valuable platform for meaningful conversations around building resilient and future-ready organizations.",
      },
      {
        date: "03-05 Dec 2025",
        location: "Delhi",
        titleLines: ["DSCI AISS", "DELHI 2025"],
        images: [
          "/images/events/2025-12-03-dsci-aiss-delhi-1.png",
          "/images/events/2025-12-03-dsci-aiss-delhi-2.png",
        ],
        description:
          "Iraje Software participated in DSCI AISS 2025 in New Delhi, joining one of India's prominent cybersecurity forums for discussions on security leadership, privacy, emerging technologies, cyber resilience, and the evolving threat landscape. The event provided an opportunity to engage with security leaders and contribute to meaningful industry conversations.",
      },
      {
        date: "08 Nov 2025",
        location: "Mumbai",
        titleLines: ["Aspiring CXO Awards", "West Mumbai"],
        images: [
          "/images/events/2025-11-08-aca-west-mumbai-1.jpg",
          "/images/events/2025-11-08-aca-west-mumbai-2.jpg",
          "/images/events/2025-11-08-aca-west-mumbai-3.jpg",
          "/images/events/2025-11-08-aca-west-mumbai-4.jpg",
          "/images/events/2025-11-08-aca-west-mumbai-5.jpg",
          "/images/events/2025-11-08-aca-west-mumbai-6.jpg",
          "/images/events/2025-11-08-aca-west-mumbai-7.jpg",
          "/images/events/2025-11-08-aca-west-mumbai-8.jpg",
          "/images/events/2025-11-08-aca-west-mumbai-9.jpg",
        ],
        description:
          "Iraje Software returned to ACA - West 2025 in Mumbai, engaging with industry leaders and cybersecurity professionals on the challenges of securing today's enterprise environments. Discussions focused on privileged access, endpoint control, and identity security, making the event a valuable platform for knowledge sharing, networking, and meaningful industry conversations.",
      },
    ],

    2024: [
      {
        date: "20 Jul 2024",
        location: "Mumbai",
        titleLines: ["Mumbai Annual Conclave", "CIO Association"],
        images: [
          "/images/events/2024-07-20-cio-conclave-mumbai-1.png",
          "/images/events/2024-07-20-cio-conclave-mumbai-2.png",
        ],
        description:
          "Iraje Software was pleased to be part of ACA Mumbai 2024, engaging with cybersecurity leaders, technology professionals, and business decision-makers from across the region. The event provided an excellent platform to exchange insights on evolving enterprise security challenges, with discussions around Privileged Access Management, Endpoint Privilege Management, and Identity Security. It was a valuable opportunity to connect with industry peers, share expertise, and explore new approaches to building more secure and resilient digital environments.",
      },
      {
        date: "22 Oct 2024",
        location: "Mumbai",
        titleLines: ["Aspiring CXO Awards", "Mumbai"],
        images: [
          "/images/events/2024-10-22-aca-mumbai-1.jpg",
          "/images/events/2024-10-22-aca-mumbai-2.jpg",
          "/images/events/2024-10-22-aca-mumbai-3.jpg",
          "/images/events/2024-10-22-aca-mumbai-4.jpg",
          "/images/events/2024-10-22-aca-mumbai-5.jpg",
          "/images/events/2024-10-22-aca-mumbai-6.jpg",
        ],
        description:
          "Iraje Software participated in ACA Mumbai 2024, bringing together cybersecurity leaders, technology professionals, and business decision-makers from across the region. The event provided an engaging platform to discuss evolving enterprise security challenges, with conversations around Privileged Access Management, Endpoint Privilege Management, and Identity Security. It was a valuable opportunity for Iraje Software to connect with industry peers and share perspectives on building stronger and more secure digital environments.",
      },
    ],
  },
};

export default events;
