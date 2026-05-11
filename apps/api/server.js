const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = Number(process.env.PORT || 4000);
const ROOT = path.resolve(__dirname, "..", "..");
const WEB_DIR = path.join(ROOT, "apps", "web");
const DATA_DIR = path.join(ROOT, "data");
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const DB_FILE = path.join(DATA_DIR, "db.json");
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

const ROLES = ["patient", "doctor", "nurse", "imaging", "laboratory", "admin"];

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".pdf": "application/pdf",
  ".dcm": "application/dicom",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
};

function id(prefix) {
  return `${prefix}_${crypto.randomBytes(8).toString("hex")}`;
}

function now() {
  return new Date().toISOString();
}

function ensureDb() {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    writeDb(seedDb());
  }
}

function seedDb() {
  const admin = {
    id: "usr_admin",
    role: "admin",
    displayName: "Administrateur hD",
    email: "admin@hd.local",
    createdAt: now()
  };
  const patient = {
    id: "pat_demo",
    firstName: "Anne",
    lastName: "Dupont",
    birthDate: "1978-04-12",
    address: "Avenue de la Gare 12, 1860 Aigle",
    phone: "+41 78 000 00 00",
    email: "anne.dupont@example.ch",
    insurance: "Assurance demo",
    allergies: ["Penicilline"],
    treatments: ["Traitement demo"],
    history: ["Hypertension suivie"],
    primaryDoctor: "Dr. Demo",
    emergencyContact: "+41 79 000 00 00",
    createdAt: now(),
    updatedAt: now()
  };
  return {
    users: [admin],
    patients: [patient],
    encounters: [],
    nursingReports: [],
    documents: [],
    appointments: [],
    consents: [],
    notifications: [],
    auditLogs: []
  };
}

function readDb() {
  ensureDb();
  return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
}

function writeDb(db) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

function audit(db, actor, action, entityType, entityId, metadata = {}) {
  db.auditLogs.push({
    id: id("aud"),
    actor: actor || "system",
    action,
    entityType,
    entityId,
    metadata,
    createdAt: now()
  });
}

function json(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body)
  });
  res.end(body);
}

function error(res, status, message) {
  json(res, status, { error: message });
}

function readBody(req, limit = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", chunk => {
      total += chunk.length;
      if (total > limit) {
        reject(new Error("Payload trop volumineux"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

async function readJson(req) {
  const body = await readBody(req);
  if (!body.length) return {};
  return JSON.parse(body.toString("utf8"));
}

function parseMultipart(buffer, contentType) {
  const match = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType || "");
  if (!match) throw new Error("Multipart invalide");
  const boundary = Buffer.from(`--${match[1] || match[2]}`);
  const parts = [];
  let cursor = buffer.indexOf(boundary);
  while (cursor !== -1) {
    cursor += boundary.length;
    if (buffer[cursor] === 45 && buffer[cursor + 1] === 45) break;
    if (buffer[cursor] === 13 && buffer[cursor + 1] === 10) cursor += 2;
    const headerEnd = buffer.indexOf(Buffer.from("\r\n\r\n"), cursor);
    if (headerEnd < 0) break;
    const next = buffer.indexOf(boundary, headerEnd + 4);
    if (next < 0) break;
    const raw = buffer.slice(cursor, headerEnd).toString("utf8");
    let data = buffer.slice(headerEnd + 4, next);
    if (data.length >= 2 && data[data.length - 2] === 13 && data[data.length - 1] === 10) data = data.slice(0, -2);
    const name = /name="([^"]+)"/i.exec(raw);
    const filename = /filename="([^"]*)"/i.exec(raw);
    const type = /content-type:\s*([^\r\n]+)/i.exec(raw);
    if (name) parts.push({ name: name[1], filename: filename?.[1], contentType: type?.[1]?.trim() || "application/octet-stream", data });
    cursor = next;
  }
  return parts;
}

function safeFileName(value) {
  const parsed = path.parse(String(value || "document"));
  const base = parsed.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 80) || "document";
  const ext = parsed.ext.toLowerCase().replace(/[^a-z0-9.]/g, "");
  return `${base}${ext}`;
}

function actor(req) {
  return req.headers["x-user-id"] || "demo-user";
}

function requireRole(req, allowed) {
  const role = req.headers["x-role"] || "admin";
  if (!ROLES.includes(role)) return false;
  return allowed.includes(role);
}

function fhirPatient(patient) {
  return {
    resourceType: "Patient",
    id: patient.id,
    name: [{ family: patient.lastName, given: [patient.firstName] }],
    birthDate: patient.birthDate,
    telecom: [
      { system: "phone", value: patient.phone },
      { system: "email", value: patient.email }
    ],
    address: patient.address ? [{ text: patient.address }] : []
  };
}

