const state = {
  persona: "patient",
  screen: "overview",
  selectedPatientId: "pat-anne"
};

const patients = [
  {
    id: "pat-anne",
    name: "Anne Dupont",
    initials: "AD",
    birthDate: "12.04.1952",
    insurance: "LAMal - Helsana",
    phone: "+41 78 000 12 45",
    address: "Avenue de la Gare 12, Aigle",
    allergies: ["Penicilline"],
    risks: ["Diabete type 2", "Hypertension"],
    physician: "Dr H. Docteur"
  },
  {
    id: "pat-marc",
    name: "Marc Keller",
    initials: "MK",
    birthDate: "03.09.1978",
    insurance: "LAMal - CSS",
    phone: "+41 79 000 66 20",
    address: "Rue du Lac 4, Montreux",
    allergies: ["Aucune connue"],
    risks: ["Suivi post-operatoire"],
    physician: "Dr H. Docteur"
  }
];

const documents = [
  ["PDF", "Rapport consultation domicile", "Ajoute le 08.05.2026 - valide par medecin"],
  ["IMG", "Echographie abdominale", "DICOM + rapport - centre imagerie"],
  ["LAB", "Bilan biologique complet", "HbA1c, CRP, creatinine, electrolytes"],
  ["DOC", "Ordonnance traitement chronique", "Version signee - renouvellement 3 mois"]
];

const timeline = [
  ["10.05.2026", "Consultation domicile", "Douleurs abdominales moderees, surveillance et bilan biologique demande.", "Medecin"],
  ["09.05.2026", "Soins infirmiers", "Pansement propre, photo clinique archivee, constantes stables.", "Infirmiere"],
  ["08.05.2026", "Imagerie", "Echographie transmise, rapport radiologique disponible.", "Imagerie"],
  ["07.05.2026", "Laboratoire", "Resultats recus, HbA1c a surveiller, CRP normale.", "Laboratoire"]
];

const navByPersona = {
  patient: [
    ["overview", "Vue d'ensemble", "01"],
    ["record", "Dossier medical", "DM"],
    ["documents", "Documents", "PDF"],
    ["imaging", "Imagerie & labo", "XR"],
    ["appointments", "Rendez-vous", "RDV"],
    ["consents", "Consentements", "OK"]
  ],
  doctor: [
    ["overview", "File active", "FA"],
    ["record", "Dossier patient", "DM"],
    ["clinical", "Note clinique", "NC"],
    ["prescription", "Prescription", "RX"],
    ["imaging", "Imagerie & labo", "XR"],
    ["appointments", "Planning", "RDV"]
  ],
  nurse: [
    ["overview", "Tournee domicile", "TD"],
    ["nursing", "Rapport soins", "RS"],
    ["record", "Dossier patient", "DM"],
    ["documents", "Photos cliniques", "IMG"],
    ["appointments", "Planning", "RDV"]
  ],
  admin: [
    ["overview", "Supervision", "SV"],
    ["admin", "Utilisateurs & roles", "RB"],
    ["audit", "Audit acces", "AU"],
    ["architecture", "Architecture", "API"],
    ["interoperability", "FHIR / HL7 / DICOM", "FHIR"]
  ]
};

const labels = {
  patient: "Portail patient",
  doctor: "Espace medecin",
  nurse: "Espace infirmiere",
  admin: "Console administrateur"
};

const screenTitles = {
  overview: "Vue d'ensemble",
  record: "Dossier medical longitudinal",
  documents: "Documents medicaux",
  imaging: "Imagerie et laboratoire",
  appointments: "Planning et rendez-vous",
  consents: "Consentements patient",
  clinical: "Redaction clinique",
  prescription: "Prescription",
  nursing: "Rapport de soins",
  admin: "Utilisateurs, roles et organisations",
  audit: "Audit et tracabilite",
  architecture: "Architecture technique",
  interoperability: "Interopérabilité medicale"
};

