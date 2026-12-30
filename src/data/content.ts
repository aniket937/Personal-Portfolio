import { z } from "zod";
import { profile, interests, research } from "./profile";
import { experience } from "./experience";
import { memories } from "./achievements";
import { projects, visuals } from "./projects";
import { skills } from "./skills";
import { rows, total } from "./contributions";
const short = z.string().trim().max(140);
const title = short.min(1);
const body = z.string().trim().max(2200);
const url = z.union([z.literal(""), z.url({ protocol: /^https?$/ }).max(1000)]);
const asset = z
  .string()
  .max(400)
  .regex(
    /^\/(?!\/)(?!.*\.\.)[^?#\\]+\.(png|jpe?g|webp)$/i,
    "Choose a local photo",
  );
const photo = z.union([asset, z.literal("")]);
const list = z.array(title).max(40);
const unique = (items: string[]) =>
  new Set(items.map((x) => x.toLowerCase())).size === items.length;
export const schema = z.object({
  profile: z.object({
    name: title,
    role: title,
    city: title,
    email: z.email(),
    github: url,
    linkedin: url,
    x: url,
    instagram: url,
    available: z.boolean(),
    greeting: title,
    byline: title,
    hero: photo,
    resume: z.string().regex(/^\/(resume|media\/[a-f0-9-]+)\.pdf$/),
    contact: title,
    showIntro: z.boolean(),
  }),
  about: z.object({
    photo,
    lead: body,
    position: short,
    current: body,
    highlight: body,
    education: short,
    school: short,
  }),
  projects: z
    .array(
      z.object({
        name: title,
        slug: z
          .string()
          .regex(
            /^[a-z0-9]+(-[a-z0-9]+)*$/,
            "Use lowercase letters, numbers and single hyphens",
          )
          .max(80),
        visual: z.enum(visuals),
        brief: title,
        category: short,
        overview: body,
        repo: url,
        problem: body,
        role: body,
        solution: body,
        architecture: body,
        tools: body,
      }),
    )
    .max(40)
    .refine(
      (p) => unique(p.map((v) => v.slug)),
      "Project addresses must be unique",
    ),
  experience: z
    .array(
      z.object({
        tab: title,
        title,
        organisation: title,
        dates: short,
        description: body,
        url,
        photos: z.array(asset).max(24),
      }),
    )
    .max(24),
  memories: z
    .array(
      z.object({
        event: title,
        rank: title,
        year: short,
        place: short,
        institution: short,
        description: body,
        certificate: url,
        photos: z.array(asset).max(24),
      }),
    )
    .max(60),
  skills: z.object({
    tools: list.refine(unique, "Use unique skill names"),
    focus: body,
  }),
  research: z.object({
    intro: body,
    interests: list.max(8).refine(unique, "Use unique interests"),
    topics: list,
  }),
  calendar: z.object({
    total: z.number().int().min(0).max(10000000),
    rows: z.array(z.string().regex(/^[0-4-]{53}$/)).length(7),
    period: title,
  }),
});
export type ContentData = z.infer<typeof schema>;
export const defaults: ContentData = {
  profile: {
    name: profile.name,
    role: profile.role,
    city: profile.location[0],
    email: profile.email,
    github: profile.github,
    linkedin: profile.linkedin,
    x: profile.x,
    instagram: profile.instagram,
    available: true,
    greeting: "Hey there, I’m",
    byline: "an AI/ML Developer.",
    hero: "/actual%20image%20to%20add%20on%20landing%20page.png",
    resume: "/resume.pdf",
    contact: "Let’s build something meaningful.",
    showIntro: true,
  },
  about: {
    photo: "/new1.jpg",
    lead: "I built CropIQ to spot crop damage in satellite images and GetMe.ai to connect students with campus recruiters.",
    position: "AI & Research Intern at Incubein Foundation",
    current:
      "I’m building SYNCLR to help teachers see which skills students have mastered and where they need practice.",
    highlight:
      "I led Team Concordia to the Smart India Hackathon finals with Nivaranam, a tool for reporting civic issues.",
    education: "B.Tech · Computer Engineering",
    school: "SVPCET, Nagpur · Class of 2027",
  },
  projects: projects.map((p, i) => ({
    ...p,
    visual: visuals[i],
  })),
  experience: experience.map((e) => ({
    ...e,
    dates: e.dates || "",
    url: e.url || "",
    photos: e.photos.map(([f]) => "/Work Experience/" + f),
  })),
  memories: memories.map((m) => ({
    ...m,
    certificate: m.certificate
      ? "https://drive.google.com/file/d/" + m.certificate + "/view"
      : "",
  })),
  skills: {
    tools: skills.map((x) => x.name),
    focus:
      "Object detection · Neural networks · Geodata analytics · Generative AI · Smart contracts",
  },
  research: {
    intro:
      "My research interests lie in computer vision, multimodal artificial intelligence, natural language processing and the development of intelligent systems for real-world applications.",
    interests,
    topics: research,
  },
  calendar: { total, rows, period: "in the last year" },
};
