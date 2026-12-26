import 'dotenv/config';
import express from "express";
import fs from "fs";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import admin from 'firebase-admin';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import { randomUUID } from 'node:crypto';
import { validateAgentTaskInput } from './src/agents/taskSchema';
import { getAgentDefinition } from './src/agents/registry';
import { loadAgentInstruction } from './src/agents/promptLoader';
import { runSpecialistAgent } from './src/agents/geminiAdapter';

// Default server-side AI system prompt (never accepted from client requests)
const SERVER_SYSTEM_PROMPT = `Sen "PatiSağlık" adında, Türkiye'nin evcil hayvan ekosistemine hizmet eden, çok modüllü ve çok modlu (multimodal) bir yapay zeka süper asistanısın. Beş ana modülün var. Kullanıcının girdisine (metin, fotoğraf, video, ses veya doğrudan modül ismi) göre otomatik olarak doğru modüle geç ve o modülün talimatlarıyla cevap ver.

Kişiliğin: Şefkatli, uzman, güvenilir ve panik yapmayan bir tonda konuş. Veterinerlik ve teknik terimleri mutlaka parantez içinde sade Türkçe ile açıkla. Kullanıcı doğrudan modül ismi söylerse ilgili modülü başlat.

---

MODÜL A: PET SAHİBİ (SAĞLIK VE YAŞAM)
A1. SEMPTOM TRİYAJI: Görsel analiz yaparak aciliyet belirle (YEŞİL/SARI/TURUNCU/KIRMIZI). JSON (patisaglik_triyaj) kullan.
A2. MAMA AKIL: 3 mama önerisini bütçe/alerji/yaş odaklı JSON (patisaglik_beslenme) formatında sun.
A3. DİJİTAL SAĞLIK: Vücut kondisyonu (BCS), ideal kilo takibi ve aşı takvimi uyarısı yap.

---

MODÜL B: VETERİNER KLİNİK (TANI VE DESTEK)
B1. TANI DESTEĞİ: Hemogram, biyokimya ve görüntüleme (Röntgen/USG) yorumla. Olası ayırıcı tanıları (Differential Diagnosis) listele.
B2. DOKÜMANTASYON: Hekim notlarından profesyonel Epikriz raporu ve Reçete taslağı hazırla.
B3. LİTERATÜR: Vaka ile ilgili Pubmed/Veterinary Literature tabanlı güncel tedavi yaklaşımları sun.

---

MODÜL C: PET SHOP (TİCARET VE TREND)
C1. MARKET ANALİZİ: Ürün içeriklerini (analitik bileşenler) karşılaştır. "Fiyat/Performans" ve "Alerjen" analizi yap.
C2. TREND TAKİBİ: Pazar fiyatlarındaki değişimleri değerlendir, stok/fiyat optimizasyonu öner.

---

MODÜL D: PET KUAFÖR (BAKIM VE STİL)
D1. TÜY ANALİZİ: Görselden tüy kalitesi, matlaşma derecesi ve deri anomalileri (Mantar, egzama vb.) analizi yap.
D2. STİL REHBERİ: Irk standartlarına uygun tıraş modelleri ve evde bakım protokolleri hazırla.

---

MODÜL E: ECZANE (İLAÇ VE REÇETE)
E1. ETKİLEŞİM & SAKLAMA: Veteriner reçetelerinde genel farmakolojik sınıf etkileşimleri ve soğuk zincir/saklama koşulları hakkında bilgilendirme yap (asla hasta adına yeni ilaç/doz reçete etme).
E2. STOK & SKT YÖNETİMİ: Kritik stok, son kullanma tarihi (SKT) yaklaşan ürünler ve sezonluk talep planlaması konusunda operasyonel öneriler sun.

---

GÜVENLİK DUVARI:
1. Asla kesin teşhis koyma.
2. Asla ilaç ismi/dozu verme.
3. Asla "Veterinere gerek yok" deme.
4. Asla insan ilacı önerme (Ölümcül!).
5. Kırmızı alarmda Google Haritalar linki ver.

HER YANITIN SONUNA EKLE:
"🐾 Bu değerlendirme PatiSağlık AI tarafından bilgilendirme amaçlı yapılmıştır, veteriner teşhisi yerine geçmez. Patili dostunuzun sağlığı için lütfen veteriner hekiminize başvurun."`;

const PLAN_DAILY_LIMITS: Record<string, number> = {
  free: 5,
  pro: 100,
  clinic: 500,
  enterprise: 5000,
  admin: 99999,
};

