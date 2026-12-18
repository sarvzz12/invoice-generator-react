import { useEffect, useState } from "react";
import { KeyRound, Save } from "lucide-react";
import Layout from "../components/Layout";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import {
  fetchBusinessSettings,
  saveBusinessSettings,
} from "../services/invoiceService";
import { CURRENCIES } from "../utils/invoiceCalculations";
import { INVOICE_TEMPLATES } from "../components/templates/templateMeta";

function Settings() {
  const { user, profile, updateProfile, updatePassword } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState("");
  const [business, setBusiness] = useState({
    business_name: "",
    email: "",
    phone: "",
    address: "",
    tax_id: "",
    website: "",
  });

  const [preferences, setPreferences] = useState({
    default_currency: "INR",
    default_tax_rate: 18,
    default_template: "classic",
    default_notes: "Thank you for your business! Payment is due within 30 days.",
    default_payment_instructions: "",
  });

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [updatingPassword, setUpdatingPassword] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;

    const loadSettings = async () => {
      setLoading(true);
      try {
        const data = await fetchBusinessSettings(user.id);
        if (!active) return;

        setFullName(
          profile?.full_name || user?.user_metadata?.full_name || ""
        );
        setBusiness({
          business_name: data.business_name || "",
          email: data.email || user.email || "",
          phone: data.phone || "",
          address: data.address || "",
          tax_id: data.tax_id || "",
          website: data.website || "",
        });
        setPreferences({
          default_currency: data.default_currency || "INR",
          default_tax_rate: Number(data.default_tax_rate ?? 18),
          default_template: data.default_template || "classic",
          default_notes:
            data.default_notes ||
            "Thank you for your business! Payment is due within 30 days.",
          default_payment_instructions: data.default_payment_instructions || "",
        });
      } catch (err) {
        if (active) {
          toast.error(err?.message || "Failed to load settings.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadSettings();
    return () => {
      active = false;
    };
  }, [user?.id, user?.email, user?.user_metadata?.full_name, profile?.full_name, toast]);

  const handleSaveAll = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await Promise.all([
        updateProfile({ full_name: fullName.trim() }),
        saveBusinessSettings(user.id, {
          ...business,
          ...preferences,
        }),
      ]);
      toast.success("Business settings and preferences saved.");
    } catch (err) {
      toast.error(err?.message || "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setUpdatingPassword(true);
    try {
      await updatePassword(newPassword);
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Password updated successfully.");
    } catch (err) {
      toast.error(err?.message || "Failed to update password.");
    } finally {
      setUpdatingPassword(false);
    }
  };

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">
            Configure your business profile, invoice defaults, and account security.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="card card-padded">
          <p>Loading settings…</p>
        </div>
      ) : (
        <div className="settings-layout">
          <form onSubmit={handleSaveAll} className="settings-stack" style={{ gridColumn: "1 / -1" }}>
            <div className="settings-layout">
              <div className="settings-stack">
                <div className="card card-padded">
              <div className="card-header">
                <h2 className="card-title">Personal &amp; Business Profile</h2>
              </div>

              <div className="auth-form">
                <div className="form-field">
                  <label htmlFor="set-full-name">Your Full Name</label>
                  <input
                    id="set-full-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Jane Doe"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="set-biz-name">Business / Studio Name</label>
                  <input
                    id="set-biz-name"
                    type="text"
                    value={business.business_name}
                    onChange={(e) =>
                      setBusiness({ ...business, business_name: e.target.value })
                    }
                    placeholder="Studio North Pvt. Ltd."
                  />
                </div>

                <div className="form-grid-2">
                  <div className="form-field">
                    <label htmlFor="set-biz-email">Business Email</label>
                    <input
                      id="set-biz-email"
                      type="email"
                      value={business.email}
                      onChange={(e) =>
                        setBusiness({ ...business, email: e.target.value })
                      }
                      placeholder="billing@studionorth.com"
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="set-biz-phone">Phone</label>
                    <input
                      id="set-biz-phone"
                      type="text"
                      value={business.phone}
                      onChange={(e) =>
                        setBusiness({ ...business, phone: e.target.value })
                      }
                      placeholder="+91 98765 43210"
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-field">
                    <label htmlFor="set-tax-id">Tax ID / GSTIN</label>
                    <input
                      id="set-tax-id"
                      type="text"
                      value={business.tax_id}
                      onChange={(e) =>
                        setBusiness({ ...business, tax_id: e.target.value })
                      }
                      placeholder="29ABCDE1234F1Z5"
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="set-website">Website</label>
                    <input
                      id="set-website"
                      type="text"
                      value={business.website}
                      onChange={(e) =>
                        setBusiness({ ...business, website: e.target.value })
                      }
                      placeholder="https://studionorth.com"
                    />
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor="set-biz-address">Business Address</label>
                  <textarea
                    id="set-biz-address"
                    rows="3"
                    value={business.address}
                    onChange={(e) =>
                      setBusiness({ ...business, address: e.target.value })
                    }
                    placeholder="Street, City, State, Postal Code"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="settings-stack">
            <div className="card card-padded">
              <div className="card-header">
                <h2 className="card-title">Invoice Defaults</h2>
              </div>

              <div className="auth-form">
                <div className="form-grid-3">
                  <div className="form-field">
                    <label htmlFor="set-currency">Default Currency</label>
                    <select
                      id="set-currency"
                      value={preferences.default_currency}
                      onChange={(e) =>
                        setPreferences({
                          ...preferences,
                          default_currency: e.target.value,
                        })
                      }
                    >
                      {CURRENCIES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-field">
                    <label htmlFor="set-tax">Default Tax (%)</label>
                    <input
                      id="set-tax"
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={preferences.default_tax_rate}
                      onChange={(e) =>
                        setPreferences({
                          ...preferences,
                          default_tax_rate: Number(e.target.value),
                        })
                      }
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="set-template">Default Template</label>
                    <select
                      id="set-template"
                      value={preferences.default_template}
                      onChange={(e) =>
                        setPreferences({
                          ...preferences,
                          default_template: e.target.value,
                        })
                      }
                    >
                      {INVOICE_TEMPLATES.map((tpl) => (
                        <option key={tpl.id} value={tpl.id}>
                          {tpl.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor="set-payment">Default Payment Instructions</label>
                  <textarea
                    id="set-payment"
                    rows="3"
                    value={preferences.default_payment_instructions}
                    onChange={(e) =>
                      setPreferences({
                        ...preferences,
                        default_payment_instructions: e.target.value,
                      })
                    }
                    placeholder="Bank name, Account number, IFSC / SWIFT, UPI ID…"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="set-notes">Default Invoice Notes</label>
                  <textarea
                    id="set-notes"
                    rows="3"
                    value={preferences.default_notes}
                    onChange={(e) =>
                      setPreferences({
                        ...preferences,
                        default_notes: e.target.value,
                      })
                    }
                  />
                </div>

                <div>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={saving}
                  >
                    <Save size={15} />
                    <span>{saving ? "Saving…" : "Save All Settings"}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </form>

          <form
            onSubmit={handlePasswordChange}
            className="card card-padded"
            style={{ gridColumn: "1 / -1" }}
          >
            <div className="card-header">
              <h2 className="card-title">Security &amp; Password</h2>
            </div>

            <div className="auth-form">
              <div className="form-grid-2">
                <div className="form-field">
                  <label htmlFor="set-new-pw">New Password</label>
                  <input
                    id="set-new-pw"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="set-confirm-pw">Confirm Password</label>
                  <input
                    id="set-confirm-pw"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                  />
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  className="btn btn-outline"
                  disabled={updatingPassword}
                >
                  <KeyRound size={15} />
                  <span>
                    {updatingPassword ? "Updating…" : "Update Password"}
                  </span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </Layout>
  );
}

export default Settings;
