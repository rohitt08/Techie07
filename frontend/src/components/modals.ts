import {
  createServerOrder,
  recoverServerDownload,
  triggerArchiveDownload,
  verifyServerPayment,
} from '../lib/api';
import { formatRemainingSeconds } from '../lib/vaultStorage';
import type { ArchiveFileEntry, ProjectItem, UnlockedVaultEntry } from '../types/project';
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

export function renderManifestTreeRows(files: ArchiveFileEntry[], isUnlocked: boolean): string {
  return files
    .map((f, idx) => {
      const connector = idx === files.length - 1 ? '└──' : '├──';
      const lastSlash = f.path.lastIndexOf('/');
      const dirPart = lastSlash >= 0 ? f.path.slice(0, lastSlash + 1) : '';
      const basePart = lastSlash >= 0 ? f.path.slice(lastSlash + 1) : f.path;
      const escapedDirWithBreaks = dirPart
        ? escapeHtml(dirPart).split('/').join('/<wbr>')
        : '';
      const statusHtml = isUnlocked
        ? `<span class="text-[11px] px-2 py-0.5 rounded-[6px] bg-[#1B1F26] border border-[#4CC38A]/35 text-[#EEF0F5] inline-flex items-center gap-1.5 whitespace-nowrap">
            <span class="w-1.5 h-1.5 rounded-full bg-[#4CC38A]" aria-hidden="true"></span>
            <span>Unlocked</span>
          </span>`
        : `<span class="text-[11px] px-2 py-0.5 rounded-[6px] bg-[#13161B] border border-[rgba(238,240,245,0.08)] text-[#8B92A3] inline-flex items-center gap-1 whitespace-nowrap">
            ${iconSvg('lock', 'w-3 h-3 shrink-0')}
            <span>Locked</span>
          </span>`;

      return `
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-3 py-2 border-b border-[rgba(238,240,245,0.06)] last:border-none">
          <div class="flex items-start gap-2 min-w-0">
            <span class="text-[#8B92A3] shrink-0 select-none">${connector}</span>
            <span class="break-words leading-5">
              ${escapedDirWithBreaks ? `<span class="text-[#8B92A3]">${escapedDirWithBreaks}</span>` : ''}<span class="text-[#EEF0F5] font-medium whitespace-nowrap">${escapeHtml(basePart)}</span>
            </span>
          </div>
          <div class="flex items-center justify-between sm:justify-end gap-2.5 pl-6 sm:pl-0 shrink-0">
            <span class="text-[#8B92A3] tabular-nums text-[11px]">${escapeHtml(f.size)}</span>
            ${statusHtml}
          </div>
        </div>
      `;
    })
    .join('');
}

export class StorefrontModals {
  private currentCheckoutProject: ProjectItem | null = null;
  private countdownTimer: number | null = null;
  private vaultTimer: number | null = null;

  constructor(
    private getProjects: () => ProjectItem[],
    private getVaultEntries: () => UnlockedVaultEntry[],
    private onUnlocked: (entry: UnlockedVaultEntry) => void,
    private showToast: (msg: string) => void
  ) {
    this.bindStaticModalEvents();
  }

