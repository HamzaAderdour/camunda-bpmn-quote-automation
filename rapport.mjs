const labels = {
  Debut: 'Demande reçue', Saisir: 'Saisir la demande', Produit: 'Consulter le produit',
  Erreur404: 'Erreur 404', Informer404: 'Informer : produit introuvable', Fin404: 'Produit introuvable',
  Solvabilite: 'Vérifier la solvabilité', Solvable: 'Client solvable ?', FinNonSolvable: 'Client non solvable',
  Historique: 'Journaliser le montant', Niveau: 'Choisir le niveau de validation', Directeur: 'Validation du directeur',
  Minute: 'Minuterie du rappel', Rappel: 'Envoyer un rappel', FinRappel: 'Rappel envoyé', Approuve: 'Devis approuvé ?',
  InformerRefus: 'Informer du refus', FinRefus: 'Devis refusé', IA: 'Rédiger avec l’IA (ChatGPT)',
  Relire: 'Relire le devis', EnvoiValide: 'Envoi validé ?', Envoyer: 'Envoyer le devis',
  Attendre: 'Attendre le client', Bon: 'Bon de commande signé', Contre: 'Contre-proposition',
  CinqMinutes: 'Délai expiré', Recalcul: 'Recalculer le montant', FinExpire: 'Devis expiré',
  Parallele: 'Ouvrir le travail en parallèle', Palette: 'Préparer la palette', Remise: 'Calculer la remise',
  Fusion: 'Palette et remise terminées', Livrer: 'Livrer la commande', FinLivree: 'Commande livrée'
};
const outcomes = ['Fin404', 'FinNonSolvable', 'FinRefus', 'FinExpire', 'FinLivree'];
const routeNodes = new Set(['Saisir','Erreur404','Solvabilite','Historique','Directeur','IA','Relire','Envoyer',
  'Bon','Contre','CinqMinutes','Recalcul','Fusion','Livrer', ...outcomes]);
const replies = new Set(['Bon','Contre','CinqMinutes']);
const states = { ACTIVE:'En cours', COMPLETED:'Terminé', TERMINATED:'Interrompu', SUSPENDED:'Suspendu' };
const label = id => labels[id] || id;
const order = (a,b) => Date.parse(a.start) - Date.parse(b.start) ||
  String(a.key).localeCompare(String(b.key), 'fr', { numeric:true });
const sec = (start, end) => start && end ? (Date.parse(end) - Date.parse(start))/1000 : null;
const mean = numbers => numbers.length ? numbers.reduce((total, n) => total + n, 0) / numbers.length : null;
const decimal = new Intl.NumberFormat('fr-FR', { maximumFractionDigits:2 });
const duration = value => value == null ? '—' : decimal.format(value) + ' s';
const timestamp = value => value ? new Date(value).toISOString().slice(0,23).replace('T',' ') : '—';
const esc = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');

