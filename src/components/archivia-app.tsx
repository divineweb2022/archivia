"use client";

import Image from "next/image";
import {
  Archive, ArrowLeftRight, Bell, Boxes, BriefcaseBusiness, CloudUpload,
  Building2, CalendarClock, Check, CheckCheck, ChevronDown, ChevronLeft, ChevronRight,
  CircleHelp, ClipboardCheck, Clock3, Command, Database, Download, Eye, File,
  FileArchive, FileClock, FilePlus2, FileSearch, FileText, FolderClosed, FolderOpen, GripVertical,
  Gauge, HardDrive, History, LayoutDashboard, LockKeyhole, LogOut, Menu, MoreHorizontal,
  MapPinned, PackageOpen, Plus, RefreshCw, Search, Settings2, ShieldCheck, SlidersHorizontal, Trash2, Upload, Users,
  X, XCircle,
} from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis,
} from "recharts";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import {
  categories, createDemoState, demoUsers, departments, DemoState,
  ArchivedAttachment, DirectorySubsidiary, DocumentRecord, FolderRecord, NominativeRecord, PhysicalLocationRecord,
  organizations, retentionPolicies, TraceRecord,
} from "@/lib/demo-data";
import { readLocalAttachment, saveLocalAttachment } from "@/lib/local-attachments";
import { mergePdfFiles } from "@/lib/pdf";

type IconType = typeof LayoutDashboard;
type UserProfile = (typeof demoUsers)[number];
type ModalKind = "folder" | "document" | "loan" | "details" | "role" | null;
type ViewKey = "dashboard" | "folders" | "documents" | "scan" | "physical" | "loans" | "workflows" | "search" | "users" | "organizations" | "retention" | "audit" | "reports" | "settings" | "nominative";
type FileTheme = "mac" | "windows" | "linux";
type AppTheme = "light" | "dark" | "ocean";
type Language = "fr" | "en" | "ar";
type CustomMenu = { id: string; label: string; view: ViewKey };
type CustomModule = CustomMenu & { description: string };
type DashboardWidgetKey = "trend" | "category" | "tasks" | "department" | "recent" | "activity";
type ClientPreferences = {
  fileTheme: FileTheme;
  dashboardOrder: DashboardWidgetKey[];
  customMenus: CustomMenu[];
  customModules: CustomModule[];
  customServices: string[];
  customCategories: string[];
  theme: AppTheme;
  textScale: number;
  iconScale: number;
  language: Language;
};
const defaultDashboardOrder: DashboardWidgetKey[] = ["trend", "category", "tasks", "department", "recent", "activity"];
const dashboardWidgetKeys: DashboardWidgetKey[] = ["trend", "category", "tasks", "department", "recent", "activity"];
const allowedTextScales = [0.9, 1.05, 1.15, 1.25];
const allowedIconScales = [0.85, 1.1, 1.2, 1.3];
const formSchema = z.object({
  title: z.string().max(240),
  category: z.string().min(1),
  department: z.string().min(1),
  folderId: z.string(),
  physicalLocationId: z.string(),
  requester: z.string().max(180),
  reason: z.string().max(240),
  due: z.string(),
});
type FormValues = z.infer<typeof formSchema>;
const emptyFormValues: FormValues = {
  title: "",
  category: categories[0],
  department: departments[0],
  folderId: "",
  physicalLocationId: "",
  requester: "",
  reason: "",
  due: "2026-11-30",
};

const navigation: { label: string; key: ViewKey; icon: IconType; group: string }[] = [
  { label: "Tableau de bord", key: "dashboard", icon: LayoutDashboard, group: "Espace de travail" },
  { label: "Dossiers", key: "folders", icon: FolderOpen, group: "Gestion documentaire" },
  { label: "Documents", key: "documents", icon: FileText, group: "Gestion documentaire" },
  { label: "Numérisation", key: "scan", icon: FilePlus2, group: "Gestion documentaire" },
  { label: "Recherche", key: "search", icon: FileSearch, group: "Gestion documentaire" },
  { label: "Archives physiques", key: "physical", icon: Archive, group: "Archives physiques" },
  { label: "Prêts & retours", key: "loans", icon: ArrowLeftRight, group: "Archives physiques" },
  { label: "Validations", key: "workflows", icon: ClipboardCheck, group: "Pilotage" },
  { label: "Conservation", key: "retention", icon: CalendarClock, group: "Pilotage" },
  { label: "Rapports", key: "reports", icon: Gauge, group: "Pilotage" },
  { label: "Journal d'audit", key: "audit", icon: History, group: "Administration" },
  { label: "Utilisateurs", key: "users", icon: Users, group: "Administration" },
  { label: "Organisations", key: "organizations", icon: Building2, group: "Administration" },
  { label: "Paramètres", key: "settings", icon: Settings2, group: "Administration" },
  { label: "Espace nominatif", key: "nominative", icon: LockKeyhole, group: "Données sensibles" },
];

const chartColors = ["#183b5b", "#2563eb", "#16845b", "#d97706", "#7c8da3", "#5a7b98"];
const formatNumber = (value: number) => new Intl.NumberFormat("fr-FR").format(value);

const localizedViews: Record<Language, Record<ViewKey, string>> = {
  fr: {
    dashboard: "Tableau de bord", folders: "Dossiers", documents: "Documents", scan: "Numérisation",
    physical: "Archives physiques", loans: "Prêts & retours", workflows: "Validations", search: "Recherche",
    users: "Utilisateurs", organizations: "Organisations", retention: "Conservation", audit: "Journal d'audit",
    reports: "Rapports", settings: "Paramètres", nominative: "Espace nominatif",
  },
  en: {
    dashboard: "Dashboard", folders: "Folders", documents: "Documents", scan: "Scanning",
    physical: "Physical archives", loans: "Loans & returns", workflows: "Approvals", search: "Search",
    users: "Users", organizations: "Organizations", retention: "Retention", audit: "Audit log",
    reports: "Reports", settings: "Settings", nominative: "Confidential records",
  },
  ar: {
    dashboard: "لوحة التحكم", folders: "الملفات", documents: "الوثائق", scan: "المسح الرقمي",
    physical: "الأرشيف الورقي", loans: "الإعارة والإرجاع", workflows: "المصادقات", search: "البحث",
    users: "المستخدمون", organizations: "المؤسسات", retention: "مدة الحفظ", audit: "سجل التدقيق",
    reports: "التقارير", settings: "الإعدادات", nominative: "الملفات الشخصية السرية",
  },
};

function organizationNavigation(language: Language) {
  const translated = localizedViews[language];
  const groups = language === "en"
    ? { "Espace de travail": "Workspace", "Gestion documentaire": "Records management", "Archives physiques": "Physical archives", Pilotage: "Operations", Administration: "Administration", "Données sensibles": "Sensitive data" }
    : language === "ar"
      ? { "Espace de travail": "مساحة العمل", "Gestion documentaire": "إدارة الوثائق", "Archives physiques": "الأرشيف الورقي", Pilotage: "سير العمل", Administration: "الإدارة", "Données sensibles": "بيانات حساسة" }
      : {};
  return navigation.map((item) => ({
    ...item,
    label: translated[item.key],
    group: groups[item.group as keyof typeof groups] ?? item.group,
  }));
}

function localizedText(language: Language, french: string, english: string, arabic: string) {
  return language === "en" ? english : language === "ar" ? arabic : french;
}

function readClientPreferences(organizationId: string): ClientPreferences {
  const raw = window.localStorage.getItem(`archivia-demo-preferences-${organizationId}`);
  if (!raw) return { fileTheme: "mac", dashboardOrder: defaultDashboardOrder, customMenus: [], customModules: [], customServices: [], customCategories: [], theme: "light", textScale: 1.05, iconScale: 1.1, language: "fr" };
  const parsed = JSON.parse(raw) as Partial<ClientPreferences>;
  const fileTheme: FileTheme = parsed.fileTheme === "windows" || parsed.fileTheme === "linux" ? parsed.fileTheme : "mac";
  const theme: AppTheme = parsed.theme === "dark" || parsed.theme === "ocean" ? parsed.theme : "light";
  const language: Language = parsed.language === "en" || parsed.language === "ar" ? parsed.language : "fr";
  const textScale = allowedTextScales.includes(parsed.textScale ?? 1.05) ? parsed.textScale ?? 1.05 : 1.05;
  const iconScale = allowedIconScales.includes(parsed.iconScale ?? 1.1) ? parsed.iconScale ?? 1.1 : 1.1;
  const dashboardOrder = Array.isArray(parsed.dashboardOrder)
    ? [...new Set(parsed.dashboardOrder.filter((key): key is DashboardWidgetKey => dashboardWidgetKeys.includes(key as DashboardWidgetKey)))]
    : [];
  const customMenus = Array.isArray(parsed.customMenus)
    ? parsed.customMenus.filter((item): item is CustomMenu => (
      Boolean(item)
      && typeof item.id === "string"
      && typeof item.label === "string"
      && item.label.trim().length > 0
      && navigation.some((entry) => entry.key === item.view)
    ))
    : [];
  const customModules = Array.isArray(parsed.customModules)
    ? parsed.customModules.filter((item): item is CustomModule => (
      Boolean(item)
      && typeof item.id === "string"
      && typeof item.label === "string"
      && item.label.trim().length > 0
      && typeof item.description === "string"
      && navigation.some((entry) => entry.key === item.view)
    ))
    : [];
  const customServices = Array.isArray(parsed.customServices)
    ? [...new Set(parsed.customServices.filter((item): item is string => typeof item === "string" && item.trim().length > 0 && item.length <= 80).map((item) => item.trim()))]
      .filter((item) => !departments.some((department) => department.toLowerCase() === item.toLowerCase()))
    : [];
  const customCategories = Array.isArray(parsed.customCategories)
    ? [...new Set(parsed.customCategories.filter((item): item is string => typeof item === "string" && item.trim().length > 0 && item.length <= 80).map((item) => item.trim()))]
      .filter((item) => !categories.some((category) => category.toLowerCase() === item.toLowerCase()))
    : [];
  return {
    fileTheme,
    dashboardOrder: [...dashboardOrder, ...defaultDashboardOrder.filter((key) => !dashboardOrder.includes(key))],
    customMenus,
    customModules,
    customServices,
    customCategories,
    theme,
    textScale,
    iconScale,
    language,
  };
}

