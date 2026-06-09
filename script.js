/* ═══════════════════════════════════════════════════════
   CONFIG — À RÉGLER (voir le commentaire en haut du fichier)
   ═══════════════════════════════════════════════════════ */
// 1) Collez ici l'URL de votre formulaire Formspree (gratuit, 50/mois) :
//    https://formspree.io  →  "https://formspree.io/f/XXXXXXX"
const FORMSPREE_ENDPOINT = ""; // ← vide = mode démo (emails non collectés côté serveur)

// petit helper analytics : marche si Plausible/CF est branché, sinon ne fait rien
function track(event) {
  try { if (window.plausible) window.plausible(event); } catch(e){}
  try { console.log('[track]', event); } catch(e){}
}

/* ─── Analyses pré-enregistrées (démo, 0 coût, aucun envoi) ─── */
const DEMO_ANALYSES = {
  caf: {
    type_document: "Notification CAF",
    organisme: "CAF",
    urgence: "moyenne",
    resume: "La CAF vous informe d'un changement de droits suite à la mise à jour de votre situation. Une régularisation de quelques mois est mentionnée, ainsi qu'un nouveau montant mensuel de prime d'activité.",
    points_cles: [
      "Nouveau montant de prime d'activité recalculé à partir de vos revenus déclarés.",
      "Une régularisation rétroactive est indiquée (rappel ou trop-perçu selon les cas).",
      "Une déclaration trimestrielle de ressources reste à effectuer pour maintenir le droit."
    ],
    action_requise: "Vérifiez la déclaration trimestrielle de ressources dans votre espace CAF avant la date indiquée, et contrôlez le montant recalculé par rapport à vos revenus réels.",
    date_limite: "avant la prochaine échéance trimestrielle",
    montant: "≈ 180 €/mois",
    lien_officiel: "https://www.caf.fr",
    modele_reponse: "Madame, Monsieur,\n\nSuite à votre courrier concernant mes droits à la prime d'activité, je vous confirme l'exactitude de ma situation déclarée. Je reste à votre disposition pour tout justificatif complémentaire.\n\nCordialement,"
  },
  impots: {
    type_document: "Avis d'impôt sur le revenu",
    organisme: "DGFiP / impots.gouv.fr",
    urgence: "haute",
    resume: "Votre avis indique un solde d'impôt restant à payer après prélèvement à la source, avec une date limite de paiement. Plusieurs réductions et crédits d'impôt peuvent ne pas avoir été déclarés.",
    points_cles: [
      "Solde à payer = impôt total − prélèvements déjà effectués à la source.",
      "Le paiement en ligne est obligatoire au-dessus d'un certain montant.",
      "Crédit d'impôt emploi à domicile et frais de garde possiblement non déclarés."
    ],
    action_requise: "Payez le solde avant la date limite via votre espace impots.gouv.fr (ou demandez un échéancier), et vérifiez si des crédits d'impôt non déclarés peuvent être corrigés.",
    date_limite: "date limite indiquée sur l'avis",
    montant: "solde à régler — voir l'avis",
    lien_officiel: "https://www.impots.gouv.fr",
    modele_reponse: null
  },
  urssaf: {
    type_document: "Courrier URSSAF (cotisations)",
    organisme: "URSSAF",
    urgence: "haute",
    resume: "L'URSSAF réclame un montant de cotisations sociales avec une date limite. En tant que créateur d'activité, vous pouvez être éligible à l'ACRE (exonération partielle de charges) si elle n'a pas été appliquée.",
    points_cles: [
      "Montant de cotisations dû sur le chiffre d'affaires déclaré.",
      "L'exonération ACRE réduit fortement les charges la première année si éligible.",
      "Un échéancier de paiement peut être demandé en cas de difficulté."
    ],
    action_requise: "Vérifiez que l'ACRE a bien été appliquée à votre compte ; si ce n'est pas le cas et que vous êtes éligible, contactez l'URSSAF avant la date limite. Sinon, réglez ou demandez un échéancier.",
    date_limite: "date d'exigibilité indiquée",
    montant: "voir le détail du courrier",
    lien_officiel: "https://www.urssaf.fr",
    modele_reponse: "Madame, Monsieur,\n\nEn tant que créateur d'entreprise, je souhaite vérifier l'application de l'exonération ACRE à mon compte cotisant. Pourriez-vous m'indiquer si elle a été prise en compte ? Je vous remercie par avance.\n\nCordialement,"
  }
};
let currentSample = null;

