import {
  getServerCmsPage,
  getServerEvents,
  getServerPrograms,
  getServerProjects,
  getServerResources,
} from '@/lib/cms-server';
import type { TeamGridBlockContent } from '@/modules/page-cms';
import type { SiteKnowledgeSnapshot } from '../domain/entities';

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function loadLiveSiteKnowledge(): Promise<SiteKnowledgeSnapshot> {
  const [programs, events, projects, resources, aboutPage, teamPage] = await Promise.all([
    getServerPrograms(),
    getServerEvents(),
    getServerProjects(),
    getServerResources(),
    getServerCmsPage('about'),
    getServerCmsPage('team'),
  ]);

  let aboutSummary =
    'LetzBeWell a.s.b.l. is a Luxembourg nonprofit cultivating emotional resilience and everyday wellbeing for children, parents, caregivers, educators, and workplaces.';
  if (aboutPage) {
    const richSection = aboutPage.sections.find((s) => s.blockType === 'rich_text');
    if (richSection && 'bodyHtml' in richSection.content) {
      const cleaned = stripHtml(richSection.content.bodyHtml);
      if (cleaned) {
        aboutSummary = cleaned.slice(0, 600);
      }
    }
  }

  const teamMembers: Array<{ name: string; role: string }> = [];
  if (teamPage) {
    for (const sec of teamPage.sections) {
      if (sec.blockType === 'team_grid') {
        const content = sec.content as TeamGridBlockContent;
        for (const member of content.members) {
          teamMembers.push({ name: member.name, role: member.role });
        }
      }
    }
  }

  return {
    programs: programs.map((p) => ({
      title: p.title,
      beneficiaryGroup: p.beneficiaryGroup,
      summary: p.summary,
      targetAudience: p.targetAudience,
    })),
    events: events.map((ev) => ({
      title: ev.title,
      category: ev.category,
      startsAt: ev.startsAt,
      location: ev.location,
      priceLabel: ev.priceLabel,
      remainingSeats: ev.seatsRemaining,
      maxCapacity: ev.maxCapacity,
      isFull: ev.isFull,
    })),
    projects: projects.map((pr) => ({
      title: pr.title,
      status: pr.status,
      beneficiary: pr.beneficiary,
      location: pr.location,
      summary: pr.summary,
    })),
    resources: resources.map((r) => ({
      title: r.title,
      type: r.type,
      tag: r.tag,
      summary: r.summary,
    })),
    aboutSummary,
    teamMembers,
  };
}
