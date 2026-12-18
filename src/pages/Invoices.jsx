import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Copy,
  Download,
  Eye,
  FileText,
  Pencil,
  Plus,
  Printer,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react";
import Layout from "../components/Layout";
import InvoicePreview from "../components/templates/InvoicePreview";
import { INVOICE_TEMPLATES } from "../components/templates/templateMeta";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import EmptyState from "../components/ui/EmptyState";
import StatusBadge from "../components/ui/StatusBadge";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import {
  createClient,
  createInvoice,
  deleteInvoice,
  fetchBusinessSettings,
  fetchClients,
  fetchInvoices,
  updateInvoice,
  updateInvoiceStatus,
} from "../services/invoiceService";
import {
  calculateInvoiceTotals,
  calculateLineAmount,
  CURRENCIES,
  formatCurrency,
  formatDateDisplay,
  generateNextInvoiceNumber,
  getEffectiveInvoiceStatus,
  todayInputDate,
  toInputDate,
} from "../utils/invoiceCalculations";
import { exportInvoiceToPdf } from "../utils/pdfExport";

const EMPTY_ITEM = { description: "", quantity: 1, rate: 0 };

function buildSenderFromSettings(settings, userEmail = "") {
  return {
    businessName: settings?.business_name || "",
    email: settings?.email || userEmail || "",
    phone: settings?.phone || "",
    address: settings?.address || "",
    taxId: settings?.tax_id || "",
    website: settings?.website || "",
  };
}

function buildClientSnapshot(client) {
  if (!client) {
    return {
      companyName: "",
      contactPerson: "",
      email: "",
      phone: "",
      addressLine1: "",
      city: "",
      state: "",
      country: "",
    };
  }
  return {
    companyName: client.company_name || "",
    contactPerson: client.contact_person || "",
    email: client.email || "",
    phone: client.phone || "",
    addressLine1: client.address_line1 || "",
    city: client.city || "",
    state: client.state || "",
    country: client.country || "",
  };
}