const persona = document.querySelector("#persona");
const nav = document.querySelector("#app-nav");
const screenRoot = document.querySelector("#screen-root");
const screenTitle = document.querySelector("#screen-title");
const personaLabel = document.querySelector("#persona-label");
const modal = document.querySelector("#modal");
const modalTitle = document.querySelector("#modal-title");
const modalContent = document.querySelector("#modal-content");

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function selectedPatient() {
  return patients.find(patient => patient.id === state.selectedPatientId) || patients[0];
}

function setScreen(screen) {
  state.screen = screen;
  render();
}

function setPersona(value) {
  state.persona = value;
  state.screen = "overview";
  render();
}

function renderNav() {
  nav.innerHTML = navByPersona[state.persona].map(([key, label, icon]) => `
    <button class="nav-button ${state.screen === key ? "active" : ""}" data-screen="${key}">
      <span class="nav-icon">${escapeHtml(icon)}</span>
      <span>${escapeHtml(label)}</span>
    </button>
  `).join("");
}

function patientStrip() {
  const patient = selectedPatient();
  return `
    <section class="patient-strip">
      <div class="avatar">${escapeHtml(patient.initials)}</div>
      <div>
        <h3>${escapeHtml(patient.name)}</h3>
        <small>${escapeHtml(patient.birthDate)} - ${escapeHtml(patient.insurance)} - ${escapeHtml(patient.address)}</small>
        <div class="tag-row">
          ${patient.allergies.map(item => `<span class="tag danger">${escapeHtml(item)}</span>`).join("")}
          ${patient.risks.map(item => `<span class="tag warning">${escapeHtml(item)}</span>`).join("")}
          <span class="tag ok">Consentement actif</span>
        </div>
      </div>
      <select id="patient-select" aria-label="Changer de patient">
        ${patients.map(item => `<option value="${item.id}" ${item.id === patient.id ? "selected" : ""}>${escapeHtml(item.name)}</option>`).join("")}
      </select>
    </section>
  `;
}

function renderOverview() {
  const copyByPersona = {
    patient: ["Votre sante, vos documents, vos rendez-vous.", "Accedez au dossier medical partage, transmettez des documents et suivez les consultations, resultats et consentements."],
    doctor: ["Une file active lisible pour decider rapidement.", "Consultez le dossier, ajoutez notes cliniques, prescriptions, rapports et validations de documents."],
    nurse: ["La tournee domicile structuree et documentee.", "Visualisez les soins assignes, ajoutez observations, photos cliniques et rapports de suivi."],
    admin: ["Pilotage operationnel et securite de la plateforme.", "Supervisez utilisateurs, roles, organisations, logs et interconnexions techniques."]
  };
  const [title, body] = copyByPersona[state.persona];

  return `
    <section class="hero-panel">
      <div>
        <p class="eyebrow">${escapeHtml(labels[state.persona])}</p>
        <h2>${escapeHtml(title)}</h2>
        <p>${escapeHtml(body)}</p>
        <div class="quick-actions">
          <button class="primary-button" data-action="openRecord">Ouvrir dossier</button>
          <button class="ghost-button" data-action="uploadDocument">Ajouter document</button>
          <button class="ghost-button" data-action="bookAppointment">Planifier</button>
        </div>
      </div>
      <div class="system-visual">
        <div class="visual-card">
          <strong>Dossier patient</strong>
          <div class="pulse-line teal"></div>
          <div class="pulse-line"></div>
          <div class="pulse-line short"></div>
        </div>
        <div class="visual-card">
          <strong>Imagerie</strong>
          <div class="scan-tile"></div>
        </div>
        <div class="visual-card">
          <strong>Coordination</strong>
          <div class="pulse-line"></div>
          <div class="pulse-line teal short"></div>
          <div class="pulse-line"></div>
        </div>
        <div class="visual-card">
          <strong>Audit</strong>
          <div class="pulse-line short"></div>
          <div class="pulse-line"></div>
          <div class="pulse-line teal"></div>
        </div>
      </div>
    </section>
    <section class="metric-grid">
      <div class="metric"><span>Patients cible</span><strong>100k+</strong></div>
      <div class="metric"><span>Documents</span><strong>2.4M</strong></div>
      <div class="metric"><span>Disponibilite cible</span><strong>99.9%</strong></div>
      <div class="metric"><span>Standards</span><strong>FHIR</strong></div>
    </section>
    <section class="grid-2">
      <div class="panel">
        <h2>Activite recente</h2>
        ${timelineTable()}
      </div>
      <div class="panel">
        <h2>Priorites demo</h2>
        <p>Montrer le parcours patient, la consultation medicale, l'upload documentaire, l'imagerie, le laboratoire et les controles d'acces.</p>
        <div class="button-row">
          <button class="ghost-button" data-screen="record">Dossier</button>
          <button class="ghost-button" data-screen="imaging">Imagerie</button>
          <button class="ghost-button" data-screen="architecture">Architecture</button>
        </div>
      </div>
    </section>
  `;
}

