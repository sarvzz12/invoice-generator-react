export const CURRENCIES = [
  { code: "INR", symbol: "₹", label: "INR (₹)", locale: "en-IN", unit: "rupees", subUnit: "paise" },
  { code: "USD", symbol: "$", label: "USD ($)", locale: "en-US", unit: "dollars", subUnit: "cents" },
  { code: "EUR", symbol: "€", label: "EUR (€)", locale: "en-IE", unit: "euros", subUnit: "cents" },
  { code: "GBP", symbol: "£", label: "GBP (£)", locale: "en-GB", unit: "pounds", subUnit: "pence" },
];

export function roundMoney(value) {
  const num = Number(value) || 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

export function calculateLineAmount(quantity, rate) {
  const qty = Math.max(0, Number(quantity) || 0);
  const price = Math.max(0, Number(rate) || 0);
  return roundMoney(qty * price);
}

export function calculateInvoiceTotals(
  items = [],
  { discountType = "percentage", discountValue = 0, taxRate = 0 } = {}
) {
  const normalizedItems = (Array.isArray(items) ? items : []).map((item) => {
    const quantity = Math.max(0, Number(item.quantity) || 0);
    const rate = Math.max(0, Number(item.rate) || 0);
    const amount = roundMoney(quantity * rate);
    return {
      description: String(item.description || ""),
      quantity,
      rate,
      amount,
    };
  });

  const subtotal = roundMoney(
    normalizedItems.reduce((sum, item) => sum + item.amount, 0)
  );

  const rawDiscount = Math.max(0, Number(discountValue) || 0);
  let discountAmount = 0;
  if (discountType === "percentage") {
    const pct = Math.min(100, rawDiscount);
    discountAmount = roundMoney((subtotal * pct) / 100);
  } else {
    discountAmount = roundMoney(Math.min(subtotal, rawDiscount));
  }

  const taxableAmount = roundMoney(Math.max(0, subtotal - discountAmount));
  const safeTaxRate = Math.min(100, Math.max(0, Number(taxRate) || 0));
  const taxAmount = roundMoney((taxableAmount * safeTaxRate) / 100);
  const total = roundMoney(taxableAmount + taxAmount);

  return {
    items: normalizedItems,
    subtotal,
    discountAmount,
    taxableAmount,
    taxAmount,
    total,
  };
}

export function formatCurrency(amount, currencyCode = "INR") {
  const meta = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];
  try {
    return new Intl.NumberFormat(meta.locale, {
      style: "currency",
      currency: meta.code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(amount) || 0);
  } catch {
    return `${meta.symbol}${roundMoney(amount).toFixed(2)}`;
  }
}

export function formatDateDisplay(value) {
  if (!value) return "—";
  const parsed = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function toInputDate(value) {
  if (!value) return "";
  const str = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    return str.slice(0, 10);
  }
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

export function todayInputDate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getEffectiveInvoiceStatus(invoice) {
  if (!invoice) return "draft";
  if (invoice.status === "paid") return "paid";
  if (invoice.status === "overdue") return "overdue";
  if (invoice.status === "sent" && invoice.due_date) {
    const today = todayInputDate(0);
    if (toInputDate(invoice.due_date) < today) {
      return "overdue";
    }
  }
  return invoice.status || "draft";
}

export function generateNextInvoiceNumber(invoices = []) {
  const year = new Date().getFullYear();
  let maxSeq = 0;
  for (const inv of invoices) {
    const match = String(inv.invoice_number || "").match(/(\d+)$/);
    if (match) {
      const seq = Number(match[1]);
      if (seq > maxSeq) maxSeq = seq;
    }
  }
  const next = Math.max(maxSeq + 1, (invoices?.length || 0) + 1);
  return `INV-${year}-${String(next).padStart(3, "0")}`;
}

export function numberToWords(amount, currencyCode = "INR") {
  const ones = [
    "", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
    "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen",
    "seventeen", "eighteen", "nineteen",
  ];
  const tens = [
    "", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety",
  ];

  const convertWestern = (num) => {
    if (num === 0) return "";
    if (num < 20) return ones[num];
    if (num < 100) return `${tens[Math.floor(num / 10)]} ${ones[num % 10]}`.trim();
    if (num < 1000) return `${ones[Math.floor(num / 100)]} hundred ${convertWestern(num % 100)}`.trim();
    if (num < 1000000) {
      return `${convertWestern(Math.floor(num / 1000))} thousand ${convertWestern(num % 1000)}`.trim();
    }
    if (num < 1000000000) {
      return `${convertWestern(Math.floor(num / 1000000))} million ${convertWestern(num % 1000000)}`.trim();
    }
    return String(num);
  };

  const convertIndian = (num) => {
    if (num === 0) return "";
    if (num < 20) return ones[num];
    if (num < 100) return `${tens[Math.floor(num / 10)]} ${ones[num % 10]}`.trim();
    if (num < 1000) return `${ones[Math.floor(num / 100)]} hundred ${convertIndian(num % 100)}`.trim();
    if (num < 100000) {
      return `${convertIndian(Math.floor(num / 1000))} thousand ${convertIndian(num % 1000)}`.trim();
    }
    if (num < 10000000) {
      return `${convertIndian(Math.floor(num / 100000))} lakh ${convertIndian(num % 100000)}`.trim();
    }
    return `${convertIndian(Math.floor(num / 10000000))} crore ${convertIndian(num % 10000000)}`.trim();
  };

  const meta = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];
  const safe = Math.max(0, roundMoney(amount));
  const whole = Math.floor(safe);
  const fraction = Math.round((safe - whole) * 100);

  const converter = currencyCode === "INR" ? convertIndian : convertWestern;
  const wholeText = whole === 0 ? "zero" : converter(whole);

  let result = `${wholeText} ${meta.unit}`;
  if (fraction > 0) {
    result += ` and ${converter(fraction)} ${meta.subUnit}`;
  }
  return result.charAt(0).toUpperCase() + result.slice(1) + " only";
}