  private bindStaticModalEvents(): void {
    ['treeInspectorModal', 'checkoutModal', 'howItWorksModal', 'recoveryModal', 'receiptModal'].forEach((id) => {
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

    document.getElementById('closeInspectorBtn')?.addEventListener('click', () => this.closeModal('treeInspectorModal'));
    document.getElementById('closeCheckoutBtn')?.addEventListener('click', () => this.closeCheckoutModal());
    document.getElementById('chkContinueBrowsingBtn')?.addEventListener('click', () => this.closeCheckoutModal());
    document.getElementById('closeHowItWorksBtn')?.addEventListener('click', () => this.closeModal('howItWorksModal'));
    document.getElementById('howItWorksDoneBtn')?.addEventListener('click', () => this.closeModal('howItWorksModal'));
    document.getElementById('closeVaultDrawerBtn')?.addEventListener('click', () => this.closeVaultDrawer());
    document.getElementById('closeRecoveryBtn')?.addEventListener('click', () => this.closeModal('recoveryModal'));
    document.getElementById('closeReceiptBtn')?.addEventListener('click', () => this.closeModal('receiptModal'));

    document.getElementById('vaultOpenRecoveryBtn')?.addEventListener('click', () => {
      this.closeVaultDrawer();
      this.openRecoveryModal();
    });

    ['upi', 'card', 'net'].forEach((method) => {
      document.getElementById(`tabBtn-${method}`)?.addEventListener('click', () => {
        this.selectCheckoutMethod(method as 'upi' | 'card' | 'net');
      });
    });

    document.getElementById('chkPaySubmitBtn')?.addEventListener('click', () => {
      void this.handlePayAndUnlock();
    });

    document.getElementById('recoverySubmitBtn')?.addEventListener('click', () => {
      void this.handleRecoverTokenSubmit();
    });

    document.getElementById('printReceiptBtn')?.addEventListener('click', () => {
      window.print();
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
    if (id === 'checkoutModal' && this.countdownTimer !== null) {
      clearInterval(this.countdownTimer);
      this.countdownTimer = null;
    }
  }

  openHowItWorks(): void {
    this.openModal('howItWorksModal');
  }

  openRecoveryModal(prefillToken = ''): void {
    const input = document.getElementById('recoveryTokenInput') as HTMLInputElement | null;
    const err = document.getElementById('recoveryErrorMsg');
    if (input) input.value = prefillToken;
    if (err) {
      err.textContent = '';
      err.classList.add('hidden');
    }
    this.openModal('recoveryModal');
  }

  openTreeInspector(projectId: string): void {
    const proj = this.getProjects().find((p) => p.id === projectId);
    if (!proj) return;

    const vaultEntry = this.getVaultEntries().find((v) => v.projectId === proj.id);
    const isUnlocked = Boolean(vaultEntry);

    (document.getElementById('inspModalTitle') as HTMLElement).textContent = proj.title;
    (document.getElementById('inspModalSize') as HTMLElement).textContent = `${proj.version} • ${proj.size}`;
    (document.getElementById('inspModalFilename') as HTMLElement).textContent = proj.filename;
    (document.getElementById('inspModalPrice') as HTMLElement).textContent = `₹${proj.priceInr}`;

    (document.getElementById('inspModalTags') as HTMLElement).innerHTML = proj.tags
      .map(
        (t) =>
          `<span class="font-mono-code text-[11px] px-2.5 py-1 rounded-[6px] bg-[#1B1F26] border border-[rgba(238,240,245,0.08)] text-[#A3A9B8]">${escapeHtml(t)}</span>`
      )
      .join('');

    (document.getElementById('inspModalTreeList') as HTMLElement).innerHTML = renderManifestTreeRows(
      proj.files,
      isUnlocked
    );

    const ctaBtn = document.getElementById('inspModalCtaBtn') as HTMLButtonElement;
    if (vaultEntry) {
      ctaBtn.innerHTML = `${iconSvg('download', 'w-3.5 h-3.5 shrink-0')}<span>Download .zip</span>`;
      ctaBtn.onclick = () => {
        this.closeModal('treeInspectorModal');
        void this.downloadProjectOrRemint(proj.id);
      };
    } else {
      ctaBtn.innerHTML = `<span>Buy archive • <span class="tabular-nums">₹${escapeHtml(proj.priceInr)}</span></span>${iconSvg('arrowRight', 'w-3.5 h-3.5 shrink-0')}`;
      ctaBtn.onclick = () => {
        this.closeModal('treeInspectorModal');
        this.openCheckoutModal(proj.id);
      };
    }

    this.openModal('treeInspectorModal');
  }

  openCheckoutModal(projectId: string): void {
    const proj = this.getProjects().find((p) => p.id === projectId);
    if (!proj) return;

    this.currentCheckoutProject = proj;
    if (this.countdownTimer !== null) {
      clearInterval(this.countdownTimer);
      this.countdownTimer = null;
    }

    (document.getElementById('chkProjectTitle') as HTMLElement).textContent = proj.title;
    (document.getElementById('chkFileInfo') as HTMLElement).textContent = `${proj.filename} • ${proj.size}`;
    (document.getElementById('chkAmountHeader') as HTMLElement).textContent = `₹${proj.priceInr}`;
    (document.getElementById('chkSubmitLabel') as HTMLElement).textContent = `Pay ₹${proj.priceInr} via Razorpay`;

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
        btn.className =
          'py-2 rounded-[6px] text-xs font-medium bg-[#EEF0F5] text-[#090A0C] transition-colors cursor-pointer';
        panel.classList.remove('hidden');
      } else {
        btn.className =
          'py-2 rounded-[6px] text-xs font-medium text-[#A3A9B8] hover:text-[#EEF0F5] transition-colors cursor-pointer';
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
    if (subline) subline.textContent = `Resolving server price for ${proj.id}`;

    try {
      const order = await createServerOrder(proj.id, buyerEmail);
      if (orderTag) orderTag.textContent = order.orderId;

      if (!order.keyId) {
        throw new Error('Payment gateway key is unavailable.');
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        throw new Error('Unable to load Razorpay Checkout SDK.');
      }

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'Techie07',
        description: `${proj.title} (${proj.version})`,
        order_id: order.orderId,
        prefill: { email: buyerEmail || '' },
        theme: { color: '#B8F227' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          await this.completeServerVerification(proj, response);
        },
        modal: {
          ondismiss: () => {
            this.showCheckoutError('Checkout closed before payment completion.');
          },
        },
      });
      rzp.open();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Payment verification failed';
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
    if (headline) headline.textContent = 'Verifying HMAC-SHA256 digest';
    if (subline) subline.textContent = 'Checking payment signature against D1 order ledger';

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
        expiresAt: Date.now() + verified.expiresInSeconds * 1000,
        amountInr: verified.amountInr,
        downloadCount: verified.downloadCount,
        maxDownloads: verified.maxDownloads,
        paidAt: verified.paidAt,
      };

      this.onUnlocked(entry);
      this.renderCheckoutSuccess(entry);
      this.showToast(`Unlocked ${entry.filename}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'HMAC signature verification rejected';
      this.showCheckoutError(msg);
    }
  }

  private renderCheckoutSuccess(entry: UnlockedVaultEntry): void {
    document.getElementById('chkStepVerify')?.classList.add('hidden');
    document.getElementById('chkStepSuccess')?.classList.remove('hidden');

    (document.getElementById('signedUrlDisplay') as HTMLElement).textContent = entry.downloadUrl;
    (document.getElementById('chkReceiptTokenText') as HTMLElement).textContent = entry.receiptToken;
    (document.getElementById('downloadRealZipLabel') as HTMLElement).textContent = `Download ${entry.filename}`;

    const copyBtn = document.getElementById('copyReceiptTokenBtn');
    if (copyBtn) {
      copyBtn.onclick = async () => {
        await navigator.clipboard.writeText(entry.receiptToken).catch(() => {});
        this.showToast('Receipt recovery token copied');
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

    this.startSuccessCountdown(entry.expiresAt);
  }

  private startSuccessCountdown(expiresAt: number): void {
    if (this.countdownTimer !== null) {
      clearInterval(this.countdownTimer);
    }
    const el = document.getElementById('signedCountdownText');
    const tick = () => {
      if (!el) return;
      const { expired, label } = formatRemainingSeconds(expiresAt);
      el.textContent = expired ? 'Expired' : label;
    };
    tick();
    this.countdownTimer = window.setInterval(tick, 1000);
  }

  async downloadProjectOrRemint(projectId: string): Promise<void> {
    const entry = this.getVaultEntries().find((v) => v.projectId === projectId);
    if (!entry) {
      this.openCheckoutModal(projectId);
      return;
    }

    const { expired } = formatRemainingSeconds(entry.expiresAt);
    if (!expired) {
      triggerArchiveDownload(entry.downloadUrl, entry.filename);
      this.showToast(`Downloading ${entry.filename}`);
      return;
    }

    try {
      const recovered = await recoverServerDownload(entry.receiptToken);
      const updated: UnlockedVaultEntry = {
        ...entry,
        downloadUrl: recovered.downloadUrl,
        expiresAt: Date.now() + recovered.expiresInSeconds * 1000,
        downloadCount: recovered.downloadCount,
        maxDownloads: recovered.maxDownloads,
      };
      this.onUnlocked(updated);
      triggerArchiveDownload(updated.downloadUrl, updated.filename);
      this.showToast(`Signed link renewed (${updated.downloadCount}/${updated.maxDownloads})`);
      if (!document.getElementById('vaultDrawerBackdrop')?.classList.contains('hidden')) {
        this.renderVaultDrawer();
      }
    } catch (err) {
      this.showToast(err instanceof Error ? err.message : 'Unable to renew expired link');
    }
  }

  private async handleRecoverTokenSubmit(): Promise<void> {
    const input = document.getElementById('recoveryTokenInput') as HTMLInputElement | null;
    const err = document.getElementById('recoveryErrorMsg');
    const token = input?.value.trim() || '';
    if (!token) {
      if (err) {
        err.textContent = 'Enter a valid Techie07 receipt token.';
        err.classList.remove('hidden');
      }
      return;
    }

    try {
      const recovered = await recoverServerDownload(token);
      const entry: UnlockedVaultEntry = {
        projectId: recovered.projectId,
        title: recovered.title,
        filename: recovered.filename,
        size: recovered.size,
        orderId: recovered.orderId,
        paymentId: recovered.paymentId,
        receiptToken: recovered.receiptToken,
        downloadUrl: recovered.downloadUrl,
        expiresAt: Date.now() + recovered.expiresInSeconds * 1000,
        amountInr: recovered.amountInr,
        downloadCount: recovered.downloadCount,
        maxDownloads: recovered.maxDownloads,
        paidAt: recovered.paidAt,
      };
      this.onUnlocked(entry);
      this.closeModal('recoveryModal');
      this.openVaultDrawer();
      this.showToast(`Recovered ${entry.filename} (${entry.downloadCount}/${entry.maxDownloads})`);
    } catch (e) {
      if (err) {
        err.textContent = e instanceof Error ? e.message : 'Receipt token could not be verified.';
        err.classList.remove('hidden');
      }
    }
  }

  openVaultDrawer(): void {
    this.renderVaultDrawer();
    document.getElementById('vaultDrawerBackdrop')?.classList.remove('hidden');
    if (this.vaultTimer !== null) {
      clearInterval(this.vaultTimer);
    }
    this.vaultTimer = window.setInterval(() => {
      if (document.getElementById('vaultDrawerBackdrop')?.classList.contains('hidden')) {
        if (this.vaultTimer !== null) clearInterval(this.vaultTimer);
        return;
      }
      this.getVaultEntries().forEach((entry) => {
        const el = document.getElementById(`vault-ttl-${entry.projectId}`);
        if (el) {
          const { expired, label } = formatRemainingSeconds(entry.expiresAt);
          el.textContent = expired ? 'Expired' : label;
        }
      });
    }, 1000);
  }

  closeVaultDrawer(): void {
    document.getElementById('vaultDrawerBackdrop')?.classList.add('hidden');
    if (this.vaultTimer !== null) {
      clearInterval(this.vaultTimer);
      this.vaultTimer = null;
    }
  }

  renderVaultDrawer(): void {
    const body = document.getElementById('vaultDrawerBody');
    if (!body) return;
    const items = this.getVaultEntries();

    if (items.length === 0) {
      body.innerHTML = `
        <div class="h-full flex flex-col items-center justify-center text-center py-12 px-4">
          <div class="w-10 h-10 rounded-[8px] surface-inset flex items-center justify-center text-[#8B92A3] mb-3">
            ${iconSvg('archive', 'w-4 h-4')}
          </div>
          <p class="text-base font-medium text-[#EEF0F5]">Vault is empty</p>
          <p class="text-xs text-[#A3A9B8] mt-1 max-w-xs leading-5">
            Complete UPI or card checkout to store verified archives here, or recover an earlier purchase with your receipt token.
          </p>
        </div>
      `;
      return;
    }

    body.innerHTML = items
      .map((item) => {
        const ttl = formatRemainingSeconds(item.expiresAt);
        const safeId = escapeHtml(item.projectId);
        return `
          <div class="rounded-[12px] p-4 surface-inset space-y-3">
            <div class="flex items-center justify-between gap-2">
              <span class="font-mono-code text-[11px] font-medium px-2 py-0.5 rounded-[6px] bg-[#1B1F26] border border-[#4CC38A]/35 text-[#EEF0F5] inline-flex items-center gap-1.5">
                <span class="w-1.5 h-1.5 rounded-full bg-[#4CC38A]" aria-hidden="true"></span>
                <span>Verified</span>
              </span>
              <span id="vault-ttl-${safeId}" class="font-mono-code tabular-nums text-xs font-medium ${
                ttl.expired ? 'text-[#A3A9B8]' : 'text-[#B8F227]'
              }">
                ${escapeHtml(ttl.expired ? 'Expired' : ttl.label)}
              </span>
            </div>

            <div>
              <h4 class="font-medium text-sm text-[#EEF0F5]">${escapeHtml(item.title)}</h4>
              <p class="font-mono-code tabular-nums text-xs text-[#A3A9B8] mt-0.5 break-all">${escapeHtml(item.filename)} • ${escapeHtml(item.size)}</p>
              <p class="font-mono-code tabular-nums text-[11px] text-[#8B92A3] mt-1">
                Downloads ${escapeHtml(item.downloadCount)}/${escapeHtml(item.maxDownloads)} • ${escapeHtml(item.orderId)}
              </p>
            </div>

            <div class="flex items-center gap-2">
              <button
                type="button"
                data-vault-dl="${safeId}"
                class="flex-1 btn-primary h-9 px-3.5 text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                ${iconSvg('download', 'w-3.5 h-3.5 shrink-0')}
                <span>${ttl.expired ? 'Renew & download' : 'Download .zip'}</span>
              </button>
              <button
                type="button"
                data-vault-receipt="${safeId}"
                class="btn-secondary h-9 px-3.5 text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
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
    (document.getElementById('rcptOrderId') as HTMLElement).textContent = entry.orderId;
    (document.getElementById('rcptPaymentId') as HTMLElement).textContent = entry.paymentId;
    (document.getElementById('rcptProjectTitle') as HTMLElement).textContent = entry.title;
    (document.getElementById('rcptFilename') as HTMLElement).textContent = entry.filename;
    (document.getElementById('rcptAmount') as HTMLElement).textContent = `₹${entry.amountInr}.00 INR`;
    (document.getElementById('rcptDate') as HTMLElement).textContent = formatInrDate(entry.paidAt);
    (document.getElementById('rcptToken') as HTMLElement).textContent = entry.receiptToken;
    this.openModal('receiptModal');
  }
}
