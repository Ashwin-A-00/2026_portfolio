export interface WorkLink {
  label: string
  href: string
}

export interface Work {
  id: string
  title: string
  kind: string
  image?: string
  facts: readonly string[]
  links: readonly WorkLink[]
  draft?: boolean
  hook?: string
  what?: string
  role?: string
  stack?: readonly string[]
  tag?: string
}

export const works = [
  {
    id: "nit-calicut",
    title: "NIT Calicut",
    kind: "Research",
    facts: ["CAPE", "UNet + EfficientNet-B0", "88% accuracy at 27 px", "MAE 0.195 mm"],
    links: [{ label: "GitHub", href: "https://github.com/Ashwin-A-00/dental-xray-file-placement" }],
  },
  {
    id: "iit-palakkad",
    title: "IIT Palakkad",
    kind: "Research",
    facts: [
      "Explainable AI",
      "Counterfactuals: Wachter, DiCE, MCCE",
      "German Credit pipeline with OWL and SHACL",
    ],
    links: [],
  },
  {
    id: "nextstep",
    title: "NextStep",
    kind: "Product",
    facts: ["Placement prep for Indian BTech students"],
    links: [{ label: "GitHub", href: "https://github.com/Ashwin-A-00/NextStep" }],
  },
  { id: "qubiqon", title: "Qubiqon", kind: "ML internship", facts: [], links: [] },
  { id: "tedxcusat", title: "TEDxCUSAT", kind: "Frontend internship", facts: [], links: [] },
  { id: "hackathon", title: "", kind: "", facts: [], links: [], draft: true },
] satisfies readonly Work[]

export const helixWorks = [
  {
    id: "nextstep",
    title: "NextStep",
    kind: "Project",
    hook: "AI career path and skill-gap platform",
    what: "Helps users discover a career path, find skill gaps and track progress using AI recommendations. Built solo in a hackathon, won 2nd prize.",
    role: "Solo developer",
    stack: ["React", "TypeScript", "Tailwind CSS", "Gemini API"],
    facts: [],
    links: [
      { label: "NextStep", href: "https://github.com/Ashwin-A-00/NextStep" },
      { label: "V2", href: "https://github.com/Ashwin-A-00/NextStepV2" },
    ],
  },
  {
    id: "tedxcusat",
    title: "TEDxCUSAT",
    kind: "Experience",
    tag: "Frontend",
    hook: "Frontend developer for TEDxCUSAT",
    what: "Built the landing page and the live merch page for TEDxCUSAT with responsive, animated UI.",
    role: "Frontend Developer (Jul 2025-present)",
    stack: ["React", "TypeScript", "Tailwind CSS", "Framer Motion"],
    facts: [],
    links: [],
  },
  {
    id: "keltron",
    title: "Keltron",
    kind: "Internship",
    tag: "Flutter",
    hook: "Flutter internship at a Kerala Govt. undertaking",
    what: "Built a cross-platform weather app in Flutter using the OpenWeather API. Gained structured R&D and team workflow experience.",
    role: "Flutter Developer Intern (May-Jun 2024)",
    stack: ["Flutter", "Dart", "OpenWeather API"],
    facts: [],
    links: [],
  },
  {
    id: "qubiqon",
    title: "Qubiqon",
    kind: "Internship",
    tag: "ML",
    hook: "Real-time sign language detection",
    what: "Built a real-time sign language detection system: data collection, preprocessing, training, evaluation and live webcam inference.",
    role: "Machine Learning Intern (Jun-Jul 2025)",
    stack: ["Python", "TensorFlow", "OpenCV", "CNN"],
    facts: [],
    links: [],
  },
  {
    id: "alertkerala",
    title: "Alertkerala",
    kind: "Project",
    hook: "Real-time disaster alerts for Kerala",
    what: "Coordinates authorities and civilians during emergencies with real-time alerts.",
    role: "Developer",
    stack: ["React", "TypeScript"],
    facts: [],
    links: [{ label: "GitHub", href: "https://github.com/Ashwin-A-00/Alertkerala" }],
  },
  {
    id: "thira",
    title: "THIRA",
    kind: "Project",
    hook: "Coastal monitoring with real hardware",
    what: "Real-time coastal data dashboard fed by ESP32 and IR sensors. Sensor readings stream to a live React dashboard.",
    role: "Developer",
    stack: ["React", "TypeScript", "ESP32", "IR sensors"],
    facts: [],
    links: [{ label: "GitHub", href: "https://github.com/Ashwin-A-00/THIRA" }],
  },
] satisfies readonly Work[]

