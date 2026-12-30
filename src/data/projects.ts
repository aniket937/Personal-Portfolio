export const visuals = [
  "City",
  "Terrain",
  "Recruitment",
  "Repositories",
  "Face",
] as const;
export const projectScenes = [2, 3, 4, 5, 13] as const;
export const projects = [
  {
    slug: "nivaranam",
    name: "Nivaranam",
    repo: "https://github.com/aniket937/Project-Nivaranam",
    brief: "Civic issue reporting",
    category: "Computer Vision · Civic Technology",
    overview:
      "Citizens report infrastructure problems and local authorities manage the complaints.",
    problem:
      "Photos of potholes, road cracks, garbage and waterlogging arrive without a consistent description of the issue.",
    role: "I led Team Concordia at the Smart India Hackathon 2025 Grand Finale.",
    solution:
      "Pair the citizen’s report with visual detection so the complaint carries a suggested issue category.",
    architecture:
      "A Flutter reporting interface connects to a Python service through FastAPI. YOLOv11 identifies infrastructure issues in the submitted imagery.",
    tools: "YOLOv11 · Python · FastAPI · Flutter · Computer Vision",
  },
  {
    slug: "cropiq",
    name: "CropIQ",
    repo: "https://github.com/aniket937/CropiQ",
    brief: "Crop insurance intelligence",
    category: "Geospatial AI · Agricultural Technology · Blockchain",
    overview:
      "Satellite imagery and weather data help identify crop damage and assess insurance claims.",
    problem:
      "A single field inspection can miss how crop health changes over time and across neighboring plots.",
    role: "I designed the crop monitoring and insurance assessment platform.",
    solution:
      "Combine observations from space with local weather conditions to identify potential damage and estimate agricultural losses.",
    architecture:
      "Field observations feed a crop health assessment. Loss estimates support automated claim assessment with a separate privacy-preserving verification step.",
    tools: "Satellite imagery · Weather data · Geospatial AI · Blockchain",
  },
  {
    slug: "getme",
    name: "GetMe.ai",
    repo: "https://github.com/aniket937/getme-ai",
    brief: "Campus recruitment",
    category: "Campus Recruitment · Centralised Platform",
    overview:
      "Students, colleges and companies coordinate campus recruitment in one place.",
    problem:
      "A student may apply to several companies while the placement office tracks each drive and recruiters review applications.",
    role: "I developed GetMe.ai to bring these three sides of campus hiring together.",
    solution:
      "Students share their profiles, colleges coordinate placements and companies compare candidates against open roles.",
    architecture:
      "A central recruitment system connects student profiles with company requirements. Résumé analysis, candidate ranking and skill-gap assessment support the review process.",
    tools: "Résumé analysis · Candidate ranking · Skill-gap assessment",
  },
  {
    slug: "grid-dev",
    name: "griD.dev",
    repo: "https://github.com/aniket937/grid.dev",
    brief: "Decentralised code hosting",
    category: "Blockchain · Decentralised Developer Infrastructure",
    overview:
      "A decentralised code hosting platform where developers share encrypted repositories, track versions and register ownership.",
    problem:
      "Storing versions of code and recording who owns them are separate tasks that need a common identity.",
    role: "I developed the decentralised repository and integrated wallet authentication, version management and ownership registration.",
    solution:
      "Give developers a CLI workflow to store code, manage versions and register their work using a wallet.",
    architecture:
      "Web3 authenticates the developer. The repository uses IPFS for storage and MongoDB for metadata. Story Protocol handles intellectual property registration.",
    tools: "IPFS · MongoDB · Web3 · Story Protocol · CLI",
  },
  {
    slug: "forensic-face",
    name: "Forensic Face Reconstruction & Identification System",
    brief: "Text to portrait",
    repo: "https://github.com/aniket937/Forensic-Face-Construction",
    category: "Natural Language Processing · Forensic Imaging",
    overview:
      "An officer can describe a face in plain language, review a front-facing 2D portrait and refine individual features by editing the description.",
    problem:
      "A witness might describe wide-set eyes or a narrow jaw. Translating those observations into a consistent sketch takes time and depends on how the witness and artist interpret each other.",
    role: "I built the React interface and FastAPI endpoints, worked on facial attribute extraction and wrote the rules that map each feature to its size, position, spacing and angle. I also integrated portrait generation and the review workflow.",
    solution:
      "Users can revise a description and regenerate the face. An anonymous workflow uses a unique reference ID without linking the portrait to a case. The portrait is an investigative aid. Identity verification and similarity matching remain future work.",
    architecture:
      "FastAPI passes the description to a BERT-based model. The system validates and normalises the extracted attribute-value pairs, then applies custom mapping rules to assemble the facial features into a 2D portrait.",
    tools: "React · TypeScript · Tailwind CSS · Python · FastAPI · BERT",
  },
];
export const nav = [
  "Home",
  "Work",
  "Research",
  "About me",
  "Skills",
  "Contact",
];
export const gallery = projects.map((p) => "/work/show/" + p.slug);
export const details = projects.map((p) => "/work/" + p.slug);
export const scenes = [
  "/",
  "/work",
  ...gallery.slice(0, 4),
  "/research",
  "/about-me",
  "/skills",
  "/contact",
  "/github",
  "/work-experience",
  "/achievements",
  ...gallery.slice(4),
];
export function scene(path: string) {
  return details.includes(path)
    ? projectScenes[details.indexOf(path)]
    : Math.max(0, scenes.indexOf(path));
}