export function inspect(record) {
  const events = [...record.events].sort(order);
  const completed = events.filter(event => event.state === 'COMPLETED');
  const route = completed.filter(event => routeNodes.has(event.id)).map(event => event.id);
  const ends = completed.filter(event => outcomes.includes(event.id));
  const director = completed.filter(event => event.id === 'Directeur').map(event => sec(event.start, event.end)).filter(Number.isFinite);
  const wait = [];
  const issues = [];
  const history = Array.isArray(record.historiqueValidation) ? record.historiqueValidation : [];
  const rounds = completed.filter(event => event.id === 'Historique');

  for (const [index, round] of rounds.entries()) {
    const nextRound = rounds[index + 1];
    const roundEvents = events.filter(event => order(event,round) > 0 && (!nextRound || order(event,nextRound) < 0));
    const ids = new Set(roundEvents.map(event => event.id));
    const amount = history[index]?.montant;
    if (Number.isFinite(amount)) {
      if (amount <= 1000 && (ids.has('Directeur') || ids.has('InformerRefus'))) issues.push('Tour ' + (index+1) + ' : le devis devait suivre le chemin automatique.');
      if (amount > 1000 && amount <= 10000 && (ids.has('IA') || ids.has('InformerRefus')) && !ids.has('Directeur')) {
        issues.push('Tour ' + (index+1) + ' : la validation du directeur manque.');
      }
      if (amount > 10000 && (ids.has('Directeur') || ids.has('IA'))) issues.push('Tour ' + (index+1) + ' : le montant devait entraîner un refus direct.');
    }
    const sent = roundEvents.find(event => event.id === 'Envoyer' && event.state === 'COMPLETED');
    const answers = roundEvents.filter(event => replies.has(event.id) && event.state === 'COMPLETED');
    if (answers.length > 1) issues.push('Tour ' + (index+1) + ' : plusieurs réponses concurrentes ont été retenues.');
    if (sent && answers.length === 1) {
      const elapsed = sec(sent.end, answers[0].end);
      if (Number.isFinite(elapsed)) wait.push(elapsed);
    }
    if (answers.some(event => event.id === 'Contre') && (nextRound || record.state === 'COMPLETED')) {
      if (!ids.has('Recalcul') || !nextRound) issues.push('Tour ' + (index+1) + ' : la contre-proposition doit déclencher un recalcul et une nouvelle validation.');
    }
    const reply = answers[0];
    const waiting = roundEvents.find(event => event.id === 'Attendre');
    const expiry = reply?.id === 'CinqMinutes' ? sec(waiting?.start || sent?.end, reply.end) : null;
    if (expiry != null && expiry < 299.9) issues.push('Expiration avant cinq minutes.');
  }
  const approvalTasks = events.filter(event => event.id === 'Directeur');
  for (const reminder of completed.filter(event => event.id === 'Minute')) {
    const approval = approvalTasks.find(event => Date.parse(event.start) <= Date.parse(reminder.end) &&
      (!event.end || Date.parse(reminder.end) <= Date.parse(event.end)));
    if (!approval || sec(approval.start, reminder.end) < 59.9) issues.push('Rappel déclenché hors de la tâche du directeur ou avant une minute.');
  }
  const delivery = events.find(event => event.id === 'Livrer');
  if (delivery) {
    for (const branch of ['Palette','Remise']) {
      if (!completed.some(event => event.id === branch && event.end && Date.parse(event.end) <= Date.parse(delivery.start))) {
        issues.push('Livraison démarrée avant la fin de « ' + label(branch) + ' ».');
      }
    }
  }
  if (record.state === 'COMPLETED' && ends.length !== 1) issues.push('Une instance terminée doit atteindre une seule fin métier.');
  if (record.hasIncident) issues.push('Camunda signale un incident.');
  const incomplete = history.length < rounds.length || rounds.some((_, index) => !Number.isFinite(history[index]?.montant));
  const status = issues.length ? 'Écart' : record.state === 'COMPLETED'
    ? (incomplete ? 'Données incomplètes' : 'Conforme') : (states[record.state] || record.state);
  return { ...record, events, route, end: ends[0]?.id, status, issues, history, director, wait,
    negotiations: completed.filter(event => event.id === 'Contre').length,
    reminders: completed.filter(event => event.id === 'Rappel').length };
}

export function eventCsv(records) {
  const field = value => {
    const s = String(value ?? '');
    const safe = /^[=+\-@\t\r\n]/.test(s) ? "'" + s : s;
    return '"' + safe.replaceAll('"','""') + '"';
  };
  const rows = [['instance_camunda','devis','instance_activite','id_activite','activite','etat','debut','fin','duree_secondes']];
  for (const record of records) for (const event of [...record.events].sort(order)) {
    rows.push([record.key,record.devisId,event.key,event.id,label(event.id),event.state,event.start,event.end,sec(event.start,event.end)]);
  }
  return '\uFEFF' + rows.map(row => row.map(field).join(',')).join('\r\n') + '\r\n';
}

