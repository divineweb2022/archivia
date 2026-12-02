export type Organization = {
  id: string;
  name: string;
  sector: string;
  location: string;
  initials: string;
  specialization: "health" | "municipal" | "education" | "finance" | "enterprise";
};

export type FolderRecord = {
  id: string;
  reference: string;
  title: string;
  category: string;
  department: string;
  owner: string;
  status: "Ouvert" | "Clôturé";
  confidentiality: string;
  updated: string;
};

export type DocumentRecord = {
  id: string;
  reference: string;
  title: string;
  category: string;
  folderId: string;
  department: string;
  date: string;
  version: string;
  confidentiality: string;
  status: "Archivé" | "En attente" | "Correction demandée";
  fileName: string;
  physicalLocationId?: string;
};

export type PhysicalLocationRecord = {
  id: string;
  code: string;
  place: string;
  contents: number;
  capacity: number;
  responsible: string;
};

export type LoanRecord = {
  id: string;
  folderId: string;
  requester: string;
  service: string;
  due: string;
  status: "En attente" | "En circulation" | "Retourné" | "En retard";
};

export type ActivityRecord = {
  actor: string;
  action: string;
  subject: string;
  time: string;
};

export type DirectorySubsidiary = {
  id: string;
  name: string;
  type: string;
  address: string;
  city: string;
  manager: string;
  email: string;
  phone: string;
};

export type ArchivedAttachment = {
  id: string;
  parentId: string;
  reference: string;
  title: string;
  fileName: string;
  mimeType: string;
  size: number;
  archivedAt: string;
  archivedBy: string;
};

export type TraceRecord = {
  id: string;
  actor: string;
  action: string;
  subject: string;
  time: string;
};

export type NominativeRecord = {
  id: string;
  reference: string;
  personName: string;
  service: string;
  recordType: string;
  createdAt: string;
  createdBy: string;
};

export type DemoState = {
  folders: FolderRecord[];
  documents: DocumentRecord[];
  loans: LoanRecord[];
  activities: ActivityRecord[];
  subsidiaries: DirectorySubsidiary[];
  subsidiaryAttachments: ArchivedAttachment[];
  directoryTrace: TraceRecord[];
  nominativeRecords: NominativeRecord[];
  nominativeAttachments: ArchivedAttachment[];
  nominativeTrace: TraceRecord[];
  physicalLocations: PhysicalLocationRecord[];
};

const centralAfricanLocation = "Bangui, République centrafricaine";

export const organizations: Organization[] = [
  { id: "ministere-finances", name: "Ministère des Finances et du Budget", sector: "Administration publique", location: centralAfricanLocation, initials: "MF", specialization: "finance" },
  { id: "ministere-sante", name: "Ministère de la Santé et de la Population", sector: "Administration sanitaire", location: centralAfricanLocation, initials: "MS", specialization: "health" },
  { id: "mairie-demo", name: "Mairie de Bangui", sector: "Administration communale", location: centralAfricanLocation, initials: "MB", specialization: "municipal" },
  { id: "ministere-education", name: "Ministère de l’Éducation nationale", sector: "Administration scolaire", location: centralAfricanLocation, initials: "ME", specialization: "education" },
  { id: "banque-atlantique", name: "Banque Centrafricaine Démo", sector: "Banque & finance", location: centralAfricanLocation, initials: "BC", specialization: "enterprise" },
  { id: "hopital-international", name: "Centre hospitalier universitaire de Bangui", sector: "Santé", location: centralAfricanLocation, initials: "CH", specialization: "health" },
];

export const departments = [
  "Cabinet du ministre",
  "Direction générale du Trésor",
  "Direction générale des Impôts",
  "Direction des Ressources humaines",
  "Direction des Affaires administratives",
  "Direction des Systèmes d'information",
  "Direction du Budget",
];

export const categories = [
  "Correspondance", "Marchés publics", "Ressources humaines", "Finances",
  "Conventions", "Missions", "Projets", "Juridique", "Comptabilité",
  "Patrimoine", "Rapports", "Notes de service",
];