async function api(req, res, pathname) {
  const db = readDb();

  if (req.method === "POST" && pathname === "/api/auth/swissid/mock") {
    const body = await readJson(req);
    const role = ROLES.includes(body.role) ? body.role : "patient";
    const user = {
      id: id("usr"),
      swissIdSub: body.swissIdSub || id("swissid"),
      role,
      displayName: body.displayName || "Utilisateur hD",
      email: body.email || "",
      createdAt: now()
    };
    db.users.push(user);
    audit(db, user.id, "LOGIN_SWISSID_MOCK", "user", user.id, { role });
    writeDb(db);
    return json(res, 201, { user, token: `demo-token-${user.id}` });
  }

  if (req.method === "GET" && pathname === "/api/users") {
    if (!requireRole(req, ["admin"])) return error(res, 403, "Acces refuse");
    return json(res, 200, { users: db.users });
  }

  if (req.method === "GET" && pathname === "/api/patients") {
    if (!requireRole(req, ["admin", "doctor", "nurse", "imaging", "laboratory"])) return error(res, 403, "Acces refuse");
    const patients = db.patients.map(patient => ({
      ...patient,
      documentCount: db.documents.filter(doc => doc.patientId === patient.id).length,
      encounterCount: db.encounters.filter(enc => enc.patientId === patient.id).length
    }));
    audit(db, actor(req), "LIST_PATIENTS", "patient", "all");
    writeDb(db);
    return json(res, 200, { patients });
  }

  if (req.method === "POST" && pathname === "/api/patients") {
    if (!requireRole(req, ["admin", "doctor"])) return error(res, 403, "Acces refuse");
    const body = await readJson(req);
    const patient = {
      id: id("pat"),
      firstName: body.firstName || "",
      lastName: body.lastName || "",
      birthDate: body.birthDate || "",
      address: body.address || "",
      phone: body.phone || "",
      email: body.email || "",
      insurance: body.insurance || "",
      allergies: body.allergies || [],
      treatments: body.treatments || [],
      history: body.history || [],
      primaryDoctor: body.primaryDoctor || "",
      emergencyContact: body.emergencyContact || "",
      createdAt: now(),
      updatedAt: now()
    };
    db.patients.push(patient);
    audit(db, actor(req), "CREATE_PATIENT", "patient", patient.id);
    writeDb(db);
    return json(res, 201, { patient });
  }

  const patientMatch = /^\/api\/patients\/([^/]+)$/.exec(pathname);
  if (req.method === "GET" && patientMatch) {
    const patient = db.patients.find(item => item.id === patientMatch[1]);
    if (!patient) return error(res, 404, "Patient introuvable");
    audit(db, actor(req), "READ_PATIENT", "patient", patient.id);
    writeDb(db);
    return json(res, 200, {
      patient,
      encounters: db.encounters.filter(item => item.patientId === patient.id),
      nursingReports: db.nursingReports.filter(item => item.patientId === patient.id),
      documents: db.documents.filter(item => item.patientId === patient.id),
      appointments: db.appointments.filter(item => item.patientId === patient.id),
      consents: db.consents.filter(item => item.patientId === patient.id)
    });
  }

  const encounterMatch = /^\/api\/patients\/([^/]+)\/encounters$/.exec(pathname);
  if (req.method === "POST" && encounterMatch) {
    if (!requireRole(req, ["doctor"])) return error(res, 403, "Acces medecin requis");
    const body = await readJson(req);
    const encounter = {
      id: id("enc"),
      patientId: encounterMatch[1],
      type: body.type || "consultation",
      notes: body.notes || "",
      diagnosis: body.diagnosis || "",
      prescriptions: body.prescriptions || [],
      createdBy: actor(req),
      createdAt: now()
    };
    db.encounters.push(encounter);
    audit(db, actor(req), "CREATE_ENCOUNTER", "encounter", encounter.id);
    writeDb(db);
    return json(res, 201, { encounter });
  }

  const nursingMatch = /^\/api\/patients\/([^/]+)\/nursing-reports$/.exec(pathname);
  if (req.method === "POST" && nursingMatch) {
    if (!requireRole(req, ["nurse"])) return error(res, 403, "Acces infirmiere requis");
    const body = await readJson(req);
    const report = {
      id: id("nur"),
      patientId: nursingMatch[1],
      careType: body.careType || "",
      observations: body.observations || "",
      woundCare: body.woundCare || "",
      createdBy: actor(req),
      createdAt: now()
    };
    db.nursingReports.push(report);
    audit(db, actor(req), "CREATE_NURSING_REPORT", "nursingReport", report.id);
    writeDb(db);
    return json(res, 201, { report });
  }

  const appointmentMatch = /^\/api\/patients\/([^/]+)\/appointments$/.exec(pathname);
  if (req.method === "POST" && appointmentMatch) {
    const body = await readJson(req);
    const appointment = {
      id: id("apt"),
      patientId: appointmentMatch[1],
      mode: body.mode || "domicile",
      specialty: body.specialty || "medecine",
      startsAt: body.startsAt || "",
      status: "requested",
      createdBy: actor(req),
      createdAt: now()
    };
    db.appointments.push(appointment);
    audit(db, actor(req), "REQUEST_APPOINTMENT", "appointment", appointment.id);
    writeDb(db);
    return json(res, 201, { appointment });
  }

  const consentMatch = /^\/api\/patients\/([^/]+)\/consents$/.exec(pathname);
  if (req.method === "POST" && consentMatch) {
    const body = await readJson(req);
    const consent = {
      id: id("con"),
      patientId: consentMatch[1],
      scope: body.scope || "medical-record",
      grantedToRole: body.grantedToRole || "doctor",
      status: body.status || "granted",
      createdAt: now()
    };
    db.consents.push(consent);
    audit(db, actor(req), "UPSERT_CONSENT", "consent", consent.id);
    writeDb(db);
    return json(res, 201, { consent });
  }

  const uploadMatch = /^\/api\/patients\/([^/]+)\/documents$/.exec(pathname);
  if (req.method === "POST" && uploadMatch) {
    const body = await readBody(req, MAX_UPLOAD_BYTES);
    const parts = parseMultipart(body, req.headers["content-type"]);
    const fields = Object.fromEntries(parts.filter(part => !part.filename).map(part => [part.name, part.data.toString("utf8")]));
    const file = parts.find(part => part.name === "file" && part.filename);
    if (!file) return error(res, 400, "Fichier manquant");
    const patientId = uploadMatch[1];
    const storedName = `${id("doc")}-${safeFileName(file.filename)}`;
    const dir = path.join(UPLOAD_DIR, patientId);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, storedName), file.data);
    const document = {
      id: id("ref"),
      patientId,
      title: fields.title || file.filename,
      category: fields.category || "document",
      documentDate: fields.documentDate || "",
      contentType: file.contentType,
      originalName: file.filename,
      storedName,
      size: file.data.length,
      encrypted: false,
      indexed: false,
      createdBy: actor(req),
      createdAt: now()
    };
    db.documents.push(document);
    audit(db, actor(req), "UPLOAD_DOCUMENT", "document", document.id, { contentType: document.contentType });
    writeDb(db);
    return json(res, 201, { document });
  }

  if (req.method === "GET" && pathname === "/api/audit") {
    if (!requireRole(req, ["admin"])) return error(res, 403, "Acces admin requis");
    return json(res, 200, { auditLogs: db.auditLogs.slice(-200).reverse() });
  }

  const fhirPatientMatch = /^\/fhir\/Patient\/([^/]+)$/.exec(pathname);
  if (req.method === "GET" && fhirPatientMatch) {
    const patient = db.patients.find(item => item.id === fhirPatientMatch[1]);
    if (!patient) return error(res, 404, "Patient introuvable");
    return json(res, 200, fhirPatient(patient));
  }

  if (req.method === "GET" && pathname === "/api/health") {
    return json(res, 200, { status: "ok", service: "hd-medical-platform", time: now() });
  }

  return error(res, 404, "Route introuvable");
}

function serveFile(res, filePath, root) {
  const resolved = path.resolve(filePath);
  const relative = path.relative(root, resolved);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }
  if (!fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
    res.writeHead(404);
    return res.end("Not found");
  }
  const ext = path.extname(resolved).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
  fs.createReadStream(resolved).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = decodeURIComponent(url.pathname);
  try {
    if (pathname.startsWith("/api/") || pathname.startsWith("/fhir/")) {
      return await api(req, res, pathname);
    }
    if (pathname.startsWith("/uploads/")) {
      return serveFile(res, path.join(UPLOAD_DIR, pathname.replace(/^\/uploads\//, "")), UPLOAD_DIR);
    }
    const publicPath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
    return serveFile(res, path.join(WEB_DIR, publicPath), WEB_DIR);
  } catch (err) {
    return error(res, err.message.includes("volumineux") ? 413 : 500, err.message);
  }
});

ensureDb();
server.listen(PORT, () => {
  console.log(`hD Medical Platform MVP: http://localhost:${PORT}`);
});
