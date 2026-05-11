const state = {
  role: "admin",
  selectedPatient: null
};

const role = document.querySelector("#role");
const patients = document.querySelector("#patients");
const record = document.querySelector("#record");
const patientForm = document.querySelector("#patient-form");
const screenGrid = document.querySelector("#screen-grid");

const prototypeScreens = [
  {
    title: "Accueil public",
    description: "Presentation hD, services domicile, ambulatoire, reseau integre et appel 24/7.",
    type: "home"
  },
  {
    title: "Connexion SwissID",
    description: "Identification patient et professionnels, avec MFA pour les roles sensibles.",
    type: "login"
  },
  {
    title: "Dashboard patient",
    description: "Vue personnelle avec rendez-vous, documents, resultats et consentements.",
    type: "patient"
  },
  {
    title: "Dossier medical",
    description: "Timeline longitudinale des consultations, diagnostics, prescriptions et soins.",
    type: "record"
  },
  {
    title: "Documents medicaux",
    description: "Upload PDF, JPG, PNG, DOCX et indexation des fichiers du patient.",
    type: "documents"
  },
  {
    title: "Imagerie DICOM",
    description: "Synthese des examens radiologie, echographie et rapports diagnostiques.",
    type: "imaging"
  },
  {
    title: "Laboratoire",
    description: "Resultats biologiques, alertes de valeurs et integration API partenaires.",
    type: "lab"
  },
  {
    title: "Planning",
    description: "Reservation, dispatch domicile, ambulatoire et rappels patient.",
    type: "planning"
  },
  {
    title: "Dashboard medecin",
    description: "Acces dossiers, notes cliniques, prescriptions et validation documents.",
    type: "doctor"
  },
  {
    title: "Dashboard infirmiere",
    description: "Soins assignes, observations, photos cliniques et rapports a domicile.",
    type: "nurse"
  },
  {
    title: "Administration",
    description: "Gestion utilisateurs, roles, organisations, logs et supervision activite.",
    type: "admin"
  },
  {
    title: "Audit securite",
    description: "Traçabilite des acces, lectures, telechargements, exports et modifications.",
    type: "audit"
  }
];

function headers() {
  return {
    "Content-Type": "application/json",
    "x-role": state.role,
    "x-user-id": `demo-${state.role}`
  };
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: options.body instanceof FormData ? { "x-role": state.role, "x-user-id": `demo-${state.role}` } : { ...headers(), ...(options.headers || {}) }
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "Erreur API");
  return payload;
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function mockMarkup(type) {
  const lineSet = `
    <div class="mock-line wide"></div>
    <div class="mock-line mid"></div>
    <div class="mock-line short"></div>
  `;

  if (type === "imaging") {
    return `<div class="mock-scan"></div><div class="mock-cards"><div class="mock-card"></div><div class="mock-card teal"></div></div>${lineSet}`;
  }

  if (type === "planning") {
    return `<div class="mock-calendar">${"<span></span>".repeat(28)}</div>${lineSet}`;
  }

  if (type === "documents" || type === "lab" || type === "audit") {
    return `<div class="mock-list"><span></span><span></span><span></span><span></span></div>${lineSet}`;
  }

  if (type === "home") {
    return `<div class="mock-line wide"></div><div class="mock-line mid"></div><div class="mock-cards"><div class="mock-card teal"></div><div class="mock-card navy"></div><div class="mock-card"></div><div class="mock-card"></div></div>`;
  }

  return `<div class="mock-cards"><div class="mock-card navy"></div><div class="mock-card teal"></div><div class="mock-card"></div><div class="mock-card"></div></div>${lineSet}`;
}

function renderScreens() {
  screenGrid.innerHTML = prototypeScreens.map(screen => `
    <article class="screen-card">
      <div class="mock-screen" aria-label="Image de synthese ${escapeHtml(screen.title)}">
        <div class="mock-top">
          <span class="mock-logo"></span>
          <span class="mock-pill"></span>
        </div>
        <div class="mock-body">${mockMarkup(screen.type)}</div>
      </div>
      <div>
        <h3>${escapeHtml(screen.title)}</h3>
        <p>${escapeHtml(screen.description)}</p>
      </div>
    </article>
  `).join("");
}

