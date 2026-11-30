import { readFile, writeFile } from 'node:fs/promises';
import { renderReport, eventCsv } from './rapport.mjs';

const home = new URL('./', import.meta.url);
const api = (process.env.CAMUNDA_URL || 'http://localhost:8080').replace(/\/$/, '');
const processDefinitionId = 'processus-devis';

async function request(path, body) {
  const headers = {};
  if (process.env.CAMUNDA_TOKEN) headers.Authorization = 'Bearer ' + process.env.CAMUNDA_TOKEN;
  const multipart = body instanceof FormData;
  if (body && !multipart) headers['Content-Type'] = 'application/json';
  const url = api + '/v2/' + path;
  const response = await fetch(url, {
    method: body ? 'POST' : 'GET',
    body: body && !multipart ? JSON.stringify(body) : body,
    headers,
    signal: AbortSignal.timeout(30000)
  }).catch(error => { throw new Error('Camunda inaccessible à ' + url + ' — ' + (error.cause?.message || error.message)); });
  const data = await response.text();
  if (!response.ok) throw new Error(response.status + ' sur ' + url + '\n' + data);
  return data ? JSON.parse(data) : {};
}

async function search(resource, filter, query = '') {
  const results = [];
  let after;
  do {
    const data = await request(resource + '/search' + query, { filter, page: after ? { limit: 100, after } : { limit: 100 } });
    results.push(...data.items);
    if (data.items.length < 100) return results;
    const cursor = data.page?.endCursor;
    if (!cursor || cursor === after) throw new Error('Pagination indisponible pour ' + resource + '.');
    after = cursor;
  } while (after);
}

async function deploy(files) {
  const body = new FormData();
  for (const name of files) body.append('resources', new Blob([await readFile(new URL(name, home))]), name);
  await request('deployments', body);
  console.log('Déployé — ' + files.join(', '));
}

async function report() {
  const instances = await search('process-instances', { processDefinitionId });
  const cases = [];
  for (const instance of instances) {
    const { processInstanceKey, state, hasIncident } = instance;
    const [elements, variables] = await Promise.all([
      search('element-instances', { processInstanceKey }),
      search('variables', { processInstanceKey }, '?truncateValues=false')
    ]);
    const values = {};
    for (const variable of variables.filter(item => String(item.scopeKey) === String(processInstanceKey))) {
      if (['devisId', 'historiqueValidation', 'dernierRappel', 'devisEnvoye', 'notificationClient'].includes(variable.name)) {
        if (!variable.isTruncated) values[variable.name] = JSON.parse(variable.value);
      }
    }
    cases.push({
      key: processInstanceKey, state, hasIncident, ...values,
      events: elements.filter(item => item.elementId !== processDefinitionId).map(item => ({
        key: item.elementInstanceKey, id: item.elementId, state: item.state,
        start: item.startDate, end: item.endDate
      }))
    });
  }
  await Promise.all([
    writeFile(new URL('rapport.html', home), renderReport(cases), 'utf8'),
    writeFile(new URL('evenements.csv', home), eventCsv(cases), 'utf8')
  ]);
  console.log(cases.length + ' instance(s) exportée(s). Ouvrir rapport.html dans le navigateur.');
}

function positiveInteger(value) {
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 1) throw new Error('Saisir un entier strictement positif.');
  return number;
}

async function testOpenAi() {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) throw new Error('Définir OPENAI_API_KEY avant de tester OpenAI.');
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + key
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      temperature: 0.4,
      messages: [
        { role: 'system', content: 'Tu es un assistant commercial B2B expert en vente en gros.' },
        { role: 'user', content: 'Rédige en français, en trois phrases professionnelles, un devis pour 50 unités du produit Essence Mascara Lash Princess pour un montant total de 499.5 $, valable 30 jours.' }
      ]
    }),
    signal: AbortSignal.timeout(20000)
  });
  if (!response.ok) {
    const errText = await response.text();
    throw new Error('Erreur OpenAI HTTP ' + response.status + ' : ' + errText);
  }
  const data = await response.json();
  console.log('Connexion OpenAI (gpt-4o-mini) réussie ! Exemple de devis généré :\n');
  console.log(data.choices?.[0]?.message?.content);
}

async function run([command, id, quantity]) {
  switch (command) {
    case 'etat':
      console.log(await request('topology'));
      return;
    case 'deployer':
      await deploy(['saisie-devis.form', 'solvabilite-client.form', 'validation-devis.form', 'relecture-devis.form', 'preparation-palette.form', 'livraison-commande.form']);
      await deploy(['solvabilite.bpmn']);
      await deploy(['demande-devis.bpmn']);
      return;
    case 'demarrer': {
      const variables = {};
      if (process.env.OLLAMA_URL) variables.ollamaUrl = process.env.OLLAMA_URL;
      const instance = await request('process-instances', { processDefinitionId, variables });
      console.log('Instance créée — ' + instance.processInstanceKey);
      return;
    }
    case 'bon':
    case 'contre': {
      if (!id?.trim()) throw new Error('Indiquer le numéro de devis, par exemple DEV-001.');
      const name = command === 'bon' ? 'bonCommande' : 'contreProposition';
      const variables = command === 'contre' ? { quantite: positiveInteger(quantity) } : {};
      await request('messages/publication', { name, correlationKey: id, timeToLive: 0, variables });
      console.log('Message publié. Vérifiez dans Operate que le processus a quitté l’attente.');
      return;
    }
    case 'produit': {
      const productId = positiveInteger(id);
      const response = await fetch('https://dummyjson.com/products/' + productId, { signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error('DummyJSON a répondu HTTP ' + response.status);
      const { title, price, stock } = await response.json();
      console.log({ produit: title, prix: price, stock, quantiteAutoMax: Math.floor(1000 / price),
        quantiteDirecteurMin: Math.floor(1000 / price) + 1, quantiteDirecteurMax: Math.floor(10000 / price),
        quantiteRefusMin: Math.floor(10000 / price) + 1 });
      return;
    }
    case 'test-ia':
      await testOpenAi();
      return;
    case 'rapport':
      await report();
      return;
    default:
      console.log('node projet.mjs etat | deployer | demarrer | bon DEVIS | contre DEVIS QUANTITÉ | produit ID | test-ia | rapport');
  }
}

run(process.argv.slice(2)).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