export const content = {
  showJapan: true,
  name: "Ashwin",
  nameParts: ["Ash", "win"] as const,
  issue: "No. 01",
  line: "I research, I ship, next stop Japan.",
  links: [
    { label: "Résumé", href: "#" },
    { label: "GitHub", href: "https://github.com/Ashwin-A-00" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/ashwina00/" },
  ],
  themeToDark: "Dark",
  themeToLight: "Light",
  heroAriaLabel: "Ashwin — introduction",
  hero: {
    eyebrow: "Final-year B.Tech IT · Batch of 2027 · Kochi",
    tagline: "I research, I build, I ship.",
    focus: "I work on computer vision, explainable AI and knowledge graphs.",
    primaryCta: "View projects",
    secondaryCta: "Résumé",
    researchLine: "Research: IIT Palakkad · NIT Calicut",
    coords: "Kochi 9.93° N, 76.27° E",
    scrollCue: "Scroll",
    landmarksLabel: "landmarks",
    rampLabel: "ASCII ramp",
  },
  portraitLightAlt: "Engraved portrait of Ashwin on light paper",
  portraitDarkAlt: "Engraved portrait of Ashwin on dark paper",
  proof: {
    ariaLabel: "Proof",
    items: [
      { value: 8.95, decimals: 2, label: "CGPA" },
      { value: 2, decimals: 0, label: "research internships" },
      { value: 3, decimals: 0, label: "industry internships" },
    ],
  },
  projectsBio: "Research and work across explainable AI, ML, frontend, and placement preparation.",
  projectsHeading: "Selected work",
  projectsRibbon: {
    greeting: "Selected",
    name: "Work",
    scrollHint: "Scroll to explore",
    navLabel: "Work navigation",
    nav: [
      { label: "Japan", href: "#japan" },
    ],
  },
  japan: {
    ariaLabel: "Next stop Japan",
    navLabel: "Japan section frames",
    frameCount: "06",
    fontFamily: '"Bodoni Moda", "Japan Noto Serif", "Yu Mincho", "Noto Serif CJK JP", serif',
    clocks: { kochi: "Kochi", yonago: "Yonago" },
    frames: [
      { nav: "Cover" },
      { nav: "Crown" },
      { nav: "Facts" },
      { nav: "Route" },
      { nav: "Bloom" },
      { nav: "Close" },
    ],
    cover: {
      company: "TOA Software",
      role: "Internship",
      word: "Yonago",
      route: "Kochi → Yonago",
      start: "From January 2027",
      title: "SAN'IN",
      jp: "山陰 · JAPAN",
      floats: [
        { position: "tl", text: "INDIA × JAPAN", prominent: true },
        { position: "sub", text: "SHIMANE / TOTTORI", prominent: true },
        { position: "tr", text: "2025 — 2026", prominent: true },
        { position: "bl", text: "TECHNOLOGY · CULTURE" },
        { position: "br", text: "JAN 30 — FEB 14", blue: true },
        { position: "bc", text: "Where technology meets culture" },
      ] as const,
    },
    facts: {
      left: ["EST", "1990", "APRIL", "JAPAN", "SOFTWARE"],
      centre: { word: "TOA", sub: "SOFTWARE", place: "YONAGO, JAPAN" },
      right: ["HQ", "JAPAN", "TOTTORI", "YONAGO", "IT SOLUTIONS"],
      bottom: "TECHNOLOGY. PEOPLE. POSSIBILITIES.",
    },
    route: { lines: ["Kochi", "to", "Yonago"] },
    bloom: { lines: ["Next", "stop", "Japan"] },
    close: { company: "TOA Software", place: "Yonago", year: "2027" },
  },
} as const
