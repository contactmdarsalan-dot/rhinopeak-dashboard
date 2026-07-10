with open('rhinopeak-dashboard/frontend/src/components/pages/SalesPage.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

changes = []

# 1. Add shareModalSale and shareModalHtml state after the last state declaration
old_state = "  const [isTaxOverridden, setIsTaxOverridden] = useState(false);"
new_state = "  const [isTaxOverridden, setIsTaxOverridden] = useState(false);\n  const [shareModalSale, setShareModalSale] = useState<Sale | null>(null);\n  const [shareModalHtml, setShareModalHtml] = useState('');"

if old_state in content:
    content = content.replace(old_state, new_state, 1)
    changes.append('Added shareModalSale and shareModalHtml state')
else:
    changes.append('FAILED: Could not find isTaxOverridden state')

# 2. Add shareWhatsApp, doShareOnWhatsApp, doDownloadPdf callbacks after downloadSelectedBillPdf
old_callbacks = '''  const downloadSelectedBillPdf = useCallback((sale: Sale) => {
    downloadPdf(`${sale.invoiceNo ?? sale.id}.pdf`, getInvoiceHtml(sale));
  }, [getInvoiceHtml]);'''

new_callbacks = '''  const downloadSelectedBillPdf = useCallback((sale: Sale) => {
    downloadPdf(`${sale.invoiceNo ?? sale.id}.pdf`, getInvoiceHtml(sale));
  }, [getInvoiceHtml]);

  const shareWhatsApp = useCallback((sale: Sale) => {
    const htmlContent = getInvoiceHtml(sale);
    setShareModalHtml(htmlContent);
    setShareModalSale(sale);
  }, [getInvoiceHtml]);

  const doShareOnWhatsApp = useCallback(() => {
    if (!shareModalSale) return;
    const filename = `${shareModalSale.invoiceNo ?? shareModalSale.id}.pdf`;
    const fallbackText = `Invoice ${shareModalSale.invoiceNo ?? shareModalSale.id} from ${activeBusiness?.name || settings.businessName}: ${invoiceFormatCurrency(shareModalSale.amount, shareModalSale.currency)}`;
    useAppStore.setState({ lastNotice: 'Preparing PDF for WhatsApp sharing...' });
    sharePdfOnWhatsApp(filename, shareModalHtml, fallbackText);
  }, [shareModalSale, shareModalHtml, activeBusiness, settings]);

  const doDownloadPdf = useCallback(() => {
    if (!shareModalSale) return;
    downloadPdf(`${shareModalSale.invoiceNo ?? shareModalSale.id}.pdf`, shareModalHtml);
  }, [shareModalSale, shareModalHtml]);'''

if old_callbacks in content:
    content = content.replace(old_callbacks, new_callbacks, 1)
    changes.append('Added shareWhatsApp, doShareOnWhatsApp, doDownloadPdf callbacks')
else:
    changes.append('FAILED: Could not find downloadSelectedBillPdf callback')

# 3. Replace the inline WhatsApp button handler to use shareWhatsApp(callback)
old_inline = '''                <Button
                  variant=\"secondary\"
                  onClick={() => {
                    const filename = `${selected.invoiceNo ?? selected.id}.pdf`;
                    const htmlContent = getInvoiceHtml(selected);
                    const fallbackText = `Invoice ${selected.invoiceNo ?? selected.id} from ${activeBusiness?.name || settings.businessName}: ${invoiceFormatCurrency(selected.amount, selected.currency)}`;
                    useAppStore.setState({ lastNotice: 'Preparing PDF for WhatsApp sharing...' });
                    sharePdfOnWhatsApp(filename, htmlContent, fallbackText);
                  }}
                  style={{ background: '#25D366', color: '#fff', border: 'none' }}
                >
                  <Share2 size={14} /> {tx('Share via WhatsApp')}
                </Button>'''

new_inline = '''                <Button
                  variant=\"secondary\"
                  onClick={() => shareWhatsApp(selected)}
                  style={{ background: '#25D366', color: '#fff', border: 'none' }}
                >
                  <Share2 size={14} /> {tx('Share via WhatsApp')}
                </Button>'''

if old_inline in content:
    content = content.replace(old_inline, new_inline, 1)
    changes.append('Replaced inline WhatsApp handler with shareWhatsApp callback')
else:
    changes.append('FAILED: Could not find inline WhatsApp button')

# 4. Add the share modal before the final closing div
old_end = '''    </div>
  );
}

function DetailRelatedSections'''

new_modal = '''      {shareModalSale && (
        <Modal
          title={tx('Share Invoice')}
          subtitle={`${shareModalSale.invoiceNo ?? shareModalSale.id} - ${tx(shareModalSale.customer)}`}
          onClose={() => { setShareModalSale(null); setShareModalHtml(''); }}
          width={700}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* PDF Preview */}
            <div style={{
              border: '1px solid var(--border)',
              borderRadius: 10,
              overflow: 'hidden',
              background: '#fff',
              maxHeight: 480,
              minHeight: 360,
            }}>
              <iframe
                srcDoc={shareModalHtml}
                style={{
                  width: '100%',
                  height: '100%',
                  minHeight: 420,
                  border: 'none',
                  background: '#fff',
                }}
                title={tx('Invoice preview')}
              />
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <Button variant=\"secondary\" onClick={() => { setShareModalSale(null); setShareModalHtml(''); }}>
                {tx('Close')}
              </Button>
              <Button variant=\"secondary\" onClick={() => { if (shareModalSale) printSelectedBill(shareModalSale); }}>
                <Printer size={14} /> {tx('Print')}
              </Button>
              <Button variant=\"secondary\" onClick={doDownloadPdf}>
                <FileDown size={14} /> {tx('Download PDF')}
              </Button>
              <Button
                onClick={doShareOnWhatsApp}
                style={{ background: '#25D366', color: '#fff', border: 'none' }}
              >
                <Share2 size={14} /> {tx('Share via WhatsApp')}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function DetailRelatedSections'''

if old_end in content:
    content = content.replace(old_end, new_modal, 1)
    changes.append('Added share modal with PDF preview and action buttons')
else:
    changes.append('FAILED: Could not find end of component (DetailRelatedSections)')

with open('rhinopeak-dashboard/frontend/src/components/pages/SalesPage.tsx', 'r', encoding='utf-8') as f:
    updated = f.read()

for c in changes:
    print(c)

if 'FAILED' in '\n'.join(changes):
    print('\nWARNING: Some changes failed!')
else:
    with open('rhinopeak-dashboard/frontend/src/components/pages/SalesPage.tsx', 'w', encoding='utf-8') as f:
        f.write(content)
    print('\nAll changes applied successfully!')