function timelineTable() {
  return `
    <table class="table">
      <thead><tr><th>Date</th><th>Evenement</th><th>Source</th></tr></thead>
      <tbody>
        ${timeline.map(([date, title, detail, source]) => `
          <tr><td>${escapeHtml(date)}</td><td><strong>${escapeHtml(title)}</strong><br>${escapeHtml(detail)}</td><td>${escapeHtml(source)}</td></tr>
        `).join("")}
      </tbody>
    </table>
  `;
}

function renderRecord() {
  return `
    ${patientStrip()}
    <section class="grid-2">
      <div class="timeline">
        ${timeline.map(([date, title, detail, source]) => `
          <article class="timeline-item">
            <div class="timeline-date">${escapeHtml(date)}</div>
            <div>
              <h3>${escapeHtml(title)}</h3>
              <p>${escapeHtml(detail)}</p>
            </div>
            <span class="tag">${escapeHtml(source)}</span>
          </article>
        `).join("")}
      </div>
      <aside class="panel">
        <h2>Synthese clinique</h2>
        <div class="fact-row">
          <span class="fact">Allergie penicilline</span>
          <span class="fact">Traitement chronique</span>
          <span class="fact">Medecin traitant actif</span>
        </div>
        <p>Le dossier longitudinal regroupe consultations, soins infirmiers, imagerie, laboratoire, documents et consentements.</p>
        <div class="button-row">
          <button class="primary-button" data-action="newClinicalNote">Nouvelle note</button>
          <button class="ghost-button" data-action="showAudit">Voir audit</button>
        </div>
      </aside>
    </section>
  `;
}

function renderDocuments() {
  return `
    ${patientStrip()}
    <section class="grid-2">
      <div class="panel">
        <h2>Bibliotheque medicale</h2>
        <div class="doc-list">
          ${documents.map(([icon, title, meta]) => `
            <div class="doc-row">
              <span class="doc-icon">${escapeHtml(icon)}</span>
              <div><strong>${escapeHtml(title)}</strong><small>${escapeHtml(meta)}</small></div>
              <button class="ghost-button" data-action="previewDocument">Ouvrir</button>
            </div>
          `).join("")}
        </div>
      </div>
      <div class="upload-zone">
        <div>
          <h2>Depot securise</h2>
          <p>PDF, JPG, PNG, DOCX, DICOM. Chiffrement, indexation et audit a chaque acces.</p>
          <button class="primary-button" data-action="uploadDocument">Simuler upload</button>
        </div>
      </div>
    </section>
  `;
}

