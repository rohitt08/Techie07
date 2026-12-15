import type { ProjectCategory, ProjectItem } from '../types/project';

export const CATEGORIES: ProjectCategory[] = [
  'All Drops',
  'Website',
  'Claude',
  'GitHub',
];

export const FALLBACK_PROJECTS: ProjectItem[] = [
  {
    id: 'pizza-bite',
    title: 'Pizza Bite Full-Stack Food Ordering App',
    category: 'Website',
    version: 'v1.0',
    size: '7.6 MB',
    filename: 'Pizza-Bite.zip',
    priceInr: 49,
    tagline: 'Complete restaurant ordering storefront with cart, menu filters & checkout flow',
    tags: ['React', 'Node.js', 'Tailwind', 'Full Stack'],
    files: [
      { path: 'client/src/App.tsx', size: '5.2 KB' },
      { path: 'client/src/pages/Menu.tsx', size: '6.8 KB' },
      { path: 'client/src/components/CartDrawer.tsx', size: '4.1 KB' },
      { path: 'server/src/index.ts', size: '4.6 KB' },
      { path: 'server/src/routes/orders.ts', size: '3.9 KB' },
      { path: '.env.example', size: '0.7 KB' },
      { path: 'README.md', size: '2.4 KB' },
    ],
  },
];
