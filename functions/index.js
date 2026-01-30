import { onRequest } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import admin from 'firebase-admin';

admin.initializeApp();

const geminiKey = defineSecret('GEMINI_API_KEY');
const getApiKey = () => geminiKey.value() || process.env.GOOGLE_API_KEY || '';

const json = async (req) => {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = Buffer.concat(chunks).toString('utf8') || '{}';
  try { return JSON.parse(body); } catch { return {}; }
};

const send = (res, status, data) => {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.status(status).json(data);
};

const geminiFetch = async (path, payload) => {
  const key = getApiKey();
  if (!key) throw new Error('Missing GEMINI_API_KEY');
  const url = `https://generativelanguage.googleapis.com/v1beta/${path}?key=${key}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) {
    const message = data?.error?.message || 'Upstream error';
    throw new Error(message);
  }
  return data;
};

export const api = onRequest({ secrets: [geminiKey] }, async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, {});
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });

  const path = req.path.replace('/api/', '');
  const payload = await json(req);

  try {
    if (path === 'generate') {
      const data = await geminiFetch('models/gemini-2.5-flash-preview-09-2025:generateContent', payload);
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      return send(res, 200, { text });
    }

    if (path === 'analyze') {
      const data = await geminiFetch('models/gemini-2.5-flash-preview-09-2025:generateContent', payload);
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      return send(res, 200, { text });
    }

    if (path === 'image') {
      const data = await geminiFetch('models/imagen-3.0-generate-001:predict', payload);
      const base64 = data?.predictions?.[0]?.bytesBase64Encoded || '';
      return send(res, 200, { base64 });
    }

    return send(res, 404, { error: 'Not found' });
  } catch (err) {
    return send(res, 500, { error: err.message || 'Server error' });
  }
});