function renderImaging() {
  return `
    ${patientStrip()}
    <section class="viewer">
      <div>
        <div class="dicom-frame" aria-label="Visualiseur DICOM de demonstration"></div>
        <div class="toolbar">
          <button class="tool" title="Zoom">Z+</button>
          <button class="tool" title="Mesure">M</button>
          <button class="tool" title="Contraste">C</button>
          <button class="tool" title="Export">EX</button>
        </div>
      </div>
      <div class="panel">
        <h2>Resultats imagerie & laboratoire</h2>
        <table class="table">
          <thead><tr><th>Type</th><th>Resultat</th><th>Statut</th></tr></thead>
          <tbody>
            <tr><td>Echographie</td><td>Rapport disponible, aucune urgence radiologique.</td><td><span class="tag ok">Valide</span></td></tr>
            <tr><td>HbA1c</td><td>7.2%, suivi diabetologique recommande.</td><td><span class="tag warning">A surveiller</span></td></tr>
            <tr><td>CRP</td><td>3 mg/L, dans les normes.</td><td><span class="tag ok">Normal</span></td></tr>
            <tr><td>Creatinine</td><td>82 umol/L, stable.</td><td><span class="tag ok">Normal</span></td></tr>
          </tbody>
        </table>
        <div class="button-row">
          <button class="primary-button" data-action="previewDocument">Rapport complet</button>
          <button class="ghost-button" data-action="showInteroperability">Flux DICOM</button>
        </div>
      </div>
    </section>
  `;
}

function renderAppointments() {
  return `
    <section class="grid-2">
      <div class="panel">
        <h2>Planning domicile / ambulatoire</h2>
        <div class="calendar">
          ${Array.from({ length: 35 }, (_, index) => `<span class="${[3, 8, 14, 22, 30].includes(index) ? "busy" : ""}">${index + 1}${[3, 8, 14, 22, 30].includes(index) ? "<br>hD" : ""}</span>`).join("")}
        </div>
      </div>
      <form class="form-panel">
        <h2>Demande de rendez-vous</h2>
        <div class="form-grid">
          <input value="Anne Dupont" aria-label="Patient">
          <select aria-label="Mode"><option>Domicile</option><option>Ambulatoire</option><option>Teleassistance</option></select>
          <input type="date" value="2026-05-18" aria-label="Date">
          <input type="time" value="09:30" aria-label="Heure">
          <textarea class="wide" aria-label="Motif">Douleur abdominale, suivi apres echographie.</textarea>
        </div>
        <div class="button-row">
          <button type="button" class="primary-button" data-action="confirmAppointment">Confirmer</button>
          <button type="button" class="ghost-button" data-screen="overview">Retour</button>
        </div>
      </form>
    </section>
  `;
}

function renderClinical() {
  return `
    ${patientStrip()}
    <form class="form-panel">
      <h2>Note clinique structuree</h2>
      <div class="form-grid">
        <input value="Consultation domicile" aria-label="Type consultation">
        <input value="Dr H. Docteur" aria-label="Praticien">
        <textarea class="wide" aria-label="Observation">Patiente stable. Douleurs moderees. Pas de signe de detresse. Surveillance et bilan biologique prevus.</textarea>
        <textarea class="wide" aria-label="Plan">Hydratation, controle douleur, suivi infirmier sous 48h, resultat laboratoire a verifier.</textarea>
      </div>
      <div class="button-row">
        <button type="button" class="primary-button" data-action="saveClinicalNote">Signer la note</button>
        <button type="button" class="ghost-button" data-action="previewDocument">Generer PDF</button>
      </div>
    </form>
  `;
}

function renderPrescription() {
  return `
    ${patientStrip()}
    <section class="grid-2">
      <form class="form-panel">
        <h2>Prescription</h2>
        <div class="form-grid">
          <input value="Paracetamol 1g" aria-label="Medicament">
          <input value="3x/j si douleur" aria-label="Posologie">
          <input value="7 jours" aria-label="Duree">
          <select aria-label="Validation"><option>Signature medecin requise</option></select>
          <textarea class="wide" aria-label="Instructions">Verifier interactions et allergies avant validation finale.</textarea>
        </div>
        <div class="button-row"><button type="button" class="primary-button" data-action="savePrescription">Valider</button></div>
      </form>
      <div class="panel">
        <h2>Traitements actifs</h2>
        <table class="table">
          <tbody>
            <tr><td>Metformine</td><td>500mg 2x/j</td></tr>
            <tr><td>Amlodipine</td><td>5mg matin</td></tr>
            <tr><td>Vitamine D</td><td>1x/semaine</td></tr>
          </tbody>
        </table>
      </div>
    </section>
  `;
}