/* ─── DOM refs ─── */
const dropzone    = document.getElementById('dropzone');
const fileInput   = document.getElementById('fileInput');
const filePreview = document.getElementById('filePreview');
const fpIcon      = document.getElementById('fpIcon');
const fpName      = document.getElementById('fpName');
const fpSize      = document.getElementById('fpSize');
const fpRemove    = document.getElementById('fpRemove');
const imgPreview  = document.getElementById('imgPreview');
const imgPrevImg  = document.getElementById('imgPreviewImg');
const analyzeBtn  = document.getElementById('analyzeBtn');
const analyzeBtnText = document.getElementById('analyzeBtnText');
const progressWrap = document.getElementById('progressWrap');
const progressMsg  = document.getElementById('progressMsg');
const resultEmpty  = document.getElementById('resultEmpty');
const resultBody   = document.getElementById('resultBody');
const resultError  = document.getElementById('resultError');
const errorMsg     = document.getElementById('errorMsg');

let currentFile = null;

/* ─── File helpers ─── */
function formatSize(bytes) {
  if (bytes < 1024) return bytes + ' o';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' Ko';
  return (bytes / 1048576).toFixed(1) + ' Mo';
}

function getFileIcon(type) {
  if (type === 'application/pdf') return '📕';
  if (type.startsWith('image/')) return '🖼';
  return '📄';
}

function setFile(file) {
  if (!file) return;
  const allowed = ['image/jpeg','image/png','image/webp','application/pdf'];
  if (!allowed.includes(file.type)) {
    alert('Format non supporté. Utilisez JPG, PNG, WebP ou PDF.');
    return;
  }
  if (file.size > 8 * 1024 * 1024) {
    alert('Fichier trop volumineux (maximum 8 Mo).');
    return;
  }
  currentFile = file;
  currentSample = null;
  document.querySelectorAll('.sample-btn').forEach(b => b.classList.remove('active'));
  fpIcon.textContent = getFileIcon(file.type);
  fpName.textContent = file.name;
  fpSize.textContent = formatSize(file.size);
  filePreview.style.display = 'flex';
  analyzeBtn.disabled = false;
  clearResults();

  if (file.type.startsWith('image/')) {
    const reader = new FileReader();
    reader.onload = e => {
      imgPrevImg.src = e.target.result;
      imgPreview.style.display = 'block';
    };
    reader.readAsDataURL(file);
  } else {
    imgPreview.style.display = 'none';
  }
}

function clearFile() {
  currentFile = null;
  fileInput.value = '';
  filePreview.style.display = 'none';
  imgPreview.style.display = 'none';
  imgPrevImg.src = '';
  analyzeBtn.disabled = true;
  clearResults();
}

function clearResults() {
  resultEmpty.style.display = 'block';
  resultBody.style.display = 'none';
  resultError.style.display = 'none';
}

/* ─── Drag & drop ─── */
dropzone.addEventListener('dragover', e => { e.preventDefault(); dropzone.classList.add('dragover'); });
dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
dropzone.addEventListener('drop', e => {
  e.preventDefault();
  dropzone.classList.remove('dragover');
  setFile(e.dataTransfer.files[0]);
});
fileInput.addEventListener('change', () => setFile(fileInput.files[0]));
fpRemove.addEventListener('click', clearFile);

/* ─── Boutons exemples (démo) ─── */
document.querySelectorAll('.sample-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.sample-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentSample = btn.dataset.sample;
    clearFile();                 // un exemple remplace un éventuel fichier importé
    analyzeBtn.disabled = false; // on peut lancer l'analyse sans fichier
    clearResults();
    track('demo_sample_selected:' + currentSample);
  });
});

/* ─── Progress messages ─── */
const msgs = [
  'Lecture du document...',
  'Identification du type de courrier...',
  'Analyse des informations clés...',
  'Génération des recommandations...',
  'Finalisation de l analyse...'
];
let msgInterval;

function startProgress() {
  progressWrap.style.display = 'block';
  analyzeBtn.disabled = true;
  analyzeBtn.classList.add('loading');
  analyzeBtnText.textContent = '⏳ Analyse en cours...';
  let i = 0;
  progressMsg.textContent = msgs[0];
  msgInterval = setInterval(() => {
    i = (i + 1) % msgs.length;
    progressMsg.textContent = msgs[i];
  }, 1600);
}

function stopProgress() {
  clearInterval(msgInterval);
  progressWrap.style.display = 'none';
  analyzeBtn.disabled = false;
  analyzeBtn.classList.remove('loading');
  analyzeBtnText.textContent = '⚡ Lancer l\'analyse';
}

/* ─── File → base64 ─── */
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/* ─── Render results ─── */
function urgenceLabel(u) {
  const map = {
    faible: '🟢 Faible',
    moyenne: '🟡 Moyenne',
    haute: '🔴 Haute',
    critique: '🚨 Critique'
  };
  return map[u] || u;
}