const folderTitles = [
  "Dossier de marché public 2026", "Recrutement — campagne cadres", "Convention de coopération administrative",
  "Suivi budgétaire — exercice 2026", "Contrat fournisseur — équipements", "Mission officielle à Bangui",
  "Projet de modernisation des archives", "Correspondance administrative — T2",
  "Réforme de la chaîne de dépense", "Plan de formation des agents",
];

const documentTitles = [
  "Note de cadrage — exercice 2026.pdf", "Rapport d'exécution trimestriel.pdf",
  "Convention de partenariat signée.pdf", "Procès-verbal de réception.pdf",
  "Bordereau de transmission.pdf", "Décision administrative n° 024.pdf",
  "État récapitulatif des engagements.xlsx", "Compte rendu de mission.pdf",
  "Avis de consultation restreinte.pdf", "Fiche de suivi de projet.pdf",
  "Correspondance — demande d'arbitrage.pdf", "Ordre de service n° 018.pdf",
];

const people = ["A. Zangba", "M. Bemba", "S. Mboli", "E. Koyangbo", "R. Ngbale", "C. Sélé"];

function createSubsidiaries(orgId: string): DirectorySubsidiary[] {
  const entries = orgId === "ministere-sante" || orgId === "hopital-international"
    ? [
      ["Centre hospitalier universitaire de Bangui", "Établissement hospitalier", "Avenue des Martyrs", "Bangui"],
      ["Centre de santé de Bimbo", "Centre de santé", "Quartier Lakouanga", "Bimbo"],
      ["Direction régionale sanitaire de l’Ombella-M’Poko", "Direction régionale", "Route de Boali", "Bimbo"],
    ]
    : orgId === "mairie-demo"
      ? [
        ["Mairie du 1er arrondissement", "Antenne municipale", "Avenue de l’Indépendance", "Bangui"],
        ["Mairie du 3e arrondissement", "Antenne municipale", "Quartier Castors", "Bangui"],
        ["Mairie de Bimbo", "Commune", "Centre-ville", "Bimbo"],
      ]
      : orgId === "ministere-education"
        ? [
          ["Lycée Barthélemy Boganda", "Établissement scolaire", "Avenue des Martyrs", "Bangui"],
          ["Inspection académique de l’Ombella-M’Poko", "Inspection académique", "Centre-ville", "Bimbo"],
          ["École primaire de Boy-Rabe", "Établissement scolaire", "Quartier Boy-Rabe", "Bangui"],
        ]
        : [
          ["Direction régionale des Finances de l’Ombella-M’Poko", "Direction régionale", "Avenue de l’Indépendance", "Bangui"],
          ["Agence de Berbérati", "Agence territoriale", "Centre-ville", "Berbérati"],
          ["Agence de Bambari", "Agence territoriale", "Quartier administratif", "Bambari"],
        ];
  return entries.map(([name, type, address, city], index) => ({
    id: `${orgId}-subsidiary-${index + 1}`,
    name,
    type,
    address,
    city,
    manager: ["A. Zangba", "M. Bemba", "C. Sélé"][index],
    email: `contact${index + 1}@${orgId}.demo`,
    phone: `+236 70 00 0${index + 1} 00`,
  }));
}

