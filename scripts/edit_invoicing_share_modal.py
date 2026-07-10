with open('rhinopeak-dashboard/frontend/src/components/pages/InvoicingPage.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

changes = []

# 1. Add shareModalSale state after showTemplateEditor state
old_state = "  const [editingTemplate, setEditingTemplate] = useState<InvoiceTemplate | null>(null);"
new_state = "  const [editingTemplate, setEditingTemplate] = useState<InvoiceTemplate | null>(null);\n  const [shareModalSale, setShareModalSale] = useState<Sale | null>(null);\n  const [shareModalHtml, setShareModalHtml] = useState('');"

if old_state in content:
    content = content.replace(old_state, new_state, 1)
    changes.append('Added shareModalSale and shareModalHtml state')
else:
    changes.append('FAILED: Could not find editingTemplate state')

# 2. Replace shareWhatsApp function to open modal instead
old_share = '''  const shareWhatsApp = useCallback((sale: Sale) => {
    const filename = `${sale.invoiceNo ?? sale.id}.pdf`;
    const htmlContent = getInvoiceHtml(sale);
    const fallbackText = `Invoice ${sale.invoiceNo ?? sale.id} from ${activeBusiness?.name || settings.businessName}: ${sale.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${sale.currency || ''}`;
    useAppStore.setState({ lastNotice: 'Preparing PDF for WhatsApp sharing...' });
    sharePdfOnWhatsApp(filename, htmlContent, fallbackText);
  }, [getInvoiceHtml, activeBusiness, settings]);'''

new_share = '''  const shareWhatsApp = useCallback((sale: Sale) => {
    const htmlContent = getInvoiceHtml(sale);
    setShareModalHtml(htmlContent);
    setShareModalSale(sale);
  }, [getInvoiceHtml]);

  const doShareOnWhatsApp = useCallback(() => {
    if (!shareModalSale) return;
    const filename = `${shareModalSale.invoiceNo ?? shareModalSale.id}.pdf`;
    const fallbackText = `Invoice ${shareModalSale.invoiceNo ?? shareModalSale.id} from ${activeBusiness?.name || settings.businessName}: ${shareModalSale.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${shareModalSale.currency || ''}`;
    useAppStore.setState({ lastNotice: 'Preparing PDF for WhatsApp sharing...' });
    sharePdfOnWhatsApp(filename, shareModalHtml, fallbackText);
  }, [shareModalSale, shareModalHtml, activeBusiness, settings]);

  const doDownloadPdf = useCallback(() => {
    if (!shareModalSale) return;
    downloadPdf(`${shareModalSale.invoiceNo ?? shareModalSale.id}.pdf`, shareModalHtml);
  }, [shareModalSale, shareModalHtml]);'''

if old_share in content:
    content = content.replace(old_share, new_share, 1)
    changes.append('Replaced shareWhatsApp with modal-based flow')
else:
    changes.append('FAILED: Could not find shareWhatsApp function')

# 3. Add the share modal before the closing </div> of the component
# Find the closing of showTemplateEditor modal
old_end = '''      {showTemplateEditor && (
        <Modal title={editingTemplate ? tx('Edit Template') : tx('New Template')} subtitle={tx('Customize invoice appearance')} onClose={() => setShowTemplateEditor(false)} width={480}>
          <form onSubmit={saveTemplate} style={{ display: 'grid', gap: 14 }}>
            <Field label={tx('Template name')}>
              <input value={templateName} onChange={(e) => setTemplateName(e.target.value)} style={controlStyle} placeholder={tx('e.g. My Custom Template')} />
            </Field>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Field label={tx('Format')}>
                <select value={templateFormat} onChange={(e) => setTemplateFormat(e.target.value as 'A4' | 'Thermal' | 'Mini')} style={controlStyle}>
                  <option value="A4">A4 - Standard</option>
                  <option value="Mini">Mini / Half page</option>
                  <option value="Thermal">Thermal / POS</option>
                </select>
              </Field>
              <Field label={tx('Font size')}>
                <select value={templateFontSize} onChange={(e) => setTemplateFontSize(e.target.value as InvoiceTemplate['fontSize'])} style={controlStyle}>
                  <option value="Small">Small</option>
                  <option value="Medium">Medium</option>
                  <option value="Large">Large</option>
                </select>
              </Field>
            </div>
            <Field label={tx('Accent color')}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input type="color" value={templateColor} onChange={(e) => setTemplateColor(e.target.value)} style={{ width: 48, height: 40, borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', cursor: 'pointer', padding: 2 }} />
                <input value={templateColor} onChange={(e) => setTemplateColor(e.target.value)} style={{ ...controlStyle, flex: 1 }} placeholder="#0B7C66" />
              </div>
            </Field>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', color: 'var(--text-secondary)', fontSize: 13 }}>
                <input type="checkbox" checked={templateShowLogo} onChange={(e) => setTemplateShowLogo(e.target.checked)} />
                {tx('Show logo')}
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', color: 'var(--text-secondary)', fontSize: 13 }}>
                <input type="checkbox" checked={templateShowDiscount} onChange={(e) => setTemplateShowDiscount(e.target.checked)} />
                {tx('Show discount')}
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', color: 'var(--text-secondary)', fontSize: 13 }}>
                <input type="checkbox" checked={templateShowTaxBreakup} onChange={(e) => setTemplateShowTaxBreakup(e.target.checked)} />
                {tx('Show tax breakup')}
              </label>
            </div>
            <Field label={tx('Footer text')}>
              <textarea value={templateFooter} onChange={(e) => setTemplateFooter(e.target.value)} style={{ ...controlStyle, minHeight: 60, resize: 'vertical' }} />
            </Field>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <Button variant="secondary" onClick={() => setShowTemplateEditor(false)}>{tx('Cancel')}</Button>
              <Button type="submit">{editingTemplate ? tx('Update Template') : tx('Create Template')}</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}'''

new_end = '''      {showTemplateEditor && (
        <Modal title={editingTemplate ? tx('Edit Template') : tx('New Template')} subtitle={tx('Customize invoice appearance')} onClose={() => setShowTemplateEditor(false)} width={480}>
          <form onSubmit={saveTemplate} style={{ display: 'grid', gap: 14 }}>
            <Field label={tx('Template name')}>
              <input value={templateName} onChange={(e) => setTemplateName(e.target.value)} style={controlStyle} placeholder={tx('e.g. My Custom Template')} />
            </Field>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Field label={tx('Format')}>
                <select value={templateFormat} onChange={(e) => setTemplateFormat(e.target.value as 'A4' | 'Thermal' | 'Mini')} style={controlStyle}>
                  <option value="A4">A4 - Standard</option>
                  <option value="Mini">Mini / Half page</option>
                  <option value="Thermal">Thermal / POS</option>
                </select>
              </Field>
              <Field label={tx('Font size')}>
                <select value={templateFontSize} onChange={(e) => setTemplateFontSize(e.target.value as InvoiceTemplate['fontSize'])} style={controlStyle}>
                  <option value="Small">Small</option>
                  <option value="Medium">Medium</option>
                  <option value="Large">Large</option>
                </select>
              </Field>
            </div>
            <Field label={tx('Accent color')}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input type="color" value={templateColor} onChange={(e) => setTemplateColor(e.target.value)} style={{ width: 48, height: 40, borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', cursor: 'pointer', padding: 2 }} />
                <input value={templateColor} onChange={(e) => setTemplateColor(e.target.value)} style={{ ...controlStyle, flex: 1 }} placeholder="#0B7C66" />
              </div>
            </Field>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', color: 'var(--text-secondary)', fontSize: 13 }}>
                <input type="checkbox" checked={templateShowLogo} onChange={(e) => setTemplateShowLogo(e.target.checked)} />
                {tx('Show logo')}
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', color: 'var(--text-secondary)', fontSize: 13 }}>
                <input type="checkbox" checked={templateShowDiscount} onChange={(e) => setTemplateShowDiscount(e.target.checked)} />
                {tx('Show discount')}
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', color: 'var(--text-secondary)', fontSize: 13 }}>
                <input type="checkbox" checked={templateShowTaxBreakup} onChange={(e) => setTemplateShowTaxBreakup(e.target.checked)} />
                {tx('Show tax breakup')}
              </label>
            </div>
            <Field label={tx('Footer text')}>
              <textarea value={templateFooter} onChange={(e) => setTemplateFooter(e.target.value)} style={{ ...controlStyle, minHeight: 60, resize: 'vertical' }} />
            </Field>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <Button variant="secondary" onClick={() => setShowTemplateEditor(false)}>{tx('Cancel')}</Button>
              <Button type="submit">{editingTemplate ? tx('Update Template') : tx('Create Template')}</Button>
            </div>
          </form>
        </Modal>
      )}

      {shareModalSale && (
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
              <Button variant="secondary" onClick={() => { setShareModalSale(null); setShareModalHtml(''); }}>
                {tx('Close')}
              </Button>
              <Button variant="secondary" onClick={() => printInvoice(shareModalSale)}>
                <Printer size={14} /> {tx('Print')}
              </Button>
              <Button variant="secondary" onClick={doDownloadPdf}>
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
}'''

if old_end in content:
    content = content.replace(old_end, new_end, 1)
    changes.append('Added share modal with PDF preview and action buttons')
else:
    changes.append('FAILED: Could not find template editor modal end')

with open('rhinopeak-dashboard/frontend/src/components/pages/InvoicingPage.tsx', 'r', encoding='utf-8') as f:
    updated = f.read()

for c in changes:
    print(c)

if 'FAILED' in '\n'.join(changes):
    print('\nWARNING: Some changes failed!')
else:
    with open('rhinopeak-dashboard/frontend/src/components/pages/InvoicingPage.tsx', 'w', encoding='utf-8') as f:
        f.write(content)
    print('\nAll changes applied successfully!')
