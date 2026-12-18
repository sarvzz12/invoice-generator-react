import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FilePlus2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import Layout from "../components/Layout";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import EmptyState from "../components/ui/EmptyState";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import {
  createClient,
  deleteClient,
  fetchClients,
  fetchInvoices,
  updateClient,
} from "../services/invoiceService";
import { formatCurrency } from "../utils/invoiceCalculations";

const EMPTY_FORM = {
  company_name: "",
  contact_person: "",
  email: "",
  phone: "",
  address_line1: "",
  city: "",
  state: "",
  country: "",
  notes: "",
};

function Clients() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [clients, setClients] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadClients = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const [clientList, invoiceList] = await Promise.all([
        fetchClients(user.id),
        fetchInvoices(user.id),
      ]);
      setClients(clientList);
      setInvoices(invoiceList);
    } catch (err) {
      toast.error(err?.message || "Failed to load clients.");
    } finally {
      setLoading(false);
    }
  }, [user?.id, toast]);

  useEffect(() => {
    loadClients();
  }, [loadClients]);

  const clientStats = useMemo(() => {
    const map = {};
    for (const inv of invoices) {
      if (!inv.client_id) continue;
      if (!map[inv.client_id]) {
        map[inv.client_id] = { count: 0, total: 0, currency: inv.currency || "INR" };
      }
      map[inv.client_id].count += 1;
      map[inv.client_id].total += Number(inv.total || 0);
    }
    return map;
  }, [invoices]);

  const filteredClients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.company_name.toLowerCase().includes(q) ||
        (c.contact_person || "").toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.city || "").toLowerCase().includes(q)
    );
  }, [clients, searchQuery]);

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const resetForm = () => {
    setEditingId(null);
    setFormData(EMPTY_FORM);
    setShowForm(false);
  };

  const handleOpenCreate = () => {
    setEditingId(null);
    setFormData(EMPTY_FORM);
    setShowForm(true);
  };

  const handleEdit = (client) => {
    setEditingId(client.id);
    setFormData({
      company_name: client.company_name || "",
      contact_person: client.contact_person || "",
      email: client.email || "",
      phone: client.phone || "",
      address_line1: client.address_line1 || "",
      city: client.city || "",
      state: client.state || "",
      country: client.country || "",
      notes: client.notes || "",
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.company_name.trim() || !formData.email.trim()) {
      toast.error("Company name and email are required.");
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await updateClient(user.id, editingId, formData);
        toast.success("Client updated.");
      } else {
        await createClient(user.id, formData);
        toast.success("Client saved.");
      }
      resetForm();
      await loadClients();
    } catch (err) {
      toast.error(err?.message || "Failed to save client.");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteClient(user.id, deleteTarget.id);
      toast.success("Client deleted.");
      if (editingId === deleteTarget.id) resetForm();
      setDeleteTarget(null);
      await loadClients();
    } catch (err) {
      toast.error(err?.message || "Failed to delete client.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Layout
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Search clients…"
    >
      <div className="page-header">
        <div>
          <h1 className="page-title">Clients</h1>
          <p className="page-subtitle">
            Save client billing profiles and reuse them across invoices.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={showForm ? resetForm : handleOpenCreate}
        >
          {showForm ? <X size={16} /> : <Plus size={16} />}
          <span>{showForm ? "Close Form" : "Add Client"}</span>
        </button>
      </div>

      {showForm && (
        <div className="card card-padded" style={{ marginBottom: "20px" }}>
          <div className="card-header">
            <h2 className="card-title">
              {editingId ? "Edit Client Profile" : "New Client Profile"}
            </h2>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-grid-2" style={{ marginBottom: "14px" }}>
              <div className="form-field">
                <label htmlFor="client-company">Company Name *</label>
                <input
                  id="client-company"
                  type="text"
                  name="company_name"
                  placeholder="Acme Technologies"
                  value={formData.company_name}
                  onChange={handleFieldChange}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="client-contact">Contact Person</label>
                <input
                  id="client-contact"
                  type="text"
                  name="contact_person"
                  placeholder="Alex Morgan"
                  value={formData.contact_person}
                  onChange={handleFieldChange}
                />
              </div>

              <div className="form-field">
                <label htmlFor="client-email">Billing Email *</label>
                <input
                  id="client-email"
                  type="email"
                  name="email"
                  placeholder="billing@acme.com"
                  value={formData.email}
                  onChange={handleFieldChange}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="client-phone">Phone</label>
                <input
                  id="client-phone"
                  type="text"
                  name="phone"
                  placeholder="+91 98765 43210"
                  value={formData.phone}
                  onChange={handleFieldChange}
                />
              </div>

              <div className="form-field">
                <label htmlFor="client-addr">Street Address</label>
                <input
                  id="client-addr"
                  type="text"
                  name="address_line1"
                  placeholder="120 MG Road"
                  value={formData.address_line1}
                  onChange={handleFieldChange}
                />
              </div>

              <div className="form-field">
                <label htmlFor="client-city">City</label>
                <input
                  id="client-city"
                  type="text"
                  name="city"
                  placeholder="Bengaluru"
                  value={formData.city}
                  onChange={handleFieldChange}
                />
              </div>

              <div className="form-field">
                <label htmlFor="client-state">State / Region</label>
                <input
                  id="client-state"
                  type="text"
                  name="state"
                  placeholder="Karnataka"
                  value={formData.state}
                  onChange={handleFieldChange}
                />
              </div>

              <div className="form-field">
                <label htmlFor="client-country">Country</label>
                <input
                  id="client-country"
                  type="text"
                  name="country"
                  placeholder="India"
                  value={formData.country}
                  onChange={handleFieldChange}
                />
              </div>
            </div>

            <div className="form-field" style={{ marginBottom: "16px" }}>
              <label htmlFor="client-notes">Internal Notes</label>
              <textarea
                id="client-notes"
                name="notes"
                rows="3"
                placeholder="Payment preferences, GSTIN, or billing notes…"
                value={formData.notes}
                onChange={handleFieldChange}
              />
            </div>

            <div className="page-header-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving
                  ? "Saving…"
                  : editingId
                  ? "Update Client"
                  : "Save Client"}
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={resetForm}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <div className="toolbar-row">
          <h2 className="card-title">
            Saved Clients ({filteredClients.length})
          </h2>

          <div className="search-inline-wrap">
            <Search size={14} />
            <input
              type="search"
              placeholder="Search company, contact, or email…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="empty-state">
            <p>Loading clients…</p>
          </div>
        ) : filteredClients.length === 0 ? (
          <EmptyState
            icon={Users}
            title={searchQuery ? "No matching clients" : "No clients saved yet"}
            description={
              searchQuery
                ? "Try adjusting your search query."
                : "Add your first client to prefill billing details on new invoices."
            }
            action={
              !searchQuery && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleOpenCreate}
                >
                  <Plus size={16} />
                  <span>Add First Client</span>
                </button>
              )
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Contact</th>
                  <th>Location</th>
                  <th className="td-num">Invoices</th>
                  <th className="td-num">Billed</th>
                  <th className="td-num">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredClients.map((client) => {
                  const stats = clientStats[client.id] || {
                    count: 0,
                    total: 0,
                    currency: "INR",
                  };
                  const locationText = [client.city, client.country]
                    .filter(Boolean)
                    .join(", ");

                  return (
                    <tr key={client.id}>
                      <td>
                        <span className="td-primary">{client.company_name}</span>
                        <span className="td-sub">{client.email}</span>
                      </td>
                      <td>
                        <span>{client.contact_person || "—"}</span>
                        {client.phone && (
                          <span className="td-sub">{client.phone}</span>
                        )}
                      </td>
                      <td>{locationText || "—"}</td>
                      <td className="td-num">{stats.count}</td>
                      <td className="td-num td-primary">
                        {formatCurrency(stats.total, stats.currency)}
                      </td>
                      <td>
                        <div className="table-actions-row">
                          <button
                            type="button"
                            className="icon-btn"
                            title="Create invoice for client"
                            aria-label={`Create invoice for ${client.company_name}`}
                            onClick={() =>
                              navigate(`/invoices?mode=new&client=${client.id}`)
                            }
                          >
                            <FilePlus2 size={16} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            title="Edit client"
                            aria-label={`Edit ${client.company_name}`}
                            onClick={() => handleEdit(client)}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn icon-btn-danger"
                            title="Delete client"
                            aria-label={`Delete ${client.company_name}`}
                            onClick={() => setDeleteTarget(client)}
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete client?"
        description={`Are you sure you want to delete ${
          deleteTarget?.company_name || "this client"
        }? Existing invoices will keep their saved client snapshot.`}
        confirmLabel="Delete Client"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </Layout>
  );
}

export default Clients;
