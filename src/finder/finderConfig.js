import { projects } from '../content.js';

export const finderTags = [
  ['Red', '#ff6961'], ['Orange', '#ffad49'], ['Yellow', '#ffd65a'],
  ['Green', '#69d778'], ['Blue', '#5ac8fa'], ['Purple', '#bf8df5'], ['Gray', '#9c9ca3'],
];

// Files can provide src, bytes, dimensions, updatedAt, tags, and links.
// A PDF uses kind: 'pdf' and a path such as src: '/media/resume.pdf'.
export const finderConfig = {
  id: 'projects', name: 'Projects', kind: 'folder',
  children: projects.map((project, index) => ({
    id: `project-${index}`,
    name: `${project.title}.app`,
    kind: 'app',
    description: project.description,
    year: project.year,
    image: project.image,
    alt: project.alt,
    tags: [['Blue'], ['Green'], ['Orange']][index] ?? [],
    stack: project.stack ?? [project.type],
    links: [
      ...(project.github ? [{ label: 'GitHub', url: project.github }] : []),
      ...(project.url ? [{ label: 'Live demo', url: project.url }] : []),
    ],
  })).concat([{ id: 'readme', name: 'README.md', kind: 'text', description: 'About this project collection.',
  text: '# Projects\n\nA collection of my experiments with embedded systems, automation, and circuits.',
  tags: ['Gray'] }])
};
