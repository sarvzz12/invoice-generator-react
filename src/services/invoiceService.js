import { supabase } from "../lib/supabase";

function requireClient() {
  if (!supabase) {
    throw new Error("Supabase client is not configured.");
  }
  return supabase;
}

// ---------------- Business Settings ----------------

export async function fetchBusinessSettings(userId) {
  const client = requireClient();
  const { data, error } = await client
    .from("business_settings")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;
  if (data) return data;

  const { data: created, error: createError } = await client
    .from("business_settings")
    .upsert({ user_id: userId }, { onConflict: "user_id" })
    .select("*")
    .single();

  if (createError) throw createError;
  return created;
}

export async function saveBusinessSettings(userId, payload) {
  const client = requireClient();
  const { data, error } = await client
    .from("business_settings")
    .upsert(
      {
        user_id: userId,
        business_name: payload.business_name ?? "",
        email: payload.email ?? "",
        phone: payload.phone ?? "",
        address: payload.address ?? "",
        tax_id: payload.tax_id ?? "",
        website: payload.website ?? "",
        default_currency: payload.default_currency ?? "INR",
        default_tax_rate: Number(payload.default_tax_rate ?? 18),
        default_notes: payload.default_notes ?? "",
        default_payment_instructions: payload.default_payment_instructions ?? "",
        default_template: payload.default_template ?? "classic",
      },
      { onConflict: "user_id" }
    )
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

// ---------------- Clients ----------------

export async function fetchClients(userId) {
  const client = requireClient();
  const { data, error } = await client
    .from("clients")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function createClient(userId, payload) {
  const client = requireClient();
  const { data, error } = await client
    .from("clients")
    .insert({
      user_id: userId,
      company_name: payload.company_name.trim(),
      contact_person: (payload.contact_person || "").trim(),
      email: payload.email.trim().toLowerCase(),
      phone: (payload.phone || "").trim(),
      address_line1: (payload.address_line1 || "").trim(),
      city: (payload.city || "").trim(),
      state: (payload.state || "").trim(),
      country: (payload.country || "").trim(),
      notes: (payload.notes || "").trim(),
    })
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

export async function updateClient(userId, clientId, payload) {
  const client = requireClient();
  const { data, error } = await client
    .from("clients")
    .update({
      company_name: payload.company_name.trim(),
      contact_person: (payload.contact_person || "").trim(),
      email: payload.email.trim().toLowerCase(),
      phone: (payload.phone || "").trim(),
      address_line1: (payload.address_line1 || "").trim(),
      city: (payload.city || "").trim(),
      state: (payload.state || "").trim(),
      country: (payload.country || "").trim(),
      notes: (payload.notes || "").trim(),
    })
    .eq("id", clientId)
    .eq("user_id", userId)
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

export async function deleteClient(userId, clientId) {
  const client = requireClient();
  const { error } = await client
    .from("clients")
    .delete()
    .eq("id", clientId)
    .eq("user_id", userId);

  if (error) throw error;
}

// ---------------- Invoices ----------------

export async function fetchInvoices(userId) {
  const client = requireClient();
  const { data, error } = await client
    .from("invoices")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function createInvoice(userId, payload) {
  const client = requireClient();
  const { data, error } = await client
    .from("invoices")
    .insert({
      user_id: userId,
      client_id: payload.client_id || null,
      invoice_number: payload.invoice_number.trim(),
      status: payload.status || "draft",
      template: payload.template || "classic",
      sender: payload.sender || {},
      client_snapshot: payload.client_snapshot || {},
      invoice_date: payload.invoice_date,
      due_date: payload.due_date,
      currency: payload.currency || "INR",
      discount_type: payload.discount_type || "percentage",
      discount_value: Number(payload.discount_value || 0),
      discount_amount: Number(payload.discount_amount || 0),
      tax_rate: Number(payload.tax_rate || 0),
      items: payload.items || [],
      subtotal: Number(payload.subtotal || 0),
      tax_amount: Number(payload.tax_amount || 0),
      total: Number(payload.total || 0),
      notes: payload.notes || "",
      payment_instructions: payload.payment_instructions || "",
    })
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

export async function updateInvoice(userId, invoiceId, payload) {
  const client = requireClient();
  const { data, error } = await client
    .from("invoices")
    .update({
      client_id: payload.client_id || null,
      invoice_number: payload.invoice_number.trim(),
      status: payload.status || "draft",
      template: payload.template || "classic",
      sender: payload.sender || {},
      client_snapshot: payload.client_snapshot || {},
      invoice_date: payload.invoice_date,
      due_date: payload.due_date,
      currency: payload.currency || "INR",
      discount_type: payload.discount_type || "percentage",
      discount_value: Number(payload.discount_value || 0),
      discount_amount: Number(payload.discount_amount || 0),
      tax_rate: Number(payload.tax_rate || 0),
      items: payload.items || [],
      subtotal: Number(payload.subtotal || 0),
      tax_amount: Number(payload.tax_amount || 0),
      total: Number(payload.total || 0),
      notes: payload.notes || "",
      payment_instructions: payload.payment_instructions || "",
    })
    .eq("id", invoiceId)
    .eq("user_id", userId)
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

export async function updateInvoiceStatus(userId, invoiceId, status) {
  const client = requireClient();
  const { data, error } = await client
    .from("invoices")
    .update({ status })
    .eq("id", invoiceId)
    .eq("user_id", userId)
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

export async function deleteInvoice(userId, invoiceId) {
  const client = requireClient();
  const { error } = await client
    .from("invoices")
    .delete()
    .eq("id", invoiceId)
    .eq("user_id", userId);

  if (error) throw error;
}