function renderNursing() {
  return `
    ${patientStrip()}
    <form class="form-panel">
      <h2>Rapport de soins a domicile</h2>
      <div class="form-grid">
        <input value="Pansement et constantes" aria-label="Soin">
        <input value="Infirmiere mobile hD" aria-label="Equipe">
        <input value="TA 132/82, pouls 76" aria-label="Constantes">
        <select aria-label="Statut"><option>Stable</option><option>A surveiller</option></select>
        <textarea class="wide" aria-label="Observation">Pansement propre, absence de rougeur, douleur 2/10. Photo clinique ajoutee au dossier.</textarea>
      </div>
      <div class="button-row">
        <button type="button" class="primary-button" data-action="saveNursingReport">Enregistrer rapport</button>
        <button type="button" class="ghost-button" data-action="uploadDocument">Ajouter photo</button>
      </div>
    </form>
  `;
}

function renderConsents() {
  return `
    <section class="grid-3">
      <div class="panel"><h2>Medecin traitant</h2><p>Acces au dossier complet jusqu'au 31.12.2026.</p><span class="tag ok">Accorde</span></div>
      <div class="panel"><h2>Laboratoire</h2><p>Depot resultats biologiques et lecture DiagnosticReport.</p><span class="tag ok">Accorde</span></div>
      <div class="panel"><h2>Partenaire externe</h2><p>Aucun acces actif.</p><span class="tag danger">Refuse</span></div>
    </section>
  `;
}

function renderAdmin() {
  return `
    <section class="grid-2">
      <div class="panel">
        <h2>Utilisateurs</h2>
        <table class="table">
          <thead><tr><th>Nom</th><th>Role</th><th>MFA</th></tr></thead>
          <tbody>
            <tr><td>Dr H. Docteur</td><td>Medecin</td><td><span class="tag ok">Actif</span></td></tr>
            <tr><td>Equipe soins mobile</td><td>Infirmiere</td><td><span class="tag ok">Actif</span></td></tr>
            <tr><td>Centre imagerie</td><td>Imagerie</td><td><span class="tag warning">A verifier</span></td></tr>
          </tbody>
        </table>
      </div>
      <div class="panel">
        <h2>RBAC</h2>
        <p>Roles MVP : patient, medecin, infirmiere, imagerie, laboratoire, administrateur.</p>
        <div class="button-row"><button class="primary-button" data-action="showAudit">Voir logs</button></div>
      </div>
    </section>
  `;
}

function renderAudit() {
  return `
    <section class="panel">
      <h2>Journal d'acces</h2>
      <table class="table">
        <thead><tr><th>Heure</th><th>Utilisateur</th><th>Action</th><th>Objet</th></tr></thead>
        <tbody>
          <tr><td>09:12</td><td>Dr H. Docteur</td><td>Lecture</td><td>Dossier Anne Dupont</td></tr>
          <tr><td>09:14</td><td>Laboratoire</td><td>Depot</td><td>DiagnosticReport</td></tr>
          <tr><td>09:18</td><td>Patient</td><td>Consentement</td><td>Acces medecin</td></tr>
          <tr><td>09:22</td><td>Admin</td><td>Export</td><td>Audit securite</td></tr>
        </tbody>
      </table>
    </section>
  `;
}

function renderArchitecture() {
  return `
    <section class="architecture-board">
      <div class="arch-node primary">Web / Mobile</div>
      <div class="arch-node">API Gateway</div>
      <div class="arch-node">Services patients</div>
      <div class="arch-node">PostgreSQL</div>
      <div class="arch-node">Object Storage Suisse</div>
      <div class="arch-node primary">FHIR / HL7 / DICOM</div>
    </section>
    <section class="grid-3">
      <div class="panel"><h2>Securite</h2><p>SwissID, MFA, RBAC, TLS 1.3, chiffrement AES-256, audit complet.</p></div>
      <div class="panel"><h2>Scalabilite</h2><p>Architecture prevue pour 100'000+ patients et millions de documents.</p></div>
      <div class="panel"><h2>Conformite</h2><p>nLPD suisse, consentement patient, tracabilite et hebergement en Suisse.</p></div>
    </section>
  `;
}

