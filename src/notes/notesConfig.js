import { projects } from '../content.js';

export const notesConfig = [
  {
    id: 'bio', isProtected: true, folder: 'About Me', isPinned: true, title: 'Welcome & Bio', updatedAt: null,
    tags: ['career', 'photography'],
    contentBlocks: [
      { type: 'heading', text: 'Ethan Patel' },
      { type: 'paragraph', text: 'I’m a senior at NPA and have been admitted to study electrical engineering at Arizona State University’s Ira A. Fulton Schools of Engineering on the Tempe campus.' },
      { type: 'paragraph', text: 'I build web and desktop apps, and I use photography to document my trips and capture things that catch my eye. In my free time, I play Escape from Tarkov and Wardogs.' },
    ],
  },
  {
    id: 'architecture', folder: 'Case Studies', isPinned: true, title: 'Project Architecture Notes', updatedAt: null,
    tags: ['hardware', 'design'],
    contentBlocks: [
      { type: 'paragraph', text: 'A few starting points for exploring my code and hardware projects.' },
      ...projects.map(({ title, image, alt, type }) => ({ type: 'image', src: image, alt, text: title + ' · ' + type })),
    ],
  },
  {
    id: 'goals', isProtected: true, folder: 'Blog & Thoughts', isPinned: false, title: 'Reading & Goals', updatedAt: null,
    tags: ['hardware', 'career'],
    contentBlocks: [
      { type: 'heading', text: 'Topics to explore' },
      { type: 'check', text: 'Learn more about hardware design.' },
      { type: 'check', text: 'Explore how the next generation of microchips is built.' },
    ],
  },
  {
    id: 'experience', isProtected: true, folder: 'Tech Stack', isPinned: false, title: 'Experience & Tools', updatedAt: null,
    tags: ['career', 'web'],
    contentBlocks: [
      { type: 'bullet', text: 'Web development with HTML, CSS, JavaScript, and Python (Flask)' },
      { type: 'bullet', text: 'SQL and SQLite' },
      { type: 'bullet', text: 'Desktop applications with C# and WPF, plus familiarity with Windows internals and DLL injection' },
      { type: 'bullet', text: 'Basic familiarity with C and C++' },
      { type: 'code', text: 'HTML · CSS · JavaScript · Flask · SQLite · C# · WPF' },
    ],
  },
];