function initials(name: string) {
  return name.split(" ").slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function readStoredData(organizationId: string): DemoState {
  const raw = window.localStorage.getItem(`archivia-demo-${organizationId}`);
  if (!raw) return createDemoState(organizationId);
  const parsed = JSON.parse(raw) as DemoState;
  if (!Array.isArray(parsed.folders) || !Array.isArray(parsed.documents) || !Array.isArray(parsed.loans) || !Array.isArray(parsed.activities)) {
    throw new Error("Les données locales de démonstration sont illisibles. Réinitialisez la démonstration.");
  }
  const defaults = createDemoState(organizationId);
  const physicalLocations = Array.isArray(parsed.physicalLocations) ? parsed.physicalLocations : defaults.physicalLocations;
  if (physicalLocations.some((location) => (
    !location
    || typeof location.id !== "string"
    || typeof location.code !== "string"
    || typeof location.place !== "string"
    || typeof location.responsible !== "string"
    || !Number.isInteger(location.contents)
    || location.contents < 0
    || !Number.isInteger(location.capacity)
    || location.capacity < 1
    || location.contents > location.capacity
  ))) {
    throw new Error("Les emplacements physiques locaux sont illisibles. Réinitialisez la démonstration.");
  }
  return {
    ...defaults,
    ...parsed,
    subsidiaries: Array.isArray(parsed.subsidiaries) ? parsed.subsidiaries : defaults.subsidiaries,
    subsidiaryAttachments: Array.isArray(parsed.subsidiaryAttachments) ? parsed.subsidiaryAttachments : [],
    directoryTrace: Array.isArray(parsed.directoryTrace) ? parsed.directoryTrace : [],
    nominativeRecords: Array.isArray(parsed.nominativeRecords) ? parsed.nominativeRecords : [],
    nominativeAttachments: Array.isArray(parsed.nominativeAttachments) ? parsed.nominativeAttachments : [],
    nominativeTrace: Array.isArray(parsed.nominativeTrace) ? parsed.nominativeTrace : [],
    physicalLocations,
  };
}

function StatCard({ title, value, note, icon: Icon, tone, action }: {
  title: string; value: string; note: string; icon: IconType; tone: string; action?: () => void;
}) {
  const content = <>
      <div className="stat-top"><span>{title}</span><span className={`stat-icon ${tone}`}><Icon size={18} /></span></div>
      <div className="stat-value">{value}</div>
      <div className="stat-note">{note}</div>
  </>;
  return action
    ? <button className="stat-card stat-card-action" onClick={action} type="button">{content}</button>
    : <div className="stat-card">{content}</div>;
}

function SectionHeading({ title, description, children }: { title: string; description: string; children?: React.ReactNode }) {
  return <div className="section-heading"><div><h2>{title}</h2><p>{description}</p></div><div className="heading-actions">{children}</div></div>;
}

export default function ArchiviaApp() {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<UserProfile>(demoUsers[0]);
  const [view, setView] = useState<ViewKey>("dashboard");
  const [orgId, setOrgId] = useState(organizations[0].id);
  const [data, setData] = useState<DemoState>(() => createDemoState(organizations[0].id));
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState<ModalKind>(null);
  const [selectedDocument, setSelectedDocument] = useState<DocumentRecord | null>(null);
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [editingDocumentId, setEditingDocumentId] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [profileMenu, setProfileMenu] = useState(false);
  const [departmentFilter, setDepartmentFilter] = useState("Tous les services");
  const [statusFilter, setStatusFilter] = useState("Tous les statuts");
  const [fileTheme, setFileTheme] = useState<FileTheme>("mac");
  const [theme, setTheme] = useState<AppTheme>("light");
  const [textScale, setTextScale] = useState(1.05);
  const [iconScale, setIconScale] = useState(1.1);
  const [language, setLanguage] = useState<Language>("fr");
  const [dashboardOrder, setDashboardOrder] = useState<DashboardWidgetKey[]>(defaultDashboardOrder);
  const [customMenus, setCustomMenus] = useState<CustomMenu[]>([]);
  const [customModules, setCustomModules] = useState<CustomModule[]>([]);
  const [customServices, setCustomServices] = useState<string[]>([]);
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [formError, setFormError] = useState("");
  const [chosenFile, setChosenFile] = useState<File | null>(null);
  const [isMergedPdf, setIsMergedPdf] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const availableServices = useMemo(() => [...departments, ...customServices], [customServices]);
  const availableCategories = useMemo(() => [...categories, ...customCategories], [customCategories]);
  const [previewFiles, setPreviewFiles] = useState<Record<string, string>>({});
  const currentOrg = organizations.find((organization) => organization.id === orgId) ?? organizations[0];
  const validationSchema = useMemo(() => formSchema.superRefine((values, context) => {
    if ((modal === "folder" || modal === "document") && values.title.trim().length < 3) {
      context.addIssue({ code: "custom", path: ["title"], message: "Le titre doit contenir au moins 3 caractères." });
    }
    if (modal === "loan") {
      if (!values.folderId) context.addIssue({ code: "custom", path: ["folderId"], message: "Sélectionnez un dossier." });
      if (!values.requester.trim()) context.addIssue({ code: "custom", path: ["requester"], message: "Le demandeur est obligatoire." });
      if (!values.reason.trim()) context.addIssue({ code: "custom", path: ["reason"], message: "Le motif est obligatoire." });
      if (!values.due) context.addIssue({ code: "custom", path: ["due"], message: "La date de retour est obligatoire." });
    }
  }), [modal]);
  const form = useForm<FormValues>({ resolver: zodResolver(validationSchema), defaultValues: emptyFormValues });
  const formValues = useWatch({ control: form.control, defaultValue: emptyFormValues });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const storedOrg = window.localStorage.getItem("archivia-demo-organization");
        const savedOrg = organizations.some((organization) => organization.id === storedOrg) ? storedOrg as string : organizations[0].id;
        setOrgId(savedOrg);
        setData(readStoredData(savedOrg));
        const preferences = readClientPreferences(savedOrg);
        setFileTheme(preferences.fileTheme);
        setTheme(preferences.theme);
        setTextScale(preferences.textScale);
        setIconScale(preferences.iconScale);
        setLanguage(preferences.language);
        setDashboardOrder(preferences.dashboardOrder);
        setCustomMenus(preferences.customMenus);
        setCustomModules(preferences.customModules);
        setCustomServices(preferences.customServices);
        setCustomCategories(preferences.customCategories);
        setSignedIn(window.localStorage.getItem("archivia-demo-session") === "active");
        const savedProfileKey = window.localStorage.getItem("archivia-demo-profile");
        if (savedProfileKey) setSelectedProfile(demoUsers.find((profile) => profile.key === savedProfileKey) ?? demoUsers[0]);
      } catch (error) {
        setToast(error instanceof Error ? error.message : "Impossible de charger les données de démonstration.");
      } finally {
        setReady(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!ready) return;
    let timer: number | undefined;
    try {
      window.localStorage.setItem(`archivia-demo-${orgId}`, JSON.stringify(data));
      window.localStorage.setItem("archivia-demo-organization", orgId);
    } catch {
      timer = window.setTimeout(() => setToast("Le navigateur ne peut pas enregistrer les changements locaux."), 0);
    }
    return () => { if (timer !== undefined) window.clearTimeout(timer); };
  }, [data, orgId, ready]);

  useEffect(() => {
    if (!ready) return;
    let timer: number | undefined;
    try {
      window.localStorage.setItem(`archivia-demo-preferences-${orgId}`, JSON.stringify({ fileTheme, dashboardOrder, customMenus, customModules, customServices, customCategories, theme, textScale, iconScale, language }));
    } catch {
      timer = window.setTimeout(() => setToast("Le navigateur ne peut pas enregistrer les préférences de cet espace."), 0);
    }
    return () => { if (timer !== undefined) window.clearTimeout(timer); };
  }, [customCategories, customMenus, customModules, customServices, dashboardOrder, fileTheme, iconScale, language, orgId, ready, textScale, theme]);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  }, [language]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const filteredFolders = useMemo(() => data.folders.filter((folder) => {
    const text = `${folder.reference} ${folder.title} ${folder.category} ${folder.department}`.toLowerCase();
    return (!query || text.includes(query.toLowerCase()))
      && (departmentFilter === "Tous les services" || folder.department === departmentFilter)
      && (statusFilter === "Tous les statuts" || folder.status === statusFilter);
  }), [data.folders, query, departmentFilter, statusFilter]);
  const filteredDocuments = useMemo(() => data.documents.filter((document) => {
    const text = `${document.reference} ${document.title} ${document.category} ${document.department}`.toLowerCase();
    return (!query || text.includes(query.toLowerCase()))
      && (departmentFilter === "Tous les services" || document.department === departmentFilter)
      && (statusFilter === "Tous les statuts" || document.status === statusFilter);
  }), [data.documents, query, departmentFilter, statusFilter]);
  const pendingDocuments = data.documents.filter((document) => document.status === "En attente");
  const archivedDocuments = data.documents.filter((document) => document.status === "Archivé");
  const openLoans = data.loans.filter((loan) => loan.status === "En circulation" || loan.status === "En retard");
  const folderFor = (id: string) => data.folders.find((folder) => folder.id === id);

  function notify(message: string) {
    setToast(message);
  }

  function createCatalogEntry(kind: "service" | "category", entryName: string) {
    if (!["organization_admin", "superadmin"].includes(selectedProfile.key)) {
      notify("Seul un profil administrateur peut gérer les services et catégories.");
      return false;
    }
    const value = entryName.trim();
    const existing = kind === "service" ? availableServices : availableCategories;
    if (existing.some((item) => item.toLowerCase() === value.toLowerCase())) {
      notify(`Ce ${kind === "service" ? "service" : "catégorie"} existe déjà.`);
      return false;
    }
    if (kind === "service") setCustomServices((current) => [...current, value]);
    else setCustomCategories((current) => [...current, value]);
    const label = kind === "service" ? "Service" : "Catégorie";
    const result = kind === "service" ? "créé et ajouté" : "créée et ajoutée";
    notify(`${label} « ${value} » ${result} aux listes.`);
    return true;
  }

  function changeOrganization(id: string) {
    try {
      setOrgId(id);
      setData(readStoredData(id));
      const preferences = readClientPreferences(id);
      setFileTheme(preferences.fileTheme);
      setTheme(preferences.theme);
      setTextScale(preferences.textScale);
      setIconScale(preferences.iconScale);
      setLanguage(preferences.language);
      setDashboardOrder(preferences.dashboardOrder);
      setCustomMenus(preferences.customMenus);
      setCustomModules(preferences.customModules);
      setCustomServices(preferences.customServices);
      setCustomCategories(preferences.customCategories);
      setView("dashboard");
      notify(`Espace ${organizations.find((organization) => organization.id === id)?.name ?? "organisation"} ouvert.`);
    } catch {
      setToast("Impossible de charger cet espace de démonstration.");
    }
  }

  function switchView(next: ViewKey) {
    setView(next);
    setQuery("");
    setMobileMenu(false);
  }

  function openModal(kind: ModalKind, document?: DocumentRecord, initialFile?: File, mergedPdf = false) {
    setFormError("");
    setEditingFolderId(null);
    setEditingDocumentId(null);
    form.reset({ ...emptyFormValues, ...(initialFile ? { title: initialFile.name.replace(/\.pdf$/i, "") } : {}) });
    setChosenFile(initialFile ?? null);
    setIsMergedPdf(mergedPdf);
    setSelectedDocument(document ?? null);
    setModal(kind);
  }

  function closeModal() {
    setModal(null);
    setFormError("");
    setChosenFile(null);
    setIsMergedPdf(false);
    setEditingFolderId(null);
    setEditingDocumentId(null);
  }

  function editFolder(folder: FolderRecord) {
    setSelectedDocument(null);
    setEditingFolderId(folder.id);
    form.reset({ ...emptyFormValues, title: folder.title, category: folder.category, department: folder.department });
    setModal("folder");
  }

  function editDocument(document: DocumentRecord) {
    setEditingDocumentId(document.id);
    form.reset({ ...emptyFormValues, title: document.title, category: document.category, department: document.department, folderId: document.folderId, physicalLocationId: document.physicalLocationId ?? "" });
    setChosenFile(null);
    setIsMergedPdf(false);
    setSelectedDocument(null);
    setModal("document");
  }

  function openFolderDetails(folder: FolderRecord) {
    setSelectedDocument(null);
    form.reset({ ...emptyFormValues, title: folder.title, category: folder.category, department: folder.department, folderId: folder.id });
    setModal("details");
  }

  function addActivity(action: string, subject: string) {
    setData((current) => ({
      ...current,
      activities: [{ actor: selectedProfile.name, action, subject, time: "À l'instant" }, ...current.activities].slice(0, 20),
    }));
  }

  function makeTrace(action: string, subject: string): TraceRecord {
    return {
      id: crypto.randomUUID(),
      actor: selectedProfile.name,
      action,
      subject,
      time: new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short" }).format(new Date()),
    };
  }

  function createDirectorySubsidiary(values: Omit<DirectorySubsidiary, "id">) {
    const subsidiary = { ...values, id: `${orgId}-subsidiary-${crypto.randomUUID()}` };
    const trace = makeTrace("a créé la fiche de filiale", subsidiary.name);
    setData((current) => ({
      ...current,
      subsidiaries: [subsidiary, ...current.subsidiaries],
      directoryTrace: [trace, ...current.directoryTrace],
    }));
    notify(`Fiche de filiale « ${subsidiary.name} » créée.`);
  }

  async function archiveDirectoryAttachment(subsidiaryId: string, title: string, file: File) {
    const allowedTypes = ["application/pdf", "image/jpeg", "image/png", "image/tiff"];
    if (!allowedTypes.includes(file.type) || file.size > 20 * 1024 * 1024) {
      notify("Formats acceptés : PDF, JPG, PNG ou TIFF (20 Mo maximum).");
      return;
    }
    const subsidiary = data.subsidiaries.find((item) => item.id === subsidiaryId);
    if (!subsidiary) {
      notify("Cette filiale n’est plus disponible dans le répertoire.");
      return;
    }
    const attachment: ArchivedAttachment = {
      id: crypto.randomUUID(),
      parentId: subsidiaryId,
      reference: `FIL-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
      title: title.trim() || file.name,
      fileName: file.name,
      mimeType: file.type,
      size: file.size,
      archivedAt: new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short" }).format(new Date()),
      archivedBy: selectedProfile.name,
    };
    try {
      await saveLocalAttachment(`${orgId}:directory:${attachment.id}`, file);
      const trace = makeTrace("a archivé un document", `${attachment.reference} · ${subsidiary.name}`);
      setData((current) => ({
        ...current,
        subsidiaryAttachments: [attachment, ...current.subsidiaryAttachments],
        directoryTrace: [trace, ...current.directoryTrace],
      }));
      notify(`Document archivé dans la fiche de ${subsidiary.name}.`);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Impossible d’archiver ce fichier localement.");
    }
  }

  function createNominativeRecord(values: Omit<NominativeRecord, "id" | "reference" | "createdAt" | "createdBy">) {
    const record: NominativeRecord = {
      ...values,
      id: `${orgId}-nominative-${crypto.randomUUID()}`,
      reference: `NOM-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
      createdAt: new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short" }).format(new Date()),
      createdBy: selectedProfile.name,
    };
    const trace = makeTrace("a créé un dossier nominatif", record.reference);
    setData((current) => ({
      ...current,
      nominativeRecords: [record, ...current.nominativeRecords],
      nominativeTrace: [trace, ...current.nominativeTrace],
    }));
    notify(`Dossier nominatif ${record.reference} créé dans l’espace séparé.`);
  }

  async function archiveNominativeAttachment(recordId: string, title: string, file: File) {
    const allowedTypes = ["application/pdf", "image/jpeg", "image/png", "image/tiff"];
    if (!allowedTypes.includes(file.type) || file.size > 20 * 1024 * 1024) {
      notify("Formats acceptés : PDF, JPG, PNG ou TIFF (20 Mo maximum).");
      return;
    }
    const record = data.nominativeRecords.find((item) => item.id === recordId);
    if (!record) {
      notify("Ce dossier nominatif n’est plus disponible.");
      return;
    }
    const attachment: ArchivedAttachment = {
      id: crypto.randomUUID(),
      parentId: recordId,
      reference: `NOM-DOC-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
      title: title.trim() || file.name,
      fileName: file.name,
      mimeType: file.type,
      size: file.size,
      archivedAt: new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short" }).format(new Date()),
      archivedBy: selectedProfile.name,
    };
    try {
      await saveLocalAttachment(`${orgId}:nominative:${attachment.id}`, file);
      const trace = makeTrace("a archivé un document nominatif", `${attachment.reference} · ${record.reference}`);
      setData((current) => ({
        ...current,
        nominativeAttachments: [attachment, ...current.nominativeAttachments],
        nominativeTrace: [trace, ...current.nominativeTrace],
      }));
      notify("Document nominatif archivé dans l’espace distinct.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Impossible d’archiver ce fichier localement.");
    }
  }

  async function openArchivedAttachment(scope: "directory" | "nominative", attachment: ArchivedAttachment) {
    try {
      const file = await readLocalAttachment(`${orgId}:${scope}:${attachment.id}`);
      if (!file) {
        notify("Le fichier local est introuvable. Il a peut-être été effacé du stockage du navigateur.");
        return null;
      }
      const event = makeTrace("a consulté un document", attachment.reference);
      setData((current) => ({
        ...current,
        [scope === "directory" ? "directoryTrace" : "nominativeTrace"]: [
          event,
          ...(scope === "directory" ? current.directoryTrace : current.nominativeTrace),
        ],
      }));
      return file;
    } catch (error) {
      notify(error instanceof Error ? error.message : "Impossible de lire ce fichier.");
      return null;
    }
  }

  function onCreate(values: FormValues) {
    setFormError("");
    if (modal === "folder") {
      if (editingFolderId) {
        setData((current) => ({
          ...current,
          folders: current.folders.map((folder) => folder.id === editingFolderId
            ? { ...folder, title: values.title.trim(), category: values.category, department: values.department, updated: "À l'instant" }
            : folder),
        }));
        addActivity("a modifié le dossier", values.title.trim());
        notify("Métadonnées du dossier modifiées.");
        closeModal();
        return;
      }
      const id = `${orgId}-folder-${crypto.randomUUID()}`;
      const folder: FolderRecord = {
        id,
        reference: `ARCH-2026-ADM-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
        title: values.title.trim(),
        category: values.category,
        department: values.department,
        owner: selectedProfile.name,
        status: "Ouvert",
        confidentiality: "Interne",
        updated: "À l'instant",
      };
      setData((current) => ({ ...current, folders: [folder, ...current.folders] }));
      addActivity("a créé", folder.title);
      notify(`Dossier ${folder.reference} créé.`);
      closeModal();
      return;
    }
    if (modal === "document") {
      const allowedTypes = ["application/pdf", "image/jpeg", "image/png", "image/tiff"];
      if (chosenFile && (!allowedTypes.includes(chosenFile.type) || (!isMergedPdf && chosenFile.size > 20 * 1024 * 1024))) {
        setFormError("Formats acceptés : PDF, JPG, PNG ou TIFF (20 Mo maximum).");
        return;
      }
      if (values.physicalLocationId) {
        const locationError = getPhysicalLocationError(values.physicalLocationId, editingDocumentId ?? undefined);
        if (locationError) {
          setFormError(locationError);
          return;
        }
      }
      if (editingDocumentId) {
        const existing = data.documents.find((document) => document.id === editingDocumentId);
        if (!existing) {
          setFormError("Ce document n'est plus disponible dans cet espace.");
          return;
        }
        const previewUrl = chosenFile ? URL.createObjectURL(chosenFile) : null;
        if (previewUrl) setPreviewFiles((current) => ({ ...current, [editingDocumentId]: previewUrl }));
        setData((current) => ({
          ...current,
          documents: current.documents.map((document) => document.id === editingDocumentId
            ? {
              ...document, title: values.title.trim(), category: values.category,
              folderId: values.folderId, department: values.department,
              physicalLocationId: values.physicalLocationId || undefined,
              fileName: chosenFile?.name ?? document.fileName,
              version: chosenFile ? `v${Number(document.version.match(/^v(\d+)/)?.[1] ?? 1) + 1}.0` : document.version,
              status: chosenFile ? "En attente" : document.status,
            }
            : document),
        }));
        addActivity(chosenFile ? "a ajouté une version de" : "a modifié", values.title.trim());
        notify(chosenFile ? "Nouvelle version soumise au circuit de validation." : "Métadonnées du document modifiées.");
        closeModal();
        return;
      }
      if (!chosenFile) {
        setFormError("Sélectionnez un fichier à importer.");
        return;
      }
      const id = `${orgId}-document-${crypto.randomUUID()}`;
      const document: DocumentRecord = {
        id,
        reference: `DOC-2026-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
        title: values.title.trim(),
        category: values.category,
        folderId: values.folderId,
        department: values.department,
        date: new Intl.DateTimeFormat("fr-FR").format(new Date()),
        version: "v1.0",
        confidentiality: "Interne",
        status: "En attente",
        fileName: chosenFile.name,
        physicalLocationId: values.physicalLocationId || undefined,
      };
      const previewUrl = URL.createObjectURL(chosenFile);
      setPreviewFiles((current) => ({ ...current, [id]: previewUrl }));
      setData((current) => ({ ...current, documents: [document, ...current.documents] }));
      addActivity("a importé", document.title);
      notify(`${document.reference} ajouté au circuit de validation.`);
      closeModal();
    }
    if (modal === "loan") {
      const loan = {
        id: `PRET-${crypto.randomUUID().slice(0, 5).toUpperCase()}`,
        folderId: values.folderId,
        requester: values.requester.trim(),
        service: values.department,
        due: new Intl.DateTimeFormat("fr-FR").format(new Date(`${values.due}T12:00:00`)),
        status: "En attente" as const,
      };
      setData((current) => ({ ...current, loans: [loan, ...current.loans] }));
      addActivity("a demandé le prêt de", folderFor(loan.folderId)?.title ?? "un dossier");
      notify("Demande de prêt enregistrée et transmise pour validation.");
      closeModal();
    }
  }

  function decideDocument(document: DocumentRecord, decision: "approve" | "correction") {
    if (!["organization_admin", "validator", "archive_manager", "superadmin"].includes(selectedProfile.key)) {
      notify("Votre profil de démonstration ne dispose pas du droit de validation.");
      return;
    }
    setData((current) => ({
      ...current,
      documents: current.documents.map((item) => item.id === document.id
        ? { ...item, status: decision === "approve" ? "Archivé" : "Correction demandée" }
        : item),
    }));
    addActivity(decision === "approve" ? "a validé" : "a demandé une correction pour", document.title);
    notify(decision === "approve" ? "Document validé et archivé dans les données locales." : "Correction demandée et historisée localement.");
    closeModal();
  }

  function updateLoan(loanId: string, status: "En circulation" | "Retourné" | "En attente") {
    setData((current) => ({
      ...current,
      loans: current.loans.map((loan) => loan.id === loanId ? { ...loan, status } : loan),
    }));
    addActivity(status === "Retourné" ? "a enregistré le retour de" : status === "En circulation" ? "a remis" : "a transmis", loanId);
    notify(status === "Retourné" ? "Retour enregistré." : status === "En circulation" ? "Sortie de l'archive enregistrée." : "Demande transmise pour validation.");
  }

  function getPhysicalLocationError(locationId: string, ignoreDocumentId?: string) {
    const location = data.physicalLocations.find((item) => item.id === locationId);
    if (!location) return "Cet emplacement physique n’existe plus.";
    if (ignoreDocumentId && data.documents.some((document) => document.id === ignoreDocumentId && document.physicalLocationId === locationId)) {
      return "";
    }
    const assignedDocuments = data.documents.filter((document) => (
      document.physicalLocationId === locationId && document.id !== ignoreDocumentId
    )).length;
    if (location.contents + assignedDocuments >= location.capacity) {
      return `Le casier ${location.code} est plein (${location.contents + assignedDocuments}/${location.capacity}).`;
    }
    return "";
  }

  function createPhysicalLocation(values: Omit<PhysicalLocationRecord, "id" | "contents">) {
    if (!["organization_admin", "archive_manager", "superadmin"].includes(selectedProfile.key)) {
      notify("Seul un profil d’administration ou d’archivage peut gérer les casiers.");
      return false;
    }
    if (!values.code.trim() || !values.place.trim() || !values.responsible.trim() || !Number.isInteger(values.capacity) || values.capacity < 1) {
      notify("Renseignez le code, l’emplacement, le responsable et une capacité positive.");
      return false;
    }
    if (data.physicalLocations.some((location) => location.code.toLowerCase() === values.code.trim().toLowerCase())) {
      notify("Ce code de casier existe déjà dans cette organisation.");
      return false;
    }
    const location: PhysicalLocationRecord = {
      ...values,
      id: `${orgId}-archive-box-${crypto.randomUUID()}`,
      code: values.code.trim().toUpperCase(),
      place: values.place.trim(),
      responsible: values.responsible.trim(),
      contents: 0,
    };
    setData((current) => ({ ...current, physicalLocations: [location, ...current.physicalLocations] }));
    addActivity("a créé le casier physique", `${location.code} · ${location.place}`);
    notify(`Casier ${location.code} créé et disponible pour l’archivage.`);
    return true;
  }

  function deletePhysicalLocation(locationId: string) {
    if (!["organization_admin", "archive_manager", "superadmin"].includes(selectedProfile.key)) {
      notify("Seul un profil d’administration ou d’archivage peut gérer les casiers.");
      return false;
    }
    const location = data.physicalLocations.find((item) => item.id === locationId);
    if (!location) {
      notify("Ce casier n’est plus disponible.");
      return false;
    }
    if (location.contents > 0 || data.documents.some((document) => document.physicalLocationId === locationId)) {
      notify("Impossible de supprimer un casier qui contient des dossiers ou des documents.");
      return false;
    }
    setData((current) => ({
      ...current,
      physicalLocations: current.physicalLocations.filter((item) => item.id !== locationId),
    }));
    addActivity("a supprimé le casier physique", location.code);
    notify(`Casier ${location.code} supprimé.`);
    return true;
  }

  function updateFolderStatus(folder: FolderRecord, status: FolderRecord["status"]) {
    setData((current) => ({
      ...current,
      folders: current.folders.map((item) => item.id === folder.id ? { ...item, status, updated: "À l'instant" } : item),
    }));
    addActivity(status === "Clôturé" ? "a clôturé le dossier" : "a réactivé le dossier", folder.title);
    notify(status === "Clôturé" ? "Dossier clôturé." : "Dossier réactivé.");
    closeModal();
  }

  function moveDocumentToFolder(documentId: string, folder: FolderRecord) {
    const document = data.documents.find((item) => item.id === documentId);
    if (!document) {
      notify("Le document à déplacer n’est plus disponible.");
      return;
    }
    if (document.folderId === folder.id) {
      notify("Ce document se trouve déjà dans ce dossier.");
      return;
    }
    setData((current) => ({
      ...current,
      documents: current.documents.map((item) => item.id === documentId ? { ...item, folderId: folder.id } : item),
    }));
    addActivity("a classé", `${document.title} dans ${folder.title}`);
    notify(`Document déplacé dans « ${folder.title} ».`);
  }

  function exportCsv() {
    const rows = view === "folders" ? filteredFolders : filteredDocuments;
    const headers = view === "folders"
      ? ["Référence", "Intitulé", "Catégorie", "Service", "Responsable", "Statut"]
      : ["Référence", "Titre", "Catégorie", "Service", "Date", "Version", "Statut", "Casier physique"];
    const body = rows.map((row) => view === "folders"
      ? [(row as FolderRecord).reference, (row as FolderRecord).title, (row as FolderRecord).category, (row as FolderRecord).department, (row as FolderRecord).owner, (row as FolderRecord).status]
      : [(row as DocumentRecord).reference, (row as DocumentRecord).title, (row as DocumentRecord).category, (row as DocumentRecord).department, (row as DocumentRecord).date, (row as DocumentRecord).version, (row as DocumentRecord).status, data.physicalLocations.find((location) => location.id === (row as DocumentRecord).physicalLocationId)?.code ?? "Numérique uniquement"]);
    const csv = [headers, ...body].map((row) => row.map((field) => `"${String(field).replaceAll('"', '""')}"`).join(";")).join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    link.download = `archivia-${view}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
    notify("Export CSV généré à partir des données affichées.");
  }

  function resetDemo() {
    const confirmed = window.confirm("Réinitialiser les données de présentation de cet espace ? Vos dossiers, imports et prêts locaux seront effacés.");
    if (!confirmed) return;
    setData(createDemoState(orgId));
    setQuery("");
    notify("Jeu de démonstration réinitialisé pour cet espace.");
  }

  function enterDemo() {
    window.localStorage.setItem("archivia-demo-session", "active");
    window.localStorage.setItem("archivia-demo-profile", selectedProfile.key);
    setSignedIn(true);
  }

  function signOut() {
    window.localStorage.removeItem("archivia-demo-session");
    setSignedIn(false);
    setProfileMenu(false);
    notify("Session locale terminée.");
  }

  if (!ready) return <div className="loading-screen"><div className="brand-mark"><Archive size={23} /></div><span>Préparation de l’espace de démonstration…</span></div>;
  if (!signedIn) {
    return (
      <main className="login-screen">
        <div className="login-aside">
          <div className="brand-lockup light"><div className="brand-mark"><Archive size={22} /></div><span>ARCHIVIA</span></div>
          <div className="login-hero">
            <div className="eyebrow-light">PLATEFORME DOCUMENTAIRE UNIVERSELLE</div>
            <h1>La mémoire de votre organisation,<br /><em>maîtrisée.</em></h1>
            <p>Un espace unique pour organiser, retrouver et préserver votre patrimoine documentaire — physique et numérique.</p>
            <div className="login-promise"><ShieldCheck size={18} /><span>Un espace de démonstration pour organiser votre patrimoine documentaire.</span></div>
          </div>
          <div className="login-footer">© 2026 ARCHIVIA · Démonstration commerciale</div>
        </div>
        <div className="login-panel">
          <div className="login-form-wrap">
            <div className="login-welcome"><div className="eyebrow">ESPACE DE DÉMONSTRATION</div><h2>Bienvenue sur ARCHIVIA</h2><p>Choisissez un profil fictif pour découvrir l’interface.</p></div>
            <div className="demo-login">
                <div className="demo-callout"><LockKeyhole size={17} /><div><strong>Accès de présentation locale</strong><span>Cette session de démonstration n’est pas une authentification de production.</span></div></div>
                <label>Profil à présenter
                  <select value={selectedProfile.key} onChange={(event) => setSelectedProfile(demoUsers.find((user) => user.key === event.target.value) ?? demoUsers[0])}>
                    {demoUsers.map((user) => <option value={user.key} key={user.key}>{user.name} — {user.role}</option>)}
                  </select>
                </label>
                <button className="button-primary button-wide" onClick={enterDemo} type="button">Entrer en mode démonstration<ChevronRight size={17} /></button>
            </div>
            <div className="login-product"><div className="product-icon"><FileArchive size={19} /></div><span><strong>Un produit, plusieurs secteurs.</strong><small>Administration · Finance · Santé · Entreprise</small></span></div>
          </div>
          <div className="mobile-login-brand">Votre patrimoine documentaire, organisé et sécurisé.</div>
        </div>
      </main>
    );
  }

  const activeNavigation = organizationNavigation(language);
  const pageTitle = activeNavigation.find((item) => item.key === view)?.label ?? localizedViews[language].dashboard;
  const pageDescriptions: Record<Language, Record<ViewKey, string>> = {
    fr: {
      dashboard: "Vue d'ensemble de votre patrimoine documentaire.", folders: "Parcourez les dossiers et ouvrez leurs fichiers.",
      documents: "Retrouvez, consultez et gérez les documents autorisés.", scan: "Préparez vos lots de numérisation et indexez les pièces.",
      physical: "Localisez vos fonds et maîtrisez leur occupation.", loans: "Suivez le cycle de vie des demandes et des archives prêtées.",
      workflows: "Examinez les documents soumis à votre validation.", search: "Croisez vos critères pour retrouver la bonne pièce.",
      users: "Gérez les profils de démonstration et leurs responsabilités.", organizations: "Consultez les organisations et gérez les filiales de l’organisation active.",
      retention: "Pilotez les durées de conservation et les échéances.", audit: "Consultez les opérations enregistrées dans cet espace local.",
      reports: "Explorez les indicateurs calculés à partir des données présentes.", settings: "Configuration et personnalisation de l’espace client.",
      nominative: "Classez et consultez les dossiers individuels dans un espace distinct avec journal de traçabilité.",
    },
    en: {
      dashboard: "Overview of your records and current activity.", folders: "Browse folders and open their files.",
      documents: "Find, review and manage authorized documents.", scan: "Prepare scanning batches and index records.",
      physical: "Locate physical records and monitor storage.", loans: "Track requests and records on loan.",
      workflows: "Review documents awaiting approval.", search: "Search records using multiple criteria.",
      users: "Manage demonstration profiles and responsibilities.", organizations: "One platform with separate demonstration spaces.",
      retention: "Manage retention periods and deadlines.", audit: "Review activity recorded in this local space.",
      reports: "Explore indicators based on the available data.", settings: "Configure and customize the client workspace.",
      nominative: "A separate space for confidential personal records.",
    },
    ar: {
      dashboard: "نظرة عامة على الأرشيف والأنشطة الحالية.", folders: "تصفح المجلدات وافتح ملفاتها.",
      documents: "ابحث عن الوثائق المصرح بها وراجعها وأدرها.", scan: "أعد دفعات المسح الضوئي وفهرس السجلات.",
      physical: "حدد مواقع الأرشيف الورقي وتابع التخزين.", loans: "تابع الطلبات والوثائق المعارة.",
      workflows: "راجع الوثائق التي تنتظر المصادقة.", search: "ابحث في السجلات باستخدام معايير متعددة.",
      users: "أدر ملفات العرض والمسؤوليات.", organizations: "منصة واحدة مع مساحات عرض منفصلة.",
      retention: "أدر مدد الحفظ والمواعيد النهائية.", audit: "راجع الأنشطة المسجلة في هذه المساحة المحلية.",
      reports: "استعرض المؤشرات المستندة إلى البيانات المتاحة.", settings: "إعداد وتخصيص مساحة العميل.",
      nominative: "مساحة منفصلة للسجلات الشخصية السرية.",
    },
  };
  const pageDescription = pageDescriptions[language][view];

  return (
    <div className="app-shell" data-theme={theme} data-text-scale={textScale} data-icon-scale={iconScale} dir={language === "ar" ? "rtl" : "ltr"}>
      {mobileMenu && <button className="mobile-overlay" onClick={() => setMobileMenu(false)} aria-label="Fermer le menu" />}
      <aside className={`sidebar ${collapsed ? "collapsed" : ""} ${mobileMenu ? "mobile-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-mark"><Archive size={21} strokeWidth={2.2} /></div>
          {!collapsed && <div className="brand-name">ARCHIVIA<span>GESTION DOCUMENTAIRE</span></div>}
          {collapsed && <span className="collapsed-wordmark">A</span>}
        </div>
        {!collapsed && (
          <button className="organization-switcher" onClick={() => switchView("organizations")} type="button">
            <span className="org-avatar">{currentOrg.initials}</span>
            <span className="org-switcher-copy"><strong>{currentOrg.name}</strong><small>{currentOrg.sector}</small></span>
            <ChevronDown size={15} />
          </button>
        )}
        {collapsed && <button className="organization-switcher compact" onClick={() => switchView("organizations")} title={currentOrg.name} type="button"><span className="org-avatar">{currentOrg.initials}</span></button>}
        <nav className="sidebar-nav" aria-label="Navigation principale">
          {Array.from(new Set(activeNavigation.map((item) => item.group))).map((group) => (
            <div className="nav-group" key={group}>
              {!collapsed && <div className="nav-group-label">{group}</div>}
              {activeNavigation.filter((item) => item.group === group).map(({ label, key, icon: Icon }) => (
                <button key={key} onClick={() => switchView(key)} className={`nav-item ${view === key ? "active" : ""}`} title={collapsed ? label : undefined} type="button">
                  <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
                  {key === "workflows" && pendingDocuments.length > 0 && !collapsed && <span className="nav-count">{pendingDocuments.length}</span>}
                </button>
              ))}
            </div>
          ))}
          {customMenus.length > 0 && <div className="nav-group">
            {!collapsed && <div className="nav-group-label">Mes menus</div>}
            {customMenus.map((item) => {
              const Icon = navigation.find((entry) => entry.key === item.view)?.icon ?? FileText;
              return <button key={item.id} onClick={() => switchView(item.view)} className={`nav-item ${view === item.view ? "active" : ""}`} title={collapsed ? item.label : undefined} type="button"><Icon size={18} strokeWidth={1.8} /><span>{item.label}</span></button>;
            })}
          </div>}
        </nav>
        {!collapsed && <div className="sidebar-storage"><div className="storage-heading"><HardDrive size={15} /><span>Stockage de démonstration</span></div><div className="storage-meter"><span style={{ width: "43%" }} /></div><small>4,3 Go <span>sur 10 Go</span></small><div className="storage-footnote">Capacité illustrative · mode local</div></div>}
        <button className="collapse-button" onClick={() => setCollapsed(!collapsed)} type="button" aria-label={collapsed ? "Développer le menu" : "Réduire le menu"}>
          {collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}<span>{collapsed ? "" : "Réduire le menu"}</span>
        </button>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <button className="mobile-menu-button" onClick={() => setMobileMenu(true)} type="button" aria-label="Ouvrir le menu"><Menu size={20} /></button>
          <div className="breadcrumb"><span>ARCHIVIA</span><ChevronRight size={14} /><strong>{pageTitle}</strong></div>
          <div className="topbar-actions">
            <label className="global-search"><Search size={16} /><input value={query} onChange={(event) => { setQuery(event.target.value); if (view !== "search" && view !== "documents" && view !== "folders") setView("search"); }} placeholder="Rechercher un document…" /></label>
            <button className="icon-button notification-button" onClick={() => switchView("workflows")} type="button" aria-label="Notifications"><Bell size={18} /><span /></button>
            <button className="icon-button help-button" onClick={() => switchView("settings")} type="button" aria-label="Aide"><CircleHelp size={18} /></button>
            <div className="profile-wrap">
              <button className="profile-button" onClick={() => setProfileMenu(!profileMenu)} type="button">
                <span className="user-avatar">{initials(selectedProfile.name)}</span><span className="profile-copy"><strong>{selectedProfile.name}</strong><small>{selectedProfile.role}</small></span><ChevronDown size={15} />
              </button>
              {profileMenu && <div className="profile-menu"><div className="profile-menu-heading">Session de démonstration</div><button onClick={() => { openModal("role"); setProfileMenu(false); }} type="button"><Users size={15} />Changer de profil</button><button onClick={signOut} type="button"><LogOut size={15} />Se déconnecter</button></div>}
            </div>
          </div>
        </header>
        <main className="page-content">
          <div className="mode-banner"><span className="mode-dot" /><span><strong>MODE DÉMONSTRATION LOCAL</strong><i> Données conservées dans ce navigateur · aucun serveur d’archivage connecté</i></span><button onClick={resetDemo} type="button">Réinitialiser les données</button></div>
          <SectionHeading title={pageTitle} description={pageDescription}>
            {view === "folders" && <button className="button-secondary" onClick={exportCsv} type="button"><Download size={16} />Exporter</button>}
            {view === "documents" && <button className="button-secondary" onClick={exportCsv} type="button"><Download size={16} />Exporter</button>}
            {view === "folders" && <button className="button-primary" onClick={() => openModal("folder")} type="button"><Plus size={17} />Nouveau dossier</button>}
            {(view === "documents" || view === "scan") && <button className="button-primary" onClick={() => openModal("document")} type="button"><Upload size={16} />Importer un document</button>}
            {view === "loans" && <button className="button-primary" onClick={() => openModal("loan")} type="button"><Plus size={17} />Nouvelle demande</button>}
          </SectionHeading>

          {view === "dashboard" && <Dashboard
            data={data} folders={data.folders} archived={archivedDocuments.length}
            pending={pendingDocuments} openLoans={openLoans.length}
            organization={currentOrg} fileTheme={fileTheme} order={dashboardOrder}
            customModules={customModules} language={language} services={availableServices} categories={availableCategories}
            onOrderChange={setDashboardOrder} onNavigate={switchView} onDocument={openModal} onFolder={openFolderDetails}
            onMoveDocument={moveDocumentToFolder}
          />}
          {view === "folders" && <FoldersPage folders={filteredFolders} documents={data.documents} theme={fileTheme} services={availableServices} department={departmentFilter} setDepartment={setDepartmentFilter} status={statusFilter} setStatus={setStatusFilter} onDetails={openFolderDetails} onDocument={(document) => openModal("details", document)} onMoveDocument={moveDocumentToFolder} />}
          {view === "documents" && <DocumentsPage documents={filteredDocuments} folders={data.folders} services={availableServices} physicalLocations={data.physicalLocations} department={departmentFilter} setDepartment={setDepartmentFilter} status={statusFilter} setStatus={setStatusFilter} onDetails={(document) => { setSelectedDocument(document); setModal("details"); }} />}
          {view === "search" && <SearchPage query={query} setQuery={setQuery} department={departmentFilter} setDepartment={setDepartmentFilter} status={statusFilter} setStatus={setStatusFilter} documents={filteredDocuments} folders={filteredFolders} services={availableServices} onOpenDocument={(document) => openModal("details", document)} onOpenFolder={(folder) => { setSelectedDocument(null); form.reset({ ...emptyFormValues, title: folder.title, category: folder.category, department: folder.department, folderId: folder.id }); setModal("details"); }} />}
          {view === "physical" && <PhysicalPage
            loans={data.loans} locations={data.physicalLocations} documents={data.documents}
            canManage={["organization_admin", "archive_manager", "superadmin"].includes(selectedProfile.key)}
            onCreateLocation={createPhysicalLocation} onDeleteLocation={deletePhysicalLocation}
            onDocument={(document) => openModal("details", document)}
          />}
          {view === "loans" && <LoansPage loans={data.loans} folders={data.folders} onUpdate={updateLoan} />}
          {view === "workflows" && <WorkflowPage pending={pendingDocuments} archived={archivedDocuments} corrections={data.documents.filter((document) => document.status === "Correction demandée")} folders={data.folders} onDecide={decideDocument} onOpen={(document) => openModal("details", document)} />}
          {view === "scan" && <ScanningPage onImport={(file, mergedPdf) => openModal("document", undefined, file, mergedPdf)} />}
          {view === "users" && <UsersPage services={availableServices} onProfile={(profile) => { setSelectedProfile(profile); window.localStorage.setItem("archivia-demo-profile", profile.key); notify(`Profil de démonstration : ${profile.role}.`); }} />}
          {view === "organizations" && <OrganizationsPage
            activeOrg={currentOrg} activeId={orgId} data={data}
            onSwitch={changeOrganization} onCreate={createDirectorySubsidiary}
            onArchive={archiveDirectoryAttachment}
            onOpen={(attachment) => openArchivedAttachment("directory", attachment)}
          />}
          {view === "retention" && <RetentionPage />}
          {view === "audit" && <AuditPage activities={data.activities} />}
          {view === "reports" && <ReportsPage data={data} categories={availableCategories} />}
          {view === "settings" && <SettingsPage
            org={currentOrg} fileTheme={fileTheme} onFileThemeChange={setFileTheme}
            theme={theme} onThemeChange={setTheme} textScale={textScale} onTextScaleChange={setTextScale}
            iconScale={iconScale} onIconScaleChange={setIconScale} language={language} onLanguageChange={setLanguage}
            customMenus={customMenus} onCustomMenusChange={setCustomMenus}
            customModules={customModules} onCustomModulesChange={setCustomModules}
            customServices={customServices} customCategories={customCategories}
            canManageCatalog={["organization_admin", "superadmin"].includes(selectedProfile.key)}
            onCreateService={(name) => createCatalogEntry("service", name)}
            onCreateCategory={(name) => createCatalogEntry("category", name)}
            modules={activeNavigation}
            onResetDashboardOrder={() => setDashboardOrder(defaultDashboardOrder)}
            onSync={() => notify("Aucun espace cloud Archivia n’est connecté à cette démonstration locale.")}
            onCheckUpdates={() => notify("Vérification indisponible : aucun service de mise à jour Archivia n’est configuré.")}
          />}
          {view === "nominative" && <NominativeSpacePage
            allowed={["organization_admin", "archive_manager", "superadmin"].includes(selectedProfile.key)}
            records={data.nominativeRecords} attachments={data.nominativeAttachments} trace={data.nominativeTrace} services={availableServices}
            onCreate={createNominativeRecord} onArchive={archiveNominativeAttachment}
            onOpen={(attachment) => openArchivedAttachment("nominative", attachment)}
          />}
        </main>
        <footer className="app-footer"><span>ARCHIVIA <i>·</i> {currentOrg.name}</span><span><span className="footer-status-dot" /> Environnement local de démonstration</span></footer>
      </div>

      {modal && modal !== "role" && <Modal title={modal === "folder" ? editingFolderId ? "Modifier un dossier" : "Créer un dossier" : modal === "document" ? editingDocumentId ? "Modifier un document" : "Importer un document" : modal === "loan" ? "Nouvelle demande de prêt" : "Détail de l’enregistrement"} subtitle={modal === "details" ? selectedDocument ? selectedDocument.reference : formValues.folderId ?? "" : "Les changements sont enregistrés dans ce navigateur."} onClose={closeModal}>
        {modal === "details" && selectedDocument ? <DocumentDetail document={selectedDocument} folder={folderFor(selectedDocument.folderId)} physicalLocations={data.physicalLocations} fileUrl={previewFiles[selectedDocument.id]} onEdit={editDocument} onDecide={decideDocument} /> :
          modal === "details" ? <FolderDetail folder={data.folders.find((folder) => folder.id === formValues.folderId)} documents={data.documents.filter((document) => document.folderId === formValues.folderId)} onDocument={(document) => openModal("details", document)} onEdit={editFolder} onToggleStatus={updateFolderStatus} /> :
            <form className="modal-form" onSubmit={form.handleSubmit(onCreate)}>
              {modal === "folder" && <>
                <label>Intitulé du dossier<input {...form.register("title")} autoFocus maxLength={240} placeholder="Ex. Marché de fournitures — exercice 2026" value={formValues.title} onChange={(event) => form.setValue("title", event.target.value, { shouldValidate: true })} /></label>
                <div className="form-grid"><label>Catégorie<select {...form.register("category")} value={formValues.category} onChange={(event) => form.setValue("category", event.target.value, { shouldValidate: true })}>{availableCategories.map((category) => <option key={category}>{category}</option>)}</select></label><label>Service responsable<select {...form.register("department")} value={formValues.department} onChange={(event) => form.setValue("department", event.target.value, { shouldValidate: true })}>{availableServices.map((department) => <option key={department}>{department}</option>)}</select></label></div>
                <div className="form-hint"><ShieldCheck size={15} />{editingFolderId ? "Référence conservée · modification locale des métadonnées." : "Référence générée automatiquement · Confidentialité : Interne"}</div>
              </>}
              {modal === "document" && <>
                <label>Titre du document<input {...form.register("title")} autoFocus maxLength={240} placeholder="Ex. Rapport de suivi du projet" value={formValues.title} onChange={(event) => form.setValue("title", event.target.value, { shouldValidate: true })} /></label>
                <div className="form-grid"><label>Catégorie<select {...form.register("category")} value={formValues.category} onChange={(event) => form.setValue("category", event.target.value, { shouldValidate: true })}>{availableCategories.map((category) => <option key={category}>{category}</option>)}</select></label><label>Dossier associé<select {...form.register("folderId")} value={formValues.folderId} onChange={(event) => form.setValue("folderId", event.target.value, { shouldValidate: true })}><option value="">Aucun dossier</option>{data.folders.map((folder) => <option key={folder.id} value={folder.id}>{folder.reference} · {folder.title}</option>)}</select></label></div>
                <label>Emplacement physique (facultatif)<select {...form.register("physicalLocationId")} value={formValues.physicalLocationId} onChange={(event) => form.setValue("physicalLocationId", event.target.value, { shouldValidate: true })}><option value="">Numérique uniquement · aucun casier</option>{data.physicalLocations.map((location) => {
                  const occupied = location.contents + data.documents.filter((document) => document.physicalLocationId === location.id && document.id !== editingDocumentId).length;
                  const full = occupied >= location.capacity && formValues.physicalLocationId !== location.id;
                  return <option key={location.id} value={location.id} disabled={full}>{location.code} · {location.place} · {occupied}/{location.capacity}{full ? " · Complet" : ""}</option>;
                })}</select></label>
                <label className="upload-field"><input ref={fileInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png,.tif,.tiff,application/pdf,image/jpeg,image/png,image/tiff" onChange={(event) => { setChosenFile(event.target.files?.[0] ?? null); setIsMergedPdf(false); }} /><span className="upload-placeholder"><span className="upload-select-button button-secondary"><Upload size={15} />{chosenFile ? "Changer le fichier" : "Choisir un fichier"}</span><small>{chosenFile ? chosenFile.name : editingDocumentId ? "Ajouter une nouvelle version (facultatif)" : "PDF, JPEG, PNG ou TIFF · 20 Mo maximum"}</small></span></label>
                <div className="form-hint"><LockKeyhole size={15} />{isMergedPdf ? "PDF fusionné localement. La limite de 20 Mo s’applique à chaque fichier source, pas au document final." : editingDocumentId ? "Le fichier est temporaire au navigateur. Une nouvelle version repasse en validation." : "Le fichier est temporaire dans le navigateur et disponible uniquement pour cette session."}</div>
              </>}
              {modal === "loan" && <>
                <label>Dossier à emprunter<select {...form.register("folderId")} value={formValues.folderId} onChange={(event) => form.setValue("folderId", event.target.value, { shouldValidate: true })}><option value="">Sélectionner un dossier</option>{data.folders.map((folder) => <option key={folder.id} value={folder.id}>{folder.reference} · {folder.title}</option>)}</select></label>
                <div className="form-grid"><label>Demandeur<input {...form.register("requester")} placeholder="Nom et prénom" value={formValues.requester} onChange={(event) => form.setValue("requester", event.target.value, { shouldValidate: true })} /></label><label>Service<select {...form.register("department")} value={formValues.department} onChange={(event) => form.setValue("department", event.target.value, { shouldValidate: true })}>{availableServices.map((department) => <option key={department}>{department}</option>)}</select></label></div>
                <label>Motif de la demande<input {...form.register("reason")} placeholder="Consultation, instruction d’un dossier…" value={formValues.reason} onChange={(event) => form.setValue("reason", event.target.value, { shouldValidate: true })} /></label>
                <label>Date de retour prévue<input {...form.register("due")} type="date" value={formValues.due} onChange={(event) => form.setValue("due", event.target.value, { shouldValidate: true })} /></label>
              </>}
              {(formError || form.formState.errors.title?.message || form.formState.errors.folderId?.message || form.formState.errors.requester?.message || form.formState.errors.reason?.message || form.formState.errors.due?.message) && <p className="form-error">{formError || form.formState.errors.title?.message || form.formState.errors.folderId?.message || form.formState.errors.requester?.message || form.formState.errors.reason?.message || form.formState.errors.due?.message}</p>}
              <div className="modal-actions"><button className="button-secondary" onClick={closeModal} type="button">Annuler</button><button className="button-primary" type="submit">{modal === "folder" ? editingFolderId ? "Enregistrer les modifications" : "Créer le dossier" : modal === "document" ? editingDocumentId ? "Enregistrer le document" : "Importer et soumettre" : "Enregistrer la demande"}</button></div>
            </form>}
      </Modal>}
      {modal === "role" && <Modal title="Changer de profil de démonstration" subtitle="Le changement de profil local n’est pas une gestion de permission de production." onClose={closeModal}>
        <div className="role-picker">{demoUsers.map((profile) => <button className={`role-option ${selectedProfile.key === profile.key ? "selected" : ""}`} key={profile.key} onClick={() => { setSelectedProfile(profile); window.localStorage.setItem("archivia-demo-profile", profile.key); closeModal(); notify(`Profil de démonstration : ${profile.role}.`); }} type="button"><span className="user-avatar">{profile.initials}</span><span><strong>{profile.name}</strong><small>{profile.role}</small></span>{selectedProfile.key === profile.key && <Check size={16} />}</button>)}</div>
      </Modal>}
      {toast && <div className="toast-message"><CheckCheck size={17} /><span>{toast}</span><button onClick={() => setToast("")} aria-label="Fermer" type="button"><X size={15} /></button></div>}
    </div>
  );
}

function Dashboard({ data, folders, archived, pending, openLoans, organization, fileTheme, order, customModules, language, services, categories: categoryOptions, onOrderChange, onNavigate, onDocument, onFolder, onMoveDocument }: {
  data: DemoState; folders: FolderRecord[]; archived: number; pending: DocumentRecord[]; openLoans: number;
  organization: (typeof organizations)[number]; fileTheme: FileTheme; order: DashboardWidgetKey[];
  customModules: CustomModule[]; language: Language; services: string[]; categories: string[];
  onOrderChange: (order: DashboardWidgetKey[]) => void;
  onNavigate: (view: ViewKey) => void; onDocument: (kind: ModalKind, document?: DocumentRecord) => void;
  onFolder: (folder: FolderRecord) => void;
  onMoveDocument: (documentId: string, folder: FolderRecord) => void;
}) {
  const [draggedWidget, setDraggedWidget] = useState<DashboardWidgetKey | null>(null);
  const monthlyData = Array.from({ length: 12 }, (_, index) => {
    const monthIndex = 11 - index;
    const date = new Date(2026, monthIndex, 1);
    const month = new Intl.DateTimeFormat("fr-FR", { month: "short" }).format(date);
    const count = data.documents.filter((document) => {
      const [day, monthNumber, year] = document.date.split("/").map(Number);
      return day && new Date(year, monthNumber - 1, day).getMonth() === date.getMonth()
        && new Date(year, monthNumber - 1, day).getFullYear() === date.getFullYear()
        && document.status === "Archivé";
    }).length;
    return { month: month.replace(".", ""), count };
  });
  const categoryData = categoryOptions.map((category) => ({ name: category, total: data.documents.filter((document) => document.category === category).length })).filter((item) => item.total).slice(0, 6);
  const departmentData = services.slice(0, 6).map((department) => ({ name: department.replace("Direction ", "Dir. ").replace("générale", "gén."), count: data.folders.filter((folder) => folder.department === department).length }));
  const physicalRecordCount = data.physicalLocations.reduce((sum, location) => (
    sum + location.contents + data.documents.filter((document) => document.physicalLocationId === location.id).length
  ), 0);
  const tasks = [
    { title: "Valider les nouveaux documents", count: pending.length, icon: ClipboardCheck, view: "workflows" as ViewKey, tone: "blue" },
    { title: "Demandes de prêt à examiner", count: data.loans.filter((loan) => loan.status === "En attente").length, icon: ArrowLeftRight, view: "loans" as ViewKey, tone: "amber" },
    { title: "Dossiers ouverts", count: folders.filter((folder) => folder.status === "Ouvert").length, icon: FolderOpen, view: "folders" as ViewKey, tone: "green" },
  ];
  function widgetProps(key: DashboardWidgetKey) {
    return {
      style: { order: order.indexOf(key) },
      onDragOver: (event: React.DragEvent<HTMLElement>) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
      },
      onDrop: (event: React.DragEvent<HTMLElement>) => {
        event.preventDefault();
        const source = event.dataTransfer.getData("text/plain");
        const sourceKey = dashboardWidgetKeys.find((item) => item === source) ?? draggedWidget;
        if (!sourceKey || sourceKey === key) return;
        const nextOrder = order.filter((item) => item !== sourceKey);
        nextOrder.splice(nextOrder.indexOf(key), 0, sourceKey);
        onOrderChange(nextOrder);
        setDraggedWidget(null);
      },
    };
  }
  function widgetHandleProps(key: DashboardWidgetKey) {
    return {
      draggable: true,
      onDragStart: (event: React.DragEvent<HTMLElement>) => {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", key);
        setDraggedWidget(key);
      },
      onDragEnd: () => setDraggedWidget(null),
    };
  }
  return <>
    <div className="welcome-strip"><div><div className="eyebrow">EXERCICE 2026 <span>·</span> VUE ORGANISATIONNELLE</div><h2>Bonjour, votre patrimoine est sous contrôle.</h2><p>Voici les mouvements et éléments à suivre dans votre espace.</p></div><div className="welcome-mark"><Archive size={28} /><span>ESPACE ACTIF</span></div></div>
    <div className="stats-grid">
      <StatCard title="Dossiers" value={formatNumber(folders.length)} note="Données de démonstration" icon={FolderClosed} tone="icon-blue" action={() => onNavigate("folders")} />
      <StatCard title="Documents indexés" value={formatNumber(data.documents.length)} note={`${archived} archivés définitivement`} icon={FileText} tone="icon-slate" action={() => onNavigate("documents")} />
      <StatCard title="À traiter" value={String(pending.length + data.loans.filter((loan) => loan.status === "En attente").length).padStart(2, "0")} note={`${pending.length} documents · ${data.loans.filter((loan) => loan.status === "En attente").length} prêts`} icon={FileClock} tone="icon-amber" action={() => onNavigate("workflows")} />
      <StatCard title="Dossiers physiques" value={formatNumber(physicalRecordCount)} note={`${data.physicalLocations.length} casier(s) · documents liés inclus`} icon={Boxes} tone="icon-green" action={() => onNavigate("physical")} />
    </div>
    <InstitutionModulesPanel organization={organization} data={data} pendingCount={pending.length} onNavigate={onNavigate} />
    {customModules.length > 0 && <CustomModulesPanel modules={customModules} onNavigate={onNavigate} language={language} />}
    <FileExplorerPanel folders={folders} documents={data.documents} theme={fileTheme} onFolder={onFolder} onDocument={(document) => onDocument("details", document)} onMoveDocument={onMoveDocument} />
    <div className="dashboard-reorder-hint"><GripVertical size={14} />Glissez les panneaux pour personnaliser votre tableau de bord.</div>
    <div className="dashboard-grid">
      <section {...widgetProps("trend")} className="panel trend-panel">
        <div className="panel-heading"><div><h3>Activité documentaire</h3><p>Documents archivés · 12 derniers mois</p></div><span className="select-compact">Déc. 2025 – nov. 2026</span><button {...widgetHandleProps("trend")} className="dashboard-widget-handle" aria-label="Déplacer le panneau Activité documentaire" type="button"><GripVertical size={15} /></button></div>
        <div className="chart-area"><ResponsiveContainer width="100%" height="100%"><BarChart data={monthlyData} margin={{ top: 10, right: 6, left: -20, bottom: 0 }}><CartesianGrid vertical={false} stroke="#edf0f4" /><XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#8290a1" }} /><Tooltip cursor={{ fill: "#f3f6f9" }} contentStyle={{ border: "1px solid #e8edf2", borderRadius: 9, fontSize: 12 }} formatter={(value) => [`${value} documents`, "Archivés"]} /><Bar dataKey="count" fill="#183b5b" radius={[4, 4, 0, 0]} maxBarSize={27} /></BarChart></ResponsiveContainer></div>
        <div className="chart-caption"><span><i className="legend-dot navy" />Documents archivés dans le jeu local</span><span>{formatNumber(archived)} <small>documents</small></span></div>
      </section>
      <section {...widgetProps("category")} className="panel category-panel">
        <div className="panel-heading"><div><h3>Répartition par catégorie</h3><p>Documents indexés dans cet espace</p></div><button {...widgetHandleProps("category")} className="dashboard-widget-handle" aria-label="Déplacer le panneau Répartition par catégorie" type="button"><GripVertical size={15} /></button><button className="more-button" onClick={() => onNavigate("reports")} aria-label="Voir les rapports" type="button"><MoreHorizontal size={19} /></button></div>
        <div className="category-chart">
          <div className="donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categoryData} dataKey="total" nameKey="name" innerRadius={45} outerRadius={62} paddingAngle={3} stroke="none">{categoryData.map((item, index) => <Cell key={item.name} fill={chartColors[index % chartColors.length]} />)}</Pie><Tooltip contentStyle={{ border: "1px solid #e8edf2", borderRadius: 9, fontSize: 12 }} /></PieChart></ResponsiveContainer><div className="donut-center"><strong>{formatNumber(data.documents.length)}</strong><small>documents</small></div></div>
          <div className="category-legend">{categoryData.slice(0, 5).map((category, index) => <div key={category.name}><span><i style={{ backgroundColor: chartColors[index] }} />{category.name}</span><strong>{category.total}</strong></div>)}</div>
        </div>
      </section>
      <section {...widgetProps("tasks")} className="panel tasks-panel">
        <div className="panel-heading"><div><h3>Mes tâches</h3><p>Suivi des actions à réaliser</p></div><button {...widgetHandleProps("tasks")} className="dashboard-widget-handle" aria-label="Déplacer le panneau Mes tâches" type="button"><GripVertical size={15} /></button><button className="text-button" onClick={() => onNavigate("workflows")} type="button">Tout voir <ChevronRight size={14} /></button></div>
        <div className="task-list">{tasks.map(({ title, count, icon: Icon, view, tone }) => <button className="task-row" key={title} onClick={() => onNavigate(view)} type="button"><span className={`task-icon ${tone}`}><Icon size={17} /></span><span className="task-title">{title}</span><strong>{String(count).padStart(2, "0")}</strong><ChevronRight size={15} /></button>)}</div>
        <button className="task-footer" onClick={() => onNavigate("loans")} type="button"><Clock3 size={15} /><span>{openLoans} prêts actuellement en circulation</span><ChevronRight size={15} /></button>
      </section>
      <section {...widgetProps("department")} className="panel department-panel">
        <div className="panel-heading"><div><h3>Dossiers par direction</h3><p>Volume de dossiers actifs</p></div><button {...widgetHandleProps("department")} className="dashboard-widget-handle" aria-label="Déplacer le panneau Dossiers par direction" type="button"><GripVertical size={15} /></button><button className="more-button" onClick={() => onNavigate("reports")} aria-label="Voir les rapports" type="button"><MoreHorizontal size={19} /></button></div>
        <div className="department-bars">{departmentData.map((department) => <div className="department-bar-row" key={department.name}><span title={department.name}>{department.name}</span><div className="mini-bar"><i style={{ width: `${Math.min(100, department.count * 14)}%` }} /></div><strong>{department.count}</strong></div>)}</div>
      </section>
      <section {...widgetProps("recent")} className="panel recent-panel">
        <div className="panel-heading"><div><h3>Documents récemment ajoutés</h3><p>Dernières entrées dans le fonds documentaire</p></div><button {...widgetHandleProps("recent")} className="dashboard-widget-handle" aria-label="Déplacer le panneau Documents récents" type="button"><GripVertical size={15} /></button><button className="text-button" onClick={() => onNavigate("documents")} type="button">Bibliothèque <ChevronRight size={14} /></button></div>
        <div className="recent-list">{data.documents.slice(0, 4).map((document) => <button className="recent-row" onClick={() => onDocument("details", document)} key={document.id} type="button"><span className={`file-icon ${document.fileName.endsWith(".xlsx") ? "excel" : "pdf"}`}><FileText size={17} /></span><span className="recent-title"><strong>{document.title}</strong><small>{document.reference} · {document.category}</small></span><span className={`status-pill ${document.status === "Archivé" ? "status-green" : "status-amber"}`}>{document.status}</span><span className="recent-date">{document.date}</span></button>)}</div>
      </section>
      <section {...widgetProps("activity")} className="panel activity-panel">
        <div className="panel-heading"><div><h3>Activité récente</h3><p>Les dernières opérations documentaires</p></div><button {...widgetHandleProps("activity")} className="dashboard-widget-handle" aria-label="Déplacer le panneau Activité récente" type="button"><GripVertical size={15} /></button><button className="text-button" onClick={() => onNavigate("audit")} type="button">Journal complet <ChevronRight size={14} /></button></div>
        <div className="activity-list">{data.activities.slice(0, 4).map((item, index) => <div className="activity-row" key={`${item.subject}-${index}`}><span className={`activity-avatar avatar-${index % 4}`}>{initials(item.actor)}</span><p><strong>{item.actor}</strong> {item.action}<br /><b>{item.subject}</b></p><time>{item.time}</time></div>)}</div>
      </section>
    </div>
  </>;
}

function CustomModulesPanel({ modules, onNavigate, language }: {
  modules: CustomModule[]; onNavigate: (view: ViewKey) => void; language: Language;
}) {
  return <section className="custom-modules-panel panel">
    <div className="panel-heading"><div><h3>{localizedText(language, "Modules personnalisés", "Custom modules", "الوحدات المخصصة")}</h3><p>{localizedText(language, "Raccourcis configurés pour cette organisation.", "Shortcuts configured for this organization.", "اختصارات مهيأة لهذه المؤسسة.")}</p></div><Settings2 size={16} /></div>
    <div className="sector-module-grid">{modules.map((module) => <button className="sector-module" key={module.id} onClick={() => onNavigate(module.view)} type="button"><strong>{module.label}</strong><span>{module.description}</span><ChevronRight size={14} /></button>)}</div>
  </section>;
}

function FileExplorerPanel({ folders, documents, theme, onFolder, onDocument, onMoveDocument }: {
  folders: FolderRecord[]; documents: DocumentRecord[]; theme: FileTheme;
  onFolder: (folder: FolderRecord) => void; onDocument: (document: DocumentRecord) => void;
  onMoveDocument: (documentId: string, folder: FolderRecord) => void;
}) {
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  return <section className="file-explorer panel" data-file-theme={theme}>
    <div className="file-explorer-toolbar">
      <div className="file-window-controls" aria-hidden="true"><i /><i /><i /></div>
      <div className="file-breadcrumb"><HardDrive size={14} /> Archives <ChevronRight size={13} /> {folders[0]?.department ?? "Espace documentaire"}</div>
      <span className="file-view-label">{theme === "mac" ? "Finder" : theme === "windows" ? "Explorateur de fichiers" : "Fichiers"}</span>
    </div>
    <div className="file-explorer-heading"><div><h3>Vos dossiers et fichiers</h3><p>Présentation inspirée des explorateurs de bureau · sélectionnez un élément pour l’ouvrir.</p></div><span className="file-item-count">{Math.min(6, folders.length) + Math.min(6, documents.length)} éléments affichés</span></div>
    <div className="file-explorer-grid">
      {folders.slice(0, 6).map((folder) => <button
        className={`desktop-item folder-item ${dropTarget === folder.id ? "drop-target" : ""}`}
        key={folder.id}
        onClick={() => onFolder(folder)}
        onDragOver={(event) => { if (event.dataTransfer.types.includes("text/plain")) event.preventDefault(); }}
        onDragEnter={() => setDropTarget(folder.id)}
        onDragLeave={() => setDropTarget(null)}
        onDrop={(event) => {
          event.preventDefault();
          const documentId = event.dataTransfer.getData("text/plain");
          if (documentId) onMoveDocument(documentId, folder);
          setDropTarget(null);
        }}
        type="button"
      ><FolderOpen size={31} /><strong>{folder.title}</strong><small>{folder.reference}</small></button>)}
      {documents.slice(0, 6).map((document) => <button
        className="desktop-item document-item"
        key={document.id}
        draggable
        onDragStart={(event) => { event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", document.id); }}
        onClick={() => onDocument(document)}
        type="button"
      ><File size={29} /><strong>{document.title}</strong><small>{document.reference} · {document.version}</small></button>)}
      {!folders.length && !documents.length && <div className="empty-documents">Aucun élément dans cet espace.</div>}
    </div>
  </section>;
}

function InstitutionModulesPanel({ organization, data, pendingCount, onNavigate }: {
  organization: (typeof organizations)[number]; data: DemoState; pendingCount: number;
  onNavigate: (view: ViewKey) => void;
}) {
  const [selectedParcel, setSelectedParcel] = useState("P-014");
  const modules = organization.specialization === "municipal"
    ? [
      { title: "État civil", description: "Naissances, mariages, décès, rectifications et copies d’actes.", view: "documents" as ViewKey },
      { title: "Foncier & patrimoine", description: "Parcelles, cadastre, plans, permis et historique des dossiers.", view: "folders" as ViewKey },
      { title: "Conseil & délibérations", description: "Procès-verbaux, arrêtés municipaux et décisions.", view: "documents" as ViewKey },
      { title: "Courriers citoyens", description: "Demandes suivies, courriers entrants et sortants.", view: "workflows" as ViewKey },
      { title: "Finances & marchés", description: "Budgets, marchés publics, contrats et pièces justificatives.", view: "reports" as ViewKey },
      { title: "Ressources humaines", description: "Archives communales avec espace nominatif distinct.", view: "nominative" as ViewKey },
    ]
    : organization.specialization === "health"
      ? [
        { title: "Archives sanitaires", description: "Rapports, politiques de santé et documents administratifs.", view: "documents" as ViewKey },
        { title: "Circuits administratifs", description: `${pendingCount} document(s) en attente de validation.`, view: "workflows" as ViewKey },
        { title: "Personnel médical", description: "Dossiers individuels à conserver dans l’espace nominatif séparé.", view: "nominative" as ViewKey },
        { title: "Centres & conventions", description: "Documents de fonctionnement et partenariats.", view: "folders" as ViewKey },
      ]
      : organization.specialization === "education"
        ? [
          { title: "Archives scolaires", description: "Établissements, examens, diplômes et registres.", view: "documents" as ViewKey },
          { title: "Établissements", description: "Répertoire et dossiers administratifs des structures.", view: "organizations" as ViewKey },
          { title: "Circuits de validation", description: `${pendingCount} document(s) en attente de validation.`, view: "workflows" as ViewKey },
        ]
        : [
          { title: "Archives budgétaires", description: "Budgets, fiscalité, comptabilité et finances.", view: "documents" as ViewKey },
          { title: "Marchés & contrats", description: "Dossiers de commande publique et conventions.", view: "folders" as ViewKey },
          { title: "Conservation", description: "Échéances et règles de conservation documentaire.", view: "retention" as ViewKey },
        ];

  return <section className={`institution-panel panel institution-${organization.specialization}`}>
    <div className="institution-heading"><div><span className="eyebrow">MODULES MÉTIERS · {organization.sector.toUpperCase()}</span><h3>Un socle commun, adapté à votre institution</h3><p>Référentiels et circuits de travail proposés pour cet espace de démonstration.</p></div><span className="institution-mark"><Building2 size={19} /></span></div>
    {organization.specialization === "health" && <>
      <div className="institution-metrics">
        <div><strong>{formatNumber(data.documents.length)}</strong><span>Archives documentaires</span></div>
        <div><strong>{pendingCount}</strong><span>En attente de validation</span></div>
        <div><strong>{formatNumber(data.folders.length)}</strong><span>Dossiers de l’espace santé</span></div>
      </div>
      <div className="institution-subheading"><div><h4>Répertoire des établissements sanitaires</h4><p>Structures et coordonnées de démonstration en République centrafricaine</p></div><button className="text-button" onClick={() => onNavigate("organizations")} type="button">Répertoire <ChevronRight size={14} /></button></div>
      <div className="registry-list">
        {[
          ["Centre hospitalier universitaire de Bangui", "Hôpital · Bangui, RCA", "Fiche, autorisations, rapports et inspections"],
          ["Centre de santé de Bimbo", "Centre de santé · Bimbo, RCA", "Documents de fonctionnement et correspondances"],
          ["Direction régionale sanitaire de l’Ombella-M’Poko", "Direction régionale · Bimbo, RCA", "Rapports sanitaires et conventions"],
        ].map(([name, location, detail]) => <div className="registry-row" key={name}><span className="registry-icon"><Building2 size={16} /></span><span><strong>{name}</strong><small>{location} · {detail}</small></span><ChevronRight size={15} /></div>)}
      </div>
    </>}
    {organization.specialization === "municipal" && <>
      <div className="institution-metrics">
        <div><strong>{formatNumber(data.folders.length + data.documents.length)}</strong><span>Total dossiers & archives</span></div>
        <div><strong>{data.folders.filter((folder) => folder.category === "Patrimoine").length}</strong><span>Dossiers fonciers indexés</span></div>
        <div><strong>{pendingCount}</strong><span>Demandes / validations en attente</span></div>
      </div>
      <div className="institution-subheading"><div><h4>Répertoire communal</h4><p>Structures et adresses de démonstration · fiches numériques séparées</p></div><button className="text-button" onClick={() => onNavigate("organizations")} type="button">Organisations <ChevronRight size={14} /></button></div>
      <div className="registry-list">
        {[
          ["Mairie du 1er arrondissement", "Avenue de l’Indépendance · Bangui, RCA", "Fiche administrative, actes et correspondances"],
          ["Mairie du 3e arrondissement", "Quartier Castors · Bangui, RCA", "Foncier, délibérations et autorisations"],
          ["Mairie de Bimbo", "Centre-ville · Bimbo, RCA", "Services municipaux et demandes citoyennes"],
        ].map(([name, location, detail]) => <div className="registry-row" key={name}><span className="registry-icon"><Building2 size={16} /></span><span><strong>{name}</strong><small>{location} · {detail}</small></span><ChevronRight size={15} /></div>)}
      </div>
      <div className="municipal-overview">
        <div className="municipal-module-grid">{modules.map((module) => <button className="municipal-module" key={module.title} onClick={() => onNavigate(module.view)} type="button"><strong>{module.title}</strong><span>{module.description}</span><ChevronRight size={14} /></button>)}</div>
        <section className="parcel-map-card">
          <div className="institution-subheading"><div><h4>Carte documentaire foncière</h4><p>Maquette de parcelles · {selectedParcel} sélectionnée</p></div><MapPinned size={17} /></div>
          <div className="parcel-map" role="group" aria-label="Sélectionner une parcelle de démonstration">
            {["P-014", "P-015", "P-022", "P-031", "P-040", "P-041", "P-054", "P-061", "P-072"].map((parcel, index) => <button key={parcel} className={selectedParcel === parcel ? "selected" : ""} onClick={() => setSelectedParcel(parcel)} type="button" aria-label={`Parcelle ${parcel}`}><span>{index % 3 === 1 ? "Bâti" : "Zone"}</span>{parcel}</button>)}
          </div>
          <small className="map-demo-note">Aperçu interactif local uniquement · PostGIS et MapLibre ne sont pas connectés.</small>
        </section>
      </div>
    </>}
    {!["health", "municipal"].includes(organization.specialization) && <div className="sector-module-grid">{modules.map((module) => <button className="sector-module" key={module.title} onClick={() => onNavigate(module.view)} type="button"><strong>{module.title}</strong><span>{module.description}</span><ChevronRight size={14} /></button>)}</div>}
    {organization.specialization === "health" && <div className="sector-module-grid">{modules.map((module) => <button className="sector-module" key={module.title} onClick={() => onNavigate(module.view)} type="button"><strong>{module.title}</strong><span>{module.description}</span><ChevronRight size={14} /></button>)}</div>}
    <div className="institution-safety"><ShieldCheck size={15} /><span>Les dossiers individuels (personnel, santé ou état civil nominatif) doivent rester dans un espace distinct avec des habilitations renforcées. Les profils de cette démo ne constituent pas un contrôle d’accès.</span></div>
  </section>;
}

function NominativeSpacePage({ allowed, records, attachments, trace, services, onCreate, onArchive, onOpen }: {
  allowed: boolean;
  records: NominativeRecord[];
  attachments: ArchivedAttachment[];
  trace: TraceRecord[];
  services: string[];
  onCreate: (record: Omit<NominativeRecord, "id" | "reference" | "createdAt" | "createdBy">) => void;
  onArchive: (recordId: string, title: string, file: File) => Promise<void>;
  onOpen: (attachment: ArchivedAttachment) => Promise<Blob | null>;
}) {
  const [openedFile, setOpenedFile] = useState<{ id: string; url: string } | null>(null);
  const [uploadErrors, setUploadErrors] = useState<Record<string, string>>({});
  useEffect(() => () => {
    if (openedFile) URL.revokeObjectURL(openedFile.url);
  }, [openedFile]);

  if (!allowed) return <div className="nominative-access-denied panel"><LockKeyhole size={25} /><strong>Accès de démonstration non autorisé</strong><span>Ce profil ne peut pas ouvrir l’espace nominatif. En production, cette restriction doit être appliquée et vérifiée côté serveur.</span></div>;

  function createRecord(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    onCreate({
      personName: String(formData.get("personName") ?? "").trim(),
      service: String(formData.get("service") ?? "").trim(),
      recordType: String(formData.get("recordType") ?? "").trim(),
    });
    event.currentTarget.reset();
  }

  async function showAttachment(attachment: ArchivedAttachment) {
    const file = await onOpen(attachment);
    if (file) setOpenedFile({ id: attachment.id, url: URL.createObjectURL(file) });
  }

  return <div className="nominative-workspace">
    <section className="nominative-space panel">
      <div className="nominative-space-icon"><LockKeyhole size={22} /></div>
      <div><span className="eyebrow">ESPACE DISTINCT · CONFIDENTIALITÉ RENFORCÉE</span><h3>Dossiers nominatifs</h3><p>Dossiers individuels séparés des archives administratives de l’organisation active.</p></div>
      <div className="nominative-policy"><ShieldCheck size={17} /><span><strong>Habilitations et traçabilité</strong> L’accès de démonstration est réservé aux profils d’administration et d’archives. Les créations, consultations et archivages sont journalisés dans cet espace distinct.</span></div>
      <div className="settings-note"><LockKeyhole size={16} /><span><strong>Ne pas utiliser de données personnelles réelles dans cette démonstration.</strong><br />Les documents et métadonnées restent dans le navigateur (IndexedDB/localStorage) sans chiffrement applicatif ni contrôle serveur. Une mise en production exige authentification, autorisations serveur, chiffrement et politique de conservation.</span></div>
    </section>
    <section className="panel nominative-records-panel">
      <div className="panel-heading"><div><h3>Créer un dossier nominatif</h3><p>Collectez uniquement les informations nécessaires au classement.</p></div><span className="status-pill status-amber"><LockKeyhole size={12} /> Accès restreint en démo</span></div>
      <form className="nominative-create-form" onSubmit={createRecord}>
        <label>Nom du dossier / agent<input name="personName" required maxLength={120} placeholder="Nom fictif ou référence interne" /></label>
        <label>Service responsable<select name="service" required defaultValue=""><option value="" disabled>Sélectionner un service</option>{services.map((department) => <option key={department}>{department}</option>)}</select></label>
        <label>Type de dossier<select name="recordType" defaultValue="Dossier administratif"><option>Dossier administratif</option><option>Personnel médical</option><option>État civil nominatif</option><option>Contrat et affectation</option><option>Autre dossier confidentiel</option></select></label>
        <button className="button-primary" type="submit"><Plus size={15} />Créer le dossier</button>
      </form>
      <div className="nominative-record-list">{records.map((record) => {
        const recordAttachments = attachments.filter((item) => item.parentId === record.id);
        return <article className="nominative-record-card" key={record.id}>
          <div className="nominative-record-heading"><span className="nominative-space-icon"><LockKeyhole size={17} /></span><div><h4>{record.personName}</h4><small>{record.reference} · {record.recordType} · {record.service}</small></div><span className="status-pill status-gray">{recordAttachments.length} pièce(s)</span></div>
          <div className="nominative-record-meta"><span>Créé par {record.createdBy}</span><time>{record.createdAt}</time></div>
          <form className="subsidiary-file-form" onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const formData = new FormData(form);
            const file = formData.get("file");
            if (file && typeof file !== "string" && file.size > 0) {
              setUploadErrors((current) => ({ ...current, [record.id]: "" }));
              void onArchive(record.id, String(formData.get("title") ?? ""), file);
              form.reset();
            } else {
              setUploadErrors((current) => ({ ...current, [record.id]: "Sélectionnez un fichier valide avant l’archivage." }));
            }
          }}>
            <label>Intitulé du document<input name="title" maxLength={160} placeholder="Ex. Décision d’affectation" /></label>
            <label className="subsidiary-upload">Fichier à archiver<input name="file" type="file" required accept=".pdf,.jpg,.jpeg,.png,.tif,.tiff,application/pdf,image/jpeg,image/png,image/tiff" /></label>
            <button className="button-secondary" type="submit"><Upload size={15} />Archiver en espace nominatif</button>
          </form>
          {uploadErrors[record.id] && <p className="form-error">{uploadErrors[record.id]}</p>}
          {recordAttachments.map((attachment) => <div className="archived-attachment-row" key={attachment.id}><FileText size={15} /><span><strong>{attachment.title}</strong><small>{attachment.reference} · {attachment.fileName} · {attachment.archivedAt} · {attachment.archivedBy}</small></span><button className="text-button" onClick={() => void showAttachment(attachment)} type="button">Consulter</button></div>)}
          {openedFile && recordAttachments.some((item) => item.id === openedFile.id) && <div className="attachment-preview"><a href={openedFile.url} target="_blank" rel="noreferrer">Ouvrir le fichier dans un nouvel onglet</a><iframe src={openedFile.url} title="Aperçu du document nominatif" /></div>}
        </article>;
      })}</div>
      {!records.length && <div className="empty-documents">Aucun dossier nominatif n’est enregistré dans cette organisation.</div>}
    </section>
    <section className="panel nominative-trace-panel">
      <div className="panel-heading"><div><h3><History size={15} /> Journal de traçabilité nominatif</h3><p>Journal séparé du journal général de l’administration.</p></div></div>
      {trace.length ? trace.slice(0, 30).map((event) => <div className="trace-row" key={event.id}><span>{event.actor}</span><strong>{event.action}</strong><span>{event.subject}</span><time>{event.time}</time></div>) : <div className="empty-documents">Les créations, archivages et consultations seront consignés ici.</div>}
    </section>
  </div>;
}

function FilterBar({ query, department, setDepartment, status, setStatus, services }: {
  query?: string; department: string; setDepartment: (value: string) => void; status: string; setStatus: (value: string) => void; services: string[];
}) {
  return <div className="filter-bar"><div className="filter-search"><Search size={15} /><span>{query ? `Filtre actif : « ${query} »` : "Rechercher dans les résultats"}</span></div><label><SlidersHorizontal size={14} /><select value={department} onChange={(event) => setDepartment(event.target.value)}><option>Tous les services</option>{services.map((departmentName) => <option key={departmentName}>{departmentName}</option>)}</select></label><label><span>Statut</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option>Tous les statuts</option><option>Ouvert</option><option>Clôturé</option><option>Archivé</option><option>En attente</option><option>Correction demandée</option></select></label></div>;
}

function FoldersPage({ folders, documents, theme, department, setDepartment, status, setStatus, services, onDetails, onDocument, onMoveDocument }: {
  folders: FolderRecord[]; documents: DocumentRecord[]; theme: FileTheme;
  department: string; setDepartment: (value: string) => void; status: string; setStatus: (value: string) => void;
  services: string[];
  onDetails: (folder: FolderRecord) => void; onDocument: (document: DocumentRecord) => void;
  onMoveDocument: (documentId: string, folder: FolderRecord) => void;
}) {
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const selectedFolder = folders.find((folder) => folder.id === selectedFolderId);
  const folderDocuments = documents.filter((document) => document.folderId === selectedFolderId);
  return <>
    <div className="list-summary"><div className="summary-count"><strong>{selectedFolder ? folderDocuments.length : folders.length}</strong><span>{selectedFolder ? "fichiers dans ce dossier" : "dossiers affichés"}</span></div><span className="summary-separator" /><span className="summary-muted">Explorateur documentaire · glissez un fichier sur un dossier pour le classer</span></div>
    <section className="file-explorer panel folder-browser" data-file-theme={theme}>
      <div className="file-explorer-toolbar">
        <div className="file-window-controls" aria-hidden="true"><i /><i /><i /></div>
        <div className="file-breadcrumb"><HardDrive size={14} /> Archives <ChevronRight size={13} /> {selectedFolder ? <><button onClick={() => setSelectedFolderId(null)} type="button">Dossiers</button><ChevronRight size={13} />{selectedFolder.title}</> : "Dossiers"}</div>
        <span className="file-view-label">{theme === "mac" ? "Finder" : theme === "windows" ? "Explorateur de fichiers" : "Fichiers"}</span>
      </div>
      <div className="file-explorer-heading"><div><h3>{selectedFolder?.title ?? "Dossiers et fichiers"}</h3><p>{selectedFolder ? `${selectedFolder.reference} · ${selectedFolder.department} · cliquez sur un fichier pour le lire` : "Ouvrez un dossier pour consulter ses fichiers, ou déposez un fichier dessus pour le classer."}</p></div><span className="file-item-count">{selectedFolder ? `${folderDocuments.length} fichiers` : `${folders.length} dossiers`}</span></div>
      {!selectedFolder && <FilterBar department={department} setDepartment={setDepartment} status={status} setStatus={setStatus} services={services} />}
      <div className="file-explorer-grid folder-explorer-grid">
        {!selectedFolder && folders.map((folder) => <button
          className={`desktop-item folder-item ${dropTarget === folder.id ? "drop-target" : ""}`}
          key={folder.id}
          onClick={() => setSelectedFolderId(folder.id)}
          onDragOver={(event) => { if (event.dataTransfer.types.includes("text/plain")) event.preventDefault(); }}
          onDragEnter={() => setDropTarget(folder.id)}
          onDragLeave={() => setDropTarget(null)}
          onDrop={(event) => {
            event.preventDefault();
            const documentId = event.dataTransfer.getData("text/plain");
            if (documentId) onMoveDocument(documentId, folder);
            setDropTarget(null);
          }}
          type="button"
        ><FolderOpen size={34} /><strong>{folder.title}</strong><small>{folder.reference} · {folder.category}</small></button>)}
        {selectedFolder && folderDocuments.map((document) => <button
          className="desktop-item document-item"
          key={document.id}
          draggable
          onDragStart={(event) => { event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", document.id); }}
          onClick={() => onDocument(document)}
          type="button"
        ><File size={31} /><strong>{document.title}</strong><small>{document.reference} · {document.version} · {document.status}</small></button>)}
        {!selectedFolder && !folders.length && <div className="empty-documents">Aucun dossier ne correspond à ces critères.</div>}
        {selectedFolder && !folderDocuments.length && <div className="empty-documents">Aucun fichier associé à ce dossier.</div>}
      </div>
      {selectedFolder && <div className="file-folder-actions"><button className="button-secondary" onClick={() => onDetails(selectedFolder)} type="button"><Eye size={15} />Détails du dossier</button><button className="button-secondary" onClick={() => setSelectedFolderId(null)} type="button"><ChevronLeft size={15} />Retour aux dossiers</button></div>}
    </section>
  </>;
}

function DocumentsPage({ documents, folders, department, setDepartment, status, setStatus, services, physicalLocations, onDetails }: {
  documents: DocumentRecord[]; folders: FolderRecord[]; department: string; setDepartment: (value: string) => void; status: string; setStatus: (value: string) => void;
  services: string[]; physicalLocations: PhysicalLocationRecord[];
  onDetails: (document: DocumentRecord) => void;
}) {
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(documents.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageRows = documents.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const waiting = documents.filter((document) => document.status === "En attente").length;
  return <>
    <div className="list-summary"><div className="summary-count"><strong>{documents.length}</strong><span>documents</span></div><span className="summary-separator" /><span className="summary-muted">{waiting} en attente de traitement · {folders.length} dossiers liés</span></div>
    <section className="panel data-panel"><FilterBar department={department} setDepartment={setDepartment} status={status} setStatus={setStatus} services={services} /><div className="table-scroll"><table><thead><tr><th>Document</th><th>Catégorie</th><th>Dossier associé</th><th>Date / Version</th><th>Emplacement physique</th><th>Confidentialité</th><th>Statut</th><th /></tr></thead><tbody>
      {pageRows.map((document) => <tr key={document.id}><td><button className="table-main-cell document-cell" onClick={() => onDetails(document)} type="button"><span className="file-icon pdf"><FileText size={16} /></span><span><strong>{document.title}</strong><small>{document.reference}</small></span></button></td><td>{document.category}</td><td><span className="folder-link">{folders.find((folder) => folder.id === document.folderId)?.title ?? "Document non classé"}</span></td><td>{document.date}<small className="cell-subline">{document.version}</small></td><td>{physicalLocations.find((location) => location.id === document.physicalLocationId)?.code ?? <span className="cell-subline">Numérique uniquement</span>}</td><td><span className={`confidentiality ${document.confidentiality === "Confidentiel" ? "confidential" : ""}`}><LockKeyhole size={12} />{document.confidentiality}</span></td><td><span className={`status-pill ${document.status === "Archivé" ? "status-green" : document.status === "En attente" ? "status-amber" : "status-red"}`}>{document.status}</span></td><td><button className="row-action" onClick={() => onDetails(document)} aria-label={`Consulter ${document.title}`} type="button"><Eye size={16} /></button></td></tr>)}
      {!documents.length && <tr><td className="empty-row" colSpan={8}>Aucun document ne correspond à ces critères.</td></tr>}
    </tbody></table></div><div className="table-footer"><span>{documents.length ? `Affichage de ${(currentPage - 1) * pageSize + 1} à ${Math.min(currentPage * pageSize, documents.length)} sur ${documents.length}` : "Aucun document"}</span><div><button onClick={() => setPage(currentPage - 1)} disabled={currentPage === 1} aria-label="Page précédente" type="button"><ChevronLeft size={15} /></button><span>{currentPage} / {pageCount}</span><button onClick={() => setPage(currentPage + 1)} disabled={currentPage === pageCount} aria-label="Page suivante" type="button"><ChevronRight size={15} /></button></div></div></section>
    {waiting > 0 && <div className="inline-notice"><ClipboardCheck size={17} /><span><strong>{waiting} document(s)</strong> attendent une décision de validation.</span><span>Accédez au centre depuis le menu latéral.</span></div>}
  </>;
}

function SearchPage({ query, setQuery, department, setDepartment, status, setStatus, documents, folders, services, onOpenDocument, onOpenFolder }: {
  query: string; setQuery: (value: string) => void; department: string; setDepartment: (value: string) => void; status: string; setStatus: (value: string) => void; documents: DocumentRecord[]; folders: FolderRecord[];
  services: string[];
  onOpenDocument: (document: DocumentRecord) => void; onOpenFolder: (folder: FolderRecord) => void;
}) {
  return <div className="search-page">
    <section className="search-hero panel"><div className="search-hero-icon"><FileSearch size={23} /></div><h3>Interrogez votre fonds documentaire</h3><p>La recherche est exécutée localement dans les dossiers et métadonnées de cet espace de démonstration.</p><div className="search-large"><Search size={19} /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Référence, titre, catégorie, service…" /><kbd>↵</kbd></div><div className="search-suggestions"><span>Suggestions :</span>{["marché", "budget", "convention", "trésor"].map((item) => <button key={item} onClick={() => setQuery(item)} type="button">{item}</button>)}</div></section>
    <div className="search-filter-bar"><FilterBar query={query} department={department} setDepartment={setDepartment} status={status} setStatus={setStatus} services={services} /></div>
    {query && <div className="search-results"><div className="results-heading"><h3>Résultats de recherche</h3><span>{documents.length + folders.length} résultat(s) dans les données locales</span></div>
      {documents.length > 0 && <section className="panel search-result-panel"><div className="result-group-title"><FileText size={16} />Documents <span>{documents.length}</span></div>{documents.slice(0, 12).map((document) => <button className="search-result-row" onClick={() => onOpenDocument(document)} key={document.id} type="button"><span className="file-icon pdf"><FileText size={15} /></span><span><strong>{document.title}</strong><small>{document.reference} · {document.category} · {document.department}</small></span><span className={`status-pill ${document.status === "Archivé" ? "status-green" : "status-amber"}`}>{document.status}</span><ChevronRight size={16} /></button>)}</section>}
      {folders.length > 0 && <section className="panel search-result-panel"><div className="result-group-title"><FolderOpen size={16} />Dossiers <span>{folders.length}</span></div>{folders.slice(0, 10).map((folder) => <button className="search-result-row" onClick={() => onOpenFolder(folder)} key={folder.id} type="button"><span className="folder-search-icon"><FolderOpen size={16} /></span><span><strong>{folder.title}</strong><small>{folder.reference} · {folder.category} · {folder.department}</small></span><span className="status-pill status-blue">{folder.status}</span><ChevronRight size={16} /></button>)}</section>}
      {!documents.length && !folders.length && <div className="empty-search"><FileSearch size={28} /><strong>Aucun résultat</strong><span>Essayez une autre référence, un titre ou un service.</span></div>}
    </div>}
    {!query && <div className="search-tip"><ShieldCheck size={17} />Les résultats sont fictifs et restent dans ce navigateur. Les profils de présentation ne protègent pas les données.</div>}
  </div>;
}

function PhysicalPage({ loans, locations, documents, canManage, onCreateLocation, onDeleteLocation, onDocument }: {
  loans: DemoState["loans"]; locations: PhysicalLocationRecord[]; documents: DocumentRecord[]; canManage: boolean;
  onCreateLocation: (values: Omit<PhysicalLocationRecord, "id" | "contents">) => boolean;
  onDeleteLocation: (locationId: string) => boolean;
  onDocument: (document: DocumentRecord) => void;
}) {
  const [activeLocationId, setActiveLocationId] = useState("");
  const [locationQuery, setLocationQuery] = useState("");
  const [newLocation, setNewLocation] = useState({ code: "", place: "", responsible: "", capacity: "" });
  const shown = locations.filter((location) => `${location.code} ${location.place} ${location.responsible}`.toLowerCase().includes(locationQuery.toLowerCase()));
  const activeLocation = locations.find((location) => location.id === activeLocationId) ?? shown[0] ?? locations[0];
  const linkedDocuments = activeLocation ? documents.filter((document) => document.physicalLocationId === activeLocation.id) : [];
  const occupiedFor = (location: PhysicalLocationRecord) => location.contents + documents.filter((document) => document.physicalLocationId === location.id).length;
  const occupiedCapacity = locations.reduce((sum, location) => sum + occupiedFor(location), 0);
  const totalCapacity = locations.reduce((sum, location) => sum + location.capacity, 0);
  const activeLoans = loans.filter((loan) => loan.status === "En circulation" || loan.status === "En retard").length;
  function submitLocation(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const created = onCreateLocation({ ...newLocation, capacity: Number(newLocation.capacity) });
    if (created) {
      setActiveLocationId("");
      setNewLocation({ code: "", place: "", responsible: "", capacity: "" });
    }
  }
  return <>
    <div className="physical-metrics"><div className="physical-metric"><span className="metric-square navy"><Archive size={17} /></span><span><strong>{locations.length}</strong><small>emplacements</small></span></div><div className="physical-metric"><span className="metric-square green"><Boxes size={17} /></span><span><strong>{occupiedCapacity}</strong><small>dossiers et documents</small></span></div><div className="physical-metric"><span className="metric-square amber"><ArrowLeftRight size={17} /></span><span><strong>{activeLoans}</strong><small>prêts actifs</small></span></div><div className="physical-metric"><span className="metric-square slate"><HardDrive size={17} /></span><span><strong>{totalCapacity ? Math.round(occupiedCapacity / totalCapacity * 100) : 0} %</strong><small>capacité occupée</small></span></div></div>
    <div className="physical-layout"><section className="panel location-panel"><div className="panel-heading"><div><h3>Inventaire des emplacements</h3><p>CASIERS DE L’ORGANISATION ACTIVE</p></div></div><label className="location-search"><Search size={15} /><input value={locationQuery} onChange={(event) => setLocationQuery(event.target.value)} placeholder="Rechercher un casier, lieu ou responsable…" /></label><div className="location-list">{shown.map((location) => {
      const occupied = occupiedFor(location);
      const percent = Math.min(occupied / location.capacity * 100, 100);
      return <button className={`location-row ${activeLocation?.id === location.id ? "selected" : ""}`} key={location.id} onClick={() => setActiveLocationId(location.id)} type="button"><span className="box-symbol"><PackageOpen size={17} /></span><span className="location-row-copy"><strong>Casier {location.code}</strong><small>{location.place} · {location.responsible}</small></span><span className="location-capacity"><span><i style={{ width: `${percent}%` }} /></span><small>{occupied} / {location.capacity}</small></span><ChevronRight size={15} /></button>;
    })}{!shown.length && <div className="empty-row">Aucun emplacement trouvé.</div>}</div>
      {canManage && <form className="physical-create-form" onSubmit={submitLocation}><strong>Ajouter un casier</strong><div className="physical-create-grid"><label>Code<input required maxLength={24} value={newLocation.code} onChange={(event) => setNewLocation({ ...newLocation, code: event.target.value })} placeholder="Ex. B-09" /></label><label>Capacité<input required min="1" step="1" type="number" value={newLocation.capacity} onChange={(event) => setNewLocation({ ...newLocation, capacity: event.target.value })} placeholder="Ex. 40" /></label><label>Emplacement<input required maxLength={100} value={newLocation.place} onChange={(event) => setNewLocation({ ...newLocation, place: event.target.value })} placeholder="Salle, rayon, étagère…" /></label><label>Responsable<input required maxLength={80} value={newLocation.responsible} onChange={(event) => setNewLocation({ ...newLocation, responsible: event.target.value })} placeholder="Nom du responsable" /></label></div><button className="button-primary" type="submit"><Plus size={15} />Créer le casier</button></form>}
      <div className="location-note"><LockKeyhole size={14} />Les quantités de départ proviennent de l’inventaire fictif; les documents liés sont comptés en plus.</div></section>
      <section className="panel location-detail">{activeLocation ? <>
        <div className="location-map-header"><div><div className="eyebrow">EMPLACEMENT SÉLECTIONNÉ</div><h3>Casier {activeLocation.code}</h3></div><span className={`status-pill ${occupiedFor(activeLocation) >= activeLocation.capacity ? "status-red" : occupiedFor(activeLocation) / activeLocation.capacity >= .8 ? "status-amber" : "status-green"}`}>{occupiedFor(activeLocation) >= activeLocation.capacity ? "Plein" : occupiedFor(activeLocation) / activeLocation.capacity >= .8 ? "Presque plein" : "Disponible"}</span></div>
        <div className="location-crumb"><span>{activeLocation.place}</span><ChevronRight size={14} /><strong>{activeLocation.code}</strong></div>
        <div className="location-details-grid"><div><small>Occupation</small><strong>{occupiedFor(activeLocation)} <span>/ {activeLocation.capacity} unités</span></strong></div><div><small>Taux d’occupation</small><strong>{Math.min(Math.round(occupiedFor(activeLocation) / activeLocation.capacity * 100), 100)} %</strong></div><div><small>Responsable</small><strong>{activeLocation.responsible}</strong></div><div><small>Documents liés</small><strong>{linkedDocuments.length}</strong></div></div>
        <div className="folder-documents-heading"><strong>Documents archivés ici</strong><span>{linkedDocuments.length}</span></div>{linkedDocuments.map((document) => <button className="search-result-row" key={document.id} onClick={() => onDocument(document)} type="button"><span className="file-icon pdf"><FileText size={15} /></span><span><strong>{document.title}</strong><small>{document.reference} · {document.category}</small></span><span className={`status-pill ${document.status === "Archivé" ? "status-green" : "status-amber"}`}>{document.status}</span><ChevronRight size={15} /></button>)}{!linkedDocuments.length && <div className="empty-documents">Aucun document Archivia n’est encore lié à ce casier.</div>}
        {canManage && activeLocation.contents === 0 && linkedDocuments.length === 0 && <button className="button-secondary location-action" onClick={() => { if (window.confirm(`Supprimer le casier ${activeLocation.code} ?`)) onDeleteLocation(activeLocation.id); }} type="button"><Trash2 size={15} />Supprimer ce casier vide</button>}
      </> : <div className="empty-documents">Créez ou sélectionnez un casier pour consulter son inventaire.</div>}</section>
    </div>
  </>;
}

function LoansPage({ loans, folders, onUpdate }: { loans: DemoState["loans"]; folders: FolderRecord[]; onUpdate: (id: string, status: "En circulation" | "Retourné" | "En attente") => void }) {
  const [tab, setTab] = useState("Toutes les demandes");
  const filtered = loans.filter((loan) => tab === "Toutes les demandes" || loan.status === tab);
  const overdue = loans.filter((loan) => loan.status === "En retard").length;
  return <>
    <div className="loan-stats"><div><span>Demandes ouvertes</span><strong>{loans.filter((loan) => loan.status === "En attente").length + loans.filter((loan) => loan.status === "En circulation").length}</strong><small>à examiner ou en cours</small></div><div className="loan-alert"><span>Retards à régulariser</span><strong>{overdue}</strong><small>retour prévu dépassé</small></div><div><span>Retours enregistrés</span><strong>{loans.filter((loan) => loan.status === "Retourné").length}</strong><small>dans cet espace local</small></div></div>
    <section className="panel data-panel"><div className="tab-row">{["Toutes les demandes", "En attente", "En circulation", "En retard", "Retourné"].map((item) => <button className={tab === item ? "active" : ""} key={item} onClick={() => setTab(item)} type="button">{item}{item === "En retard" && overdue > 0 && <i>{overdue}</i>}</button>)}</div><div className="table-scroll"><table><thead><tr><th>Dossier emprunté</th><th>Demandeur / Service</th><th>Date de retour prévue</th><th>Statut</th><th>Actions</th></tr></thead><tbody>{filtered.map((loan) => <tr key={loan.id}><td><div className="table-main-cell"><strong>{folders.find((folder) => folder.id === loan.folderId)?.title ?? "Dossier archivé"}</strong><small>{folders.find((folder) => folder.id === loan.folderId)?.reference ?? loan.id} · {loan.id}</small></div></td><td><strong className="plain-strong">{loan.requester}</strong><small className="cell-subline">{loan.service}</small></td><td>{loan.due}</td><td><span className={`status-pill ${loan.status === "Retourné" ? "status-green" : loan.status === "En retard" ? "status-red" : loan.status === "En attente" ? "status-amber" : "status-blue"}`}>{loan.status}</span></td><td><div className="row-actions">{loan.status === "En attente" && <button className="text-action" onClick={() => onUpdate(loan.id, "En circulation")} type="button"><Check size={14} />Approuver</button>}{loan.status === "En circulation" || loan.status === "En retard" ? <button className="text-action" onClick={() => onUpdate(loan.id, "Retourné")} type="button"><CheckCheck size={14} />Enregistrer retour</button> : null}{loan.status === "Retourné" && <span className="done-label"><Check size={14} />Clos</span>}</div></td></tr>)}{!filtered.length && <tr><td className="empty-row" colSpan={5}>Aucune demande dans cette catégorie.</td></tr>}</tbody></table></div><div className="table-footer"><span>{filtered.length} demande(s) · circulation tracée localement</span><span className="table-info"><History size={14} />Les changements sont historisés dans l’activité.</span></div></section>
  </>;
}

function WorkflowPage({ pending, archived, corrections, folders, onDecide, onOpen }: {
  pending: DocumentRecord[];
  archived: DocumentRecord[];
  corrections: DocumentRecord[];
  folders: FolderRecord[];
  onDecide: (document: DocumentRecord, decision: "approve" | "correction") => void;
  onOpen: (document: DocumentRecord) => void;
}) {
  const [tab, setTab] = useState("À valider");
  const rows = tab === "À valider" ? pending : tab === "Validés récemment" ? archived : corrections;
  return <>
    <div className="workflow-kpis"><div><span>À valider</span><strong>{pending.length}</strong><small>documents en attente</small></div><div><span>Archivés</span><strong>{archived.length}</strong><small>documents dans cet espace</small></div><div><span>Corrections</span><strong>{corrections.length}</strong><small>demandes enregistrées</small></div><div className="workflow-progress"><span>Votre circuit documentaire</span><div className="workflow-steps"><i className="done" /><i className="done" /><i className="current" /><i /><i /></div><small>Création → Indexation → Contrôle → Validation → Archivage</small></div></div>
    <section className="panel data-panel"><div className="workflow-header"><div className="tab-row">{["À valider", "Validés récemment", "Corrections demandées"].map((item) => <button className={tab === item ? "active" : ""} key={item} onClick={() => setTab(item)} type="button">{item}</button>)}</div><span className="workflow-policy"><ShieldCheck size={14} />Les décisions sont consignées dans l’historique local.</span></div>
      <div className="table-scroll"><table><thead><tr><th>Document</th><th>Dossier</th><th>Service</th><th>Statut</th><th>{tab === "À valider" ? "Décision" : "Consultation"}</th></tr></thead><tbody>{rows.map((document) => <tr key={document.id}><td><button className="table-main-cell document-cell" onClick={() => onOpen(document)} type="button"><span className="file-icon pdf"><FileText size={16} /></span><span><strong>{document.title}</strong><small>{document.reference} · {document.category}</small></span></button></td><td>{folders.find((folder) => folder.id === document.folderId)?.title ?? "—"}</td><td>{document.department}</td><td><span className={`status-pill ${document.status === "Archivé" ? "status-green" : document.status === "En attente" ? "status-amber" : "status-red"}`}>{document.status}</span></td><td>{tab === "À valider" ? <div className="decision-actions"><button onClick={() => onDecide(document, "approve")} aria-label="Approuver" title="Approuver" type="button"><Check size={15} /></button><button onClick={() => onDecide(document, "correction")} aria-label="Demander une correction" title="Demander une correction" type="button"><XCircle size={15} /></button></div> : <button className="text-action" onClick={() => onOpen(document)} type="button"><Eye size={14} />Ouvrir</button>}</td></tr>)}{!rows.length && <tr><td className="empty-row" colSpan={5}>{tab === "À valider" ? "Aucun document en attente de validation." : "Aucune donnée dans cette catégorie pour le moment."}</td></tr>}</tbody></table></div>
      <div className="table-footer"><span>Workflow de démonstration · données locales</span><span>Dernière actualisation à l’instant</span></div></section>
  </>;
}

function ScanningPage({ onImport }: { onImport: (file: File, mergedPdf: boolean) => void }) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [mergedFile, setMergedFile] = useState<File | null>(null);
  const [isMerging, setIsMerging] = useState(false);
  const [error, setError] = useState("");
  const selectedFile = mergedFile ?? (files.length === 1 ? files[0] : null);

  function selectFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const selection = Array.from(event.target.files ?? []);
    event.target.value = "";
    const invalidFile = selection.find((file) => (
      (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf"))
      || file.size > 20 * 1024 * 1024
    ));
    if (invalidFile) {
      setFiles([]);
      setMergedFile(null);
      setError(invalidFile.size > 20 * 1024 * 1024
        ? `« ${invalidFile.name} » dépasse la limite de 20 Mo.`
        : `« ${invalidFile.name} » n’est pas un PDF.`);
      return;
    }
    setFiles(selection);
    setMergedFile(null);
    setError("");
  }

  async function mergeFiles() {
    setIsMerging(true);
    setError("");
    try {
      setMergedFile(await mergePdfFiles(files));
    } catch (mergeError) {
      setError(mergeError instanceof Error ? mergeError.message : "La fusion des PDF a échoué.");
    } finally {
      setIsMerging(false);
    }
  }

  function continueToIndexing() {
    if (!selectedFile) return;
    onImport(selectedFile, mergedFile !== null);
    setFiles([]);
    setMergedFile(null);
    setError("");
  }

  return <div className="scan-layout">
    <section className="panel scan-main">
      <div className="scan-stepper"><span className="current"><i>1</i> Préparer le lot</span><b /><span><i>2</i> Indexer</span><b /><span><i>3</i> Soumettre</span></div>
      <div className="scan-dropzone">
        <span><Upload size={23} /></span>
        <strong>Ajouter des documents PDF au lot</strong>
        <small>Sélectionnez un ou plusieurs PDF · 20 Mo maximum par fichier</small>
        <input ref={fileInputRef} className="scan-file-input" type="file" accept=".pdf,application/pdf" multiple onChange={selectFiles} />
        <button className="button-secondary" onClick={() => fileInputRef.current?.click()} type="button"><Upload size={15} />Choisir des fichiers PDF</button>
      </div>
      {files.length > 0 && <div className="scan-selected-files">
        <div className="scan-selected-heading"><strong>{files.length} fichier(s) sélectionné(s)</strong><button className="text-action" onClick={() => { setFiles([]); setMergedFile(null); setError(""); }} type="button">Vider la sélection</button></div>
        {files.map((file, index) => <div className="scan-file-row" key={`${file.name}-${index}`}><FileText size={15} /><span>{file.name}</span><small>{(file.size / 1024 / 1024).toFixed(2)} Mo</small></div>)}
      </div>}
      {error && <p className="form-error">{error}</p>}
      {files.length > 1 && <div className="scan-merge-actions">
        <button className="button-primary" disabled={isMerging} onClick={() => void mergeFiles()} type="button"><FileArchive size={16} />{isMerging ? "Fusion en cours…" : mergedFile ? "Fusionner à nouveau les PDF" : "Fusionner les PDF en un seul document"}</button>
        <span>Les pages seront assemblées dans l’ordre des fichiers sélectionnés.</span>
      </div>}
      {mergedFile && <div className="scan-merged-result"><Check size={16} /><span><strong>PDF fusionné prêt</strong>{mergedFile.name} · {(mergedFile.size / 1024 / 1024).toFixed(2)} Mo</span></div>}
      {selectedFile && <button className="button-primary scan-submit-button" onClick={continueToIndexing} type="button"><Upload size={15} />Continuer vers l’indexation et la soumission</button>}
      <div className="scan-guidance"><ShieldCheck size={17} /><span><strong>Indexation maîtrisée</strong>Associez le document final à un dossier et une catégorie avant soumission au circuit de validation.</span></div>
    </section>
    <aside className="panel scan-aside"><div className="panel-heading"><div><h3>À propos de la numérisation</h3><p>Traitement du lot de démonstration</p></div></div><div className="scan-aside-list"><div><span className="scan-aside-icon"><FileText size={16} /></span><span><strong>Fichiers acceptés</strong><small>PDF uniquement pour la fusion, 20 Mo maximum par fichier</small></span></div><div><span className="scan-aside-icon"><LockKeyhole size={16} /></span><span><strong>Traitement local</strong><small>Les pages PDF sont assemblées dans le navigateur</small></span></div><div><span className="scan-aside-icon"><ClipboardCheck size={16} /></span><span><strong>Étape suivante</strong><small>Indexation puis examen par un validateur</small></span></div></div><div className="scan-mode-note"><strong>Mode local</strong><span>La fusion et l’indexation sont réalisées dans ce navigateur. Aucune copie n’est envoyée à un serveur.</span></div></aside>
  </div>;
}

function UsersPage({ services, onProfile }: { services: string[]; onProfile: (profile: UserProfile) => void }) {
  return <>
    <div className="admin-notice"><ShieldCheck size={17} /><span><strong>Huit profils de démonstration</strong> · le changement de profil illustre l’interface et ne constitue pas un contrôle d’accès.</span></div>
    <section className="panel data-panel"><div className="panel-heading standalone-heading"><div><h3>Profils de démonstration</h3><p>Profils fictifs · Ministère des Finances</p></div><button className="button-secondary small-button" onClick={() => onProfile(demoUsers[0])} type="button"><Users size={15} />Changer de profil actif</button></div><div className="user-grid">{demoUsers.map((user, index) => <div className="user-card" key={user.key}><span className={`user-avatar user-avatar-${index % 5}`}>{user.initials}</span><span className="user-card-copy"><strong>{user.name}</strong><small>{user.role}</small><small>{index === 0 || index === 1 ? "Administration centrale" : services[index % services.length]}</small></span><span className={`status-pill ${index === 6 ? "status-gray" : "status-green"}`}>{index === 6 ? "Lecture seule" : "Actif"}</span><button className="row-action" title="Utiliser ce profil de démonstration" onClick={() => onProfile(user)} type="button"><ArrowLeftRight size={15} /></button></div>)}</div><div className="table-footer"><span>Profils fictifs · sans authentification ni contrôle d’accès</span><span>Les changements de profil servent uniquement à la présentation.</span></div></section>
  </>;
}

function OrganizationCards({ activeId, onSwitch }: { activeId: string; onSwitch: (id: string) => void }) {
  return <><div className="admin-notice"><Building2 size={17} /><span><strong>Espaces de présentation isolés dans le navigateur</strong> · chaque organisation a ses propres jeux de données fictifs.</span></div><div className="organization-grid">{organizations.map((organization) => <article className={`organization-card ${organization.id === activeId ? "active" : ""}`} key={organization.id}><div className="organization-card-top"><span className="organization-large-avatar">{organization.initials}</span>{organization.id === activeId && <span className="status-pill status-green"><Check size={12} />Espace actif</span>}</div><div className="eyebrow">{organization.sector}</div><h3>{organization.name}</h3><p><Building2 size={14} />{organization.location}</p><div className="organization-card-footer"><span><Database size={14} />Jeu de données de démonstration</span><button className={organization.id === activeId ? "button-secondary" : "button-primary"} disabled={organization.id === activeId} onClick={() => onSwitch(organization.id)} type="button">{organization.id === activeId ? "Espace actuel" : "Ouvrir l’espace"}{organization.id !== activeId && <ChevronRight size={15} />}</button></div></article>)}</div></>;
}

function OrganizationsPage({ activeOrg, activeId, data, onSwitch, onCreate, onArchive, onOpen }: {
  activeOrg: (typeof organizations)[number];
  activeId: string;
  data: DemoState;
  onSwitch: (id: string) => void;
  onCreate: (subsidiary: Omit<DirectorySubsidiary, "id">) => void;
  onArchive: (subsidiaryId: string, title: string, file: File) => Promise<void>;
  onOpen: (attachment: ArchivedAttachment) => Promise<Blob | null>;
}) {
  const [openedFile, setOpenedFile] = useState<{ id: string; url: string } | null>(null);
  const [uploadErrors, setUploadErrors] = useState<Record<string, string>>({});
  useEffect(() => () => {
    if (openedFile) URL.revokeObjectURL(openedFile.url);
  }, [openedFile]);

  function createSubsidiary(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    onCreate({
      name: String(formData.get("name") ?? "").trim(),
      type: String(formData.get("type") ?? "").trim(),
      address: String(formData.get("address") ?? "").trim(),
      city: String(formData.get("city") ?? "").trim(),
      manager: String(formData.get("manager") ?? "").trim(),
      email: String(formData.get("email") ?? "").trim(),
      phone: String(formData.get("phone") ?? "").trim(),
    });
    event.currentTarget.reset();
  }

  async function showAttachment(attachment: ArchivedAttachment) {
    const file = await onOpen(attachment);
    if (file) setOpenedFile({ id: attachment.id, url: URL.createObjectURL(file) });
  }

  return <>
    <div className="admin-notice"><Building2 size={17} /><span><strong>Répertoire de l’organisation active</strong> · les filiales, coordonnées, pièces archivées et consultations sont isolées pour « {activeOrg.name} ».</span></div>
    <OrganizationCards activeId={activeId} onSwitch={onSwitch} />
    <section className="panel subsidiary-panel">
      <div className="panel-heading"><div><span className="eyebrow">RÉPERTOIRE · {activeOrg.name.toUpperCase()}</span><h3>Filiales et établissements rattachés</h3><p>Coordonnées et archives propres à l’organisation sélectionnée.</p></div><span className="status-pill status-blue">{data.subsidiaries.length} structure(s)</span></div>
      <form className="subsidiary-create-form" onSubmit={createSubsidiary}>
        <label>Nom de la filiale / structure<input name="name" required maxLength={120} placeholder="Ex. Direction régionale de l’Ombella-M’Poko" /></label>
        <label>Type de structure<input name="type" required maxLength={80} placeholder="Direction régionale, agence…" /></label>
        <label>Adresse<input name="address" required maxLength={160} placeholder="Rue, quartier, repère" /></label>
        <label>Ville<input name="city" required maxLength={80} placeholder="Bangui" /></label>
        <label>Responsable<input name="manager" required maxLength={100} placeholder="Nom du responsable" /></label>
        <label>Courriel<input name="email" type="email" maxLength={120} placeholder="contact@organisation.cf" /></label>
        <label>Téléphone<input name="phone" type="tel" maxLength={40} placeholder="+236 ..." /></label>
        <button className="button-primary" type="submit"><Plus size={15} />Ajouter au répertoire</button>
      </form>
      <div className="subsidiary-list">{data.subsidiaries.map((subsidiary) => {
        const attachments = data.subsidiaryAttachments.filter((item) => item.parentId === subsidiary.id);
        return <article className="subsidiary-card" key={subsidiary.id}>
          <div className="subsidiary-card-heading"><span className="registry-icon"><Building2 size={17} /></span><div><h4>{subsidiary.name}</h4><small>{subsidiary.type} · {subsidiary.city}</small></div><span className="status-pill status-gray">{attachments.length} pièce(s)</span></div>
          <div className="subsidiary-details"><span><strong>Adresse</strong>{subsidiary.address}, {subsidiary.city}</span><span><strong>Responsable</strong>{subsidiary.manager}</span><span><strong>Courriel</strong>{subsidiary.email || "Non renseigné"}</span><span><strong>Téléphone</strong>{subsidiary.phone || "Non renseigné"}</span></div>
          <form className="subsidiary-file-form" onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const formData = new FormData(form);
            const file = formData.get("file");
            if (file && typeof file !== "string" && file.size > 0) {
              setUploadErrors((current) => ({ ...current, [subsidiary.id]: "" }));
              void onArchive(subsidiary.id, String(formData.get("title") ?? ""), file);
              form.reset();
            } else {
              setUploadErrors((current) => ({ ...current, [subsidiary.id]: "Sélectionnez un fichier valide avant l’archivage." }));
            }
          }}>
            <label>Intitulé du document<input name="title" maxLength={160} placeholder="Ex. Rapport d’activité" /></label>
            <label className="subsidiary-upload">Fichier à archiver<input name="file" type="file" required accept=".pdf,.jpg,.jpeg,.png,.tif,.tiff,application/pdf,image/jpeg,image/png,image/tiff" /></label>
            <button className="button-secondary" type="submit"><Upload size={15} />Archiver dans cette filiale</button>
          </form>
          {uploadErrors[subsidiary.id] && <p className="form-error">{uploadErrors[subsidiary.id]}</p>}
          {attachments.length > 0 && <div className="subsidiary-attachments">{attachments.map((attachment) => <div className="archived-attachment-row" key={attachment.id}><FileText size={15} /><span><strong>{attachment.title}</strong><small>{attachment.reference} · {attachment.fileName} · {attachment.archivedAt} · {attachment.archivedBy}</small></span><button className="text-button" onClick={() => void showAttachment(attachment)} type="button">Consulter</button></div>)}</div>}
          {openedFile && attachments.some((item) => item.id === openedFile.id) && <div className="attachment-preview"><a href={openedFile.url} target="_blank" rel="noreferrer">Ouvrir le fichier dans un nouvel onglet</a><iframe src={openedFile.url} title="Aperçu de la pièce archivée" /></div>}
        </article>;
      })}</div>
      {!data.subsidiaries.length && <div className="empty-documents">Aucune filiale enregistrée. Utilisez le formulaire pour en ajouter une.</div>}
      <div className="directory-trace"><div className="panel-heading"><div><h4><History size={15} /> Traçabilité du répertoire</h4><p>Création des fiches, archivage et consultations de pièces.</p></div></div>{data.directoryTrace.length ? data.directoryTrace.slice(0, 12).map((event) => <div className="trace-row" key={event.id}><span>{event.actor}</span><strong>{event.action}</strong><span>{event.subject}</span><time>{event.time}</time></div>) : <div className="empty-documents">Les opérations du répertoire apparaîtront ici.</div>}</div>
    </section>
  </>;
}

function RetentionPage() {
  return <><div className="retention-banner"><span><CalendarClock size={19} /></span><div><strong>Cycle de conservation</strong><p>Les durées affichées sont des exemples configurables. Aucune élimination automatique n’est déclenchée.</p></div><span className="status-pill status-blue">5 politiques actives</span></div><section className="panel data-panel"><div className="table-scroll"><table><thead><tr><th>Politique</th><th>Catégorie documentaire</th><th>Durée</th><th>Échéance de référence</th><th>Responsable</th><th>Statut</th></tr></thead><tbody>{retentionPolicies.map((policy) => <tr key={policy.name}><td><strong className="plain-strong">{policy.name}</strong></td><td>{policy.category}</td><td><span className="retention-duration">{policy.duration}</span></td><td>{policy.date}</td><td>{policy.owner}</td><td><span className={`status-pill ${policy.status === "En vigueur" ? "status-green" : "status-amber"}`}>{policy.status}</span></td></tr>)}</tbody></table></div><div className="retention-safety"><LockKeyhole size={15} /><span>Tout processus d’élimination exige une revue et une approbation explicites ; aucun fichier ne sera supprimé automatiquement.</span></div></section></>;
}

function AuditPage({ activities }: { activities: DemoState["activities"] }) {
  return <><div className="admin-notice"><History size={17} /><span>Journal local de la session · les créations, imports, validations et prêts réalisés ici sont ajoutés à cette liste.</span></div><section className="panel data-panel"><div className="table-scroll"><table><thead><tr><th>Utilisateur</th><th>Action</th><th>Objet</th><th>Date / heure</th><th>Résultat</th></tr></thead><tbody>{activities.map((activity, index) => <tr key={`${activity.subject}-${index}`}><td><span className="table-person"><span className="tiny-avatar">{initials(activity.actor)}</span>{activity.actor}</span></td><td>{activity.action}</td><td><strong className="plain-strong">{activity.subject}</strong></td><td>{activity.time}</td><td><span className="status-pill status-green"><Check size={12} />Succès local</span></td></tr>)}</tbody></table></div><div className="table-footer"><span>{activities.length} opérations récentes</span><span>Non modifiable depuis cette interface</span></div></section></>;
}

function ReportsPage({ data, categories: categoryOptions }: { data: DemoState; categories: string[] }) {
  const rows = categoryOptions.map((category) => ({ category, count: data.documents.filter((document) => document.category === category).length })).filter((row) => row.count).sort((a, b) => b.count - a.count);
  return <><div className="stats-grid report-stats"><StatCard title="Dossiers" value={formatNumber(data.folders.length)} note="Dans l’espace courant" icon={FolderClosed} tone="icon-blue" /><StatCard title="Documents" value={formatNumber(data.documents.length)} note="Indexés localement" icon={FileText} tone="icon-slate" /><StatCard title="Prêts en cours" value={formatNumber(data.loans.filter((loan) => loan.status === "En circulation").length)} note="Données de démonstration" icon={ArrowLeftRight} tone="icon-green" /><StatCard title="Activité tracée" value={formatNumber(data.activities.length)} note="Dernières opérations" icon={History} tone="icon-amber" /></div><section className="panel report-panel"><div className="panel-heading"><div><h3>Documents par catégorie</h3><p>Comptage calculé à partir des documents de cet espace</p></div><span className="report-source"><Database size={14} />Source : données locales</span></div><div className="report-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={rows} layout="vertical" margin={{ top: 8, right: 24, left: 18, bottom: 0 }}><CartesianGrid horizontal={false} stroke="#edf0f4" /><XAxis type="number" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#8290a1" }} /><Tooltip contentStyle={{ border: "1px solid #e8edf2", borderRadius: 9, fontSize: 12 }} /><Bar dataKey="count" fill="#183b5b" radius={[0, 4, 4, 0]} maxBarSize={20} /></BarChart></ResponsiveContainer></div><div className="report-category-list">{rows.map((row) => <div key={row.category}><span>{row.category}</span><strong>{row.count}</strong><div><i style={{ width: `${Math.max(3, row.count / Math.max(...rows.map((item) => item.count)) * 100)}%` }} /></div></div>)}</div></section><button className="button-secondary" onClick={() => { const csv = ["Catégorie;Documents", ...rows.map((row) => `${row.category};${row.count}`)].join("\r\n"); const link = document.createElement("a"); link.href = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" })); link.download = "archivia-rapport-categories.csv"; link.click(); URL.revokeObjectURL(link.href); }} type="button"><Download size={15} />Exporter les indicateurs en CSV</button></>;
}

function SettingsPage({ org, fileTheme, onFileThemeChange, theme, onThemeChange, textScale, onTextScaleChange, iconScale, onIconScaleChange, language, onLanguageChange, customMenus, onCustomMenusChange, customModules, onCustomModulesChange, customServices, customCategories, canManageCatalog, onCreateService, onCreateCategory, modules, onResetDashboardOrder, onSync, onCheckUpdates }: {
  org: (typeof organizations)[number]; fileTheme: FileTheme; onFileThemeChange: (theme: FileTheme) => void;
  theme: AppTheme; onThemeChange: (theme: AppTheme) => void;
  textScale: number; onTextScaleChange: (scale: number) => void;
  iconScale: number; onIconScaleChange: (scale: number) => void;
  language: Language; onLanguageChange: (language: Language) => void;
  customMenus: CustomMenu[]; onCustomMenusChange: (menus: CustomMenu[]) => void;
  customModules: CustomModule[]; onCustomModulesChange: (modules: CustomModule[]) => void;
  customServices: string[]; customCategories: string[]; canManageCatalog: boolean;
  onCreateService: (name: string) => boolean; onCreateCategory: (name: string) => boolean;
  modules: { label: string; key: ViewKey; icon: IconType; group: string }[];
  onResetDashboardOrder: () => void; onSync: () => void; onCheckUpdates: () => void;
}) {
  const [menuLabel, setMenuLabel] = useState("");
  const [menuView, setMenuView] = useState<ViewKey>("folders");
  const [moduleLabel, setModuleLabel] = useState("");
  const [moduleDescription, setModuleDescription] = useState("");
  const [moduleView, setModuleView] = useState<ViewKey>("folders");
  const [serviceName, setServiceName] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [catalogError, setCatalogError] = useState("");
  const menuOptions = modules.filter((item) => item.key !== "settings");

  function addMenu() {
    const label = menuLabel.trim();
    if (!label) return;
    onCustomMenusChange([...customMenus, { id: crypto.randomUUID(), label, view: menuView }]);
    setMenuLabel("");
  }

  function addModule() {
    const label = moduleLabel.trim();
    if (!label) return;
    onCustomModulesChange([...customModules, {
      id: crypto.randomUUID(),
      label,
      description: moduleDescription.trim() || localizedText(language, "Module personnalisé", "Custom module", "وحدة مخصصة"),
      view: moduleView,
    }]);
    setModuleLabel("");
    setModuleDescription("");
  }

  function addCatalogEntry(kind: "service" | "category") {
    const name = kind === "service" ? serviceName.trim() : categoryName.trim();
    if (!name) return;
    if (!(kind === "service" ? onCreateService(name) : onCreateCategory(name))) {
      setCatalogError("Cette valeur existe déjà ou ne peut pas être créée.");
      return;
    }
    if (kind === "service") setServiceName("");
    else setCategoryName("");
    setCatalogError("");
  }

  return <div className="settings-workspace" dir={language === "ar" ? "rtl" : "ltr"}>
    <div className="settings-layout">
      <section className="panel settings-main">
        <div className="panel-heading"><div><h3>Configuration de l’espace</h3><p>Identité et paramètres propres à cette organisation</p></div><span className="status-pill status-amber">Démonstration locale</span></div>
        <div className="settings-row"><span className="settings-icon"><Building2 size={17} /></span><span><strong>Organisation active</strong><small>{org.name}</small></span><span>{org.sector}</span></div>
        <div className="settings-row"><span className="settings-icon"><GlobeIcon /></span><span><strong>Localisation</strong><small>Fuseau horaire de présentation</small></span><span>Africa / Bangui</span></div>
        <div className="settings-row"><span className="settings-icon"><HardDrive size={17} /></span><span><strong>Espace cloud</strong><small>Connexion à l’espace acheté auprès d’Archivia</small></span><span>Non connecté</span></div>
        <div className="settings-row"><span className="settings-icon"><ShieldCheck size={17} /></span><span><strong>Session</strong><small>Profil fictif enregistré dans ce navigateur</small></span><span>Locale</span></div>
        <div className="settings-note"><LockKeyhole size={16} /><span><strong>Cette démo n’est pas un système de production.</strong><br />Les profils et permissions sont fictifs; aucune donnée ne quitte ce navigateur.</span></div>
      </section>
      <section className="panel settings-side">
        <div className="panel-heading"><div><h3>Modules métiers</h3><p>Noyau commun, fonctions adaptées à votre institution</p></div></div>
        <div className="sector-preview"><div className="sector-icon"><BriefcaseBusiness size={19} /></div><strong>{org.sector}</strong><span>Référentiels et workflows sectoriels affichés sur le tableau de bord.</span><div className="sector-chips"><i>Dossiers</i><i>Workflows</i><i>Conservation</i><i>Indicateurs</i></div></div>
        <div className="settings-placeholder"><Settings2 size={17} /><span>Les règles métier et habilitations réelles requièrent un service serveur.</span></div>
      </section>
    </div>
    {canManageCatalog && <section className="panel settings-feature-panel">
      <div className="panel-heading"><div><h3>Services et catégories</h3><p>Créez des éléments propres à cet espace : ils seront disponibles dans les formulaires et les filtres.</p></div><span className="status-pill status-blue">Administration</span></div>
      <div className="catalog-create-grid">
        <form className="catalog-create-form" onSubmit={(event) => { event.preventDefault(); addCatalogEntry("service"); }}>
          <label>Nouveau service<input value={serviceName} onChange={(event) => setServiceName(event.target.value)} maxLength={80} placeholder="Ex. Direction des archives" /></label>
          <button className="button-primary" disabled={!serviceName.trim()} type="submit"><Plus size={15} />Créer le service</button>
        </form>
        <form className="catalog-create-form" onSubmit={(event) => { event.preventDefault(); addCatalogEntry("category"); }}>
          <label>Nouvelle catégorie<input value={categoryName} onChange={(event) => setCategoryName(event.target.value)} maxLength={80} placeholder="Ex. Dossiers techniques" /></label>
          <button className="button-primary" disabled={!categoryName.trim()} type="submit"><Plus size={15} />Créer la catégorie</button>
        </form>
      </div>
      {catalogError && <p className="form-error">{catalogError}</p>}
      <div className="catalog-current-lists">
        <div><strong>Services ajoutés</strong>{customServices.length ? <ul>{customServices.map((service) => <li key={service}>{service}</li>)}</ul> : <small>Aucun service ajouté</small>}</div>
        <div><strong>Catégories ajoutées</strong>{customCategories.length ? <ul>{customCategories.map((category) => <li key={category}>{category}</li>)}</ul> : <small>Aucune catégorie ajoutée</small>}</div>
      </div>
      <div className="form-hint"><LockKeyhole size={15} />Ces listes sont enregistrées localement pour l’organisation active et disponibles dans les filtres et formulaires de classement.</div>
    </section>}
    <section className="panel settings-feature-panel">
      <div className="panel-heading"><div><h3>Synchronisation et mises à jour</h3><p>Actions administratives de l’espace client</p></div><span className="status-pill status-gray">Services non configurés</span></div>
      <div className="settings-service-grid">
        <article className="settings-service"><span className="settings-service-icon"><CloudUpload size={19} /></span><div><strong>Synchroniser avec le cloud Archivia</strong><p>La synchronisation mettra les données de cet espace en ligne une fois le service cloud connecté.</p><small>Aucune synchronisation effectuée · espace cloud non connecté</small></div><button className="button-primary" onClick={onSync} type="button"><CloudUpload size={15} />Synchroniser</button></article>
        <article className="settings-service"><span className="settings-service-icon"><RefreshCw size={19} /></span><div><strong>Rechercher une mise à jour</strong><p>Consultez les versions proposées par Archivia lorsque le canal de mise à jour sera disponible.</p><small>Vérification non disponible dans cette démonstration</small></div><button className="button-secondary" onClick={onCheckUpdates} type="button"><RefreshCw size={15} />Vérifier</button></article>
      </div>
    </section>
    <section className="panel settings-feature-panel">
      <div className="panel-heading"><div><h3>{localizedText(language, "Personnalisation de l’interface", "Interface customization", "تخصيص الواجهة")}</h3><p>{localizedText(language, "Préférences enregistrées séparément pour cette organisation.", "Preferences saved separately for this organization.", "يتم حفظ التفضيلات بشكل منفصل لهذه المؤسسة.")}</p></div></div>
      <div className="preference-row"><div><strong>{localizedText(language, "Langue", "Language", "اللغة")}</strong><small>{localizedText(language, "Choisissez la langue de l’interface.", "Choose the interface language.", "اختر لغة الواجهة.")}</small></div><select value={language} onChange={(event) => onLanguageChange(event.target.value as Language)} aria-label={localizedText(language, "Langue de l’interface", "Interface language", "لغة الواجهة")}><option value="fr">Français</option><option value="en">English</option><option value="ar">العربية</option></select></div>
      <div className="preference-row"><div><strong>{localizedText(language, "Thème visuel", "Visual theme", "المظهر")}</strong><small>{localizedText(language, "Choisissez les couleurs de l’espace.", "Choose the workspace colors.", "اختر ألوان مساحة العمل.")}</small></div><select value={theme} onChange={(event) => onThemeChange(event.target.value as AppTheme)} aria-label={localizedText(language, "Thème visuel", "Visual theme", "المظهر")}><option value="light">{localizedText(language, "Clair", "Light", "فاتح")}</option><option value="dark">{localizedText(language, "Sombre", "Dark", "داكن")}</option><option value="ocean">{localizedText(language, "Océan", "Ocean", "محيطي")}</option></select></div>
      <div className="preference-row"><div><strong>{localizedText(language, "Taille du texte et de l’interface", "Text and interface size", "حجم النص والواجهة")} · {Math.round(textScale * 100)}%</strong><small>{localizedText(language, "Ajustez l’échelle de l’interface.", "Adjust the interface scale.", "اضبط مقياس الواجهة.")}</small></div><input aria-label={localizedText(language, "Taille du texte", "Text size", "حجم النص")} type="range" min="0" max="3" step="1" value={allowedTextScales.indexOf(textScale)} onChange={(event) => onTextScaleChange(allowedTextScales[Number(event.target.value)])} /></div>
      <div className="preference-row"><div><strong>{localizedText(language, "Taille des icônes", "Icon size", "حجم الأيقونات")} · {Math.round(iconScale * 100)}%</strong><small>{localizedText(language, "Agrandissez ou réduisez les icônes de l’interface.", "Increase or decrease interface icons.", "كبّر أو صغّر أيقونات الواجهة.")}</small></div><input aria-label={localizedText(language, "Taille des icônes", "Icon size", "حجم الأيقونات")} type="range" min="0" max="3" step="1" value={allowedIconScales.indexOf(iconScale)} onChange={(event) => onIconScaleChange(allowedIconScales[Number(event.target.value)])} /></div>
      <div className="preference-row"><div><strong>{localizedText(language, "Style des dossiers et fichiers", "Folder and file style", "نمط المجلدات والملفات")}</strong><small>{localizedText(language, "Choisissez l’inspiration de l’explorateur.", "Choose the file explorer style.", "اختر نمط مستكشف الملفات.")}</small></div><select value={fileTheme} onChange={(event) => onFileThemeChange(event.target.value as FileTheme)} aria-label={localizedText(language, "Style de l’explorateur de fichiers", "File explorer style", "نمط مستكشف الملفات")}><option value="mac">Apple · Finder</option><option value="windows">Windows · Explorateur de fichiers</option><option value="linux">Linux · Fichiers</option></select></div>
      <div className="preference-row"><div><strong>{localizedText(language, "Disposition du tableau de bord", "Dashboard layout", "تخطيط لوحة التحكم")}</strong><small>{localizedText(language, "Glissez les poignées des panneaux pour les réordonner.", "Drag panel handles to reorder them.", "اسحب مقابض اللوحات لإعادة ترتيبها.")}</small></div><button className="button-secondary" onClick={onResetDashboardOrder} type="button">{localizedText(language, "Rétablir l’ordre initial", "Restore default order", "استعادة الترتيب الافتراضي")}</button></div>
    </section>
    <section className="panel settings-feature-panel menu-editor">
      <div className="panel-heading"><div><h3>{localizedText(language, "Mes menus", "My menus", "قوائمي")}</h3><p>{localizedText(language, "Créez, renommez ou supprimez des raccourcis vers vos modules.", "Create, rename or remove shortcuts to your modules.", "أنشئ اختصارات لوحداتك أو أعد تسميتها أو احذفها.")}</p></div></div>
      <div className="custom-menu-create"><label>{localizedText(language, "Nom du menu", "Menu name", "اسم القائمة")}<input value={menuLabel} onChange={(event) => setMenuLabel(event.target.value)} maxLength={32} placeholder={localizedText(language, "Ex. Archives prioritaires", "e.g. Priority archives", "مثال: الأرشيف ذو الأولوية")} /></label><label>{localizedText(language, "Module lié", "Linked module", "الوحدة المرتبطة")}<select value={menuView} onChange={(event) => setMenuView(event.target.value as ViewKey)}>{menuOptions.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}</select></label><button className="button-primary" onClick={addMenu} disabled={!menuLabel.trim()} type="button"><Plus size={15} />{localizedText(language, "Ajouter", "Add", "إضافة")}</button></div>
      {customMenus.length > 0 ? <div className="custom-menu-list">{customMenus.map((item) => <div className="custom-menu-row" key={item.id}><input aria-label="Nom du raccourci" value={item.label} maxLength={32} onChange={(event) => onCustomMenusChange(customMenus.map((menu) => menu.id === item.id ? { ...menu, label: event.target.value } : menu))} /><select aria-label="Module associé" value={item.view} onChange={(event) => onCustomMenusChange(customMenus.map((menu) => menu.id === item.id ? { ...menu, view: event.target.value as ViewKey } : menu))}>{menuOptions.map((option) => <option key={option.key} value={option.key}>{option.label}</option>)}</select><button className="icon-button custom-menu-delete" onClick={() => onCustomMenusChange(customMenus.filter((menu) => menu.id !== item.id))} type="button" aria-label={`Supprimer le menu ${item.label}`}><X size={16} /></button></div>)}</div> : <div className="custom-menu-empty">Aucun menu personnalisé pour le moment.</div>}
    </section>
    <section className="panel settings-feature-panel menu-editor">
      <div className="panel-heading"><div><h3>{localizedText(language, "Modules personnalisés", "Custom modules", "الوحدات المخصصة")}</h3><p>{localizedText(language, "Ajoutez des modules adaptés à cette administration et choisissez leur page de destination.", "Add modules for this organization and choose their destination page.", "أضف وحدات لهذه المؤسسة واختر صفحة الوجهة.")}</p></div></div>
      <div className="custom-menu-create custom-module-create">
        <label>{localizedText(language, "Nom du module", "Module name", "اسم الوحدة")}<input value={moduleLabel} onChange={(event) => setModuleLabel(event.target.value)} maxLength={40} placeholder={localizedText(language, "Ex. Suivi des conventions", "e.g. Agreement tracking", "مثال: متابعة الاتفاقيات")} /></label>
        <label>{localizedText(language, "Description", "Description", "الوصف")}<input value={moduleDescription} onChange={(event) => setModuleDescription(event.target.value)} maxLength={100} placeholder={localizedText(language, "Fonction du module", "What this module does", "وظيفة الوحدة")} /></label>
        <label>{localizedText(language, "Page associée", "Destination", "صفحة الوجهة")}<select value={moduleView} onChange={(event) => setModuleView(event.target.value as ViewKey)}>{menuOptions.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}</select></label>
        <button className="button-primary" onClick={addModule} disabled={!moduleLabel.trim()} type="button"><Plus size={15} />{localizedText(language, "Ajouter", "Add", "إضافة")}</button>
      </div>
      {customModules.length > 0 ? <div className="custom-menu-list">{customModules.map((item) => <div className="custom-module-row" key={item.id}>
        <input aria-label={localizedText(language, "Nom du module", "Module name", "اسم الوحدة")} value={item.label} maxLength={40} onChange={(event) => onCustomModulesChange(customModules.map((module) => module.id === item.id ? { ...module, label: event.target.value } : module))} />
        <input aria-label={localizedText(language, "Description du module", "Module description", "وصف الوحدة")} value={item.description} maxLength={100} onChange={(event) => onCustomModulesChange(customModules.map((module) => module.id === item.id ? { ...module, description: event.target.value } : module))} />
        <select aria-label={localizedText(language, "Page associée", "Destination", "صفحة الوجهة")} value={item.view} onChange={(event) => onCustomModulesChange(customModules.map((module) => module.id === item.id ? { ...module, view: event.target.value as ViewKey } : module))}>{menuOptions.map((option) => <option key={option.key} value={option.key}>{option.label}</option>)}</select>
        <button className="icon-button custom-menu-delete" onClick={() => onCustomModulesChange(customModules.filter((module) => module.id !== item.id))} type="button" aria-label={`${localizedText(language, "Supprimer le module", "Delete module", "حذف الوحدة")} ${item.label}`}><X size={16} /></button>
      </div>)}</div> : <div className="custom-menu-empty">{localizedText(language, "Aucun module personnalisé.", "No custom modules yet.", "لا توجد وحدات مخصصة بعد.")}</div>}
    </section>
  </div>;
}

function DocumentDetail({ document: item, folder, physicalLocations, fileUrl, onEdit, onDecide }: {
  document: DocumentRecord;
  folder?: FolderRecord;
  physicalLocations: PhysicalLocationRecord[];
  fileUrl?: string;
  onEdit: (document: DocumentRecord) => void;
  onDecide: (document: DocumentRecord, decision: "approve" | "correction") => void;
}) {
  const isImage = /\.(png|jpe?g|tiff?)$/i.test(item.fileName);
  const physicalLocation = physicalLocations.find((location) => location.id === item.physicalLocationId);
  return <div className="document-detail"><div className="document-preview">{fileUrl ? isImage ? <Image src={fileUrl} alt={`Aperçu de ${item.title}`} width={600} height={400} unoptimized /> : <iframe src={fileUrl} title={`Aperçu de ${item.title}`} /> : <div className="preview-unavailable"><FileText size={32} /><strong>Aucun fichier binaire disponible</strong><span>Ce document provient du jeu de données local. Les fichiers d’exemple sont des métadonnées fictives.</span></div>}</div><div className="document-metadata"><div><small>Titre</small><strong>{item.title}</strong></div><div><small>Référence</small><strong>{item.reference}</strong></div><div><small>Catégorie</small><strong>{item.category}</strong></div><div><small>Dossier associé</small><strong>{folder?.title ?? "Non classé"}</strong></div><div><small>Service responsable</small><strong>{item.department}</strong></div><div><small>Emplacement physique</small><strong>{physicalLocation ? `${physicalLocation.code} · ${physicalLocation.place}` : "Numérique uniquement"}</strong></div><div><small>Version</small><strong>{item.version}</strong></div><div><small>Confidentialité</small><strong><LockKeyhole size={13} />{item.confidentiality}</strong></div><div><small>Statut</small><strong>{item.status}</strong></div></div><div className="detail-actions"><button className="button-secondary" onClick={() => onEdit(item)} type="button"><Settings2 size={15} />Modifier les métadonnées</button>{fileUrl && <a className="button-secondary" href={fileUrl} download={item.fileName}><Download size={15} />Télécharger</a>}{item.status === "En attente" && <><button className="button-secondary" onClick={() => onDecide(item, "correction")} type="button"><XCircle size={15} />Demander une correction</button><button className="button-primary" onClick={() => onDecide(item, "approve")} type="button"><Check size={15} />Valider et archiver</button></>}</div><div className="detail-local-note"><LockKeyhole size={14} />Consultation locale de démonstration · historique réel de fichier non disponible pour ce document fictif.</div></div>;
}

function FolderDetail({ folder, documents, onDocument, onEdit, onToggleStatus }: {
  folder?: FolderRecord;
  documents: DocumentRecord[];
  onDocument: (document: DocumentRecord) => void;
  onEdit: (folder: FolderRecord) => void;
  onToggleStatus: (folder: FolderRecord, status: FolderRecord["status"]) => void;
}) {
  if (!folder) return <div className="empty-search"><FolderOpen size={25} /><strong>Dossier introuvable</strong><span>Ce dossier n’est plus disponible dans cet espace.</span></div>;
  return <div className="folder-detail"><div className="folder-detail-hero"><span className="folder-detail-icon"><FolderOpen size={21} /></span><div><h3>{folder.title}</h3><p>{folder.reference}</p></div><span className={`status-pill ${folder.status === "Ouvert" ? "status-blue" : "status-gray"}`}>{folder.status}</span></div><div className="document-metadata"><div><small>Catégorie</small><strong>{folder.category}</strong></div><div><small>Service responsable</small><strong>{folder.department}</strong></div><div><small>Responsable</small><strong>{folder.owner}</strong></div><div><small>Confidentialité</small><strong>{folder.confidentiality}</strong></div><div><small>Dernière activité</small><strong>{folder.updated}</strong></div><div><small>Documents associés</small><strong>{documents.length}</strong></div></div><div className="detail-actions"><button className="button-secondary" onClick={() => onEdit(folder)} type="button"><Settings2 size={15} />Modifier le dossier</button><button className="button-secondary" onClick={() => { if (window.confirm(folder.status === "Ouvert" ? "Clôturer ce dossier ?" : "Réactiver ce dossier ?")) onToggleStatus(folder, folder.status === "Ouvert" ? "Clôturé" : "Ouvert"); }} type="button">{folder.status === "Ouvert" ? "Clôturer" : "Réactiver"}</button></div><div className="folder-documents-heading"><strong>Documents associés</strong><span>{documents.length} pièce(s)</span></div>{documents.map((document) => <button className="search-result-row" key={document.id} onClick={() => onDocument(document)} type="button"><span className="file-icon pdf"><FileText size={15} /></span><span><strong>{document.title}</strong><small>{document.reference} · {document.category}</small></span><span className={`status-pill ${document.status === "Archivé" ? "status-green" : "status-amber"}`}>{document.status}</span><ChevronRight size={15} /></button>)}{!documents.length && <div className="empty-documents">Aucun document associé pour le moment.</div>}<div className="detail-local-note"><History size={14} />Cette activité récente est conservée localement dans le navigateur.</div></div>;
}

function Modal({ title, subtitle, onClose, children }: { title: string; subtitle: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-heading"><div><h3 id="modal-title">{title}</h3><p>{subtitle}</p></div><button onClick={onClose} className="modal-close" aria-label="Fermer" type="button"><X size={18} /></button></div>{children}</section></div>;
}

function GlobeIcon() {
  return <Command size={17} />;
}