function table(headers, rows) {
  return '<div class="scroll"><table><thead><tr>' + headers.map(value => '<th>' + esc(value) + '</th>').join('') +
    '</tr></thead><tbody>' + rows.map(row => '<tr>' + row.map(value => '<td>' + esc(value) + '</td>').join('') + '</tr>').join('') +
    '</tbody></table></div>';
}
function inbox(record) {
  const lastQuote = record.devisEnvoye?.texte;
  return (lastQuote ? '<h4>Dernier devis dans la boîte de démo du client</h4><blockquote>' + esc(lastQuote) + '</blockquote>' : '') +
    (record.notificationClient ? '<p><strong>Notification client</strong> · ' + esc(record.notificationClient) + '</p>' : '') +
    (record.dernierRappel ? '<p><strong>Dernier rappel au directeur</strong> · ' + esc(record.dernierRappel.date) + '</p>' : '');
}
function detail(record) {
  const summary = (record.devisId || 'Saisie en attente') + ' · ' + record.status + ' · ' + (record.end ? label(record.end) : states[record.state] || record.state);
  return '<details><summary>' + esc(summary) + '</summary><div class="detail"><p>Instance ' + esc(record.key) +
    ' · ' + record.negotiations + ' contre-proposition(s) · ' + record.reminders + ' rappel(s)</p>' +
    '<p>Validation du directeur · ' + esc(record.director.map(duration).join(' / ') || '—') +
    ' &nbsp; | &nbsp; Attente client · ' + esc(record.wait.map(duration).join(' / ') || '—') + '</p>' +
    (record.issues.length ? '<ul>' + record.issues.map(issue => '<li>' + esc(issue) + '</li>').join('') + '</ul>' : '') +
    (record.history.length ? '<h4>Montant à chaque validation</h4>' + table(['Tour','Quantité','Montant'], record.history.map((round,i) => [i+1,round.quantite,decimal.format(round.montant) + ' $'])) : '') +
    inbox(record) + '<h4>Journal d’événements · UTC</h4>' +
    table(['Activité','État','Début','Fin','Durée'], record.events.map(event =>
      [label(event.id),states[event.state] || event.state,timestamp(event.start),timestamp(event.end),duration(sec(event.start,event.end))])) + '</div></details>';
}

export function renderReport(records) {
  const cases = records.map(inspect);
  const variants = new Map();
  for (const record of cases.filter(item => item.state === 'COMPLETED' && item.route.length)) {
    const variant = record.route.map(label).join(' → ');
    variants.set(variant, (variants.get(variant) || 0) + 1);
  }
  const cards = [
    ['Instances observées',cases.length],
    ['Variantes terminées',variants.size],
    ['Validations directeur · moyenne',duration(mean(cases.flatMap(record => record.director)))],
    ['Attente client · moyenne',duration(mean(cases.flatMap(record => record.wait)))]
  ];
  return `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Process mining · Vente en gros</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f1f6f7;color:#142c37;font:15px/1.55 system-ui,sans-serif}
header{background:#142c37;color:white;padding:38px max(6vw,22px) 34px}header p{color:#aee4db;margin:0 0 8px}h1{margin:0;font-size:clamp(28px,5vw,42px);line-height:1.18}
main{width:min(1200px,92%);margin:26px auto 60px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}
.card,section,details{background:white;border:1px solid #d9e7e9;border-radius:12px}.card{padding:14px 17px}.card strong{display:block;color:#087569;font-size:28px}
section{padding:20px;margin-top:17px}h2{margin:0 0 6px}h4{margin:17px 0 6px}.hint{color:#46616c;margin:0 0 12px}.scroll{overflow:auto}
table{border-collapse:collapse;width:100%;text-align:left}td,th{padding:8px 10px;border-bottom:1px solid #e0ebec;vertical-align:top}th{background:#eaf5f4}td:first-child{font-weight:550}
details{margin:8px 0;background:#f8fbfb}summary{cursor:pointer;padding:12px;font-weight:650}.detail{padding:0 12px 12px}blockquote{border-left:3px solid #087569;margin:0;padding:8px 13px;white-space:pre-wrap}
footer{padding:18px 2px;color:#46616c}a{color:#087569}
</style>
<header><p>CAMUNDA 8 · JOURNAL D’EXÉCUTION</p><h1>Vente en gros · Demande de devis</h1></header>
<main><div class="grid">${cards.map(([name,value]) => '<div class="card">' + esc(name) + '<strong>' + esc(value) + '</strong></div>').join('')}</div>
<section><h2>Parcours observés</h2><p class="hint">Activités principales des instances terminées. Palette et remise sont regroupées à la jonction. Les rappels figurent dans le détail des instances.</p>
${variants.size ? table(['Parcours observé','Instances'], [...variants].sort((a,b) => b[1]-a[1])) : '<p>Aucun parcours terminé disponible.</p>'}</section>
<section><h2>Conformité et délais par devis</h2><p class="hint">Contrôles ciblés sur les seuils, les contre-propositions, les minuteries et la livraison. Actualiser le rapport après les exécutions.</p>
${cases.map(detail).join('') || '<p>Aucune instance Camunda exportée.</p>'}</section>
<footer><a href="./evenements.csv">Ouvrir le journal CSV</a> · Export du ${esc(timestamp(new Date().toISOString()))} UTC</footer></main></html>`;
}
