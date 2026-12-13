/* All wording below comes from Nandana's own portfolio. Nothing here is invented. */

export const SECTION_IDS = ['top', 'about', 'education', 'interests', 'skills', 'work', 'experience', 'credentials', 'leadership', 'beyond', 'connect', 'contact'] as const;

export const NAV = [
  { id: 'about', label: 'About' },
  { id: 'education', label: 'Education' },
  { id: 'interests', label: 'Interests' },
  { id: 'skills', label: 'Skills' },
  { id: 'work', label: 'Projects' },
  { id: 'experience', label: 'Experience' },
  { id: 'credentials', label: 'Certificates' },
  { id: 'leadership', label: 'Leadership' },
  { id: 'beyond', label: 'Curiosity in Other Forms' },
  { id: 'contact', label: 'Contact' },
] as const;

export const EXPLORING = ['Artificial Intelligence', 'Machine Learning', 'Data Science', 'Computer Science Research', 'Cloud Computing', 'Web Development'];

export const GLANCE = [
  { n: 4, label: 'Projects' },
  { n: 9, label: 'Certificates' },
  { n: 5, label: 'Events and sessions' },
  { n: 1, label: 'First place' },
];

export const ABOUT = {
  big: "I'm a Computer Science student interested in exploring technology, research and creative possibilities.",
  paras: [
    'I enjoy learning unfamiliar concepts, experimenting with ideas and building meaningful digital experiences.',
    'My interests include Artificial Intelligence, Machine Learning, Data Science, research and software development. Beyond technology, I enjoy creative activities and exploring new ideas.',
    'My long-term ambition is to pursue higher studies and contribute to teaching and Computer Science research.',
  ],
  facts: ['B.Sc. Computer Science Honours', "St. Joseph's College (Autonomous), Devagiri", 'Kozhikode, Kerala, India', 'Expected graduation 2028'],
  words: ['Curious', 'Creative', 'Adaptable', 'Independent learner', 'Ambitious'],
};

export const EDUCATION = {
  steps: [
    { when: 'LP', title: 'Chelannur ALP School', body: 'Lower primary.' },
    { when: 'UP, SSLC and Higher Secondary', title: 'AKKR HSS for Girls, Chelannur', body: 'SSLC (Kerala Board): A+ in all 10 subjects, March 2023.' },
    { when: '2025–2028', title: 'B.Sc. Computer Science Honours', body: "St. Joseph's College (Autonomous), Devagiri, Kozhikode. Expected graduation 2028." },
  ],
  sgpa: [
    { v: 9.333, label: 'Semester 1 SGPA' },
    { v: 8.714, label: 'Semester 2 SGPA' },
  ],
  subjects: [
    'Fundamentals of Computers and Computational Thinking',
    'Introductory Statistics with R',
    'Mathematical Logic, Set Theory and Combinatorics',
    'Introduction to Graphic Design and Animation',
    'Python Programming',
    'Data Structures and Algorithms',
    'Computer Networks',
    'Database Management Systems',
    'Cloud Computing',
  ],
};

export const INTERESTS = [
  { name: 'Artificial Intelligence', note: 'AIKA, an AI-powered layover planner built at LAYOVER 2026. AI-assisted coding at TinkerHub, and the AI Community Meetup 2026.' },
  { name: 'Machine Learning', note: 'Skill level: Beginner.' },
  { name: 'Data Science', note: 'NPTEL Python for Data Science (78%) and Introductory Statistics with R.' },
  { name: 'Computer Science Research', note: 'My long-term ambition: higher studies, teaching and research.' },
  { name: 'Cloud Computing', note: 'NPTEL Cloud Computing (78%), and Cloud Computing in my degree.' },
  { name: 'Web Development', note: 'Python and Django certification (A+). DREVA and CRAVECADE are built with React, TypeScript and Vite.' },
  { name: 'Software Development', note: 'Projects: AIKA, DREVA, CRAVECADE.' },
];

export interface SkillGroup { title: string; items: [string, string][] }
export const SKILL_GROUPS: SkillGroup[] = [
  { title: 'Programming and development', items: [['Python', 'Basic'], ['C', 'Basic'], ['HTML', 'Beginner'], ['Django', 'Beginner']] },
  { title: 'Data and computing', items: [['Python for Data Science', 'Basic'], ['NumPy', 'Beginner'], ['Machine Learning', 'Beginner'], ['DBMS', 'Beginner'], ['MySQL', 'Beginner'], ['Cloud Computing', 'Beginner'], ['R', 'Beginner'], ['RStudio', 'Beginner']] },
  { title: 'Tools', items: [['VS Code', 'Used'], ['Figma', 'Used'], ['Canva', 'Used'], ['GitHub', 'Used']] },
];
export type ProjectKey = 'aika' | 'crav' | 'dreva' | 'way';

export interface Project {
  key: ProjectKey;
  name: string;
  sub: string;
  short: string;
  status: string;
  live?: boolean;
  desc: string;
  facts: [string, string][];
  features: string[];
  tech: string[];
  url?: string;
}

