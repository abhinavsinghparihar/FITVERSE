export interface ContactLink {
  id: "github" | "linkedin" | "email";
  label: string;
  handle: string;
  url: string;
  blurb: string;
}

export const CONTACT_LINKS: readonly ContactLink[] = [
  {
    id: "github",
    label: "GitHub",
    handle: "@abhinavsinghparihar",
    url: "https://github.com/abhinavsinghparihar",
    blurb: "Source code, commits and the other things I build.",
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    handle: "thakurabhinavsinghparihar",
    url: "https://www.linkedin.com/in/thakurabhinavsinghparihar",
    blurb: "Let's connect — collaborations, feedback and opportunities.",
  },
  {
    id: "email",
    label: "Email",
    handle: "thakurabhinavsinghparihar@gmail.com",
    url: "mailto:thakurabhinavsinghparihar@gmail.com",
    blurb: "Questions, feedback or collaboration ideas. I read every message.",
  },
] as const;

export const CONTACT_EMAIL = "thakurabhinavsinghparihar@gmail.com";
