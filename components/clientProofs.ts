type VideoMedia =
  | { kind: "recording"; src: string; poster: string; captions: string; duration: string }
  | { kind: "youtube"; src: string; poster: string };

type ProjectMedia = {
  kind: "project";
  src: string;
  alt: string;
  title: string;
  steps?: readonly string[];
};

export type ClientProof = {
  id: string;
  name: string;
  role: string;
  label: string;
  details: readonly { label: string; value: string }[];
  link?: { label: string; href: string };
} & (
  | { media: VideoMedia; quote: string; summary?: never }
  | { media: ProjectMedia; summary: string; quote?: never }
);

export const clientProofs: readonly ClientProof[] = [
  {
    id: "dexter",
    name: "Dexter",
    role: "CEO and founder · Game4Good",
    label: "Client video",
    media: {
      kind: "recording",
      src: "/testimonials/dexter-game4good.mp4",
      poster: "/testimonials/dexter-game4good-poster.jpg",
      captions: "/testimonials/dexter-game4good.vtt",
      duration: "0:30",
    },
    quote: "He's very talented at what he does. It's given me a lot of help.",
    details: [
      { label: "System", value: "Multiple AI agents and a cloud-backed operating workspace" },
      { label: "Client-reported", value: "Streamlined work and practical help, in Dexter's words" },
    ],
    link: { label: "Visit Game4Good", href: "https://www.game4good.gg/" },
  },
  {
    id: "machias",
    name: "Machias Norwood",
    role: "Nonprofit team · email operations",
    label: "Client video",
    media: {
      kind: "recording",
      src: "/testimonials/machias-norwood.mp4",
      poster: "/testimonials/machias-norwood-poster.jpg",
      captions: "/testimonials/machias-norwood.vtt",
      duration: "1:10",
    },
    quote: "The process was very easy to understand and apply.",
    details: [
      { label: "System", value: "Email agent for important messages, inbox organization, and draft replies" },
      { label: "Client-reported", value: "Easier, faster email triage, as described in Machias's video" },
    ],
  },
  {
    id: "karol",
    name: "Karol",
    role: "Granker's Team",
    label: "Client video",
    media: {
      kind: "youtube",
      src: "https://www.youtube-nocookie.com/embed/upEkMB8pYRA?autoplay=1&rel=0",
      poster: "https://i.ytimg.com/vi/upEkMB8pYRA/hqdefault.jpg",
    },
    quote: "He walks you through every step, keeps you in the loop, and delivers. You won't regret it.",
    details: [
      { label: "System", value: "Community, content, email, and connected workflow automation" },
      { label: "Result", value: "Clear process · kept in the loop · delivered" },
    ],
  },
  {
    id: "devon",
    name: "Devon",
    role: "Realtor Outreach · private workspace",
    label: "Private workspace",
    media: {
      kind: "project",
      src: "/testimonials/devon-portrait-enhanced.png",
      alt: "Portrait of Devon, enhanced from a photo he supplied",
      title: "Realtor growth workspace",
      steps: ["Import leads", "Research with sources", "Devon reviews"],
    },
    summary: "Ajani built a workspace to import and research Realtor candidates, review source-backed briefs, and keep the next action visible to Devon's team.",
    details: [
      { label: "Built", value: "Lead import, scheduled research, and candidate review" },
      { label: "Human control", value: "Devon reviews fit and outreach before sending" },
    ],
  },
  {
    id: "tammy",
    name: "Tammy Ogar",
    role: "Otaakara Services · children's care",
    label: "Personal website",
    media: {
      kind: "project",
      src: "/testimonials/tammy-ogar-clean-cutout.png",
      alt: "Portrait of Tammy Ogar",
      title: "Client personal website",
    },
    summary: "Ajani built a responsive website that introduces Tammy, explains the care services and service area, and gives families a direct way to ask about availability.",
    details: [
      { label: "Project", value: "Care services, Tammy's story, frequently asked questions" },
      { label: "Visitor path", value: "Explore care options, then request availability by email or phone" },
    ],
  },
];
