export interface SampleBrief {
  id: string;
  title: string;
  channel: string;
  text: string;
}

export const SAMPLE_BRIEFS: SampleBrief[] = [
  {
    id: "fitness-studio",
    title: "Vague Fitness Website",
    channel: "WhatsApp",
    text: "Hi! We need a modern website quickly for our fitness studio. It should have a class schedule and a contact form so people can book a trial. Keep it clean and mobile-friendly. We want to launch ASAP!",
  },
  {
    id: "tutor-marketplace",
    title: "Partial Marketplace App",
    channel: "Email",
    text: "Hey team, looking to build a web app like Airbnb for local tutors. Students should be able to search by subject, view tutor profiles, and pay online. Budget is around 50k INR and we need an MVP in 3 weeks. Let me know if you need anything else from our side.",
  },
  {
    id: "b2b-redesign",
    title: "Structured SaaS Redesign",
    channel: "Call Notes",
    text: "We need a 5-page marketing website redesign (Home, Features, Pricing, About, Contact) using our existing Figma brand colors and copywriting that our marketing lead will deliver by 12th December. Must include HubSpot form embed on Contact and pass Lighthouse accessibility >= 90. Target launch is 20th December, fixed budget $1,800.",
  },
];
