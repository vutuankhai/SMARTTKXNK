import { createClient } from '@supabase/supabase-js';

function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey);
}

export default async function handler(req, res) {
  const supabase = getSupabaseAdmin();
  const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

  if (!supabase) {
    return res.status(200).json({ mode: 'DEMO_LOCAL', message: 'Chua cau hinh Supabase env, dang chay du lieu mau.' });
  }

  try {
    if (req.method === 'GET') {
      const { type } = req.query;
      if (type === 'policies') {
        const { data, error } = await supabase.from('hs_policies').select('*').order('updated_at', { ascending: false });
        if (error) throw error;
        return res.status(200).json({ data });
      }
      if (type === 'shipments') {
        const { data, error } = await supabase.from('shipments').select('*').order('updated_at', { ascending: false }).limit(100);
        if (error) throw error;
        return res.status(200).json({ data });
      }
      return res.status(400).json({ error: 'Loai du lieu khong hop le' });
    }

    if (req.method === 'POST') {
      const { action, adminPassword, payload } = req.body || {};

      if (action === 'verify_admin') {
        if (adminPassword === ADMIN_PASSWORD) {
          return res.status(200).json({ ok: true });
        }
        return res.status(401).json({ error: 'Sai mat khau Admin!' });
      }

      if (action === 'save_shipment') {
        const { error } = await supabase.from('shipments').upsert({
          id: payload.id,
          file_no: payload.fileNo,
          title: payload.title,
          direction: payload.direction,
          target_co: payload.targetCO,
          docs: payload.docs,
          audit_results: payload.auditResults,
          updated_at: new Date().toISOString()
        });
        if (error) throw error;
        return res.status(200).json({ ok: true });
      }

      if (action === 'delete_shipment') {
        const { error } = await supabase.from('shipments').delete().eq('id', payload.id);
        if (error) throw error;
        return res.status(200).json({ ok: true });
      }

      // Cac thao tac Admin cap nhat kho HS Code & Chinh sach mat hang
      if (['upsert_policy', 'bulk_upsert_policies', 'delete_policy'].includes(action)) {
        if (adminPassword !== ADMIN_PASSWORD) {
          return res.status(401).json({ error: 'Khong co quyen Admin!' });
        }

        if (action === 'upsert_policy') {
          const row = {
            hs_code: payload.hs_code,
            product_name: payload.product_name,
            direction: payload.direction || 'BOTH',
            required_docs: payload.required_docs,
            co_tariff: payload.co_tariff || '',
            notes: payload.notes || '',
            updated_at: new Date().toISOString()
          };
          if (payload.id) row.id = payload.id;
          const { error } = await supabase.from('hs_policies').upsert(row);
          if (error) throw error;
          return res.status(200).json({ ok: true });
        }

        if (action === 'bulk_upsert_policies') {
          const rows = (payload.rows || []).map(r => ({
            hs_code: String(r.hs_code || '').trim(),
            product_name: String(r.product_name || '').trim(),
            direction: String(r.direction || 'BOTH').trim().toUpperCase(),
            required_docs: String(r.required_docs || '').trim(),
            co_tariff: String(r.co_tariff || '').trim(),
            notes: String(r.notes || '').trim(),
            updated_at: new Date().toISOString()
          })).filter(r => r.hs_code && r.product_name);

          if (rows.length === 0) return res.status(400).json({ error: 'Khong co dong du lieu hop le.' });
          const { error } = await supabase.from('hs_policies').insert(rows);
          if (error) throw error;
          return res.status(200).json({ ok: true, count: rows.length });
        }

        if (action === 'delete_policy') {
          const { error } = await supabase.from('hs_policies').delete().eq('id', payload.id);
          if (error) throw error;
          return res.status(200).json({ ok: true });
        }
      }
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
