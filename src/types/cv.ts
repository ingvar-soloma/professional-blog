export type RoleLensId = 'architect_presales' | 'ai_platform_fde';

export interface CvBadge {
  text: string;
  color?: 'indigo' | 'emerald' | 'blue' | 'default';
}

export interface CvHeader {
  name: string;
  title: string;
  location: string;
  availability?: string;
  email: string;
  linkedin: string;
  github: string;
  blog: string;
  logo?: string;
  favicon?: string;
  badges?: CvBadge[];
}

export interface CvAchievement {
  bold: string;
  text: string;
  highlight?: string;
  isProof?: boolean;
  lenses?: RoleLensId[];
}

export interface CvExperience {
  id?: string;
  role: string;
  company: string;
  location: string;
  date: string;
  domainTags?: string[];
  achievements: CvAchievement[];
}

export interface CvProject {
  id?: string;
  title: string;
  domainLabel?: string;
  desc: string;
  url?: string;
  tags: string[];
  blueprintId?: string;
}

export interface ArchitectureBlueprint {
  id: string;
  title: string;
  domainLabel: string;
  summary: string;
  mermaidDiagram: string;
  tradeOffs: string[];
  metrics?: string[];
  stack: string[];
  repoUrl?: string;
  lenses?: RoleLensId[];
}

export interface RoleLensConfig {
  id: RoleLensId;
  label: string;
  shortLabel: string;
  headline: string;
  summary: string[];
  featuredSkillCategories: string[];
  highlightedBlueprintIds: string[];
}

export interface CvData {
  schemaVersion: '2.0';
  updatedAt: string;
  header: CvHeader;
  summary: string[];
  roleLenses: Record<RoleLensId, RoleLensConfig>;
  skills: Record<string, string[]>;
  experience: CvExperience[];
  projects: CvProject[];
  blueprints: ArchitectureBlueprint[];
  methodologies: string[];
  education: {
    degree: string;
    university: string;
    date: string;
    desc: string;
  };
  architecturalPillars?: Array<{
    title: string;
    desc: string;
  }>;
  languages: Array<{
    name: string;
    level: string;
  }>;
  cognitiveProfile?: Array<{
    title: string;
    icon: string;
    desc: string;
  }>;
}
