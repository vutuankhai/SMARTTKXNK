export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  if (!GEMINI_API_KEY) {
    return res.status(500).json({ error: 'Server chua duoc cau hinh GEMINI_API_KEY.' });
  }

  try {
    const { action, payload } = req.body || {};

    if (action === 'extract_doc') {
      const { docKey, schemaFields, parts } = payload;
      const prompt = `Ban la chuyen gia chung tu XNK & Hai quan Viet Nam. Trich xuat thong tin tu chung tu loai [${docKey.toUpperCase()}] va tra ve DUY NHAT 1 JSON hop le (khong markdown) gom cac khoa: { ${schemaFields} }. Ngay thang dinh dang YYYY-MM-DD; cac truong so chi ghi so thuan tuy; khong tim thay thi de "".`;
      const finalParts = [{ text: prompt }, ...(parts || [])];

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: finalParts }],
            generationConfig: { temperature: 0.1 }
          })
        }
      );

      const data = await response.json();
      if (!response.ok) {
        return res.status(response.status).json({ error: data?.error?.message || 'Loi Gemini API' });
      }
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        return res.status(422).json({ error: 'AI khong tra ve JSON hop le.' });
      }
      return res.status(200).json({ data: JSON.parse(jsonMatch[0]) });
    }

    if (action === 'lookup_hs') {
      const { query, direction, targetCO, localMatches } = payload;
      const contextStr = (localMatches && localMatches.length > 0)
        ? `DU LIEU CHUAN TU KHO NOI BO CUA ADMIN (UU TIEN TUAN THU):
${JSON.stringify(localMatches, null, 2)}`
        : 'Chua co du lieu khop san trong kho noi bo, hay phan tich theo bieu thue XNK Viet Nam & quy dinh chuyen nganh hien hanh.';

      const prompt = `Ban la Chuyen gia Hai quan & XNK tai Viet Nam.
Nguoi dung can tra cuu ma HS va Chinh sach mat hang cho:
- Mo ta / Ma HS nhap vao: "${query}"
- Loai hinh: ${direction === 'EXPORT' ? 'Xuat khau (Export)' : 'Nhap khau (Import)'}
- Form C/O muc tieu: ${targetCO || 'Khong xac dinh'}

${contextStr}

Hay tra ve DUY NHAT 1 JSON hop le (khong markdown) theo cau truc:
{
  "suggested_hs": "Ma HS 8 so goi y (vi du 1905.31.20)",
  "product_summary": "Ten mo ta chuan hai quan",
  "source_type": "KHO_ADMIN" hoac "GEMINI_AI",
  "required_documents": ["Danh sach giay to bat buoc khi thong quan va kiem tra chuyen nganh (vi du: Tu cong bo ATTP, Health Certificate, Kiem dich thuc vat PYTO, Cong bo my pham, C/O Form D...)"],
  "tariff_and_co": "Thong tin thue suat tham chieu, dieu kien huong uu dai C/O va tieu chi xuat xu thuong gap",
  "risk_notes": ["Cac luu y quan trong khi doi chieu chung tu INV, PL, B/L, C/O, HC cho mat hang nay"]
}`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.2 }
          })
        }
      );

      const data = await response.json();
      if (!response.ok) {
        return res.status(response.status).json({ error: data?.error?.message || 'Loi Gemini API' });
      }
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        return res.status(422).json({ error: 'AI khong tra ve JSON hop le.' });
      }
      return res.status(200).json({ data: JSON.parse(jsonMatch[0]) });
    }

    return res.status(400).json({ error: 'Action khong hop le' });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Loi Server' });
  }
}