function Invoices() {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [viewMode, setViewMode] = useState("list"); // "list" | "builder"
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  const [invoices, setInvoices] = useState([]);
  const [clients, setClients] = useState([]);
  const [settings, setSettings] = useState(null);

  // List filters
  const [searchQuery, setSearchQuery] = useState(searchParams.get("q") || "");
  const [statusFilter, setStatusFilter] = useState("all");

  // Modal preview & delete
  const [modalInvoice, setModalInvoice] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Offscreen PDF target for downloading directly from table rows
  const [pdfRenderInvoice, setPdfRenderInvoice] = useState(null);
  const offscreenPdfRef = useRef(null);
  const builderPreviewRef = useRef(null);

  // Builder form state
  const [editingId, setEditingId] = useState(null);
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [status, setStatus] = useState("draft");
  const [template, setTemplate] = useState("classic");
  const [invoiceDate, setInvoiceDate] = useState(todayInputDate(0));
  const [dueDate, setDueDate] = useState(todayInputDate(14));
  const [currency, setCurrency] = useState("INR");
  const [discountType, setDiscountType] = useState("percentage");
  const [discountValue, setDiscountValue] = useState(0);
  const [taxRate, setTaxRate] = useState(18);
  const [notes, setNotes] = useState(
    "Thank you for your business! Payment is due within 30 days."
  );
  const [paymentInstructions, setPaymentInstructions] = useState("");
  const [sender, setSender] = useState(buildSenderFromSettings(null));
  const [selectedClientId, setSelectedClientId] = useState("");
  const [clientSnapshot, setClientSnapshot] = useState(buildClientSnapshot(null));
  const [items, setItems] = useState([{ ...EMPTY_ITEM }]);

  const loadAll = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const [invList, clientList, bizSettings] = await Promise.all([
        fetchInvoices(user.id),
        fetchClients(user.id),
        fetchBusinessSettings(user.id),
      ]);
      setInvoices(invList);
      setClients(clientList);
      setSettings(bizSettings);
      return { invList, clientList, bizSettings };
    } catch (err) {
      toast.error(err?.message || "Failed to load invoices.");
      return null;
    } finally {
      setLoading(false);
    }
  }, [user?.id, toast]);

  const initNewInvoiceForm = useCallback(
    (invList, bizSettings, clientList, preselectClientId = "") => {
      setEditingId(null);
      setInvoiceNumber(generateNextInvoiceNumber(invList));
      setStatus("draft");
      setTemplate(bizSettings?.default_template || "classic");
      setInvoiceDate(todayInputDate(0));
      setDueDate(todayInputDate(14));
      setCurrency(bizSettings?.default_currency || "INR");
      setDiscountType("percentage");
      setDiscountValue(0);
      setTaxRate(Number(bizSettings?.default_tax_rate ?? 18));
      setNotes(
        bizSettings?.default_notes ||
          "Thank you for your business! Payment is due within 30 days."
      );
      setPaymentInstructions(bizSettings?.default_payment_instructions || "");
      setSender(buildSenderFromSettings(bizSettings, user?.email));
      setItems([{ ...EMPTY_ITEM }]);

      if (preselectClientId) {
        const match = (clientList || []).find((c) => c.id === preselectClientId);
        setSelectedClientId(match ? match.id : "");
        setClientSnapshot(buildClientSnapshot(match));
      } else {
        setSelectedClientId("");
        setClientSnapshot(buildClientSnapshot(null));
      }
    },
    [user?.email]
  );

  const loadInvoiceIntoBuilder = useCallback((inv) => {
    setEditingId(inv.id);
    setInvoiceNumber(inv.invoice_number || "");
    setStatus(inv.status || "draft");
    setTemplate(inv.template || "classic");
    setInvoiceDate(toInputDate(inv.invoice_date) || todayInputDate(0));
    setDueDate(toInputDate(inv.due_date) || todayInputDate(14));
    setCurrency(inv.currency || "INR");
    setDiscountType(inv.discount_type || "percentage");
    setDiscountValue(Number(inv.discount_value || 0));
    setTaxRate(Number(inv.tax_rate || 0));
    setNotes(inv.notes || "");
    setPaymentInstructions(inv.payment_instructions || "");
    setSender({
      businessName: inv.sender?.businessName || "",
      email: inv.sender?.email || "",
      phone: inv.sender?.phone || "",
      address: inv.sender?.address || inv.sender?.addressLine1 || "",
      taxId: inv.sender?.taxId || "",
      website: inv.sender?.website || "",
    });
    setSelectedClientId(inv.client_id || "");
    setClientSnapshot({
      companyName: inv.client_snapshot?.companyName || "",
      contactPerson: inv.client_snapshot?.contactPerson || "",
      email: inv.client_snapshot?.email || "",
      phone: inv.client_snapshot?.phone || "",
      addressLine1: inv.client_snapshot?.addressLine1 || "",
      city: inv.client_snapshot?.city || "",
      state: inv.client_snapshot?.state || "",
      country: inv.client_snapshot?.country || "",
    });
    setItems(
      Array.isArray(inv.items) && inv.items.length > 0
        ? inv.items.map((item) => ({
            description: item.description || "",
            quantity: Number(item.quantity ?? 1),
            rate: Number(item.rate ?? 0),
          }))
        : [{ ...EMPTY_ITEM }]
    );
    setViewMode("builder");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const hasLoadedRef = useRef(false);

  useEffect(() => {
    let active = true;
    hasLoadedRef.current = false;

    const bootstrap = async () => {
      const result = await loadAll();
      if (!active || !result) return;
      hasLoadedRef.current = true;

      const mode = searchParams.get("mode");
      const editParam = searchParams.get("edit");
      const clientParam = searchParams.get("client");
      const queryParam = searchParams.get("q");

      if (queryParam) {
        setSearchQuery(queryParam);
      }

      if (editParam) {
        const target = result.invList.find((inv) => inv.id === editParam);
        if (target) {
          loadInvoiceIntoBuilder(target);
          return;
        }
      }

      if (mode === "new") {
        initNewInvoiceForm(
          result.invList,
          result.bizSettings,
          result.clientList,
          clientParam || ""
        );
        setViewMode("builder");
      } else {
        initNewInvoiceForm(result.invList, result.bizSettings, result.clientList);
        setViewMode("list");
      }
    };

    bootstrap();
    return () => {
      active = false;
    };
    // Run initial fetch per user session; searchParams navigation is handled below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const searchKey = searchParams.toString();
  useEffect(() => {
    if (!hasLoadedRef.current) return;
    const params = new URLSearchParams(searchKey);
    const mode = params.get("mode");
    const editParam = params.get("edit");
    const clientParam = params.get("client");
    const queryParam = params.get("q");

    if (queryParam !== null) {
      setSearchQuery(queryParam);
    }

    if (editParam) {
      const target = invoices.find((inv) => inv.id === editParam);
      if (target) {
        loadInvoiceIntoBuilder(target);
        return;
      }
    }

    if (mode === "new") {
      initNewInvoiceForm(invoices, settings, clients, clientParam || "");
      setViewMode("builder");
    } else if (!editParam && !mode) {
      setViewMode("list");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchKey]);

  // Live accurate totals
  const totals = useMemo(
    () =>
      calculateInvoiceTotals(items, {
        discountType,
        discountValue,
        taxRate,
      }),
    [items, discountType, discountValue, taxRate]
  );

  // Live preview object (template switching never mutates/loses entered data)
  const liveInvoiceData = useMemo(
    () => ({
      invoiceNumber: invoiceNumber || "INV-DRAFT",
      status,
      template,
      invoiceDate,
      dueDate,
      currency,
      sender,
      client: clientSnapshot,
      items: totals.items,
      subtotal: totals.subtotal,
      discountType,
      discountValue,
      discountAmount: totals.discountAmount,
      taxRate,
      taxAmount: totals.taxAmount,
      total: totals.total,
      notes,
      paymentInstructions,
    }),
    [
      invoiceNumber,
      status,
      template,
      invoiceDate,
      dueDate,
      currency,
      sender,
      clientSnapshot,
      totals,
      discountType,
      discountValue,
      taxRate,
      notes,
      paymentInstructions,
    ]
  );

  const handleSelectSavedClient = (clientId) => {
    setSelectedClientId(clientId);
    if (!clientId) return;
    const match = clients.find((c) => c.id === clientId);
    if (match) {
      setClientSnapshot(buildClientSnapshot(match));
    }
  };

  const handleSaveManualClient = async () => {
    if (!clientSnapshot.companyName.trim() || !clientSnapshot.email.trim()) {
      toast.error("Enter client company name and email before saving.");
      return;
    }
    try {
      const created = await createClient(user.id, {
        company_name: clientSnapshot.companyName,
        contact_person: clientSnapshot.contactPerson,
        email: clientSnapshot.email,
        phone: clientSnapshot.phone,
        address_line1: clientSnapshot.addressLine1,
        city: clientSnapshot.city,
        state: clientSnapshot.state,
        country: clientSnapshot.country,
        notes: "",
      });
      setClients((prev) => [created, ...prev]);
      setSelectedClientId(created.id);
      toast.success(`Saved ${created.company_name} to your clients.`);
    } catch (err) {
      toast.error(err?.message || "Failed to save client.");
    }
  };

  const handleItemChange = (index, field, value) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        if (field === "description") return { ...item, description: value };
        const numeric = value === "" ? "" : Math.max(0, Number(value));
        return { ...item, [field]: numeric };
      })
    );
  };

  const addItem = () => {
    setItems((prev) => [...prev, { ...EMPTY_ITEM }]);
  };

  const removeItem = (index) => {
    setItems((prev) => {
      if (prev.length === 1) return [{ ...EMPTY_ITEM }];
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleSaveInvoice = async (overrideStatus) => {
    if (!invoiceNumber.trim()) {
      toast.error("Please enter an invoice number.");
      return;
    }
    if (!clientSnapshot.companyName.trim()) {
      toast.error("Please select a client or enter a client name.");
      return;
    }
    if (items.length === 0 || items.every((it) => !it.description.trim())) {
      toast.error("Please add at least one line item description.");
      return;
    }

    const nextStatus = overrideStatus || status;
    setSaving(true);
    try {
      const payload = {
        client_id: selectedClientId || null,
        invoice_number: invoiceNumber.trim(),
        status: nextStatus,
        template,
        sender,
        client_snapshot: clientSnapshot,
        invoice_date: invoiceDate || todayInputDate(0),
        due_date: dueDate || todayInputDate(14),
        currency,
        discount_type: discountType,
        discount_value: Number(discountValue || 0),
        discount_amount: totals.discountAmount,
        tax_rate: Number(taxRate || 0),
        items: totals.items,
        subtotal: totals.subtotal,
        tax_amount: totals.taxAmount,
        total: totals.total,
        notes,
        payment_instructions: paymentInstructions,
      };

      let saved;
      if (editingId) {
        saved = await updateInvoice(user.id, editingId, payload);
        toast.success(`Invoice ${saved.invoice_number} updated.`);
      } else {
        saved = await createInvoice(user.id, payload);
        setEditingId(saved.id);
        toast.success(`Invoice ${saved.invoice_number} saved.`);
      }
      setStatus(saved.status);
      await loadAll();
    } catch (err) {
      toast.error(err?.message || "Failed to save invoice.");
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (inv) => {
    try {
      const nextNum = generateNextInvoiceNumber(invoices);
      const duplicated = await createInvoice(user.id, {
        client_id: inv.client_id || null,
        invoice_number: nextNum,
        status: "draft",
        template: inv.template || "classic",
        sender: inv.sender || {},
        client_snapshot: inv.client_snapshot || {},
        invoice_date: todayInputDate(0),
        due_date: todayInputDate(14),
        currency: inv.currency || "INR",
        discount_type: inv.discount_type || "percentage",
        discount_value: Number(inv.discount_value || 0),
        discount_amount: Number(inv.discount_amount || 0),
        tax_rate: Number(inv.tax_rate || 0),
        items: inv.items || [],
        subtotal: Number(inv.subtotal || 0),
        tax_amount: Number(inv.tax_amount || 0),
        total: Number(inv.total || 0),
        notes: inv.notes || "",
        payment_instructions: inv.payment_instructions || "",
      });
      toast.success(`Duplicated as ${duplicated.invoice_number}.`);
      await loadAll();
    } catch (err) {
      toast.error(err?.message || "Failed to duplicate invoice.");
    }
  };

  const handleInlineStatusChange = async (inv, newStatus) => {
    try {
      await updateInvoiceStatus(user.id, inv.id, newStatus);
      setInvoices((prev) =>
        prev.map((row) =>
          row.id === inv.id ? { ...row, status: newStatus } : row
        )
      );
      toast.success(`Status updated to ${newStatus}.`);
    } catch (err) {
      toast.error(err?.message || "Failed to update status.");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteInvoice(user.id, deleteTarget.id);
      toast.success(`Deleted ${deleteTarget.invoice_number}.`);
      if (editingId === deleteTarget.id) {
        initNewInvoiceForm(invoices, settings, clients);
      }
      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      toast.error(err?.message || "Failed to delete invoice.");
    } finally {
      setDeleting(false);
    }
  };

  const handleDownloadBuilderPdf = async () => {
    setExportingPdf(true);
    try {
      await exportInvoiceToPdf(
        builderPreviewRef.current?.querySelector(".invoice-paper-sheet"),
        `${invoiceNumber || "invoice"}.pdf`
      );
      toast.success("PDF downloaded.");
    } catch (err) {
      toast.error(err?.message || "Failed to generate PDF.");
    } finally {
      setExportingPdf(false);
    }
  };

  const handleDownloadRowPdf = async (inv) => {
    const mapped = {
      invoiceNumber: inv.invoice_number,
      status: getEffectiveInvoiceStatus(inv),
      template: inv.template || "classic",
      invoiceDate: inv.invoice_date,
      dueDate: inv.due_date,
      currency: inv.currency || "INR",
      sender: inv.sender || {},
      client: inv.client_snapshot || {},
      items: inv.items || [],
      subtotal: inv.subtotal,
      discountType: inv.discount_type || "percentage",
      discountValue: inv.discount_value || 0,
      discountAmount: inv.discount_amount || 0,
      taxRate: inv.tax_rate || 0,
      taxAmount: inv.tax_amount || 0,
      total: inv.total,
      notes: inv.notes || "",
      paymentInstructions: inv.payment_instructions || "",
    };

    setPdfRenderInvoice(mapped);
    setExportingPdf(true);

    // Wait a tick for the offscreen template to render with the selected invoice
    setTimeout(async () => {
      try {
        await exportInvoiceToPdf(
          offscreenPdfRef.current?.querySelector(".invoice-paper-sheet"),
          `${inv.invoice_number || "invoice"}.pdf`
        );
        toast.success(`Downloaded ${inv.invoice_number}.pdf`);
      } catch (err) {
        toast.error(err?.message || "Failed to download PDF.");
      } finally {
        setExportingPdf(false);
        setPdfRenderInvoice(null);
      }
    }, 80);
  };

  const handlePrint = () => {
    window.print();
  };

  const startNewInvoice = () => {
    initNewInvoiceForm(invoices, settings, clients);
    setSearchParams({});
    setViewMode("builder");
  };

  const filteredInvoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return invoices.filter((inv) => {
      const effective = getEffectiveInvoiceStatus(inv);
      if (statusFilter !== "all" && effective !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        String(inv.invoice_number || "").toLowerCase().includes(q) ||
        String(inv.client_snapshot?.companyName || "").toLowerCase().includes(q) ||
        String(inv.client_snapshot?.email || "").toLowerCase().includes(q)
      );
    });
  }, [invoices, searchQuery, statusFilter]);

  const toPreviewPayload = (inv) => ({
    invoiceNumber: inv.invoice_number,
    status: getEffectiveInvoiceStatus(inv),
    template: inv.template || "classic",
    invoiceDate: inv.invoice_date,
    dueDate: inv.due_date,
    currency: inv.currency || "INR",
    sender: inv.sender || {},
    client: inv.client_snapshot || {},
    items: inv.items || [],
    subtotal: inv.subtotal,
    discountType: inv.discount_type || "percentage",
    discountValue: inv.discount_value || 0,
    discountAmount: inv.discount_amount || 0,
    taxRate: inv.tax_rate || 0,
    taxAmount: inv.tax_amount || 0,
    total: inv.total,
    notes: inv.notes || "",
    paymentInstructions: inv.payment_instructions || "",
  });

  return (
    <Layout
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Search invoice # or client…"
    >
      <div className="page-header no-print">
        <div>
          <h1 className="page-title">
            {viewMode === "builder"
              ? editingId
                ? `Edit ${invoiceNumber}`
                : "Create Invoice"
              : "Invoices"}
          </h1>
          <p className="page-subtitle">
            {viewMode === "builder"
              ? "Customize details, switch templates live, and export to A4 PDF."
              : "Create, filter, duplicate, and track all your invoices."}
          </p>
        </div>

        <div className="page-header-actions">
          <div className="segmented-control" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "list"}
              className={`segmented-btn ${viewMode === "list" ? "is-active" : ""}`}
              onClick={() => setViewMode("list")}
            >
              All Invoices ({invoices.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "builder"}
              className={`segmented-btn ${viewMode === "builder" ? "is-active" : ""}`}
              onClick={() => setViewMode("builder")}
            >
              {editingId ? "Editor" : "New Invoice"}
            </button>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={startNewInvoice}
          >
            <Plus size={16} />
            <span>New Invoice</span>
          </button>
        </div>
      </div>

      {viewMode === "list" ? (
        <div className="card no-print">
          <div className="toolbar-row">
            <div className="filter-tabs" role="group" aria-label="Filter by status">
              {[
                { key: "all", label: "All" },
                { key: "draft", label: "Draft" },
                { key: "sent", label: "Pending" },
                { key: "paid", label: "Paid" },
                { key: "overdue", label: "Overdue" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={`filter-tab ${
                    statusFilter === tab.key ? "is-active" : ""
                  }`}
                  onClick={() => setStatusFilter(tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="search-inline-wrap">
              <Search size={14} />
              <input
                type="search"
                placeholder="Search invoice # or client…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {loading ? (
            <div className="empty-state">
              <p>Loading invoices…</p>
            </div>
          ) : filteredInvoices.length === 0 ? (
            <EmptyState
              icon={FileText}
              title={
                searchQuery || statusFilter !== "all"
                  ? "No invoices match your filters"
                  : "No invoices created yet"
              }
              description={
                searchQuery || statusFilter !== "all"
                  ? "Try resetting your search or status filter."
                  : "Build your first invoice with live preview and A4 PDF export."
              }
              action={
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={startNewInvoice}
                >
                  <Plus size={16} />
                  <span>Create Invoice</span>
                </button>
              }
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Invoice #</th>
                    <th>Client</th>
                    <th>Issue Date</th>
                    <th>Due Date</th>
                    <th>Status</th>
                    <th className="td-num">Total</th>
                    <th className="td-num">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInvoices.map((inv) => {
                    const effective = getEffectiveInvoiceStatus(inv);
                    return (
                      <tr key={inv.id}>
                        <td className="td-primary">{inv.invoice_number}</td>
                        <td>
                          <span className="td-primary">
                            {inv.client_snapshot?.companyName || "Client"}
                          </span>
                          {inv.client_snapshot?.email && (
                            <span className="td-sub">
                              {inv.client_snapshot.email}
                            </span>
                          )}
                        </td>
                        <td>{formatDateDisplay(inv.invoice_date)}</td>
                        <td>{formatDateDisplay(inv.due_date)}</td>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <StatusBadge status={effective} />
                            <select
                              aria-label={`Change status for ${inv.invoice_number}`}
                              className="status-select-inline"
                              value={inv.status}
                              onChange={(e) =>
                                handleInlineStatusChange(inv, e.target.value)
                              }
                            >
                              <option value="draft">Draft</option>
                              <option value="sent">Pending</option>
                              <option value="paid">Paid</option>
                              <option value="overdue">Overdue</option>
                            </select>
                          </div>
                        </td>
                        <td className="td-num td-primary">
                          {formatCurrency(inv.total, inv.currency)}
                        </td>
                        <td>
                          <div className="table-actions-row">
                            <button
                              type="button"
                              className="icon-btn"
                              title="Preview"
                              aria-label={`Preview ${inv.invoice_number}`}
                              onClick={() => setModalInvoice(inv)}
                            >
                              <Eye size={15} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              title="Download PDF"
                              aria-label={`Download ${inv.invoice_number} PDF`}
                              onClick={() => handleDownloadRowPdf(inv)}
                              disabled={exportingPdf}
                            >
                              <Download size={15} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              title="Duplicate"
                              aria-label={`Duplicate ${inv.invoice_number}`}
                              onClick={() => handleDuplicate(inv)}
                            >
                              <Copy size={15} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              title="Edit"
                              aria-label={`Edit ${inv.invoice_number}`}
                              onClick={() => loadInvoiceIntoBuilder(inv)}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn icon-btn-danger"
                              title="Delete"
                              aria-label={`Delete ${inv.invoice_number}`}
                              onClick={() => setDeleteTarget(inv)}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="builder-workspace">
          <div className="builder-form-col no-print">
            {/* Invoice Metadata */}
            <section className="builder-section">
              <div className="builder-section-head">
                <h3>Invoice Details</h3>
                <StatusBadge status={status} />
              </div>

              <div className="form-grid-3" style={{ marginBottom: "12px" }}>
                <div className="form-field">
                  <label htmlFor="inv-num">Invoice Number</label>
                  <input
                    id="inv-num"
                    type="text"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="inv-date">Issue Date</label>
                  <input
                    id="inv-date"
                    type="date"
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="inv-due">Due Date</label>
                  <input
                    id="inv-due"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-field">
                  <label htmlFor="inv-currency">Currency</label>
                  <select
                    id="inv-currency"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-field">
                  <label htmlFor="inv-status">Status</label>
                  <select
                    id="inv-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    <option value="draft">Draft</option>
                    <option value="sent">Pending (Sent)</option>
                    <option value="paid">Paid</option>
                    <option value="overdue">Overdue</option>
                  </select>
                </div>
              </div>
            </section>

            {/* From (Business) & Bill To (Client) */}
            <section className="builder-section">
              <div className="builder-section-head">
                <h3>From (Your Business)</h3>
              </div>

              <div className="form-grid-2">
                <div className="form-field">
                  <label htmlFor="sender-name">Business Name</label>
                  <input
                    id="sender-name"
                    type="text"
                    placeholder="Your Studio / Company"
                    value={sender.businessName}
                    onChange={(e) =>
                      setSender({ ...sender, businessName: e.target.value })
                    }
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="sender-email">Business Email</label>
                  <input
                    id="sender-email"
                    type="email"
                    placeholder="billing@company.com"
                    value={sender.email}
                    onChange={(e) =>
                      setSender({ ...sender, email: e.target.value })
                    }
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="sender-phone">Phone</label>
                  <input
                    id="sender-phone"
                    type="text"
                    value={sender.phone}
                    onChange={(e) =>
                      setSender({ ...sender, phone: e.target.value })
                    }
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="sender-tax">Tax ID / GSTIN</label>
                  <input
                    id="sender-tax"
                    type="text"
                    value={sender.taxId}
                    onChange={(e) =>
                      setSender({ ...sender, taxId: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="form-field" style={{ marginTop: "12px" }}>
                <label htmlFor="sender-address">Business Address</label>
                <input
                  id="sender-address"
                  type="text"
                  placeholder="Address, City, Country"
                  value={sender.address}
                  onChange={(e) =>
                    setSender({ ...sender, address: e.target.value })
                  }
                />
              </div>
            </section>

            <section className="builder-section">
              <div className="builder-section-head">
                <h3>Bill To (Client)</h3>
                {!selectedClientId && clientSnapshot.companyName && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={handleSaveManualClient}
                  >
                    Save Client
                  </button>
                )}
              </div>

              <div className="form-field" style={{ marginBottom: "12px" }}>
                <label htmlFor="inv-client-select">Saved Client</label>
                <select
                  id="inv-client-select"
                  value={selectedClientId}
                  onChange={(e) => handleSelectSavedClient(e.target.value)}
                >
                  <option value="">-- Enter manually or choose saved client --</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.company_name} ({c.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-grid-2">
                <div className="form-field">
                  <label htmlFor="bill-company">Company / Client Name *</label>
                  <input
                    id="bill-company"
                    type="text"
                    placeholder="Client Company"
                    value={clientSnapshot.companyName}
                    onChange={(e) =>
                      setClientSnapshot({
                        ...clientSnapshot,
                        companyName: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="bill-contact">Contact Person</label>
                  <input
                    id="bill-contact"
                    type="text"
                    placeholder="Contact name"
                    value={clientSnapshot.contactPerson}
                    onChange={(e) =>
                      setClientSnapshot({
                        ...clientSnapshot,
                        contactPerson: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="bill-email">Client Email</label>
                  <input
                    id="bill-email"
                    type="email"
                    placeholder="client@company.com"
                    value={clientSnapshot.email}
                    onChange={(e) =>
                      setClientSnapshot({
                        ...clientSnapshot,
                        email: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="bill-address">Client Address</label>
                  <input
                    id="bill-address"
                    type="text"
                    placeholder="Street, City"
                    value={clientSnapshot.addressLine1}
                    onChange={(e) =>
                      setClientSnapshot({
                        ...clientSnapshot,
                        addressLine1: e.target.value,
                      })
                    }
                  />
                </div>
              </div>
            </section>

            {/* Line Items */}
            <section className="builder-section">
              <div className="builder-section-head">
                <h3>Line Items</h3>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={addItem}
                >
                  <Plus size={14} />
                  <span>Add Item</span>
                </button>
              </div>

              <div className="line-items-list">
                <div className="line-items-header">
                  <span>Description</span>
                  <span>Qty</span>
                  <span>Unit Price</span>
                  <span style={{ textAlign: "right" }}>Amount</span>
                  <span />
                </div>

                {items.map((item, idx) => {
                  const lineTotal = calculateLineAmount(item.quantity, item.rate);
                  return (
                    <div className="line-item-row" key={idx}>
                      <input
                        type="text"
                        className="input-control"
                        placeholder="Service or product description"
                        value={item.description}
                        onChange={(e) =>
                          handleItemChange(idx, "description", e.target.value)
                        }
                      />
                      <input
                        type="number"
                        className="input-control"
                        min="0"
                        step="1"
                        aria-label="Quantity"
                        value={item.quantity}
                        onChange={(e) =>
                          handleItemChange(idx, "quantity", e.target.value)
                        }
                      />
                      <input
                        type="number"
                        className="input-control"
                        min="0"
                        step="0.01"
                        aria-label="Unit Price"
                        value={item.rate}
                        onChange={(e) =>
                          handleItemChange(idx, "rate", e.target.value)
                        }
                      />
                      <div className="line-amount-readonly">
                        {formatCurrency(lineTotal, currency)}
                      </div>
                      <button
                        type="button"
                        className="icon-btn icon-btn-danger"
                        onClick={() => removeItem(idx)}
                        aria-label="Remove line item"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Discounts, Taxes, Notes, Payment Instructions */}
            <section className="builder-section">
              <div className="summary-grid-editor">
                <div className="auth-form">
                  <div className="form-field">
                    <label>Discount</label>
                    <div className="discount-input-group">
                      <select
                        aria-label="Discount type"
                        value={discountType}
                        onChange={(e) => setDiscountType(e.target.value)}
                      >
                        <option value="percentage">%</option>
                        <option value="fixed">{currency}</option>
                      </select>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        aria-label="Discount value"
                        value={discountValue}
                        onChange={(e) =>
                          setDiscountValue(
                            e.target.value === ""
                              ? 0
                              : Math.max(0, Number(e.target.value))
                          )
                        }
                      />
                    </div>
                  </div>

                  <div className="form-field">
                    <label htmlFor="inv-tax-rate">Tax Rate (%)</label>
                    <input
                      id="inv-tax-rate"
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={taxRate}
                      onChange={(e) =>
                        setTaxRate(
                          e.target.value === ""
                            ? 0
                            : Math.min(100, Math.max(0, Number(e.target.value)))
                        )
                      }
                    />
                  </div>
                </div>

                <div className="totals-calc-card">
                  <div className="totals-calc-row">
                    <span>Subtotal</span>
                    <strong>{formatCurrency(totals.subtotal, currency)}</strong>
                  </div>
                  <div className="totals-calc-row">
                    <span>Discount</span>
                    <strong>
                      −{formatCurrency(totals.discountAmount, currency)}
                    </strong>
                  </div>
                  <div className="totals-calc-row">
                    <span>Tax ({taxRate}%)</span>
                    <strong>{formatCurrency(totals.taxAmount, currency)}</strong>
                  </div>
                  <div className="totals-calc-row totals-calc-grand">
                    <span>Grand Total</span>
                    <strong>{formatCurrency(totals.total, currency)}</strong>
                  </div>
                </div>
              </div>

              <div className="form-grid-2" style={{ marginTop: "16px" }}>
                <div className="form-field">
                  <label htmlFor="inv-payment">Payment Instructions</label>
                  <textarea
                    id="inv-payment"
                    rows="3"
                    placeholder="Bank account, UPI ID, or payment link…"
                    value={paymentInstructions}
                    onChange={(e) => setPaymentInstructions(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="inv-notes">Notes &amp; Terms</label>
                  <textarea
                    id="inv-notes"
                    rows="3"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
              </div>

              <div className="page-header-actions" style={{ marginTop: "16px" }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handleSaveInvoice()}
                  disabled={saving}
                >
                  <Save size={15} />
                  <span>
                    {saving
                      ? "Saving…"
                      : editingId
                      ? "Update Invoice"
                      : "Save Invoice"}
                  </span>
                </button>
                {status === "draft" && (
                  <button
                    type="button"
                    className="btn btn-dark"
                    onClick={() => handleSaveInvoice("sent")}
                    disabled={saving}
                  >
                    Save &amp; Mark Pending
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setViewMode("list")}
                >
                  Back to List
                </button>
              </div>
            </section>
          </div>

          {/* Live Preview + Template Switcher Column */}
          <div className="builder-preview-col">
            <div className="preview-toolbar no-print">
              <div className="template-pills" role="group" aria-label="Invoice templates">
                {INVOICE_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    className={`template-pill ${
                      template === tpl.id ? "is-active" : ""
                    }`}
                    onClick={() => setTemplate(tpl.id)}
                  >
                    {tpl.name}
                  </button>
                ))}
              </div>

              <div className="preview-actions-bar">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handlePrint}
                >
                  <Printer size={14} />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={handleDownloadBuilderPdf}
                  disabled={exportingPdf}
                >
                  <Download size={14} />
                  <span>{exportingPdf ? "Exporting…" : "Download PDF"}</span>
                </button>
              </div>
            </div>

            <div className="preview-stage" ref={builderPreviewRef}>
              <InvoicePreview invoice={liveInvoiceData} />
            </div>
          </div>
        </div>
      )}

      {/* Modal Preview for Table Rows */}
      {modalInvoice && (
        <div
          className="modal-backdrop no-print"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalInvoice(null)}
        >
          <div
            className="modal-card modal-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3>Preview — {modalInvoice.invoice_number}</h3>
              <div className="page-header-actions">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => handleDownloadRowPdf(modalInvoice)}
                  disabled={exportingPdf}
                >
                  <Download size={14} />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    const target = modalInvoice;
                    setModalInvoice(null);
                    loadInvoiceIntoBuilder(target);
                  }}
                >
                  <Pencil size={14} />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setModalInvoice(null)}
                  aria-label="Close preview"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="preview-stage">
              <InvoicePreview invoice={toPreviewPayload(modalInvoice)} />
            </div>
          </div>
        </div>
      )}

      {/* Offscreen A4 container for direct table-row PDF export */}
      {pdfRenderInvoice && (
        <div className="pdf-offscreen-host" ref={offscreenPdfRef} aria-hidden="true">
          <InvoicePreview invoice={pdfRenderInvoice} />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete invoice?"
        description={`Are you sure you want to permanently delete invoice ${
          deleteTarget?.invoice_number || ""
        }? This action cannot be undone.`}
        confirmLabel="Delete Invoice"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </Layout>
  );
}

export default Invoices;