export const PROJECTS: Project[] = [
  {
    key: 'aika', name: 'AIKA', sub: 'Explore on Time', short: 'Live', status: 'Live', live: true,
    desc: 'An AI-powered layover planner developed during LAYOVER 2026. It helps travellers make better use of their available layover time.',
    facts: [['Status', 'Developed during hackathon'], ['Event', 'LAYOVER 2026'], ['Team', 'With Pavan A.K.']],
    features: ['Built with teammate Pavan A.K.', 'Explored AI-powered travel planning and problem-solving'],
    tech: [], url: 'https://aika-iota.vercel.app/',
  },
  {
    key: 'dreva', name: 'DREVA', sub: 'A World Beyond the Living', short: 'Live', status: 'Completed, functional project', live: true,
    desc: 'A fictional supernatural civilization platform where ghosts have their own identities, homes, territories and occupations. It began at the Friends of Figma Kozhikode Make-a-thon 2026 (Halloween Edition). UI/UX refinement is still planned.',
    facts: [['Status', 'Completed, functional'], ['Event', 'Make-a-thon 2026'], ['Stack', 'React, TypeScript, Vite']],
    features: ['Soul ID', 'AfterHome', 'HauntMap', 'AfterJobs', 'Civilization census', 'Eternal Chronicle'],
    tech: ['React', 'TypeScript', 'Vite', 'Figma'], url: 'https://dreva-supernatural-civilization.vercel.app/',
  },
  {
    key: 'crav', name: 'CRAVecADE', sub: '', short: 'In development', status: 'In development',
    desc: 'A food discovery and decision-making platform for people who struggle to decide what or where to eat. It is not a food delivery app.',
    facts: [['Status', 'In development'], ['Stack', 'React, TypeScript, Vite'], ['Link', 'Not public yet']],
    features: ['Mystery Mode', 'Group Mode', 'Food discovery', 'Personalised recommendations', 'Interactive food experiences', 'Manual location selection', 'Multiple named saved locations'],
    tech: ['React', 'TypeScript', 'Vite', 'Figma'],
  },
  {
    key: 'way', name: 'WAYLEAVE', sub: '', short: 'Concept', status: 'Concept stage',
    desc: 'An international mystery travel brand and digital experience concept: a premium travel experience centred on mystery, exploration and destination discovery.',
    facts: [['Status', 'Concept stage'], ['Tools', 'Figma, UI/UX design'], ['Link', 'Not public yet']],
    features: ['Mystery travel', 'Destination discovery', 'Premium branding', 'UI/UX design'],
    tech: ['Figma', 'UI/UX Design'],
  },
];

export interface Experience { tag: string; title: string; body: string; win?: boolean }
export const EXPERIENCE: Experience[] = [
  { tag: 'Hackathon participation', title: 'LAYOVER 2026', body: 'Teamed up with Pavan A.K. to build AIKA, an AI-powered layover planner. Brainstorming, ideation and learning through building.' },
  { tag: 'Make-a-thon participation', title: 'Friends of Figma Kozhikode, Make-a-thon 2026', body: 'Halloween Edition. Worked on DREVA, a fictional supernatural civilization platform: UI/UX design and imaginative world-building.' },
  { tag: 'First place', title: 'TinkerHub Vibe Coding', win: true, body: 'With a teammate, redesigned a simple game into a Halloween-themed Candy Crush version using AI-assisted development tools. Teamwork, creative coding and rapid prototyping.' },
  { tag: 'Meetup attendance', title: 'AI Community Meetup 2026, Farook College', body: 'Attended the meetup featuring speaker Sunith V S (Truevibecoder). AI learning, networking and inspiration.' },
  { tag: 'Technical sessions', title: "TinkerHub Sessions 1 and 2, St. Joseph's College", body: 'Participated in both sessions on 29 July 2025.' },
];

export interface Cert { id: string; title: string; issuer: string; detail: string; grade?: string }
export const CERTS: Cert[] = [
  { id: 'py', title: 'Python for Data Science', issuer: 'NPTEL / SWAYAM, IIT Madras', grade: 'Elite + Silver, 78%', detail: 'Jan–Feb 2026. Four-week course, 2 recommended credits.' },
  { id: 'cl', title: 'Cloud Computing', issuer: 'NPTEL / SWAYAM, IIT Kharagpur', grade: 'Elite + Silver, 78%', detail: 'Jul–Oct 2026. Twelve-week course, 4 recommended credits.' },
  { id: 'dj', title: 'Python and Django: Crafting Modern Web Applications', issuer: "St. Joseph's College (Autonomous) with One Team Solutions EdTech", grade: 'A+ grade', detail: 'Academic year 2025–26. Twelve-week certification.' },
  { id: 'bls', title: 'Basic Life Support (BLS) course', issuer: 'Aster MIMS, Calicut. Aster Medical Simulation Centre', detail: "Attended at St. Joseph's College on 18 February 2026." },
];

export interface Role { title: string; body: string }
export const LEADERSHIP: Role[] = [
  { title: 'Guide Captain', body: 'Served as Guide Captain during higher secondary.' },
  { title: 'Junior Red Cross', body: 'C-Level Certificate, 46/50 marks (exam held 30 January 2023). Participated in the District Seminar on 28 January 2023 at PVS HSS, Eranhikkal.'  },
  { title: 'Nanmamudra', body: "Awarded for meritorious services in the Chief Minister's Shield Competition under Kerala State Bharat Scouts and Guides, 2023–25."  },
  { title: 'Disha Volunteer Training Program', body: 'Participated, and supported school students with basic English and Mathematics.' },
  { title: 'SIR Digital Empowerment Drive', body: "Certificate of participation from the Department of Computer Science, St. Joseph's College, 19 November 2025."  },
];