export function createDemoState(orgId: string): DemoState {
  const departmentOffset = orgId === "banque-atlantique" ? 1 : orgId === "hopital-international" ? 3 : orgId === "ministere-sante" ? 2 : orgId === "mairie-demo" ? 4 : orgId === "ministere-education" ? 5 : 0;
  const folderLabels = orgId === "banque-atlantique"
    ? ["Dossier de crédit institutionnel", "Conformité — revue annuelle", "Contrat de financement", ...folderTitles.slice(2)]
    : orgId === "hopital-international"
      ? ["Projet d'équipement biomédical", "Convention de soins", "Planification des équipes de soins", "Rapport d’activité hospitalière", "Inspection des services hospitaliers", "Rapport technique biomédical", "Partenariat de santé", "Correspondance administrative hospitalière"]
      : orgId === "ministere-sante"
        ? ["Rapport sanitaire départemental", "Convention avec un centre de santé", "Inspection d'établissement sanitaire", "Rapport épidémiologique", "Politique nationale de santé", "Équipement biomédical", "Rapport d’activité sanitaire", "Correspondance avec les directions", "Dossier technique et financier"]
        : orgId === "mairie-demo"
          ? ["Registre des naissances — 2026", "Dossier de parcelle communale", "Délibération du conseil communal", "Courrier citoyen — demande d'attestation", "Marché public communal", "Budget communal — exercice 2026", "Autorisation d’urbanisme", "Arrêté municipal", "Registre des actes administratifs"]
          : orgId === "ministere-education"
            ? ["Archives d'examen national", "Dossier d'établissement scolaire", "Diplômes — session 2026", "Registre des examens", "Rapport de rentrée scolaire", "Correspondance académique", "Convention de partenariat éducatif", "Équipement des établissements"]
      : folderTitles;
  const folders = Array.from({ length: 30 }, (_, index): FolderRecord => ({
    id: `${orgId}-folder-${index + 1}`,
    reference: `ARCH-2026-${String(index + 1).padStart(2, "0")}-${String(index + 1).padStart(6, "0")}`,
    title: `${folderLabels[index % folderLabels.length]}${index >= folderLabels.length ? ` — série ${Math.floor(index / folderLabels.length) + 1}` : ""}`,
    category: categories[(index + departmentOffset) % categories.length],
    department: departments[(index + departmentOffset) % departments.length],
    owner: people[index % people.length],
    status: index % 9 === 0 ? "Clôturé" : "Ouvert",
    confidentiality: index % 7 === 0 ? "Confidentiel" : "Interne",
    updated: `${String(21 - (index % 18)).padStart(2, "0")} nov. 2026`,
  }));
  const documents = Array.from({ length: 60 }, (_, index): DocumentRecord => ({
    id: `${orgId}-document-${index + 1}`,
    reference: `DOC-2026-${String(index + 1).padStart(6, "0")}`,
    title: `${documentTitles[(index + departmentOffset) % documentTitles.length].replace(".pdf", "").replace(".xlsx", "")} — ${String(2026 - (index % 3))}`,
    category: categories[(index * 3 + departmentOffset) % categories.length],
    folderId: folders[index % folders.length].id,
    department: departments[(index + departmentOffset) % departments.length],
    date: `${String(1 + (index % 27)).padStart(2, "0")}/${String(((10 - index % 12 + 12) % 12) + 1).padStart(2, "0")}/${index % 12 === 11 ? "2025" : "2026"}`,
    version: `v${1 + (index % 3)}.0`,
    confidentiality: index % 8 === 0 ? "Confidentiel" : "Interne",
    status: index % 12 === 0 ? "En attente" : index % 17 === 0 ? "Correction demandée" : "Archivé",
    fileName: documentTitles[(index + departmentOffset) % documentTitles.length],
  }));
  const loans: LoanRecord[] = Array.from({ length: 6 }, (_, index) => ({
    id: `PRET-${String(index + 1).padStart(4, "0")}`,
    folderId: folders[(index * 3) % folders.length].id,
    requester: people[index],
    service: departments[(index + departmentOffset) % departments.length],
    due: index === 1 ? "18/11/2026" : `${String(24 + index).padStart(2, "0")}/11/2026`,
    status: index === 0 ? "En circulation" : index === 1 ? "En retard" : index === 2 ? "En attente" : "En circulation",
  }));
  const activities = [
    { actor: "A. Zangba", action: "a validé", subject: "Convention de coopération administrative", time: "Il y a 12 min" },
    { actor: "M. Bemba", action: "a ajouté", subject: "Note de cadrage — exercice 2026", time: "Il y a 38 min" },
    { actor: "S. Mboli", action: "a créé", subject: "Dossier de marché public 2026", time: "Il y a 1 h" },
    { actor: "E. Koyangbo", action: "a enregistré le retour de", subject: "Dossier de suivi budgétaire", time: "Il y a 2 h" },
    { actor: "R. Ngbale", action: "a déplacé", subject: "Boîte B-014 · Rayonnage R03", time: "Il y a 3 h" },
  ];
  return {
    folders,
    documents,
    loans,
    activities,
    subsidiaries: createSubsidiaries(orgId),
    subsidiaryAttachments: [],
    directoryTrace: [],
    nominativeRecords: [],
    nominativeAttachments: [],
    nominativeTrace: [],
    physicalLocations: archiveLocations.map((location) => ({ ...location })),
  };
}