async function loadPatients() {
  try {
    const { patients: list } = await api("/api/patients");
    patients.innerHTML = list.map(patient => `
      <button class="patient" data-id="${patient.id}">
        <strong>${escapeHtml(patient.lastName)} ${escapeHtml(patient.firstName)}</strong>
        <span>${patient.documentCount} document(s), ${patient.encounterCount} consultation(s)</span>
      </button>
    `).join("");
    patients.querySelectorAll(".patient").forEach(button => button.addEventListener("click", () => loadRecord(button.dataset.id)));
    if (!state.selectedPatient && list[0]) await loadRecord(list[0].id);
  } catch (error) {
    patients.innerHTML = `<p>${escapeHtml(error.message)}</p>`;
  }
}

async function loadRecord(id) {
  const payload = await api(`/api/patients/${id}`);
  state.selectedPatient = payload.patient;
  renderRecord(payload);
}

function renderRecord({ patient, documents, encounters, appointments, consents, nursingReports }) {
  record.innerHTML = `
    <h2>${escapeHtml(patient.lastName)} ${escapeHtml(patient.firstName)}</h2>
    <div class="facts">
      <span class="fact">${escapeHtml(patient.birthDate || "Naissance inconnue")}</span>
      <span class="fact">${escapeHtml(patient.email || "Email absent")}</span>
      <span class="fact">${escapeHtml(patient.phone || "Telephone absent")}</span>
    </div>
    <div class="actions module">
      <button data-action="encounter">Ajouter consultation</button>
      <button data-action="appointment">Demander rendez-vous</button>
      <button data-action="consent">Ajouter consentement</button>
    </div>
    <div class="module">
      <h4>Documents</h4>
      <p>${documents.length} document(s) stocké(s).</p>
    </div>
    <div class="module">
      <h4>Consultations</h4>
      <p>${encounters.length} note(s) clinique(s).</p>
    </div>
    <div class="module">
      <h4>Soins infirmiers</h4>
      <p>${nursingReports.length} rapport(s) de soins.</p>
    </div>
    <div class="module">
      <h4>Rendez-vous et consentements</h4>
      <p>${appointments.length} rendez-vous, ${consents.length} consentement(s).</p>
    </div>
  `;
  record.querySelector('[data-action="encounter"]').addEventListener("click", createEncounter);
  record.querySelector('[data-action="appointment"]').addEventListener("click", createAppointment);
  record.querySelector('[data-action="consent"]').addEventListener("click", createConsent);
}

async function createEncounter() {
  if (!state.selectedPatient) return;
  await api(`/api/patients/${state.selectedPatient.id}/encounters`, {
    method: "POST",
    headers: { ...headers(), "x-role": "doctor" },
    body: JSON.stringify({ notes: "Note clinique de démonstration", diagnosis: "Diagnostic demo" })
  });
  await loadRecord(state.selectedPatient.id);
}

async function createAppointment() {
  if (!state.selectedPatient) return;
  await api(`/api/patients/${state.selectedPatient.id}/appointments`, {
    method: "POST",
    body: JSON.stringify({ mode: "domicile", specialty: "medecine", startsAt: new Date().toISOString() })
  });
  await loadRecord(state.selectedPatient.id);
}

async function createConsent() {
  if (!state.selectedPatient) return;
  await api(`/api/patients/${state.selectedPatient.id}/consents`, {
    method: "POST",
    body: JSON.stringify({ scope: "medical-record", grantedToRole: "doctor", status: "granted" })
  });
  await loadRecord(state.selectedPatient.id);
}

patientForm.addEventListener("submit", async event => {
  event.preventDefault();
  const body = Object.fromEntries(new FormData(patientForm).entries());
  await api("/api/patients", { method: "POST", body: JSON.stringify(body) });
  patientForm.reset();
  await loadPatients();
});

role.addEventListener("change", async event => {
  state.role = event.target.value;
  await loadPatients();
});

renderScreens();
loadPatients();
