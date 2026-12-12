import type {
  BriefDimension,
  ProjectArchetype,
  QuestionPriority,
} from "@/types/brief";

export interface ArchetypeCheckRule {
  id: string;
  dimension: BriefDimension;
  label: string;
  keywords: string[];
  priority: QuestionPriority;
  question: string;
  reason: string;
}

export interface ArchetypeDefinition {
  id: ProjectArchetype;
  name: string;
  shortDesc: string;
  checks: ArchetypeCheckRule[];
}

export const PROJECT_ARCHETYPES: ArchetypeDefinition[] = [
  {
    id: "general",
    name: "General",
    shortDesc: "Standard 6-dimension brief audit",
    checks: [],
  },
  {
    id: "marketing_website",
    name: "Marketing Website",
    shortDesc: "Checks sitemap, copy/media, CMS/hosting & SEO",
    checks: [
      {
        id: "arch-mw-pages",
        dimension: "deliverables",
        label: "Page Count & Sitemap",
        keywords: ["page", "pages", "sitemap", "landing page", "home page", "about page", "contact page"],
        priority: "P0",
        question: "How many exact pages are needed (e.g., Home, About, Pricing, Contact)?",
        reason: "Marketing Website lens: page count directly drives scope and pricing.",
      },
      {
        id: "arch-mw-cms",
        dimension: "constraints_budget",
        label: "CMS, Domain & Hosting Ownership",
        keywords: ["cms", "wordpress", "webflow", "hosting", "domain", "vercel", "netlify"],
        priority: "P1",
        question: "Do you need a CMS (e.g., WordPress/Webflow) and who owns domain/hosting setup?",
        reason: "Marketing Website lens: avoids post-launch handoff and hosting surprises.",
      },
      {
        id: "arch-mw-copy",
        dimension: "content_ownership",
        label: "Copywriting & Brand Media",
        keywords: ["copy", "copywriting", "photos", "images", "brand", "figma", "assets"],
        priority: "P1",
        question: "Will your team supply final copywriting, logo, and studio photos before kickoff?",
        reason: "Marketing Website lens: missing content is the #1 cause of website launch delays.",
      },
    ],
  },
  {
    id: "web_mobile_app",
    name: "Web / Mobile App",
    shortDesc: "Checks auth/roles, database/APIs & payments",
    checks: [
      {
        id: "arch-app-auth",
        dimension: "features",
        label: "User Roles & Authentication",
        keywords: ["auth", "login", "signup", "role", "admin", "oauth", "account"],
        priority: "P0",
        question: "Which user roles (e.g., Admin, Customer, Staff) and login methods are required?",
        reason: "Web/Mobile App lens: auth and role permissions impact database and UI architecture.",
      },
      {
        id: "arch-app-integrations",
        dimension: "constraints_budget",
        label: "Third-Party APIs & Payment Gateways",
        keywords: ["stripe", "razorpay", "payment", "api", "webhook", "hubspot", "integration"],
        priority: "P0",
        question: "Which third-party APIs or payment gateways (e.g., Stripe, Razorpay) must be integrated?",
        reason: "Web/Mobile App lens: external integrations add compliance and sandbox setup effort.",
      },
      {
        id: "arch-app-platform",
        dimension: "deliverables",
        label: "Target Platforms (Web / iOS / Android)",
        keywords: ["ios", "android", "web app", "mobile app", "pwa", "responsive"],
        priority: "P0",
        question: "Should this ship as a responsive web app only, or native iOS/Android apps too?",
        reason: "Web/Mobile App lens: platform targets multiply build and store-review effort.",
      },
    ],
  },
  {
    id: "ui_ux_design",
    name: "UI / UX Design",
    shortDesc: "Checks screen count, design system & revisions",
    checks: [
      {
        id: "arch-ux-screens",
        dimension: "deliverables",
        label: "Target Screen / Frame Count",
        keywords: ["screen", "screens", "frame", "wireframe", "prototype", "page", "pages"],
        priority: "P0",
        question: "Approximately how many unique screens/flows need to be designed in Figma?",
        reason: "UI/UX Design lens: screen count anchors design effort and timeline.",
      },
      {
        id: "arch-ux-brand",
        dimension: "content_ownership",
        label: "Brand Guidelines & Design System",
        keywords: ["brand", "palette", "colors", "typography", "logo", "design system", "figma"],
        priority: "P1",
        question: "Do you have existing brand colors, typography, and logo files, or do we create them?",
        reason: "UI/UX Design lens: clarifies whether branding is in-scope.",
      },
      {
        id: "arch-ux-revisions",
        dimension: "definition_of_done",
        label: "Revision Rounds & Handoff Format",
        keywords: ["revision", "revisions", "handoff", "figma", "prototype", "sign-off"],
        priority: "P1",
        question: "How many revision rounds are included and is interactive prototyping required for sign-off?",
        reason: "UI/UX Design lens: prevents unlimited design-tweaking loops.",
      },
    ],
  },
];
