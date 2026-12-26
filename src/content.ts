export type SkillGroup = { layer: string; title: string; items: string[] }
export type Job = { company: string; role: string; years: string; points: string[] }

export const person = {
  first: 'Shay',
  last: 'Elbaz',
  title: 'Software Engineering Team Lead',
  focus: 'React Native & Full-Stack',
  location: 'Herzliya, Israel',
}

export const summary = [
  'Hands-on engineering team lead and senior mobile/full-stack developer with 6+ years of experience delivering web and mobile applications for enterprise and public-sector clients.',
  'Experienced with React Native, React, Node.js and AWS, including complex troubleshooting, performance improvements and application integrations.',
]

// Order matches the phone's layers, front to back.
export const skills: SkillGroup[] = [
  { layer: 'Display glass', title: 'Mobile & Frontend', items: ['React Native', 'React', 'Flutter', 'Vue.js', 'iOS', 'Android'] },
  { layer: 'Logic board', title: 'Backend & Cloud', items: ['Node.js', 'Express', 'Python', 'MongoDB', 'SQL', 'AWS (EC2, S3)', 'Docker', 'Kubernetes', 'Terraform'] },
  { layer: 'Metal frame', title: 'Engineering & Leadership', items: ['Technical decision-making', 'Developer management', 'Delivery planning', 'Client collaboration', 'Performance optimization', 'Application integration'] },
  { layer: 'Battery & modules', title: 'Additional tools', items: ['JavaScript', '.NET', 'Azure', 'DigitalOcean', 'Claude', 'Copilot', 'Cursor'] },
]

export const jobs: Job[] = [
  {
    company: 'Matrix',
    role: 'Senior React Native Team Lead',
    years: '2025–2026',
    points: [
      'Directly managed 2 developers while staying hands-on in React Native.',
      'Prioritized daily work, made technical decisions, coordinated with clients, estimated effort and took part in release planning.',
      'Contributed with the team to apps for Israel Electric Corporation, Leumi Card and Ramat Gan Municipality, among others.',
      'Worked on performance, dependency upgrades, complex bugs, new features and integrations.',
    ],
  },
  {
    company: 'LS Technologies',
    role: 'Senior Full-Stack & Mobile Developer',
    years: '2021–2025',
    points: [
      'Developed web and mobile apps end to end with React, React Native and Node.js.',
      'Contributed to technical planning, project delivery and developer mentoring.',
      'Built and maintained cloud-backed functionality on AWS.',
    ],
  },
  {
    company: 'Bitin.co.il',
    role: 'Full-Stack Developer',
    years: '2020–2021',
    points: ['Developed functionality for a cryptocurrency trading platform and managed high-traffic WordPress websites.'],
  },
]

export const project = {
  name: 'Shavve',
  kind: 'Fitness & events app',
  text: 'Built React Native functionality and a Node.js backend on AWS as part of the project. The platform is reported to have 100,000+ active users.',
  note: 'The screen shown is an original illustration, not a product screenshot.',
}

export const wacue = {
  name: 'WaCue',
  kind: 'AI Chrome extension for WhatsApp Web',
  text: 'Designed, built and launched independently. It transcribes voice messages, suggests replies and summarizes chats, right inside WhatsApp Web. Live on the Chrome Web Store with 600+ users.',
  link: 'https://chromewebstore.google.com/detail/wacue/dehmmaadiipnlnicadfpoolffekncjpj',
  note: 'The chat shown is an original illustration, not a real conversation.',
}

export const klil = {
  name: 'Klil',
  kind: 'Mac menu bar app',
  text: 'Designed, built and launched independently in Swift. It shows which apps are slowing a Mac down and frees memory without a restart. Free and open source, in Hebrew and English.',
  link: 'https://shayelbaz1.github.io/klil/en/',
  note: 'The screen shown is an original illustration with made-up data. Klil runs on macOS.',
}

export const education = [
  { name: 'B.Sc. Computer Science', place: 'Ashkelon Academic College', years: '2016–2019' },
  { name: 'Full Stack Bootcamp', place: 'Coding Academy', years: '2020' },
]

export const languages = [
  { name: 'Hebrew', level: 'Native' },
  { name: 'English', level: 'Professional' },
  { name: 'Spanish', level: 'Fluent' },
  { name: 'French', level: 'Beginner' },
]

export const contact = {
  email: 'shaysha6@gmail.com',
  phone: '+972542040604',
  phoneLabel: '+972 54-204-0604',
  linkedin: 'https://www.linkedin.com/in/Shay-Elbaz',
  github: 'https://github.com/ShayElbaz1',
}