export const demoUsers = [
  { name: "Sophie Zangba", initials: "SZ", role: "Administratrice d'organisation", key: "organization_admin" },
  { name: "André Bemba", initials: "AB", role: "Responsable des archives", key: "archive_manager" },
  { name: "Mariam Mboli", initials: "MM", role: "Archiviste", key: "archivist" },
  { name: "Éric Kiki", initials: "EK", role: "Agent de service", key: "agent" },
  { name: "Claudine Sélé", initials: "CS", role: "Validatrice", key: "validator" },
  { name: "Richard Ngbale", initials: "RN", role: "Auditeur", key: "auditor" },
  { name: "Nadia Dombé", initials: "ND", role: "Lectrice", key: "reader" },
  { name: "Administrateur plateforme", initials: "AP", role: "Superadministrateur", key: "superadmin" },
];

export const archiveLocations: PhysicalLocationRecord[] = [
  { id: "archive-box-b-014", code: "B-014", place: "Siège central · Salle A · R03 · E02", contents: 38, capacity: 60, responsible: "A. Bemba" },
  { id: "archive-box-b-021", code: "B-021", place: "Siège central · Salle A · R03 · E03", contents: 54, capacity: 60, responsible: "M. Bemba" },
  { id: "archive-box-b-033", code: "B-033", place: "Annexe administrative · Salle B · R01 · E01", contents: 21, capacity: 48, responsible: "A. Zangba" },
  { id: "archive-box-b-047", code: "B-047", place: "Siège central · Salle A · R05 · E01", contents: 42, capacity: 60, responsible: "S. Mboli" },
  { id: "archive-box-b-052", code: "B-052", place: "Annexe administrative · Salle C · R02 · E04", contents: 60, capacity: 60, responsible: "E. Koyangbo" },
  { id: "archive-box-b-066", code: "B-066", place: "Centre de conservation · Salle A · R02 · E02", contents: 16, capacity: 48, responsible: "R. Ngbale" },
  { id: "archive-box-b-073", code: "B-073", place: "Siège central · Salle B · R04 · E03", contents: 29, capacity: 48, responsible: "C. Sélé" },
  { id: "archive-box-b-081", code: "B-081", place: "Centre de conservation · Salle C · R01 · E02", contents: 33, capacity: 60, responsible: "A. Zangba" },
];

export const retentionPolicies = [
  { name: "Marchés et contrats publics", category: "Marchés publics", duration: "10 ans", date: "31 déc. 2026", owner: "Direction des Affaires administratives", status: "En vigueur" },
  { name: "Dossiers de ressources humaines", category: "Ressources humaines", duration: "30 ans", date: "31 déc. 2031", owner: "Direction des Ressources humaines", status: "En vigueur" },
  { name: "Correspondance administrative", category: "Correspondance", duration: "5 ans", date: "30 juin 2027", owner: "Cabinet du ministre", status: "À examiner" },
  { name: "Pièces budgétaires", category: "Finances", duration: "10 ans", date: "31 déc. 2028", owner: "Direction du Budget", status: "En vigueur" },
  { name: "Rapports de mission", category: "Missions", duration: "5 ans", date: "31 mars 2027", owner: "Direction générale du Trésor", status: "En vigueur" },
];
