/**
 * Renders crisp per-project UI previews in the Soft Mint Studio palette.
 */

const SCHEMATICS: Record<string, string> = {
  'pizza-bite': `
    <svg class="w-full h-full" viewBox="0 0 320 112" fill="none" aria-hidden="true">
      <rect x="16" y="16" width="166" height="80" rx="8" fill="#FFFFFF" stroke="rgba(16,20,16,0.1)"/>
      <text x="28" y="35" fill="#101410" font-family="JetBrains Mono, monospace" font-size="9" font-weight="500">Menu Grid</text>
      <rect x="28" y="45" width="66" height="18" rx="4" fill="#DAE7C7"/>
      <rect x="102" y="45" width="66" height="18" rx="4" fill="#EEF3E5"/>
      <rect x="28" y="69" width="66" height="18" rx="4" fill="#EEF3E5"/>
      <rect x="102" y="69" width="66" height="18" rx="4" fill="#DAE7C7"/>
      <rect x="192" y="16" width="112" height="80" rx="8" fill="#FFFFFF" stroke="rgba(8,72,45,0.28)"/>
      <text x="204" y="35" fill="#5E5E61" font-family="JetBrains Mono, monospace" font-size="9">Order Ticket</text>
      <text x="204" y="54" fill="#101410" font-family="JetBrains Mono, monospace" font-size="9">2x Margherita</text>
      <text x="204" y="72" fill="#08482D" font-family="JetBrains Mono, monospace" font-size="9" font-weight="500">Ready to run</text>
    </svg>
  `,
};

export function renderProjectSchematic(projectId: string): string {
  if (SCHEMATICS[projectId]) {
    return SCHEMATICS[projectId];
  }
  return `
    <svg class="w-full h-full" viewBox="0 0 320 112" fill="none" aria-hidden="true">
      <rect x="16" y="18" width="288" height="76" rx="8" fill="#FFFFFF" stroke="rgba(16,20,16,0.1)"/>
      <text x="28" y="40" fill="#101410" font-family="JetBrains Mono, monospace" font-size="9">src/index.ts</text>
      <text x="28" y="58" fill="#5E5E61" font-family="JetBrains Mono, monospace" font-size="9">package.json</text>
      <text x="28" y="76" fill="#08482D" font-family="JetBrains Mono, monospace" font-size="9">README.md</text>
    </svg>
  `;
}
