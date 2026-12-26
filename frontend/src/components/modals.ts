import gsap from 'gsap';
import {
  createServerOrder,
  recoverServerDownload,
  triggerArchiveDownload,
  verifyServerPayment,
} from '../lib/api';
import type { ProjectItem, UnlockedVaultEntry } from '../types/project';
import { escapeHtml } from './cardHelpers';
import { iconSvg } from './icons';

interface RazorpayCheckoutInstance {
  open: () => void;
}

interface RazorpayConstructor {
  new (options: Record<string, unknown>): RazorpayCheckoutInstance;
}

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor;
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function launchUnlockConfetti(): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#08482D', '#2D7A56', '#DAE7C7', '#101410'];
  const container = document.createElement('div');
  container.setAttribute('aria-hidden', 'true');
  container.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:60;overflow:hidden;';
  document.body.appendChild(container);

  for (let i = 0; i < 28; i++) {
    const piece = document.createElement('span');
    const size = 6 + Math.random() * 5;
    const x = 40 + Math.random() * 20;
    const dx = (Math.random() - 0.5) * 320;
    const dy = -120 - Math.random() * 180;
    const rot = Math.random() * 360;
    piece.style.cssText = `
      position:absolute;left:${x}vw;top:48vh;width:${size}px;height:${size}px;
      border-radius:2px;background:${colors[i % colors.length]};opacity:1;
      transition:transform 900ms cubic-bezier(0.22,1,0.36,1),opacity 900ms ease-out;
    `;
    container.appendChild(piece);
    requestAnimationFrame(() => {
      piece.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${rot}deg)`;
      piece.style.opacity = '0';
    });
  }

  window.setTimeout(() => container.remove(), 1000);
}

function formatInrDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

function isLegacyExpiringUrl(url: string): boolean {
  return !url || url.includes('r2.cloudflarestorage.com') || url.includes('&exp=');
}

export class StorefrontModals {
  private currentCheckoutProject: ProjectItem | null = null;
  private currentReceiptToken = '';

  constructor(
    private getProjects: () => ProjectItem[],
    private getVaultEntries: () => UnlockedVaultEntry[],
    private onUnlocked: (entry: UnlockedVaultEntry) => void,
    private showToast: (msg: string) => void
  ) {
    this.bindStaticModalEvents();
  }

  private bindStaticModalEvents(): void {
    ['checkoutModal', 'receiptModal'].forEach((id) => {
      const el = document.getElementById(id);
      el?.addEventListener('click', (e) => {
        if (e.target === el) {
          this.closeModal(id);
        }
      });
    });

    document.getElementById('vaultDrawerBackdrop')?.addEventListener('click', () => {
      this.closeVaultDrawer();
    });

    document.getElementById('vaultDrawerPanel')?.addEventListener('click', (e) => {
      e.stopPropagation();
    });

    document.getElementById('closeCheckoutBtn')?.addEventListener('click', () => this.closeCheckoutModal());
    document.getElementById('chkCloseBtn')?.addEventListener('click', () => this.closeCheckoutModal());
    document.getElementById('chkCancelBtn')?.addEventListener('click', () => this.closeCheckoutModal());
    document.getElementById('chkContinueBrowsingBtn')?.addEventListener('click', () => this.closeCheckoutModal());
    document.getElementById('closeVaultDrawerBtn')?.addEventListener('click', () => this.closeVaultDrawer());
    document.getElementById('closeReceiptBtn')?.addEventListener('click', () => this.closeModal('receiptModal'));
    document.getElementById('rcptCopyTokenBtn')?.addEventListener('click', async () => {
      if (!this.currentReceiptToken) return;
      try {
        await navigator.clipboard.writeText(this.currentReceiptToken);
        this.showToast('Receipt token copied');
      } catch {
        this.showToast('Copy failed');
      }
    });

    ['upi', 'card', 'net'].forEach((method) => {
      document.getElementById(`tabBtn-${method}`)?.addEventListener('click', () => {
        this.selectCheckoutMethod(method as 'upi' | 'card' | 'net');
      });
    });

    document.getElementById('chkPaySubmitBtn')?.addEventListener('click', () => {
      void this.handlePayAndUnlock();
    });

    document.getElementById('printReceiptBtn')?.addEventListener('click', () => {
      window.print();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      ['checkoutModal', 'receiptModal'].forEach((id) => this.closeModal(id));
      this.closeVaultDrawer();
    });
  }

  private openModal(id: string): void {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('hidden');
    el.classList.add('flex');
  }

  private closeModal(id: string): void {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('hidden');
    el.classList.remove('flex');
  }

  openCheckoutModal(projectId: string): void {
    const proj = this.getProjects().find((p) => p.id === projectId);
    if (!proj) return;

    this.currentCheckoutProject = proj;

    void loadRazorpayScript();

    (document.getElementById('chkProjectTitle') as HTMLElement).textContent = proj.title;
    (document.getElementById('chkFileInfo') as HTMLElement).textContent = `${proj.filename} • ${proj.size}`;
    (document.getElementById('chkAmountHeader') as HTMLElement).textContent = `₹${proj.priceInr}`;
    (document.getElementById('chkSubmitLabel') as HTMLElement).textContent = 'Pay Now';

    const errBanner = document.getElementById('chkErrorBanner');
    if (errBanner) {
      errBanner.textContent = '';
      errBanner.classList.add('hidden');
    }

    document.getElementById('chkStepPay')?.classList.remove('hidden');
    document.getElementById('chkStepVerify')?.classList.add('hidden');
    document.getElementById('chkStepSuccess')?.classList.add('hidden');
    this.selectCheckoutMethod('upi');
    this.openModal('checkoutModal');
  }

  closeCheckoutModal(): void {
    this.closeModal('checkoutModal');
  }

  private selectCheckoutMethod(method: 'upi' | 'card' | 'net'): void {
    (['upi', 'card', 'net'] as const).forEach((key) => {
      const btn = document.getElementById(`tabBtn-${key}`);
      const panel = document.getElementById(`tabPanel-${key}`);
      if (!btn || !panel) return;
      if (key === method) {
        btn.className = 'filter-tab active h-11 sm:h-9 text-xs cursor-pointer';
        panel.classList.remove('hidden');
      } else {
        btn.className = 'filter-tab h-11 sm:h-9 text-xs cursor-pointer';
        panel.classList.add('hidden');
      }
    });
  }

  private showCheckoutError(message: string): void {
    document.getElementById('chkStepPay')?.classList.remove('hidden');
    document.getElementById('chkStepVerify')?.classList.add('hidden');
    document.getElementById('chkStepSuccess')?.classList.add('hidden');
    const errBanner = document.getElementById('chkErrorBanner');
    if (errBanner) {
      errBanner.textContent = message;
      errBanner.classList.remove('hidden');
    }
  }

  private async handlePayAndUnlock(): Promise<void> {
    const proj = this.currentCheckoutProject;
    if (!proj) return;

    const emailInput = document.getElementById('chkBuyerEmail') as HTMLInputElement | null;
    const buyerEmail = emailInput?.value.trim() || undefined;

    const stepPay = document.getElementById('chkStepPay');
    const stepVerify = document.getElementById('chkStepVerify');
    const headline = document.getElementById('verifyHeadline');
    const subline = document.getElementById('verifySubline');
    const orderTag = document.getElementById('verifyOrderTag');

    document.getElementById('chkErrorBanner')?.classList.add('hidden');
    stepPay?.classList.add('hidden');
    stepVerify?.classList.remove('hidden');
    if (headline) headline.textContent = 'Creating Razorpay order';
    if (subline) subline.textContent = `Checking server price for ${proj.id}`;

    try {
      const order = await createServerOrder(proj.id, buyerEmail);
      if (orderTag) orderTag.textContent = order.orderId;

      if (!order.keyId) {
        throw new Error('Payment gateway key is unavailable.');
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        throw new Error('Unable to load Razorpay Checkout.');
      }

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'Techie07',
        image: `${window.location.origin}/assets/techie07-new-character.webp`,
        description: `${proj.title} (${proj.version})`,
        order_id: order.orderId,
        prefill: { email: buyerEmail || '' },
        theme: { color: '#15803D' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          await this.completeServerVerification(proj, response);
        },
        modal: {
          ondismiss: () => {
            this.showCheckoutError('Checkout closed before payment completed.');
          },
        },
      });
      rzp.open();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Payment failed';
      this.showCheckoutError(msg);
    }
  }

  private async completeServerVerification(
    proj: ProjectItem,
    payload: {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    }
  ): Promise<void> {
    const headline = document.getElementById('verifyHeadline');
    const subline = document.getElementById('verifySubline');
    if (headline) headline.textContent = 'Verifying payment';
    if (subline) subline.textContent = 'Confirming signature with Razorpay';

    try {
      const verified = await verifyServerPayment(payload);
      const entry: UnlockedVaultEntry = {
        projectId: proj.id,
        title: proj.title,
        filename: verified.filename,
        size: proj.size,
        orderId: verified.orderId,
        paymentId: verified.paymentId,
        receiptToken: verified.receiptToken,
        downloadUrl: verified.downloadUrl,
        amountInr: verified.amountInr,
        paidAt: verified.paidAt,
      };

      this.onUnlocked(entry);
      this.renderCheckoutSuccess(entry);
      this.showToast(`Unlocked ${entry.filename}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Signature verification failed';
      this.showCheckoutError(msg);
    }
  }

  private renderCheckoutSuccess(entry: UnlockedVaultEntry): void {
    document.getElementById('chkStepVerify')?.classList.add('hidden');
    document.getElementById('chkStepSuccess')?.classList.remove('hidden');
    launchUnlockConfetti();

    (document.getElementById('signedUrlDisplay') as HTMLElement).textContent = entry.downloadUrl;
    (document.getElementById('chkReceiptTokenText') as HTMLElement).textContent = entry.receiptToken;
    (document.getElementById('downloadRealZipLabel') as HTMLElement).textContent = `Download ${entry.filename}`;

    const copyBtn = document.getElementById('copyReceiptTokenBtn');
    if (copyBtn) {
      copyBtn.onclick = async () => {
        await navigator.clipboard.writeText(entry.receiptToken).catch(() => {});
        this.showToast('Receipt token copied');
      };
    }

    const dlBtn = document.getElementById('downloadRealZipBtn') as HTMLButtonElement;
    dlBtn.onclick = () => {
      void this.downloadProjectOrRemint(entry.projectId);
    };

    const receiptBtn = document.getElementById('chkViewReceiptBtn');
    if (receiptBtn) {
      receiptBtn.onclick = () => {
        this.closeCheckoutModal();
        this.openReceiptModal(entry);
      };
    }
  }

  async downloadProjectOrRemint(projectId: string): Promise<void> {
    const entry = this.getVaultEntries().find((v) => v.projectId === projectId);
    if (!entry) {
      this.openCheckoutModal(projectId);
      return;
    }

    if (!isLegacyExpiringUrl(entry.downloadUrl)) {
      triggerArchiveDownload(entry.downloadUrl, entry.filename);
      this.showToast(`Downloading ${entry.filename}`);
      return;
    }

    try {
      const recovered = await recoverServerDownload(entry.receiptToken);
      const updated: UnlockedVaultEntry = {
        ...entry,
        downloadUrl: recovered.downloadUrl,
      };
      this.onUnlocked(updated);
      triggerArchiveDownload(updated.downloadUrl, updated.filename);
      this.showToast(`Downloading ${updated.filename}`);
      if (!document.getElementById('vaultDrawerBackdrop')?.classList.contains('hidden')) {
        this.renderVaultDrawer();
      }
    } catch (err) {
      this.showToast(err instanceof Error ? err.message : 'Unable to start download');
    }
  }

  openVaultDrawer(): void {
    this.renderVaultDrawer();
    const backdrop = document.getElementById('vaultDrawerBackdrop');
    const panel = document.getElementById('vaultDrawerPanel');
    const btn = document.getElementById('navVaultBtn');
    if (!backdrop || !panel) return;

    if (btn) {
      const r = btn.getBoundingClientRect();
      panel.style.top = `${Math.round(r.bottom + 10)}px`;
      panel.style.right = `${Math.max(12, Math.round(window.innerWidth - r.right))}px`;
    } else {
      panel.style.top = '';
      panel.style.right = '';
    }

    backdrop.classList.remove('hidden');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.killTweensOf([backdrop, panel]);
    gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'power2.out' });
    gsap.fromTo(
      panel,
      { opacity: 0, scale: 0.86, y: -8, transformOrigin: 'top right' },
      { opacity: 1, scale: 1, y: 0, duration: 0.26, ease: 'power3.out', clearProps: 'transform' }
    );
  }

  closeVaultDrawer(): void {
    const backdrop = document.getElementById('vaultDrawerBackdrop');
    const panel = document.getElementById('vaultDrawerPanel');
    if (!backdrop || !panel) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      backdrop.classList.add('hidden');
      return;
    }
    gsap.killTweensOf([backdrop, panel]);
    gsap.to(backdrop, { opacity: 0, duration: 0.18, ease: 'power2.in' });
    gsap.to(panel, {
      opacity: 0,
      scale: 0.82,
      y: -10,
      transformOrigin: 'top right',
      duration: 0.2,
      ease: 'power2.in',
      onComplete: () => {
        backdrop.classList.add('hidden');
        gsap.set([backdrop, panel], { clearProps: 'all' });
      },
    });
  }

  renderVaultDrawer(): void {
    const body = document.getElementById('vaultDrawerBody');
    if (!body) return;
    const items = this.getVaultEntries();

    if (items.length === 0) {
      body.innerHTML = `
        <div class="flex flex-col items-center justify-center text-center py-7 px-3">
          <div class="w-9 h-9 rounded-[8px] surface-inset flex items-center justify-center text-muted mb-2.5">
            ${iconSvg('archive', 'w-4 h-4')}
          </div>
          <p class="text-sm font-medium text-primary">No downloads yet</p>
          <p class="text-xs text-secondary mt-1 max-w-[28ch]">
            Buy any resource to save it here for lifetime access.
          </p>
        </div>
      `;
      return;
    }

    body.innerHTML = items
      .map((item) => {
        const safeId = escapeHtml(item.projectId);
        return `
          <div class="rounded-[12px] p-3.5 sm:p-4 surface-inset space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <span class="badge-unlocked font-mono-code text-[10px] sm:text-[11px] font-medium px-2 py-0.5 rounded-[6px] inline-flex items-center gap-1.5 shrink-0">
                <span class="status-dot-live w-1.5 h-1.5 rounded-full" aria-hidden="true"></span>
                <span>Unlocked</span>
              </span>
              <span class="font-mono-code tabular-nums text-[10px] sm:text-[11px] text-muted truncate">
                ${escapeHtml(item.orderId)}
              </span>
            </div>

            <div class="space-y-0.5 min-w-0">
              <h4 class="font-medium text-xs sm:text-sm leading-snug text-primary truncate">${escapeHtml(item.title)}</h4>
              <p class="font-mono-code tabular-nums text-[11px] text-secondary truncate">${escapeHtml(item.filename)} • ${escapeHtml(item.size)}</p>
            </div>

            <div class="flex items-center gap-2 pt-0.5">
              <button
                type="button"
                data-vault-dl="${safeId}"
                class="flex-1 btn-primary h-9 px-3 text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                ${iconSvg('download', 'w-3.5 h-3.5 shrink-0')}
                <span>Download</span>
              </button>
              <button
                type="button"
                data-vault-receipt="${safeId}"
                class="btn-secondary h-9 px-3 text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
              >
                ${iconSvg('receipt', 'w-3.5 h-3.5 shrink-0')}
                <span>Receipt</span>
              </button>
            </div>
          </div>
        `;
      })
      .join('');

    body.querySelectorAll<HTMLElement>('[data-vault-dl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        void this.downloadProjectOrRemint(btn.dataset.vaultDl!);
      });
    });

    body.querySelectorAll<HTMLElement>('[data-vault-receipt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = this.getVaultEntries().find((v) => v.projectId === btn.dataset.vaultReceipt);
        if (item) {
          this.closeVaultDrawer();
          this.openReceiptModal(item);
        }
      });
    });
  }

  openReceiptModal(entry: UnlockedVaultEntry): void {
    this.currentReceiptToken = entry.receiptToken;
    const orderEl = document.getElementById('rcptOrderId');
    const paymentEl = document.getElementById('rcptPaymentId');
    const titleEl = document.getElementById('rcptProjectTitle');
    const amountEl = document.getElementById('rcptAmount');
    const dateEl = document.getElementById('rcptDate');
    if (orderEl) orderEl.textContent = entry.orderId;
    if (paymentEl) paymentEl.textContent = entry.paymentId;
    if (titleEl) titleEl.textContent = entry.title;
    if (amountEl) amountEl.textContent = `₹${entry.amountInr}.00 INR`;
    if (dateEl) dateEl.textContent = formatInrDate(entry.paidAt);
    this.openModal('receiptModal');
  }
}
