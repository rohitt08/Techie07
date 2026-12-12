import type { ProjectCategory, ProjectItem } from '../types/project';

export const CATEGORIES: ProjectCategory[] = [
  'All Drops',
  'Full-Stack Web',
  'React & Next.js',
  'Python & AI',
  'SaaS Kits',
];

export const FALLBACK_PROJECTS: ProjectItem[] = [
  {
    id: 'pizza-bite',
    title: 'Pizza Bite Full-Stack Food Ordering App',
    category: 'Full-Stack Web',
    version: 'v1.0',
    size: '7.6 MB',
    filename: 'Pizza-Bite.zip',
    priceInr: 1,
    tagline: 'Complete restaurant ordering storefront with cart, menu filters & checkout flow',
    tags: ['React', 'Node.js', 'Tailwind CSS'],
    files: [
      { path: 'README.md', size: '4.2 KB' },
      { path: '.env.example', size: '0.8 KB' },
      { path: 'package.json', size: '1.9 KB' },
    ],
  },
];