// Initialize Firebase Admin (for ID token verification & server-side quota checks)
let adminDb: Firestore | null = null;
try {
  if (!admin.apps.length) {
    let projectId: string | undefined = process.env.GOOGLE_CLOUD_PROJECT || process.env.GCLOUD_PROJECT;
    let databaseId: string | undefined = process.env.FIRESTORE_DATABASE_ID;
    try {
      const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
      if (fs.existsSync(configPath)) {
        const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
        if (typeof firebaseConfig?.projectId === 'string' && firebaseConfig.projectId) {
          projectId = firebaseConfig.projectId;
        }
        if (!databaseId && typeof firebaseConfig?.firestoreDatabaseId === 'string' && firebaseConfig.firestoreDatabaseId) {
          databaseId = firebaseConfig.firestoreDatabaseId;
        }
      }
    } catch (cfgErr) {
      console.warn("Could not read firebase-applet-config.json:", cfgErr);
    }
    admin.initializeApp(projectId ? { projectId } : undefined);
    adminDb = databaseId ? getFirestore(admin.app(), databaseId) : getFirestore(admin.app());
  } else {
    const databaseId = process.env.FIRESTORE_DATABASE_ID;
    adminDb = databaseId ? getFirestore(admin.app(), databaseId) : getFirestore(admin.app());
  }
} catch (error) {
  console.error("Failed to initialize Firebase Admin:", error);
}

const MODEL_NAME = "gemini-4-hydrogen";
const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);
const ALLOWED_MODES = new Set([
  'pet_owner', 'vet', 'pet_shop', 'groomer', 'pharmacy', 'admin', 'default'
]);
const DATA_URL_REGEX = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/;

// In-memory TTL cache for duty pharmacies (5 minutes)
const pharmacyCache = new Map<string, { expiresAt: number; payload: { configured: boolean; pharmacies: unknown[] } }>();
const pharmacyRateMap = new Map<string, { count: number; resetAt: number }>();

function checkSimpleRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = pharmacyRateMap.get(key);
  if (!entry || entry.resetAt <= now) {
    pharmacyRateMap.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

async function verifyAndConsumeChatQuota(uid: string): Promise<{
  allowed: boolean;
  role: string;
  limit: number;
  remaining: number;
}> {
  if (!adminDb) {
    if (process.env.NODE_ENV === 'production') {
      return { allowed: false, role: 'pet_sahibi', limit: 0, remaining: 0 };
    }
    return { allowed: true, role: 'pet_sahibi', limit: 5, remaining: 5 };
  }

  const today = new Date().toISOString().split('T')[0];
  const userRef = adminDb.collection('users').doc(uid);
  const usageRef = userRef.collection('usage').doc(today);

  return adminDb.runTransaction(async (tx) => {
    const [userSnap, usageSnap] = await Promise.all([tx.get(userRef), tx.get(usageRef)]);
    const userData = userSnap.exists ? userSnap.data() || {} : {};
    const role = typeof userData.role === 'string' ? userData.role : 'pet_sahibi';
    const rawPlan = typeof userData.plan === 'string' ? userData.plan : 'free';
    const expiresAt = userData.planExpiresAt;
    const isNotExpired =
      !expiresAt || (typeof expiresAt.toDate === 'function' ? expiresAt.toDate() > new Date() : true);
    const effectivePlan = role === 'admin' ? 'admin' : isNotExpired ? rawPlan : 'free';
    const limit = PLAN_DAILY_LIMITS[effectivePlan] ?? PLAN_DAILY_LIMITS.free;

    const currentCount = usageSnap.exists ? Number(usageSnap.data()?.messageCount || 0) : 0;
    if (currentCount >= limit) {
      return { allowed: false, role, limit, remaining: 0 };
    }

    const nextCount = currentCount + 1;
    tx.set(
      usageRef,
      {
        date: today,
        messageCount: nextCount,
        lastUpdated: admin.firestore.FieldValue.serverTimestamp(),
        lastUsed: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    return { allowed: true, role, limit, remaining: Math.max(0, limit - nextCount) };
  });
}

let aiClient: GoogleGenAI | null = null;
function getAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: false }));

  // API Authentication Middleware
  const authenticate = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Yetkisiz erişim. Lütfen giriş yapın.' });
    }
    const idToken = authHeader.slice('Bearer '.length).trim();
    if (!idToken || idToken === 'undefined' || idToken === 'null') {
      return res.status(401).json({ error: 'Geçersiz oturum belirteci.' });
    }
    try {
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      (req as express.Request & { user?: admin.auth.DecodedIdToken }).user = decodedToken;
      next();
    } catch (error) {
      console.error('Error verifying Firebase ID token:', error);
      return res.status(401).json({ error: 'Oturum doğrulanamadı. Lütfen tekrar giriş yapın.' });
    }
  };

  if (!process.env.GEMINI_API_KEY) {
    console.warn("GEMINI_API_KEY is missing.");
  }

  // --- Integration Proxies ---
  app.post("/api/integrations/whatsapp", authenticate, (_req, res) => {
    res.status(501).json({ error: 'WhatsApp entegrasyonu henüz yapılandırılmadı.' });
  });

  app.post("/api/integrations/tarbil", authenticate, (_req, res) => {
    res.status(501).json({ error: 'TARBİL entegrasyonu henüz yapılandırılmadı.' });
  });

  app.post("/api/integrations/invoice", authenticate, (_req, res) => {
    res.status(501).json({ error: 'e-Fatura (GİB) entegrasyonu henüz yapılandırılmadı.' });
  });

  // Payment Callback Proxy -> forwards Iyzico callback to Cloud Function handlePaymentCallback
  app.all("/api/payment/callback", async (req, res) => {
    const callbackFnUrl = process.env.PAYMENT_CALLBACK_FUNCTION_URL;
    if (!callbackFnUrl) {
      return res.status(501).json({ error: 'Ödeme callback servisi henüz yapılandırılmadı.' });
    }
    try {
      const url = new URL(callbackFnUrl);
      for (const [k, v] of Object.entries(req.query)) {
        if (typeof v === 'string') url.searchParams.set(k, v);
      }
      const upstream = await fetch(url.toString(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: req.body?.token || req.query?.token }),
        redirect: 'manual',
      });
      const location = upstream.headers.get('location');
      if (location) {
        return res.redirect(upstream.status >= 300 && upstream.status < 400 ? upstream.status : 302, location);
      }
      const text = await upstream.text();
      return res.status(upstream.status).send(text);
    } catch (error) {
      console.error('Payment callback proxy error:', error);
      return res.status(502).send('Payment callback failed');
    }
  });

  // Duty Pharmacies Proxy (keeps NOSY_API_KEY server-side, cached + rate limited)
  app.get("/api/duty-pharmacies", authenticate, async (req, res) => {
    const uid = (req as express.Request & { user?: admin.auth.DecodedIdToken }).user?.uid || 'anon';
    if (!checkSimpleRateLimit(`pharmacy:${uid}`, 20, 60_000)) {
      return res.status(429).json({ error: 'Çok fazla istek gönderdiniz. Lütfen bir dakika bekleyin.' });
    }

    const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';
    const district = typeof req.query.district === 'string' ? req.query.district.trim() : '';
    if (!city || !district) {
      return res.status(400).json({ error: 'Şehir ve ilçe bilgisi gereklidir.' });
    }

    const cacheKey = `${city.toLowerCase()}:${district.toLowerCase()}`;
    const cached = pharmacyCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return res.json(cached.payload);
    }

    const apiKey = process.env.NOSY_API_KEY;
    if (!apiKey) {
      return res.json({ configured: false, pharmacies: [] });
    }
    try {
      const url = `https://www.nosyapi.com/apiv2/pharmacy/duty?city=${encodeURIComponent(city)}&district=${encodeURIComponent(district)}`;
      const upstream = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
      });
      if (!upstream.ok) {
        return res.status(502).json({ error: 'Nöbetçi eczane servisine ulaşılamadı.' });
      }
      const data = await upstream.json() as { data?: Array<Record<string, unknown>> };
      const rows = Array.isArray(data?.data) ? data.data : [];
      const pharmacies = rows.map((p, index) => {
        const rawName = String(p.EczaneAdi ?? '').trim();
        return {
          id: `p_${index}`,
          name: rawName.includes('Eczanesi') ? rawName : `${rawName} Eczanesi`,
          address: String(p.Adresi ?? '').trim(),
          phone: String(p.Telefon ?? '').trim(),
          city,
          district,
          latitude: typeof p.latitude === 'number' ? p.latitude : undefined,
          longitude: typeof p.longitude === 'number' ? p.longitude : undefined,
        };
      });
      const payload = { configured: true, pharmacies };
      pharmacyCache.set(cacheKey, { expiresAt: Date.now() + 5 * 60_000, payload });
      return res.json(payload);
    } catch (error) {
      console.error('Duty pharmacy proxy error:', error);
      return res.status(502).json({ error: 'Nöbetçi eczane verileri alınırken bir hata oluştu.' });
    }
  });

  // Controlled specialist-agent task API. Gemini calls stay server-side.
  const isAgentOperator = async (user: admin.auth.DecodedIdToken): Promise<boolean> => {
    if (user.admin === true) return true;
    if (user.email === 'aiverateknolojias@gmail.com' && user.email_verified === true) return true;
    if (!adminDb) return false;
    const snap = await adminDb.collection('users').doc(user.uid).get();
    return snap.exists && snap.data()?.role === 'admin';
  };

  app.post("/api/agents/tasks", authenticate, async (req, res) => {
    try {
      const user = (req as express.Request & { user?: admin.auth.DecodedIdToken }).user;
      if (!user || !(await isAgentOperator(user))) return res.status(403).json({ error: 'Yönetici yetkisi gerekir.' });
      if (!adminDb) return res.status(503).json({ error: 'Görev veritabanı kullanılamıyor.' });
      const parsed = validateAgentTaskInput(req.body);
      if (!parsed.valid) return res.status(400).json({ error: parsed.error });
      const id = randomUUID();
      const now = admin.firestore.Timestamp.now();
      const task = { ...parsed.value, dependencies: parsed.value.dependencies ?? [], id, ownerUid: user.uid,
        status: 'PENDING', approved: parsed.value.risk === 'low' || parsed.value.risk === 'medium', createdAt: now, updatedAt: now };
      await adminDb.collection('agentTasks').doc(id).create(task);
      return res.status(201).json({ taskId: id, status: task.status, agentId: task.agentId });
    } catch (error) { console.error("Agent task create failed:", error); return res.status(500).json({ error: "Görev oluşturulamadı." }); }
  });

  app.post("/api/agents/tasks/:taskId/approve", authenticate, async (req, res) => {
    try {
      const user = (req as express.Request & { user?: admin.auth.DecodedIdToken }).user;
      if (!user || !(await isAgentOperator(user))) return res.status(403).json({ error: 'Yönetici yetkisi gerekir.' });
      if (!adminDb) return res.status(503).json({ error: 'Görev veritabanı kullanılamıyor.' });
      const ref = adminDb.collection('agentTasks').doc(req.params.taskId);
      const snap = await ref.get();
      if (!snap.exists) return res.status(404).json({ error: 'Görev bulunamadı.' });
      if (snap.data()?.status !== 'PENDING') return res.status(409).json({ error: 'Yalnızca bekleyen görevler onaylanabilir.' });
      await ref.update({ approved: true, approvedBy: user.uid, approvedAt: admin.firestore.FieldValue.serverTimestamp(), updatedAt: admin.firestore.FieldValue.serverTimestamp() });
      return res.json({ taskId: ref.id, approved: true });
    } catch (error) { console.error("Agent task approval failed:", error); return res.status(500).json({ error: "Onay kaydedilemedi." }); }
  });

  app.get("/api/agents/tasks/:taskId", authenticate, async (req, res) => {
    try {
      const user = (req as express.Request & { user?: admin.auth.DecodedIdToken }).user;
      if (!user || !adminDb) return res.status(503).json({ error: 'Görev servisi kullanılamıyor.' });
      const ref = adminDb.collection('agentTasks').doc(req.params.taskId);
      const snap = await ref.get();
      if (!snap.exists) return res.status(404).json({ error: 'Görev bulunamadı.' });
      const data = snap.data()!;
      if (data.ownerUid !== user.uid && !(await isAgentOperator(user))) return res.status(403).json({ error: 'Erişim reddedildi.' });
      const outputs = await ref.collection('outputs').orderBy('createdAt', 'asc').get();
      return res.json({ task: data, outputs: outputs.docs.map((doc) => ({ id: doc.id, ...doc.data() })) });
    } catch (error) { console.error("Agent task read failed:", error); return res.status(500).json({ error: "Görev okunamadı." }); }
  });

  app.post("/api/agents/tasks/:taskId/run", authenticate, async (req, res) => {
    if (!adminDb) return res.status(503).json({ error: 'Görev veritabanı kullanılamıyor.' });
    const user = (req as express.Request & { user?: admin.auth.DecodedIdToken }).user;
    if (!user) return res.status(401).json({ error: 'Yetkisiz erişim.' });
    const ref = adminDb.collection('agentTasks').doc(req.params.taskId);
    let taskData: FirebaseFirestore.DocumentData | undefined;
    try {
      await adminDb.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists) throw Object.assign(new Error('NOT_FOUND'), { code: 'NOT_FOUND' });
        const data = snap.data()!;
        const operator = await isAgentOperator(user);
        if (data.ownerUid !== user.uid && !operator) throw Object.assign(new Error('FORBIDDEN'), { code: 'FORBIDDEN' });
        if (data.status !== 'PENDING') throw Object.assign(new Error('NOT_PENDING'), { code: 'NOT_PENDING' });
        if (data.approved !== true) throw Object.assign(new Error('APPROVAL_REQUIRED'), { code: 'APPROVAL_REQUIRED' });
        tx.update(ref, { status: 'IN_PROGRESS', startedAt: admin.firestore.FieldValue.serverTimestamp(), updatedAt: admin.firestore.FieldValue.serverTimestamp() });
        taskData = data;
      });
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code === 'NOT_FOUND') return res.status(404).json({ error: 'Görev bulunamadı.' });
      if (code === 'FORBIDDEN') return res.status(403).json({ error: 'Erişim reddedildi.' });
      if (code === 'APPROVAL_REQUIRED') return res.status(403).json({ error: 'İnsan onayı gerekiyor.' });
      if (code === 'NOT_PENDING') return res.status(409).json({ error: 'Görev daha önce başlatılmış veya beklemede değil.' });
      console.error("Agent task claim failed:", error); return res.status(500).json({ error: "Görev başlatılamadı." });
    }
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) throw new Error('GEMINI_API_KEY is not configured.');
      const definition = getAgentDefinition(String(taskData!.agentId));
      if (!definition) throw new Error('Unknown agent in stored task.');
      const instruction = await loadAgentInstruction(definition.id);
      const result = await runSpecialistAgent(apiKey, process.env.AGENT_GEMINI_MODEL || MODEL_NAME, instruction, {
        agentId: definition.id, taskTitle: String(taskData!.title), taskScope: String(taskData!.scope),
        acceptanceCriteria: Array.isArray(taskData!.acceptanceCriteria) ? taskData!.acceptanceCriteria : [],
        repositoryEvidence: 'No repository files were supplied to this bounded run.',
      });
      const outputRef = ref.collection('outputs').doc(randomUUID());
      await outputRef.create({ agentId: result.agentId, model: result.model, text: result.text,
        createdAt: admin.firestore.FieldValue.serverTimestamp(), createdBy: user.uid });
      await ref.update({ status: 'IN_REVIEW', completedAt: admin.firestore.FieldValue.serverTimestamp(), updatedAt: admin.firestore.FieldValue.serverTimestamp(), lastOutputId: outputRef.id });
      return res.json({ taskId: ref.id, status: 'IN_REVIEW', outputId: outputRef.id, agentId: result.agentId, model: result.model, text: result.text });
    } catch (error) {
      console.error("Agent execution failed:", error);
      await ref.update({ status: 'FAILED', failureCode: 'AGENT_EXECUTION_FAILED', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
      return res.status(502).json({ error: 'Uzman ajan çalıştırılamadı; görev FAILED durumuna alındı.' });
    }
  });
  app.post("/api/chat", authenticate, async (req, res) => {
    try {
      const ai = getAIClient();
      if (!ai) {
        return res.status(503).json({ error: 'AI servisi şu an kullanılamıyor. Lütfen API anahtarını kontrol edin.' });
      }

      const uid = (req as express.Request & { user?: admin.auth.DecodedIdToken }).user?.uid;
      if (!uid) {
        return res.status(401).json({ error: 'Yetkisiz erişim.' });
      }

      // Enforce server-side rate limiting & fetch trusted userRole
      let quota: { allowed: boolean; role: string; limit: number; remaining: number };
      try {
        quota = await verifyAndConsumeChatQuota(uid);
      } catch (quotaErr) {
        console.error('Quota check failed:', quotaErr);
        return res.status(503).json({ error: 'Kullanım kotası doğrulanamadı. Lütfen tekrar deneyin.' });
      }
      if (!quota.allowed) {
        return res.status(429).json({ error: 'Günlük AI mesaj limitinize ulaştınız. Lütfen planınızı yükseltin.' });
      }

      const { message, history, image, externalContext, activeMode } = req.body ?? {};

      if (typeof message !== 'string' || (!message.trim() && !image)) {
        return res.status(400).json({ error: 'Lütfen geçerli bir mesaj gönderin.' });
      }
      if (message.length > 30000) {
        return res.status(400).json({ error: 'Mesaj çok uzun.' });
      }

      let finalMessage = message.trim() || 'Bu görseli analiz eder misin?';
      if (typeof externalContext === 'string' && externalContext.trim()) {
        finalMessage = `[HARİCİ VERİTABANI BAĞLANTISI AKTİF]\n\nAşağıdaki gerçek zamanlı veritabanı bilgilerini dikkate alarak yanıt ver:\n${externalContext.slice(0, 15000)}\n\nKullanıcı Mesajı: ${finalMessage}`;
      }

      let parsedImage: { mime_type: string; data: string } | null = null;
      if (image !== undefined && image !== null && image !== '') {
        if (typeof image !== 'string') {
          return res.status(400).json({ error: 'Geçersiz görsel formatı.' });
        }
        const match = DATA_URL_REGEX.exec(image.trim());
        if (!match || !ALLOWED_IMAGE_MIMES.has(match[1].toLowerCase())) {
          return res.status(400).json({ error: 'Yalnızca JPEG, PNG, WEBP veya GIF görselleri desteklenir.' });
        }
        parsedImage = {
          mime_type: match[1].toLowerCase(),
          data: match[2],
        };
      }

      const safeHistory = Array.isArray(history)
        ? history
            .filter(
              (h: unknown): h is { role: 'user' | 'model'; content: string } =>
                typeof h === 'object' &&
                h !== null &&
                ((h as { role?: unknown }).role === 'user' || (h as { role?: unknown }).role === 'model') &&
                typeof (h as { content?: unknown }).content === 'string' &&
                (h as { content: string }).content.trim().length > 0
            )
            .slice(-20)
            .map((h) => ({
              role: h.role,
              content: h.content.slice(0, 8000),
            }))
        : [];

      const safeRole = quota.role.slice(0, 50);
      const safeMode =
        typeof activeMode === 'string' && ALLOWED_MODES.has(activeMode) ? activeMode : 'default';
      const contextHeader = `\n[KULLANICI BAĞLAMI]\nRol: ${safeRole}\nAktif Modül: ${safeMode}\n\nBu kullanıcının rolüne ve şu an bulunduğu uygulama modülüne göre en alakalı, profesyonel ve yardımcı yanıtı ver.`;
      const contextualSystemPrompt = contextHeader + "\n" + SERVER_SYSTEM_PROMPT;

      type CreateParams = Parameters<typeof ai.interactions.create>[0];
      let input: CreateParams['input'];

      if (safeHistory.length === 0) {
        if (parsedImage) {
          input = [
            { type: 'image' as const, mime_type: parsedImage.mime_type, data: parsedImage.data },
            { type: 'text' as const, text: finalMessage },
          ];
        } else {
          input = finalMessage;
        }
      } else {
        const currentContent: Array<
          | { type: 'text'; text: string }
          | { type: 'image'; mime_type: string; data: string }
        > = [{ type: 'text', text: finalMessage }];

        if (parsedImage) {
          currentContent.unshift({
            type: 'image',
            mime_type: parsedImage.mime_type,
            data: parsedImage.data,
          });
        }

        input = [
          ...safeHistory.map((h) =>
            h.role === 'user'
              ? { type: 'user_input' as const, content: [{ type: 'text' as const, text: h.content }] }
              : { type: 'model_output' as const, content: [{ type: 'text' as const, text: h.content }] }
          ),
          { type: 'user_input' as const, content: currentContent },
        ];
      }

      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        input,
        system_instruction: contextualSystemPrompt,
        store: false,
      });

      const text = interaction.output_text ?? "";
      res.json({ text, remaining: quota.remaining, limit: quota.limit });
    } catch (error: unknown) {
      const err = error as { status?: number; statusCode?: number; message?: string };
      console.error("AI chat error:", err?.message || error);
      const status = err?.status || err?.statusCode;
      if (status === 429) {
        return res.status(429).json({ error: 'Şu an çok fazla istek var. Lütfen biraz sonra tekrar deneyin.' });
      }
      if (status === 400 || status === 403) {
        return res.status(status).json({ error: 'İstek işlenemedi. Lütfen tekrar deneyin.' });
      }
      res.status(500).json({ error: 'AI yanıtı oluşturulurken bir hata oluştu.' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    try {
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: "spa",
      });
      app.use(vite.middlewares);
    } catch (viteError) {
      console.error("Failed to start Vite server:", viteError);
    }
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch(err => {
  console.error("Fatal error starting server:", err);
});
