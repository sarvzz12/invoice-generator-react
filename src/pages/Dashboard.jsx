import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  IndianRupee,
  Plus,
  Users,
} from "lucide-react";
import Layout from "../components/Layout";
import StatusBadge from "../components/ui/StatusBadge";
import EmptyState from "../components/ui/EmptyState";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import {
  fetchBusinessSettings,
  fetchClients,
  fetchInvoices,
} from "../services/invoiceService";
import {
  formatCurrency,
  formatDateDisplay,
  getEffectiveInvoiceStatus,
} from "../utils/invoiceCalculations";

function buildMonthlySeries(invoices) {
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-US", { month: "short" });
    months.push({ key, label, paid: 0, total: 0 });
  }

  for (const inv of invoices) {
    const dateKey = String(inv.invoice_date || inv.created_at || "").slice(0, 7);
    const bucket = months.find((m) => m.key === dateKey);
    if (bucket) {
      const amount = Number(inv.total || 0);
      bucket.total += amount;
      if (inv.status === "paid") {
        bucket.paid += amount;
      }
    }
  }

  const maxVal = Math.max(1, ...months.map((m) => Math.max(m.paid, m.total)));
  return { months, maxVal };
}

function Dashboard() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [invoices, setInvoices] = useState([]);
  const [clients, setClients] = useState([]);
  const [defaultCurrency, setDefaultCurrency] = useState("INR");
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    if (!user?.id) return;
    let active = true;

    const loadData = async () => {
      setLoading(true);
      try {
        const [invData, clientData, settingsData] = await Promise.all([
          fetchInvoices(user.id),
          fetchClients(user.id),
          fetchBusinessSettings(user.id),
        ]);
        if (!active) return;
        setInvoices(invData);
        setClients(clientData);
        setDefaultCurrency(settingsData?.default_currency || "INR");
      } catch (err) {
        if (active) {
          toast.error(err?.message || "Failed to load dashboard data.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadData();
    return () => {
      active = false;
    };
  }, [user?.id, toast]);

  const metrics = useMemo(() => {
    let paidCount = 0;
    let pendingCount = 0;
    let overdueCount = 0;
    let draftCount = 0;
    let totalRevenue = 0;
    let pendingAmount = 0;
    let overdueAmount = 0;

    for (const inv of invoices) {
      const effective = getEffectiveInvoiceStatus(inv);
      const amount = Number(inv.total || 0);

      if (effective === "paid") {
        paidCount += 1;
        totalRevenue += amount;
      } else if (effective === "overdue") {
        overdueCount += 1;
        overdueAmount += amount;
      } else if (effective === "sent") {
        pendingCount += 1;
        pendingAmount += amount;
      } else {
        draftCount += 1;
      }
    }

    return {
      totalInvoices: invoices.length,
      paidCount,
      pendingCount,
      overdueCount,
      draftCount,
      totalRevenue,
      pendingAmount,
      overdueAmount,
    };
  }, [invoices]);

  const chartData = useMemo(() => buildMonthlySeries(invoices), [invoices]);

  const filteredRecent = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = q
      ? invoices.filter(
          (inv) =>
            String(inv.invoice_number || "").toLowerCase().includes(q) ||
            String(inv.client_snapshot?.companyName || "")
              .toLowerCase()
              .includes(q)
        )
      : invoices;
    return list.slice(0, 6);
  }, [invoices, searchTerm]);

  const greetingName =
    profile?.full_name || user?.user_metadata?.full_name || "there";

  return (
    <Layout
      searchValue={searchTerm}
      onSearchChange={setSearchTerm}
      searchPlaceholder="Filter recent invoices…"
    >
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">
            Welcome back, {greetingName}. Here&apos;s your billing overview.
          </p>
        </div>

        <div className="page-header-actions">
          <Link to="/clients" className="btn btn-outline">
            <Users size={15} />
            <span>Manage Clients</span>
          </Link>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate("/invoices?mode=new")}
          >
            <Plus size={16} />
            <span>Quick Create Invoice</span>
          </button>
        </div>
      </div>

      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Total Revenue</span>
            <span className="kpi-icon kpi-icon-accent">
              <IndianRupee size={15} />
            </span>
          </div>
          <div className="kpi-value">
            {formatCurrency(metrics.totalRevenue, defaultCurrency)}
          </div>
          <p className="kpi-sub">Collected from paid invoices</p>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Total Invoices</span>
            <span className="kpi-icon">
              <FileText size={15} />
            </span>
          </div>
          <div className="kpi-value">{metrics.totalInvoices}</div>
          <p className="kpi-sub">{metrics.draftCount} saved as draft</p>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Paid Invoices</span>
            <span className="kpi-icon kpi-icon-success">
              <CheckCircle2 size={15} />
            </span>
          </div>
          <div className="kpi-value">{metrics.paidCount}</div>
          <p className="kpi-sub">Completed payments</p>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Pending Invoices</span>
            <span className="kpi-icon kpi-icon-warning">
              <Clock size={15} />
            </span>
          </div>
          <div className="kpi-value">{metrics.pendingCount}</div>
          <p className="kpi-sub">
            {formatCurrency(metrics.pendingAmount, defaultCurrency)} awaiting
          </p>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Overdue Invoices</span>
            <span className="kpi-icon kpi-icon-danger">
              <AlertCircle size={15} />
            </span>
          </div>
          <div className="kpi-value">{metrics.overdueCount}</div>
          <p className="kpi-sub">
            {formatCurrency(metrics.overdueAmount, defaultCurrency)} overdue
          </p>
        </div>
      </section>

      <section className="dashboard-split">
        <div className="card card-padded">
          <div className="card-header">
            <div>
              <h2 className="card-title">Revenue Overview (Last 6 Months)</h2>
              <p className="page-subtitle">Paid revenue collected per month</p>
            </div>
          </div>

          <div className="chart-bars" role="img" aria-label="6 month revenue chart">
            {chartData.months.map((m) => {
              const heightPct = m.paid > 0 ? Math.max(8, Math.round((m.paid / chartData.maxVal) * 100)) : 3;
              return (
                <div key={m.key} className="chart-col">
                  <span className="chart-bar-amount">
                    {m.paid > 0 ? formatCurrency(m.paid, defaultCurrency) : "—"}
                  </span>
                  <div className="chart-bar-track" title={`${m.label}: ${formatCurrency(m.paid, defaultCurrency)}`}>
                    <div
                      className="chart-bar-fill"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="chart-bar-label">{m.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card card-padded">
          <div className="card-header">
            <h2 className="card-title">Account Summary</h2>
            <Link to="/clients" className="text-link">
              View clients
            </Link>
          </div>

          <div className="breakdown-list">
            <div className="breakdown-row">
              <div className="breakdown-left">
                <Users size={15} />
                <span>Saved Clients</span>
              </div>
              <span className="breakdown-value">{clients.length}</span>
            </div>
            <div className="breakdown-row">
              <div className="breakdown-left">
                <CheckCircle2 size={15} />
                <span>Paid Volume</span>
              </div>
              <span className="breakdown-value">
                {formatCurrency(metrics.totalRevenue, defaultCurrency)}
              </span>
            </div>
            <div className="breakdown-row">
              <div className="breakdown-left">
                <Clock size={15} />
                <span>Awaiting Payment</span>
              </div>
              <span className="breakdown-value">
                {formatCurrency(metrics.pendingAmount, defaultCurrency)}
              </span>
            </div>
            <div className="breakdown-row">
              <div className="breakdown-left">
                <AlertCircle size={15} />
                <span>Overdue Balance</span>
              </div>
              <span className="breakdown-value">
                {formatCurrency(metrics.overdueAmount, defaultCurrency)}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="toolbar-row">
          <div>
            <h2 className="card-title">Recent Invoices</h2>
          </div>
          <Link to="/invoices" className="btn btn-ghost btn-sm">
            <span>View all invoices</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <div className="empty-state">
            <p>Loading your invoices…</p>
          </div>
        ) : filteredRecent.length === 0 ? (
          <EmptyState
            icon={FileText}
            title={searchTerm ? "No matching invoices" : "No invoices yet"}
            description={
              searchTerm
                ? "Try clearing your search filter to see recent invoices."
                : "Create your first professional invoice in seconds."
            }
            action={
              !searchTerm && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => navigate("/invoices?mode=new")}
                >
                  <Plus size={16} />
                  <span>Create Invoice</span>
                </button>
              )
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Client</th>
                  <th>Issue Date</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th className="td-num">Amount</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecent.map((inv) => {
                  const effective = getEffectiveInvoiceStatus(inv);
                  return (
                    <tr
                      key={inv.id}
                      style={{ cursor: "pointer" }}
                      onClick={() => navigate(`/invoices?edit=${inv.id}`)}
                    >
                      <td className="td-primary">{inv.invoice_number}</td>
                      <td>
                        {inv.client_snapshot?.companyName || "Unassigned Client"}
                        {inv.client_snapshot?.contactPerson && (
                          <span className="td-sub">
                            {inv.client_snapshot.contactPerson}
                          </span>
                        )}
                      </td>
                      <td>{formatDateDisplay(inv.invoice_date)}</td>
                      <td>{formatDateDisplay(inv.due_date)}</td>
                      <td>
                        <StatusBadge status={effective} />
                      </td>
                      <td className="td-num td-primary">
                        {formatCurrency(inv.total, inv.currency)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </Layout>
  );
}

export default Dashboard;
