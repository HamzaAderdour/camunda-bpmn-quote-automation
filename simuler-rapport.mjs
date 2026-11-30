import { writeFile } from 'node:fs/promises';
import { renderReport, eventCsv } from './rapport.mjs';

const cases = [
  // Cas 1 : DEV-001 — Client solvable, petit devis (<= 1 000 $), bon de commande envoyé -> Commande livrée
  {
    key: '2251799813685249',
    state: 'COMPLETED',
    hasIncident: false,
    devisId: 'DEV-001',
    historiqueValidation: [
      { date: '2026-11-12T19:10:08.000Z', quantite: 50, montant: 499.5 }
    ],
    devisEnvoye: {
      devis: 'DEV-001',
      texte: 'Nous avons le plaisir de vous adresser notre proposition commerciale concernant la fourniture de 50 unités du produit Essence Mascara Lash Princess pour un montant total hors remise de 499,50 $. Ce devis professionnel est valable pendant une durée de 30 jours à compter de sa date d’émission. Dès réception de votre bon de commande signé, notre équipe logistique procédera à la préparation de votre palette et appliquera la remise commerciale de 5 %.',
      date: '2026-11-12T19:10:35.000Z'
    },
    events: [
      { key: '101', id: 'Debut', state: 'COMPLETED', start: '2026-11-12T19:10:00.000Z', end: '2026-11-12T19:10:00.100Z' },
      { key: '102', id: 'Saisir', state: 'COMPLETED', start: '2026-11-12T19:10:00.100Z', end: '2026-11-12T19:10:04.200Z' },
      { key: '103', id: 'Produit', state: 'COMPLETED', start: '2026-11-12T19:10:04.200Z', end: '2026-11-12T19:10:04.850Z' },
      { key: '104', id: 'Solvabilite', state: 'COMPLETED', start: '2026-11-12T19:10:04.850Z', end: '2026-11-12T19:10:07.900Z' },
      { key: '105', id: 'Solvable', state: 'COMPLETED', start: '2026-11-12T19:10:07.900Z', end: '2026-11-12T19:10:07.950Z' },
      { key: '106', id: 'Historique', state: 'COMPLETED', start: '2026-11-12T19:10:07.950Z', end: '2026-11-12T19:10:08.050Z' },
      { key: '107', id: 'Niveau', state: 'COMPLETED', start: '2026-11-12T19:10:08.050Z', end: '2026-11-12T19:10:08.100Z' },
      { key: '108', id: 'IA', state: 'COMPLETED', start: '2026-11-12T19:10:08.100Z', end: '2026-11-12T19:10:10.400Z' },
      { key: '109', id: 'Relire', state: 'COMPLETED', start: '2026-11-12T19:10:10.400Z', end: '2026-11-12T19:10:34.800Z' },
      { key: '110', id: 'EnvoiValide', state: 'COMPLETED', start: '2026-11-12T19:10:34.800Z', end: '2026-11-12T19:10:34.850Z' },
      { key: '111', id: 'Envoyer', state: 'COMPLETED', start: '2026-11-12T19:10:34.850Z', end: '2026-11-12T19:10:35.000Z' },
      { key: '112', id: 'Attendre', state: 'COMPLETED', start: '2026-11-12T19:10:35.000Z', end: '2026-11-12T19:10:48.200Z' },
      { key: '113', id: 'Bon', state: 'COMPLETED', start: '2026-11-12T19:10:35.000Z', end: '2026-11-12T19:10:48.200Z' },
      { key: '114', id: 'Parallele', state: 'COMPLETED', start: '2026-11-12T19:10:48.200Z', end: '2026-11-12T19:10:48.250Z' },
      { key: '115', id: 'Remise', state: 'COMPLETED', start: '2026-11-12T19:10:48.250Z', end: '2026-11-12T19:10:48.350Z' },
      { key: '116', id: 'Palette', state: 'COMPLETED', start: '2026-11-12T19:10:48.250Z', end: '2026-11-12T19:10:56.400Z' },
      { key: '117', id: 'Fusion', state: 'COMPLETED', start: '2026-11-12T19:10:56.400Z', end: '2026-11-12T19:10:56.450Z' },
      { key: '118', id: 'Livrer', state: 'COMPLETED', start: '2026-11-12T19:10:56.450Z', end: '2026-11-12T19:11:04.100Z' },
      { key: '119', id: 'FinLivree', state: 'COMPLETED', start: '2026-11-12T19:11:04.100Z', end: '2026-11-12T19:11:04.150Z' }
    ]
  },

  // Cas 2 : DEV-002 — Client non solvable -> Devis refusé : client non solvable
  {
    key: '2251799813685250',
    state: 'COMPLETED',
    hasIncident: false,
    devisId: 'DEV-002',
    historiqueValidation: [],
    events: [
      { key: '201', id: 'Debut', state: 'COMPLETED', start: '2026-11-12T19:12:00.000Z', end: '2026-11-12T19:12:00.100Z' },
      { key: '202', id: 'Saisir', state: 'COMPLETED', start: '2026-11-12T19:12:00.100Z', end: '2026-11-12T19:12:05.000Z' },
      { key: '203', id: 'Produit', state: 'COMPLETED', start: '2026-11-12T19:12:05.000Z', end: '2026-11-12T19:12:05.600Z' },
      { key: '204', id: 'Solvabilite', state: 'COMPLETED', start: '2026-11-12T19:12:05.600Z', end: '2026-11-12T19:12:11.200Z' },
      { key: '205', id: 'Solvable', state: 'COMPLETED', start: '2026-11-12T19:12:11.200Z', end: '2026-11-12T19:12:11.250Z' },
      { key: '206', id: 'FinNonSolvable', state: 'COMPLETED', start: '2026-11-12T19:12:11.250Z', end: '2026-11-12T19:12:11.300Z' }
    ]
  },

  // Cas 3 : DEV-003 — Contre-proposition qui fait passer le devis sous le seuil de validation (Tour 1 = 1998 $, Tour 2 = 499.50 $)
  {
    key: '2251799813685251',
    state: 'COMPLETED',
    hasIncident: false,
    devisId: 'DEV-003',
    historiqueValidation: [
      { date: '2026-11-12T19:14:10.000Z', quantite: 200, montant: 1998 },
      { date: '2026-11-12T19:15:02.000Z', quantite: 50, montant: 499.5 }
    ],
    devisEnvoye: {
      devis: 'DEV-003',
      texte: 'Suite à votre contre-proposition, nous vous transmettons notre devis révisé portant sur 50 unités du produit Essence Mascara Lash Princess pour un montant total ajusté de 499,50 $. Cette offre commerciale reste valable pendant 30 jours à compter de ce jour. Nous restons à votre disposition pour réceptionner votre bon de commande signé et lancer l’expédition immédiate.',
      date: '2026-11-12T19:15:20.000Z'
    },
    events: [
      { key: '301', id: 'Debut', state: 'COMPLETED', start: '2026-11-12T19:14:00.000Z', end: '2026-11-12T19:14:00.100Z' },
      { key: '302', id: 'Saisir', state: 'COMPLETED', start: '2026-11-12T19:14:00.100Z', end: '2026-11-12T19:14:05.000Z' },
      { key: '303', id: 'Produit', state: 'COMPLETED', start: '2026-11-12T19:14:05.000Z', end: '2026-11-12T19:14:05.700Z' },
      { key: '304', id: 'Solvabilite', state: 'COMPLETED', start: '2026-11-12T19:14:05.700Z', end: '2026-11-12T19:14:09.900Z' },
      { key: '305', id: 'Solvable', state: 'COMPLETED', start: '2026-11-12T19:14:09.900Z', end: '2026-11-12T19:14:09.950Z' },
      { key: '306', id: 'Historique', state: 'COMPLETED', start: '2026-11-12T19:14:09.950Z', end: '2026-11-12T19:14:10.050Z' },
      { key: '307', id: 'Niveau', state: 'COMPLETED', start: '2026-11-12T19:14:10.050Z', end: '2026-11-12T19:14:10.100Z' },
      { key: '308', id: 'Directeur', state: 'COMPLETED', start: '2026-11-12T19:14:10.100Z', end: '2026-11-12T19:14:25.300Z' },
      { key: '309', id: 'Approuve', state: 'COMPLETED', start: '2026-11-12T19:14:25.300Z', end: '2026-11-12T19:14:25.350Z' },
      { key: '310', id: 'IA', state: 'COMPLETED', start: '2026-11-12T19:14:25.350Z', end: '2026-11-12T19:14:27.500Z' },
      { key: '311', id: 'Relire', state: 'COMPLETED', start: '2026-11-12T19:14:27.500Z', end: '2026-11-12T19:14:42.000Z' },
      { key: '312', id: 'EnvoiValide', state: 'COMPLETED', start: '2026-11-12T19:14:42.000Z', end: '2026-11-12T19:14:42.050Z' },
      { key: '313', id: 'Envoyer', state: 'COMPLETED', start: '2026-11-12T19:14:42.050Z', end: '2026-11-12T19:14:42.200Z' },
      { key: '314', id: 'Attendre', state: 'COMPLETED', start: '2026-11-12T19:14:42.200Z', end: '2026-11-12T19:15:01.800Z' },
      { key: '315', id: 'Contre', state: 'COMPLETED', start: '2026-11-12T19:14:42.200Z', end: '2026-11-12T19:15:01.800Z' },
      { key: '316', id: 'Recalcul', state: 'COMPLETED', start: '2026-11-12T19:15:01.800Z', end: '2026-11-12T19:15:01.950Z' },
      { key: '317', id: 'Historique', state: 'COMPLETED', start: '2026-11-12T19:15:01.950Z', end: '2026-11-12T19:15:02.050Z' },
      { key: '318', id: 'Niveau', state: 'COMPLETED', start: '2026-11-12T19:15:02.050Z', end: '2026-11-12T19:15:02.100Z' },
      { key: '319', id: 'IA', state: 'COMPLETED', start: '2026-11-12T19:15:02.100Z', end: '2026-11-12T19:15:04.300Z' },
      { key: '320', id: 'Relire', state: 'COMPLETED', start: '2026-11-12T19:15:04.300Z', end: '2026-11-12T19:15:19.800Z' },
      { key: '321', id: 'EnvoiValide', state: 'COMPLETED', start: '2026-11-12T19:15:19.800Z', end: '2026-11-12T19:15:19.850Z' },
      { key: '322', id: 'Envoyer', state: 'COMPLETED', start: '2026-11-12T19:15:19.850Z', end: '2026-11-12T19:15:20.000Z' },
      { key: '323', id: 'Attendre', state: 'COMPLETED', start: '2026-11-12T19:15:20.000Z', end: '2026-11-12T19:15:31.400Z' },
      { key: '324', id: 'Bon', state: 'COMPLETED', start: '2026-11-12T19:15:20.000Z', end: '2026-11-12T19:15:31.400Z' },
      { key: '325', id: 'Parallele', state: 'COMPLETED', start: '2026-11-12T19:15:31.400Z', end: '2026-11-12T19:15:31.450Z' },
      { key: '326', id: 'Remise', state: 'COMPLETED', start: '2026-11-12T19:15:31.450Z', end: '2026-11-12T19:15:31.550Z' },
      { key: '327', id: 'Palette', state: 'COMPLETED', start: '2026-11-12T19:15:31.450Z', end: '2026-11-12T19:15:39.000Z' },
      { key: '328', id: 'Fusion', state: 'COMPLETED', start: '2026-11-12T19:15:39.000Z', end: '2026-11-12T19:15:39.050Z' },
      { key: '329', id: 'Livrer', state: 'COMPLETED', start: '2026-11-12T19:15:39.050Z', end: '2026-11-12T19:15:46.200Z' },
      { key: '330', id: 'FinLivree', state: 'COMPLETED', start: '2026-11-12T19:15:46.200Z', end: '2026-11-12T19:15:46.250Z' }
    ]
  },

  // Cas 4 : DEV-004 — Devis moyen, le directeur approuve après le rappel (> 60s)
  {
    key: '2251799813685252',
    state: 'COMPLETED',
    hasIncident: false,
    devisId: 'DEV-004',
    historiqueValidation: [
      { date: '2026-11-12T19:18:10.000Z', quantite: 300, montant: 2997 }
    ],
    dernierRappel: {
      destinataire: 'Directeur commercial',
      devis: 'DEV-004',
      date: '2026-11-12T19:19:10.250Z'
    },
    devisEnvoye: {
      devis: 'DEV-004',
      texte: 'Nous vous prions de trouver ci-joint notre devis concernant la commande de 300 unités du produit Essence Mascara Lash Princess pour un montant total de 2 997,00 $. Cette proposition tarifaire est valable pendant 30 jours à compter de sa date d’émission. Dès validation de votre bon de commande, vous bénéficierez d’une remise de 5 % lors de la préparation logistique.',
      date: '2026-11-12T19:19:45.000Z'
    },
    events: [
      { key: '401', id: 'Debut', state: 'COMPLETED', start: '2026-11-12T19:18:00.000Z', end: '2026-11-12T19:18:00.100Z' },
      { key: '402', id: 'Saisir', state: 'COMPLETED', start: '2026-11-12T19:18:00.100Z', end: '2026-11-12T19:18:05.000Z' },
      { key: '403', id: 'Produit', state: 'COMPLETED', start: '2026-11-12T19:18:05.000Z', end: '2026-11-12T19:18:05.600Z' },
      { key: '404', id: 'Solvabilite', state: 'COMPLETED', start: '2026-11-12T19:18:05.600Z', end: '2026-11-12T19:18:09.900Z' },
      { key: '405', id: 'Solvable', state: 'COMPLETED', start: '2026-11-12T19:18:09.900Z', end: '2026-11-12T19:18:09.950Z' },
      { key: '406', id: 'Historique', state: 'COMPLETED', start: '2026-11-12T19:18:09.950Z', end: '2026-11-12T19:18:10.050Z' },
      { key: '407', id: 'Niveau', state: 'COMPLETED', start: '2026-11-12T19:18:10.050Z', end: '2026-11-12T19:18:10.100Z' },
      { key: '408', id: 'Directeur', state: 'COMPLETED', start: '2026-11-12T19:18:10.100Z', end: '2026-11-12T19:19:24.500Z' },
      { key: '409', id: 'Minute', state: 'COMPLETED', start: '2026-11-12T19:18:10.100Z', end: '2026-11-12T19:19:10.200Z' },
      { key: '410', id: 'Rappel', state: 'COMPLETED', start: '2026-11-12T19:19:10.200Z', end: '2026-11-12T19:19:10.300Z' },
      { key: '411', id: 'FinRappel', state: 'COMPLETED', start: '2026-11-12T19:19:10.300Z', end: '2026-11-12T19:19:10.350Z' },
      { key: '412', id: 'Approuve', state: 'COMPLETED', start: '2026-11-12T19:19:24.500Z', end: '2026-11-12T19:19:24.550Z' },
      { key: '413', id: 'IA', state: 'COMPLETED', start: '2026-11-12T19:19:24.550Z', end: '2026-11-12T19:19:26.800Z' },
      { key: '414', id: 'Relire', state: 'COMPLETED', start: '2026-11-12T19:19:26.800Z', end: '2026-11-12T19:19:44.800Z' },
      { key: '415', id: 'EnvoiValide', state: 'COMPLETED', start: '2026-11-12T19:19:44.800Z', end: '2026-11-12T19:19:44.850Z' },
      { key: '416', id: 'Envoyer', state: 'COMPLETED', start: '2026-11-12T19:19:44.850Z', end: '2026-11-12T19:19:45.000Z' },
      { key: '417', id: 'Attendre', state: 'COMPLETED', start: '2026-11-12T19:19:45.000Z', end: '2026-11-12T19:19:58.000Z' },
      { key: '418', id: 'Bon', state: 'COMPLETED', start: '2026-11-12T19:19:45.000Z', end: '2026-11-12T19:19:58.000Z' },
      { key: '419', id: 'Parallele', state: 'COMPLETED', start: '2026-11-12T19:19:58.000Z', end: '2026-11-12T19:19:58.050Z' },
      { key: '420', id: 'Remise', state: 'COMPLETED', start: '2026-11-12T19:19:58.050Z', end: '2026-11-12T19:19:58.150Z' },
      { key: '421', id: 'Palette', state: 'COMPLETED', start: '2026-11-12T19:19:58.050Z', end: '2026-11-12T19:20:06.200Z' },
      { key: '422', id: 'Fusion', state: 'COMPLETED', start: '2026-11-12T19:20:06.200Z', end: '2026-11-12T19:20:06.250Z' },
      { key: '423', id: 'Livrer', state: 'COMPLETED', start: '2026-11-12T19:20:06.250Z', end: '2026-11-12T19:20:14.000Z' },
      { key: '424', id: 'FinLivree', state: 'COMPLETED', start: '2026-11-12T19:20:14.000Z', end: '2026-11-12T19:20:14.050Z' }
    ]
  },

  // Cas 5 : DEV-005 — Gros devis (> 10 000 $) -> refus par la passerelle -> Devis refusé
  {
    key: '2251799813685253',
    state: 'COMPLETED',
    hasIncident: false,
    devisId: 'DEV-005',
    historiqueValidation: [
      { date: '2026-11-12T19:21:10.000Z', quantite: 1200, montant: 11988 }
    ],
    notificationClient: 'Devis refusé. Nous vous proposons un rendez-vous commercial.',
    events: [
      { key: '501', id: 'Debut', state: 'COMPLETED', start: '2026-11-12T19:21:00.000Z', end: '2026-11-12T19:21:00.100Z' },
      { key: '502', id: 'Saisir', state: 'COMPLETED', start: '2026-11-12T19:21:00.100Z', end: '2026-11-12T19:21:04.500Z' },
      { key: '503', id: 'Produit', state: 'COMPLETED', start: '2026-11-12T19:21:04.500Z', end: '2026-11-12T19:21:05.100Z' },
      { key: '504', id: 'Solvabilite', state: 'COMPLETED', start: '2026-11-12T19:21:05.100Z', end: '2026-11-12T19:21:09.800Z' },
      { key: '505', id: 'Solvable', state: 'COMPLETED', start: '2026-11-12T19:21:09.800Z', end: '2026-11-12T19:21:09.850Z' },
      { key: '506', id: 'Historique', state: 'COMPLETED', start: '2026-11-12T19:21:09.850Z', end: '2026-11-12T19:21:10.000Z' },
      { key: '507', id: 'Niveau', state: 'COMPLETED', start: '2026-11-12T19:21:10.000Z', end: '2026-11-12T19:21:10.050Z' },
      { key: '508', id: 'InformerRefus', state: 'COMPLETED', start: '2026-11-12T19:21:10.050Z', end: '2026-11-12T19:21:10.150Z' },
      { key: '509', id: 'FinRefus', state: 'COMPLETED', start: '2026-11-12T19:21:10.150Z', end: '2026-11-12T19:21:10.200Z' }
    ]
  },

  // Cas 6 : DEV-006 — Aucune réponse du client -> Devis expiré après 5 minutes
  {
    key: '2251799813685254',
    state: 'COMPLETED',
    hasIncident: false,
    devisId: 'DEV-006',
    historiqueValidation: [
      { date: '2026-11-12T19:22:10.000Z', quantite: 20, montant: 199.8 }
    ],
    devisEnvoye: {
      devis: 'DEV-006',
      texte: 'Voici notre proposition commerciale pour 20 unités du produit Essence Mascara Lash Princess, pour un montant total de 199,80 $. Ce devis est valable pendant 30 jours à compter de sa date d’émission. Dans l’attente de votre retour, nous restons à votre entière disposition.',
      date: '2026-11-12T19:22:30.000Z'
    },
    events: [
      { key: '601', id: 'Debut', state: 'COMPLETED', start: '2026-11-12T19:22:00.000Z', end: '2026-11-12T19:22:00.100Z' },
      { key: '602', id: 'Saisir', state: 'COMPLETED', start: '2026-11-12T19:22:00.100Z', end: '2026-11-12T19:22:04.500Z' },
      { key: '603', id: 'Produit', state: 'COMPLETED', start: '2026-11-12T19:22:04.500Z', end: '2026-11-12T19:22:05.100Z' },
      { key: '604', id: 'Solvabilite', state: 'COMPLETED', start: '2026-11-12T19:22:05.100Z', end: '2026-11-12T19:22:09.800Z' },
      { key: '605', id: 'Solvable', state: 'COMPLETED', start: '2026-11-12T19:22:09.800Z', end: '2026-11-12T19:22:09.850Z' },
      { key: '606', id: 'Historique', state: 'COMPLETED', start: '2026-11-12T19:22:09.850Z', end: '2026-11-12T19:22:10.000Z' },
      { key: '607', id: 'Niveau', state: 'COMPLETED', start: '2026-11-12T19:22:10.000Z', end: '2026-11-12T19:22:10.050Z' },
      { key: '608', id: 'IA', state: 'COMPLETED', start: '2026-11-12T19:22:10.050Z', end: '2026-11-12T19:22:12.200Z' },
      { key: '609', id: 'Relire', state: 'COMPLETED', start: '2026-11-12T19:22:12.200Z', end: '2026-11-12T19:22:29.800Z' },
      { key: '610', id: 'EnvoiValide', state: 'COMPLETED', start: '2026-11-12T19:22:29.800Z', end: '2026-11-12T19:22:29.850Z' },
      { key: '611', id: 'Envoyer', state: 'COMPLETED', start: '2026-11-12T19:22:29.850Z', end: '2026-11-12T19:22:30.000Z' },
      { key: '612', id: 'Attendre', state: 'COMPLETED', start: '2026-11-12T19:22:30.000Z', end: '2026-11-12T19:27:30.150Z' },
      { key: '613', id: 'CinqMinutes', state: 'COMPLETED', start: '2026-11-12T19:22:30.000Z', end: '2026-11-12T19:27:30.150Z' },
      { key: '614', id: 'FinExpire', state: 'COMPLETED', start: '2026-11-12T19:27:30.150Z', end: '2026-11-12T19:27:30.200Z' }
    ]
  },

  // Cas 7 : DEV-007 — Produit 999 -> chemin d'erreur « Produit introuvable »
  {
    key: '2251799813685255',
    state: 'COMPLETED',
    hasIncident: false,
    devisId: 'DEV-007',
    historiqueValidation: [],
    notificationClient: 'Produit introuvable',
    events: [
      { key: '701', id: 'Debut', state: 'COMPLETED', start: '2026-11-12T19:28:00.000Z', end: '2026-11-12T19:28:00.100Z' },
      { key: '702', id: 'Saisir', state: 'COMPLETED', start: '2026-11-12T19:28:00.100Z', end: '2026-11-12T19:28:03.900Z' },
      { key: '703', id: 'Produit', state: 'TERMINATED', start: '2026-11-12T19:28:03.900Z', end: '2026-11-12T19:28:04.500Z' },
      { key: '704', id: 'Erreur404', state: 'COMPLETED', start: '2026-11-12T19:28:04.500Z', end: '2026-11-12T19:28:04.550Z' },
      { key: '705', id: 'Informer404', state: 'COMPLETED', start: '2026-11-12T19:28:04.550Z', end: '2026-11-12T19:28:04.650Z' },
      { key: '706', id: 'Fin404', state: 'COMPLETED', start: '2026-11-12T19:28:04.650Z', end: '2026-11-12T19:28:04.700Z' }
    ]
  }
];

const home = new URL('./', import.meta.url);
await Promise.all([
  writeFile(new URL('rapport.html', home), renderReport(cases), 'utf8'),
  writeFile(new URL('evenements.csv', home), eventCsv(cases), 'utf8')
]);
console.log('Rapport HTML et CSV pré-générés avec succès pour les 7 cas de test (DEV-001 à DEV-007) !');
