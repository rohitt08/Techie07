/**
 * Renders distinct per-project technical architecture schematics inside card preview slots.
 * All geometry and text bounds stay strictly padded inside each container frame.
 */

const SCHEMATICS: Record<string, string> = {
  'saas-razorpay-kit': `
    <svg class="w-full h-full" viewBox="0 0 320 112" fill="none" aria-hidden="true">
      <rect x="14" y="18" width="84" height="32" rx="6" fill="#13161B" stroke="rgba(238,240,245,0.14)"/>
      <text x="56" y="37" text-anchor="middle" fill="#A3A9B8" font-family="JetBrains Mono, monospace" font-size="9">App Router</text>
      <path d="M98 34h18" stroke="rgba(238,240,245,0.22)" stroke-width="1.2"/>
      <rect x="116" y="18" width="96" height="32" rx="6" fill="#1B1F26" stroke="rgba(184,242,39,0.45)"/>
      <circle cx="127" cy="34" r="2.5" fill="#B8F227"/>
      <text x="136" y="37" fill="#EEF0F5" font-family="JetBrains Mono, monospace" font-size="9">HMAC Verify</text>
      <path d="M212 34h18" stroke="rgba(238,240,245,0.22)" stroke-width="1.2"/>
      <rect x="230" y="18" width="76" height="32" rx="6" fill="#13161B" stroke="rgba(238,240,245,0.14)"/>
      <text x="268" y="37" text-anchor="middle" fill="#A3A9B8" font-family="JetBrains Mono, monospace" font-size="9">Wallet RLS</text>
      <rect x="14" y="66" width="292" height="28" rx="6" fill="#13161B" stroke="rgba(238,240,245,0.08)"/>
      <text x="24" y="83" fill="#8B92A3" font-family="JetBrains Mono, monospace" font-size="9">POST /api/razorpay/verify</text>
      <text x="296" y="83" text-anchor="end" fill="#4CC38A" font-family="JetBrains Mono, monospace" font-size="9">200 OK</text>
    </svg>
  `,
  'webgl-3d-portfolio': `
    <svg class="w-full h-full" viewBox="0 0 320 112" fill="none" aria-hidden="true">
      <rect x="28" y="24" width="60" height="64" rx="6" fill="#13161B" stroke="rgba(238,240,245,0.1)" transform="rotate(-5 58 56)"/>
      <rect x="232" y="24" width="60" height="64" rx="6" fill="#13161B" stroke="rgba(238,240,245,0.1)" transform="rotate(5 262 56)"/>
      <rect x="96" y="14" width="128" height="84" rx="8" fill="#1B1F26" stroke="rgba(238,240,245,0.22)"/>
      <path d="M112 34h96M112 48h64" stroke="rgba(238,240,245,0.24)" stroke-width="1.5" stroke-linecap="round"/>
      <rect x="112" y="64" width="96" height="20" rx="4" fill="#13161B" stroke="rgba(184,242,39,0.4)"/>
      <text x="160" y="77" text-anchor="middle" fill="#B8F227" font-family="JetBrains Mono, monospace" font-size="8.5">3D Stage z:+100px</text>
    </svg>
  `,
  'rag-citation-engine': `
    <svg class="w-full h-full" viewBox="0 0 320 112" fill="none" aria-hidden="true">
      <rect x="16" y="16" width="112" height="80" rx="6" fill="#13161B" stroke="rgba(238,240,245,0.14)"/>
      <path d="M28 32h72M28 46h86M28 60h64M28 74h78" stroke="rgba(238,240,245,0.22)" stroke-width="1.5" stroke-linecap="round"/>
      <rect x="26" y="54" width="68" height="12" rx="3" fill="rgba(184,242,39,0.16)" stroke="rgba(184,242,39,0.45)"/>
      <path d="M128 60C154 60 154 42 178 42" stroke="#B8F227" stroke-width="1.4" stroke-dasharray="3 3"/>
      <rect x="178" y="20" width="126" height="72" rx="6" fill="#1B1F26" stroke="rgba(238,240,245,0.16)"/>
      <text x="190" y="38" fill="#B8F227" font-family="JetBrains Mono, monospace" font-size="9">FAISS top_k [p.14]</text>
      <path d="M190 52h100M190 66h78M190 80h88" stroke="rgba(238,240,245,0.25)" stroke-width="1.4" stroke-linecap="round"/>
    </svg>
  `,
  'mern-digital-vault': `
    <svg class="w-full h-full" viewBox="0 0 320 112" fill="none" aria-hidden="true">
      <rect x="16" y="20" width="128" height="72" rx="6" fill="#13161B" stroke="rgba(238,240,245,0.14)"/>
      <text x="26" y="38" fill="#8B92A3" font-family="JetBrains Mono, monospace" font-size="9">orders</text>
      <text x="26" y="56" fill="#EEF0F5" font-family="JetBrains Mono, monospace" font-size="9">status: PAID</text>
      <text x="26" y="74" fill="#B8F227" font-family="JetBrains Mono, monospace" font-size="9">ttl: 900s</text>
      <path d="M144 56h28" stroke="rgba(238,240,245,0.28)" stroke-width="1.3"/>
      <rect x="172" y="20" width="132" height="72" rx="6" fill="#1B1F26" stroke="rgba(238,240,245,0.16)"/>
      <circle cx="186" cy="36" r="2.5" fill="#4CC38A"/>
      <text x="194" y="39" fill="#EEF0F5" font-family="JetBrains Mono, monospace" font-size="9">R2 Vault</text>
      <text x="184" y="58" fill="#A3A9B8" font-family="JetBrains Mono, monospace" font-size="9">X-Amz-Expires=900</text>
      <text x="184" y="75" fill="#8B92A3" font-family="JetBrains Mono, monospace" font-size="9">bucket: private</text>
    </svg>
  `,
  'cloudflare-upi-gate': `
    <svg class="w-full h-full" viewBox="0 0 320 112" fill="none" aria-hidden="true">
      <rect x="16" y="18" width="288" height="76" rx="6" fill="#13161B" stroke="rgba(238,240,245,0.14)"/>
      <text x="28" y="38" fill="#8B92A3" font-family="JetBrains Mono, monospace" font-size="9">GET  /api/catalog</text>
      <text x="28" y="56" fill="#EEF0F5" font-family="JetBrains Mono, monospace" font-size="9">POST /api/verify-payment</text>
      <text x="28" y="74" fill="#B8F227" font-family="JetBrains Mono, monospace" font-size="9">PUT  D1.orders + R2.presign</text>
      <rect x="234" y="42" width="58" height="20" rx="4" fill="#1B1F26" stroke="rgba(184,242,39,0.4)"/>
      <text x="263" y="55" text-anchor="middle" fill="#B8F227" font-family="JetBrains Mono, monospace" font-size="8.5">SHA256</text>
    </svg>
  `,
  'exam-proctor-realtime': `
    <svg class="w-full h-full" viewBox="0 0 320 112" fill="none" aria-hidden="true">
      <rect x="16" y="16" width="288" height="80" rx="6" fill="#13161B" stroke="rgba(238,240,245,0.14)"/>
      <text x="28" y="34" fill="#8B92A3" font-family="JetBrains Mono, monospace" font-size="9">Attempt Latency</text>
      <text x="292" y="34" text-anchor="end" fill="#EEF0F5" font-family="JetBrains Mono, monospace" font-size="9">00:44:18</text>
      <rect x="28" y="58" width="22" height="24" rx="2" fill="#2A303B"/>
      <rect x="58" y="48" width="22" height="34" rx="2" fill="#2A303B"/>
      <rect x="88" y="54" width="22" height="28" rx="2" fill="#2A303B"/>
      <rect x="118" y="44" width="22" height="38" rx="2" fill="#2A303B"/>
      <rect x="148" y="50" width="22" height="32" rx="2" fill="#2A303B"/>
      <rect x="178" y="40" width="22" height="42" rx="2" fill="#B8F227"/>
      <rect x="208" y="60" width="22" height="22" rx="2" fill="#2A303B"/>
      <rect x="238" y="52" width="22" height="30" rx="2" fill="#2A303B"/>
      <rect x="268" y="64" width="22" height="18" rx="2" fill="#2A303B"/>
    </svg>
  `,
  'pizza-bite': `
    <svg class="w-full h-full" viewBox="0 0 320 112" fill="none" aria-hidden="true">
      <rect x="16" y="16" width="166" height="80" rx="6" fill="#13161B" stroke="rgba(238,240,245,0.14)"/>
      <text x="28" y="35" fill="#EEF0F5" font-family="JetBrains Mono, monospace" font-size="9">Menu Grid</text>
      <rect x="28" y="45" width="66" height="18" rx="4" fill="#1B1F26"/>
      <rect x="102" y="45" width="66" height="18" rx="4" fill="#1B1F26"/>
      <rect x="28" y="69" width="66" height="18" rx="4" fill="#1B1F26"/>
      <rect x="102" y="69" width="66" height="18" rx="4" fill="#1B1F26"/>
      <rect x="192" y="16" width="112" height="80" rx="6" fill="#1B1F26" stroke="rgba(184,242,39,0.4)"/>
      <text x="204" y="35" fill="#8B92A3" font-family="JetBrains Mono, monospace" font-size="9">Order Ticket</text>
      <text x="204" y="54" fill="#EEF0F5" font-family="JetBrains Mono, monospace" font-size="9">2x Margherita</text>
      <text x="204" y="72" fill="#B8F227" font-family="JetBrains Mono, monospace" font-size="9">Verified Test</text>
    </svg>
  `,
};

export function renderProjectSchematic(projectId: string): string {
  if (SCHEMATICS[projectId]) {
    return SCHEMATICS[projectId];
  }
  return `
    <svg class="w-full h-full" viewBox="0 0 320 112" fill="none" aria-hidden="true">
      <rect x="16" y="18" width="288" height="76" rx="6" fill="#13161B" stroke="rgba(238,240,245,0.14)"/>
      <text x="28" y="40" fill="#EEF0F5" font-family="JetBrains Mono, monospace" font-size="9">src/index.ts</text>
      <text x="28" y="58" fill="#8B92A3" font-family="JetBrains Mono, monospace" font-size="9">package.json</text>
      <text x="28" y="76" fill="#B8F227" font-family="JetBrains Mono, monospace" font-size="9">README.md</text>
    </svg>
  `;
}