function renderInteroperability() {
  return `
    <section class="grid-3">
      <div class="panel"><h2>FHIR</h2><p>Patient, Practitioner, Encounter, Observation, Medication, DiagnosticReport, DocumentReference.</p></div>
      <div class="panel"><h2>HL7 v2</h2><p>Connecteurs pour logiciels medicaux existants et anciens systemes.</p></div>
      <div class="panel"><h2>DICOM</h2><p>Stockage PACS, visualisation, rapports radiologiques et examens echographiques.</p></div>
    </section>
  `;
}

function currentMarkup() {
  switch (state.screen) {
    case "record": return renderRecord();
    case "documents": return renderDocuments();
    case "imaging": return renderImaging();
    case "appointments": return renderAppointments();
    case "consents": return renderConsents();
    case "clinical": return renderClinical();
    case "prescription": return renderPrescription();
    case "nursing": return renderNursing();
    case "admin": return renderAdmin();
    case "audit": return renderAudit();
    case "architecture": return renderArchitecture();
    case "interoperability": return renderInteroperability();
    default: return renderOverview();
  }
}

function render() {
  renderNav();
  persona.value = state.persona;
  personaLabel.textContent = labels[state.persona];
  screenTitle.textContent = screenTitles[state.screen] || "Vue d'ensemble";
  screenRoot.innerHTML = currentMarkup();
}

function openModal(title, content) {
  modalTitle.textContent = title;
  modalContent.innerHTML = content;
  modal.setAttribute("aria-hidden", "false");
}

function closeModal() {
  modal.setAttribute("aria-hidden", "true");
}

function handleAction(action) {
  const modalByAction = {
    uploadDocument: ["Upload document", `<p>Simulation : le fichier est chiffre, indexe et ajoute au dossier patient avec trace d'audit.</p><div class="upload-zone"><strong>Deposer PDF, image, DICOM ou DOCX</strong></div>`],
    bookAppointment: ["Nouveau rendez-vous", `<p>Reservation domicile ou ambulatoire avec dispatch et rappels SMS/email/push.</p><button class="primary-button" data-action="confirmAppointment">Confirmer le rendez-vous demo</button>`],
    confirmAppointment: ["Rendez-vous confirme", `<p>Le rendez-vous demo est reserve pour le 18.05.2026 a 09:30.</p>`],
    newClinicalNote: ["Nouvelle note clinique", `<p>Le medecin peut rediger, signer et exporter une note clinique structuree.</p>`],
    saveClinicalNote: ["Note signee", `<p>La note clinique demo est signee et archivee dans le dossier longitudinal.</p>`],
    savePrescription: ["Prescription validee", `<p>La prescription demo est ajoutee au dossier et prete pour export PDF.</p>`],
    saveNursingReport: ["Rapport enregistre", `<p>Le rapport infirmier demo est ajoute a la timeline patient.</p>`],
    previewDocument: ["Apercu document", `<p>Apercu securise avec telechargement controle, watermark et journalisation.</p>`],
    showAudit: ["Audit securite", renderAudit()],
    showArchitecture: ["Architecture technique", renderArchitecture()],
    showInteroperability: ["Flux medicaux", renderInteroperability()],
    openRecord: null
  };

  if (action === "openRecord") {
    setScreen("record");
    return;
  }

  const modalData = modalByAction[action];
  if (modalData) openModal(modalData[0], modalData[1]);
}

document.addEventListener("click", event => {
  const screenButton = event.target.closest("[data-screen]");
  if (screenButton) setScreen(screenButton.dataset.screen);

  const actionButton = event.target.closest("[data-action]");
  if (actionButton) {
    if (actionButton.dataset.action === "closeModal") closeModal();
    else handleAction(actionButton.dataset.action);
  }
});

document.addEventListener("change", event => {
  if (event.target.id === "persona") setPersona(event.target.value);
  if (event.target.id === "patient-select") {
    state.selectedPatientId = event.target.value;
    render();
  }
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeModal();
});

render();
