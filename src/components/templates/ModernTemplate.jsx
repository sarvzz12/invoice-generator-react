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

function ModernTemplate({ invoice }) {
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
    <div className="tpl tpl-modern">
      <header className="tpl-modern-header">
        <div>
          <span className="tpl-modern-tag">INVOICE</span>
          <h1>#{invoiceNumber}</h1>
          <span className={`tpl-status tpl-status-${status}`}>
            {status.toUpperCase()}
          </span>
        </div>

        <div className="tpl-modern-sender">
          <h2>{sender.businessName || "Your Business"}</h2>
          {sender.email && <p>{sender.email}</p>}
          {sender.phone && <p>{sender.phone}</p>}
          {senderAddress.map((line, idx) => (
            <p key={idx}>{line}</p>
          ))}
          {sender.taxId && <p>Tax ID: {sender.taxId}</p>}
          {sender.website && <p>{sender.website}</p>}
        </div>
      </header>

      <section className="tpl-modern-meta-grid">
        <div className="tpl-modern-card">
          <p className="tpl-micro-label">BILLED TO</p>
          <h3>{client.companyName || "Client Name"}</h3>
          {client.contactPerson && <p className="tpl-strong-sub">{client.contactPerson}</p>}
          {client.email && <p>{client.email}</p>}
          {client.phone && <p>{client.phone}</p>}
          {clientAddress.map((line, idx) => (
            <p key={idx}>{line}</p>
          ))}
        </div>

        <div className="tpl-modern-card tpl-modern-dates-card">
          <div>
            <p className="tpl-micro-label">ISSUE DATE</p>
            <p className="tpl-date-val">{formatDateDisplay(invoiceDate)}</p>
          </div>
          <div>
            <p className="tpl-micro-label">DUE DATE</p>
            <p className="tpl-date-val">{formatDateDisplay(dueDate)}</p>
          </div>
          <div>
            <p className="tpl-micro-label">AMOUNT DUE</p>
            <p className="tpl-modern-amount-highlight">
              {status === "paid" ? formatCurrency(0, currency) : formatCurrency(total, currency)}
            </p>
          </div>
        </div>
      </section>

      <table className="tpl-table tpl-modern-table">
        <thead>
          <tr>
            <th style={{ width: "40px" }}>#</th>
            <th>Item &amp; Description</th>
            <th className="num" style={{ width: "70px" }}>Qty</th>
            <th className="num" style={{ width: "110px" }}>Rate</th>
            <th className="num" style={{ width: "120px" }}>Total</th>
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
                <td className="muted-cell">{String(idx + 1).padStart(2, "0")}</td>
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

      <section className="tpl-modern-totals">
        <div className="tpl-words-box">
          <span className="tpl-micro-label">TOTAL IN WORDS</span>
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
          <div className="tpl-modern-grand-total">
            <span>Grand Total</span>
            <span>{formatCurrency(total, currency)}</span>
          </div>
        </div>
      </section>

      {(paymentInstructions || notes) && (
        <footer className="tpl-modern-footer">
          {paymentInstructions && (
            <div>
              <h4>Payment Instructions</h4>
              <p>{paymentInstructions}</p>
            </div>
          )}
          {notes && (
            <div>
              <h4>Notes &amp; Terms</h4>
              <p>{notes}</p>
            </div>
          )}
        </footer>
      )}
    </div>
  );
}

export default ModernTemplate;
