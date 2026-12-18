import {
  formatCurrency,
  formatDateDisplay,
  numberToWords,
} from "../../utils/invoiceCalculations";

function formatAddressLines(obj) {
  return [
    obj?.address || obj?.addressLine1,
    [obj?.city, obj?.state].filter(Boolean).join(", "),
    obj?.country,
  ].filter(Boolean);
}

function CorporateTemplate({ invoice }) {
  const {
    invoiceNumber = "INV-2026-001",
    status = "draft",
    invoiceDate,
    dueDate,
    currency = "INR",
    sender = {},
    client = {},
    items = [],
    subtotal = 0,
    discountType = "percentage",
    discountValue = 0,
    discountAmount = 0,
    taxRate = 0,
    taxAmount = 0,
    total = 0,
    notes = "",
    paymentInstructions = "",
  } = invoice || {};

  const senderAddress = formatAddressLines(sender);
  const clientAddress = formatAddressLines(client);

  return (
    <div className="tpl tpl-corporate">
      <header className="tpl-corp-banner">
        <div>
          <h2>{sender.businessName || "Your Business"}</h2>
          <div className="tpl-corp-sender-meta">
            {sender.email && <span>{sender.email}</span>}
            {sender.phone && <span>{sender.phone}</span>}
            {sender.taxId && <span>Tax ID: {sender.taxId}</span>}
          </div>
          {senderAddress.length > 0 && (
            <p className="tpl-corp-address">{senderAddress.join(" · ")}</p>
          )}
        </div>

        <div className="tpl-corp-title">
          <span>TAX INVOICE</span>
          <h1>#{invoiceNumber}</h1>
        </div>
      </header>

      <div className="tpl-corp-body">
        <section className="tpl-corp-meta">
          <div>
            <p className="tpl-micro-label">BILL TO</p>
            <h3>{client.companyName || "Client Name"}</h3>
            {client.contactPerson && <p className="tpl-strong-sub">{client.contactPerson}</p>}
            {client.email && <p>{client.email}</p>}
            {client.phone && <p>{client.phone}</p>}
            {clientAddress.map((line, idx) => (
              <p key={idx}>{line}</p>
            ))}
          </div>

          <div className="tpl-corp-details-box">
            <div className="tpl-corp-detail-row">
              <span>Status</span>
              <strong className={`tpl-corp-status-text status-${status}`}>
                {status.toUpperCase()}
              </strong>
            </div>
            <div className="tpl-corp-detail-row">
              <span>Invoice Date</span>
              <strong>{formatDateDisplay(invoiceDate)}</strong>
            </div>
            <div className="tpl-corp-detail-row">
              <span>Due Date</span>
              <strong>{formatDateDisplay(dueDate)}</strong>
            </div>
            <div className="tpl-corp-detail-row">
              <span>Currency</span>
              <strong>{currency}</strong>
            </div>
          </div>
        </section>

        <table className="tpl-table tpl-corp-table">
          <thead>
            <tr>
              <th style={{ width: "44px" }}>No.</th>
              <th>Description</th>
              <th className="num" style={{ width: "70px" }}>Qty</th>
              <th className="num" style={{ width: "110px" }}>Unit Price</th>
              <th className="num" style={{ width: "120px" }}>Line Total</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} className="tpl-empty-cell">
                  No line items added
                </td>
              </tr>
            ) : (
              items.map((item, idx) => (
                <tr key={idx}>
                  <td>{idx + 1}</td>
                  <td>{item.description || "Service"}</td>
                  <td className="num">{Number(item.quantity || 0)}</td>
                  <td className="num">{formatCurrency(item.rate, currency)}</td>
                  <td className="num strong-cell">
                    {formatCurrency(
                      Number(item.quantity || 0) * Number(item.rate || 0),
                      currency
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <section className="tpl-corp-summary">
          <div className="tpl-corp-instructions">
            <div className="tpl-words-box">
              <span className="tpl-micro-label">AMOUNT IN WORDS</span>
              <p>{numberToWords(total, currency)}</p>
            </div>
            {paymentInstructions && (
              <div className="tpl-info-panel">
                <h4>REMITTANCE / PAYMENT DETAILS</h4>
                <p>{paymentInstructions}</p>
              </div>
            )}
          </div>

          <div className="tpl-corp-totals">
            <div className="tpl-total-line">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal, currency)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="tpl-total-line">
                <span>
                  Discount
                  {discountType === "percentage" ? ` (${discountValue}%)` : ""}
                </span>
                <span>−{formatCurrency(discountAmount, currency)}</span>
              </div>
            )}
            <div className="tpl-total-line">
              <span>Tax ({taxRate}%)</span>
              <span>{formatCurrency(taxAmount, currency)}</span>
            </div>
            <div className="tpl-corp-grand-total">
              <span>Total Due</span>
              <span>{formatCurrency(total, currency)}</span>
            </div>
          </div>
        </section>

        <footer className="tpl-corp-footer">
          <div>
            {notes && (
              <>
                <p className="tpl-micro-label">NOTES</p>
                <p className="tpl-corp-note-copy">{notes}</p>
              </>
            )}
          </div>
          <div className="tpl-signatory">
            <div className="tpl-sign-line" />
            <p className="tpl-micro-label">
              FOR {String(sender.businessName || "YOUR BUSINESS").toUpperCase()}
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default CorporateTemplate;
