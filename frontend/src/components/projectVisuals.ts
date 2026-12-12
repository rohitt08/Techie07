/**
 * Renders clean per-project UI previews in the 60-30-10 warm creator palette.
 */

const SCHEMATICS: Record<string, string> = {
  'pizza-bite': `
    <svg class="w-full h-full" viewBox="0 0 320 112" fill="none" aria-hidden="true">
      <rect x="16" y="16" width="166" height="80" rx="6" fill="#FFFFFF" stroke="rgba(26,25,23,0.12)"/>
      <text x="28" y="35" fill="#1A1917" font-family="JetBrains Mono, monospace" font-size="9">Menu Grid</text>
      <rect x="28" y="45" width="66" height="18" rx="4" fill="#F2EFE9"/>
      <rect x="102" y="45" width="66" height="18" rx="4" fill="#F2EFE9"/>
      <rect x="28" y="69" width="66" height="18" rx="4" fill="#F2EFE9"/>
      <rect x="102" y="69" width="66" height="18" rx="4" fill="#F2EFE9"/>
      <rect x="192" y="16" width="112" height="80" rx="6" fill="#FFFFFF" stroke="rgba(21,128,61,0.35)"/>
      <text x="204" y="35" fill="#6E6A63" font-family="JetBrains Mono, monospace" font-size="9">Order Ticket</text>
      <text x="204" y="54" fill="#1A1917" font-family="JetBrains Mono, monospace" font-size="9">2x Margherita</text>
      <text x="204" y="72" fill="#15803D" font-family="JetBrains Mono, monospace" font-size="9">Ready to run</text>
    </svg>
  `,
};

export function renderProjectSchematic(projectId: string): string {
  if (SCHEMATICS[projectId]) {
    return SCHEMATICS[projectId];
  }
  return `
    <svg class="w-full h-full" viewBox="0 0 320 112" fill="none" aria-hidden="true">
      <rect x="16" y="18" width="288" height="76" rx="6" fill="#FFFFFF" stroke="rgba(26,25,23,0.12)"/>
      <text x="28" y="40" fill="#1A1917" font-family="JetBrains Mono, monospace" font-size="9">src/index.ts</text>
      <text x="28" y="58" fill="#6E6A63" font-family="JetBrains Mono, monospace" font-size="9">package.json</text>
      <text x="28" y="76" fill="#15803D" font-family="JetBrains Mono, monospace" font-size="9">README.md</text>
    </svg>
  `;
}
