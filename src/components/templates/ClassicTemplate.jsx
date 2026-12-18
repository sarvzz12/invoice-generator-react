import {
  formatCurrency,
  formatDateDisplay,
  numberToWords,
} from "../../utils/invoiceCalculations";

function formatAddressLines(obj) {
  const parts = [
    obj?.address || obj?.addressLine1,
    [obj?.city, obj?.state].filter(Boolean).join(", "),
    obj?.country,
  ].filter(Boolean);
  return parts;
}

function ClassicTemplate({ invoice }) {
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
    <div className="tpl tpl-classic">
      <div className="tpl-classic-bar" />

      <div className="tpl-classic-inner">
        <header className="tpl-classic-header">
          <div className="tpl-classic-brand">
            <div className="tpl-classic-mark" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </div>
            <div>
              <h2>{sender.businessName || "Your Business"}</h2>
              {sender.email && <p>{sender.email}</p>}
              {sender.phone && <p>{sender.phone}</p>}
              {senderAddress.map((line, idx) => (
                <p key={idx}>{line}</p>
              ))}
              {sender.taxId && <p>Tax ID: {sender.taxId}</p>}
              {sender.website && <p>{sender.website}</p>}
            </div>
          </div>

          <div className="tpl-classic-title-block">
            <h1>INVOICE</h1>
            <p className="tpl-inv-num">#{invoiceNumber}</p>
            <span className={`tpl-status tpl-status-${status}`}>
              {status.toUpperCase()}
            </span>
          </div>
        </header>

        <div className="tpl-classic-divider" />

        <section className="tpl-classic-meta">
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

          <div className="tpl-classic-dates">
            <div>
              <p className="tpl-micro-label">INVOICE DATE</p>
              <p className="tpl-date-val">{formatDateDisplay(invoiceDate)}</p>
            </div>
            <div>
              <p className="tpl-micro-label">DUE DATE</p>
              <p className="tpl-date-val">{formatDateDisplay(dueDate)}</p>
            </div>
          </div>
        </section>

        <table className="tpl-table tpl-classic-table">
          <thead>
            <tr>
              <th style={{ width: "44px" }}>#</th>
              <th>Description</th>
              <th className="num" style={{ width: "70px" }}>Qty</th>
              <th className="num" style={{ width: "110px" }}>Unit Price</th>
              <th className="num" style={{ width: "120px" }}>Amount</th>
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
                  <td className="num">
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

        <section className="tpl-classic-summary-wrap">
          <div className="tpl-words-box">
            <span className="tpl-micro-label">AMOUNT IN WORDS</span>
            <p>{numberToWords(total, currency)}</p>
          </div>

          <div className="tpl-totals-box">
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
            <div className="tpl-classic-grand-total">
              <span>TOTAL</span>
              <span>{formatCurrency(total, currency)}</span>
            </div>
          </div>
        </section>

        <section className="tpl-classic-bottom">
          <div className="tpl-notes-col">
            {paymentInstructions && (
              <div className="tpl-info-panel">
                <h4>PAYMENT INSTRUCTIONS</h4>
                <p>{paymentInstructions}</p>
              </div>
            )}
            {notes && (
              <div className="tpl-info-panel">
                <h4>NOTES</h4>
                <p>{notes}</p>
              </div>
            )}
          </div>

          <div className="tpl-signatory">
            <p className="tpl-micro-label">AUTHORIZED SIGNATORY</p>
            <div className="tpl-sign-line" />
            <strong>{sender.businessName || "Your Business"}</strong>
          </div>
        </section>

        <footer className="tpl-classic-footer">
          Thank you for your business.
          {sender.email ? ` Questions? Contact ${sender.email}` : ""}
        </footer>
      </div>

      <div className="tpl-classic-bar" />
    </div>
  );
}

export default ClassicTemplate;
