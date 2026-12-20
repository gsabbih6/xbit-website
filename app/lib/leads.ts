export const stages = ['New', 'Contacted', 'Won', 'Archived'] as const;
export const sources = {
  'contact-project-brief': 'Contact',
  'homepage-build-plan': 'Build plan',
} as const;

export type Stage = typeof stages[number];
export type Source = keyof typeof sources;

export type Submission = {
  name: string;
  email: string;
  phone: string;
  company: string;
  service: string;
  budget: string;
  message: string;
  source: Source;
  pageUrl: string;
  referrer: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
};

export type Lead = Submission & {
  id: number;
  createdAt: number;
  stage: Stage;
  notes: string;
  revision: number;
};

export type Inbox = {
  leads: Lead[];
  total: number;
  unread: number;
  page: number;
  pages: number;
};