function renderResults(data) {
  // Meta badges
  const meta = document.getElementById('resMeta');
  meta.innerHTML = '';
  if (data.type_document) meta.innerHTML += `<span class="res-badge rb-type">📄 ${data.type_document}</span>`;
  if (data.organisme)     meta.innerHTML += `<span class="res-badge rb-org">🏛 ${data.organisme}</span>`;
  if (data.urgence)       meta.innerHTML += `<span class="res-badge urgence-${data.urgence}">${urgenceLabel(data.urgence)}</span>`;

  // Résumé
  document.getElementById('resResume').textContent = data.resume || '—';

  // Points clés
  const points = document.getElementById('resPoints');
  points.innerHTML = '';
  (data.points_cles || []).forEach(p => {
    const li = document.createElement('li');
    li.textContent = p;
    points.appendChild(li);
  });

  // Action
  document.getElementById('resAction').textContent = data.action_requise || '—';

  // Extras
  const extras = document.getElementById('resExtras');
  extras.innerHTML = '';
  if (data.date_limite) {
    extras.innerHTML += `<div class="res-deadline" style="background:#fee2e2;color:var(--red);border:1px solid #fecaca;margin-bottom:8px">⏰ Deadline : ${data.date_limite}</div>`;
  }
  if (data.montant) {
    extras.innerHTML += `<div class="res-montant" style="margin-bottom:8px">💶 ${data.montant}</div>`;
  }
  if (data.lien_officiel) {
    extras.innerHTML += `<a href="${data.lien_officiel}" target="_blank" rel="noopener" class="res-link">🔗 ${data.lien_officiel.replace('https://','').split('/')[0]}</a>`;
  }
  document.getElementById('resExtrasSection').style.display = (data.date_limite || data.montant || data.lien_officiel) ? '' : 'none';

  // Modèle de réponse
  const replySection = document.getElementById('resReplySection');
  if (data.modele_reponse) {
    document.getElementById('resReply').textContent = data.modele_reponse;
    replySection.style.display = '';
  } else {
    replySection.style.display = 'none';
  }

  resultEmpty.style.display = 'none';
  resultBody.style.display = 'block';
  resultError.style.display = 'none';
  resultBody.scrollIntoView({behavior:'smooth', block:'nearest'});
}

/* ─── Main analyze call ─── */
/* ─── Lancement de l'analyse (DÉMO — aucun appel réseau) ─── */
analyzeBtn.addEventListener('click', () => {
  // Quel jeu de données afficher ?
  let key = currentSample;
  if (!key) {
    // un fichier a été importé sans choisir d'exemple → on montre l'exemple CAF par défaut
    if (!currentFile) return;
    key = 'caf';
  }
  track('demo_analyze:' + key);
  startProgress();
  resultEmpty.style.display = 'none';
  resultBody.style.display = 'none';
  resultError.style.display = 'none';

  // Simule le temps d'analyse pour un rendu réaliste, puis affiche le résultat pré-enregistré.
  setTimeout(() => {
    stopProgress();
    const data = DEMO_ANALYSES[key] || DEMO_ANALYSES.caf;
    renderResults(data);
  }, 2600);
});

/* ─── Beta form ─── */
/* ─── Formulaire bêta (Formspree gratuit, ou fallback démo) ─── */
document.getElementById('betaForm').addEventListener('submit', async function(e) {
  e.preventDefault();
  const email = document.getElementById('inputEmail').value.trim();
  const prenom = document.getElementById('inputPrenom').value.trim();
  const situation = document.getElementById('inputSituation').value;
  const btn = document.getElementById('formSubmit');

  if (!email || !email.includes('@')) {
    document.getElementById('inputEmail').focus();
    return;
  }

  btn.textContent = 'Inscription en cours...';
  btn.disabled = true;

  const showSuccess = () => {
    track('signup_success');
    document.getElementById('betaForm').style.display = 'none';
    document.getElementById('formSuccess').style.display = 'block';
  };

  // Mode démo : pas d'endpoint configuré → on confirme côté utilisateur.
  // (Réglez FORMSPREE_ENDPOINT pour recevoir réellement les inscriptions.)
  if (!FORMSPREE_ENDPOINT) {
    console.warn('FORMSPREE_ENDPOINT non configuré : inscription non transmise. Voir le commentaire en haut du fichier.');
    setTimeout(showSuccess, 600);
    return;
  }

  try {
    const res = await fetch(FORMSPREE_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ email, prenom, situation })
    });
    if (res.ok) {
      showSuccess();
    } else {
      throw new Error('Erreur ' + res.status);
    }
  } catch (err) {
    btn.textContent = 'Réessayer';
    btn.disabled = false;
    alert("Erreur lors de l'inscription. Veuillez réessayer.");
  }
});

/* ─── Smooth scroll ─── */
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const t = document.querySelector(a.getAttribute('href'));
    if (t) { e.preventDefault(); t.scrollIntoView({behavior:'smooth'}); }
  });
});