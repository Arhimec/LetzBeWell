import type {
  ChatRecommendedLink,
  ChatReplyDTO,
  SiteKnowledgeSnapshot,
} from '../domain/entities';

function formatShortDate(iso: string): string {
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return iso;
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(parsed));
}

function dedupeLinks(links: ChatRecommendedLink[]): ChatRecommendedLink[] {
  const seen = new Set<string>();
  const result: ChatRecommendedLink[] = [];
  for (const link of links) {
    if (!seen.has(link.href)) {
      seen.add(link.href);
      result.push(link);
    }
  }
  return result.slice(0, 3);
}

export function suggestLinksAndPrompts(
  userMessage: string,
  replyText?: string
): { recommendedLinks: ChatRecommendedLink[]; suggestions: string[] } {
  const haystack = `${userMessage} ${replyText ?? ''}`.toLowerCase();
  const links: ChatRecommendedLink[] = [];
  const suggestions: string[] = [];

  if (/\b(kids?|child|children|youth|schools?|maison relais|teens?|students?)\b/.test(haystack)) {
    links.push({
      label: 'Kids & Youth Programs',
      href: '/programs?group=kids',
      description: 'Playful emotional literacy and mindfulness workshops for ages 4–14',
    });
    suggestions.push('What upcoming events are open for kids?');
  }

  if (/\b(parents?|caregivers?|moms?|dads?|family|families|educators?|teachers?|burnout)\b/.test(haystack)) {
    links.push({
      label: 'Parents & Caregivers Programs',
      href: '/programs?group=adults',
      description: 'Support circles and practical toolkits for parents and educators',
    });
    suggestions.push('Show free resources for parents and educators');
  }

  if (/\b(workplaces?|company|companies|corporate|teams?|employees?|offices?|hr|organizations?|partner\w*)\b/.test(haystack)) {
    links.push({
      label: 'Workplace Wellbeing Programs',
      href: '/programs?group=workplaces',
      description: 'Psychological safety and resilience workshops for Luxembourg teams',
    });
    suggestions.push('How do we send a program inquiry?');
  }

  if (/\b(events?|workshops?|calendar|rsvp|spots?|seats?|register\w*|registration|upcoming|dates?)\b/.test(haystack)) {
    links.push({
      label: 'Upcoming Events Calendar',
      href: '/events',
      description: 'Browse dates, live remaining seats, and reserve your spot',
    });
    suggestions.push('Which programs are available for families?');
  }

  if (/\b(resources?|articles?|pdfs?|files?|downloads?|guides?|toolkits?|read|links?|pictures?)\b/.test(haystack)) {
    links.push({
      label: 'Educational Resources Hub',
      href: '/resources',
      description: 'Read articles, download guides, and explore curated wellbeing links',
    });
    suggestions.push('What projects is LetzBeWell running in Luxembourg?');
  }

  if (/\b(projects?|communes?|cantons?|initiatives?|impact|galler\w*)\b/.test(haystack)) {
    links.push({
      label: 'Projects Showcase',
      href: '/projects',
      description: 'Explore present, past, and upcoming community initiatives',
    });
    suggestions.push('Tell me about the LetzBeWell team');
  }

  if (/\b(teams?|founder|claire|psychologists?|facilitators?|who are you|about|mission|vision|asbl)\b/.test(haystack)) {
    links.push({
      label: 'About LetzBeWell',
      href: '/about',
      description: 'Our mission, vision, and four core values in Luxembourg',
    });
    links.push({
      label: 'Meet Our Team',
      href: '/team',
      description: 'Founder and multidisciplinary educators & facilitators',
    });
    suggestions.push('How can I contact or volunteer with LetzBeWell?');
  }

  if (/\b(contact|email|phone|reach|volunteer\w*|donat\w*|inquir\w*|prices?|costs?|free)\b/.test(haystack)) {
    links.push({
      label: 'Contact Us',
      href: '/contact',
      description: 'Send a direct message to the LetzBeWell Luxembourg team',
    });
    suggestions.push('Browse all wellbeing programs');
  }

  if (/\b(breath\w*|calm\w*|stress\w*|anxious|anxiety|mindful\w*|grounding|relax\w*|overwhelm\w*|meditat\w*)\b/.test(haystack)) {
    links.push({
      label: 'Wellbeing Resources Hub',
      href: '/resources',
      description: 'Practical guides and everyday emotional literacy tools',
    });
    suggestions.push('Give me a quick mindfulness activity to try with kids');
    suggestions.push('What upcoming workshops can I join?');
  }

  if (links.length === 0) {
    links.push(
      {
        label: 'Explore Programs',
        href: '/programs',
        description: 'Browse workshops for kids, caregivers, workplaces, and communities',
      },
      {
        label: 'Upcoming Events',
        href: '/events',
        description: 'Check upcoming community sessions with live seat counts',
      },
      {
        label: 'Contact Us',
        href: '/contact',
        description: 'Reach our team directly with your question',
      }
    );
  }

  const defaultSuggestions = [
    'What upcoming events still have open spots?',
    'Guide me through a 1-minute calming breathing exercise',
    'Which programs help parents and kids?',
  ];
  const mergedSuggestions = Array.from(new Set([...suggestions, ...defaultSuggestions])).slice(0, 3);

  return {
    recommendedLinks: dedupeLinks(links),
    suggestions: mergedSuggestions,
  };
}

export function buildGroundedFallbackReply(
  userMessage: string,
  knowledge: SiteKnowledgeSnapshot
): ChatReplyDTO {
  const q = userMessage.toLowerCase();
  const { recommendedLinks, suggestions } = suggestLinksAndPrompts(userMessage);

  // 1. Everyday mindfulness / calming / breathing exercise
  if (/\b(breath\w*|calm\w*|stress\w*|anxious|anxiety|mindful\w*|grounding|relax\w*|overwhelm\w*)\b/.test(q)) {
    const isForKids = /\b(kids?|child|children|son|daughter|classroom|schools?)\b/.test(q);
    if (isForKids) {
      return {
        mode: 'builtin',
        message: [
          'Here is a gentle 1-minute **"Five-Finger Starfish Breath"** you can try together with a child:',
          '1. Hold one hand open like a starfish.\n2. With the other pointer finger, slowly trace **up** the thumb while breathing **in** gently (1–2–3).\n3. Trace **down** the thumb while breathing **out** like blowing a soap bubble (1–2–3–4).\n4. Continue smoothly across all five fingers.',
          'Kids often enjoy giving their breath a favorite color! You can also explore our Kids & Youth workshops and downloadable activity guides for more playful emotional literacy tools.',
        ].join('\n\n'),
        recommendedLinks,
        suggestions,
      };
    }

    return {
      mode: 'builtin',
      message: [
        'Let’s take a gentle 1-minute pause together with **Box Breathing (4–4–4–4)**:',
        '1. **Inhale** slowly through your nose for **4 seconds**.\n2. **Hold** softly for **4 seconds** (drop your shoulders).\n3. **Exhale** smoothly through your mouth for **4 seconds**.\n4. **Rest** for **4 seconds**, then repeat 3–4 rounds.',
        'If you prefer grounding through the senses, try **5–4–3–2–1**: notice 5 things you see, 4 you can feel, 3 you hear, 2 you smell, and 1 kind breath for yourself.',
      ].join('\n\n'),
      recommendedLinks,
      suggestions,
    };
  }

  // 2. Upcoming events & seats
  if (/\b(events?|calendar|rsvp|spots?|seats?|register\w*|upcoming|when|dates?)\b/.test(q)) {
    const openEvents = knowledge.events.filter((e) => !e.isFull).slice(0, 4);
    if (openEvents.length > 0) {
      const lines = openEvents.map(
        (ev) =>
          `• **${ev.title}** (${ev.category}) — ${formatShortDate(ev.startsAt)} in ${ev.location} • ${ev.priceLabel} • ${ev.remainingSeats} of ${ev.maxCapacity} spots left`
      );
      return {
        mode: 'builtin',
        message: [
          `Here are upcoming LetzBeWell sessions currently open for registration:`,
          lines.join('\n'),
          'You can reserve a spot directly as a guest on the Events page (no account required).',
        ].join('\n\n'),
        recommendedLinks,
        suggestions,
      };
    }
  }

  // 3. Programs (filtered by beneficiary group if mentioned)
  if (/\b(programs?|workshops?|shop|kids?|child|children|parents?|caregivers?|workplaces?|company|companies|corporate|communit\w*|inquir\w*)\b/.test(q)) {
    let groupFilter: string | null = null;
    let groupLabel = 'all beneficiary groups';
    if (/\b(kids?|child|children|youth|schools?|maison relais)\b/.test(q)) {
      groupFilter = 'kids';
      groupLabel = 'Kids & Youth';
    } else if (/\b(parents?|caregivers?|educators?|teachers?|family|families)\b/.test(q)) {
      groupFilter = 'adults';
      groupLabel = 'Parents & Caregivers';
    } else if (/\b(workplaces?|company|companies|corporate|employees?|hr|offices?|partner\w*)\b/.test(q)) {
      groupFilter = 'workplaces';
      groupLabel = 'Workplaces';
    } else if (/\b(communit\w*|communes?)\b/.test(q)) {
      groupFilter = 'community';
      groupLabel = 'Community';
    }

    const matched = (
      groupFilter
        ? knowledge.programs.filter((p) => p.beneficiaryGroup === groupFilter)
        : knowledge.programs
    ).slice(0, 4);

    if (matched.length > 0) {
      const lines = matched.map(
        (p) => `• **${p.title}** (${p.targetAudience}) — ${p.summary}`
      );
      return {
        mode: 'builtin',
        message: [
          `Here are LetzBeWell programs for **${groupLabel}**:`,
          lines.join('\n'),
          'Our Programs page uses an inquiry-only basket (no online payment needed) — simply select the programs you are interested in and send an inquiry to our Luxembourg team.',
        ].join('\n\n'),
        recommendedLinks,
        suggestions,
      };
    }
  }

  // 4. Resources
  if (/\b(resources?|articles?|pdfs?|files?|downloads?|guides?|toolkits?|read|links?)\b/.test(q)) {
    const items = knowledge.resources.slice(0, 4);
    const lines = items.map((r) => `• **${r.title}** (${r.type} • ${r.tag}) — ${r.summary}`);
    return {
      mode: 'builtin',
      message: [
        'Our **Educational Resources Hub** includes articles, downloadable guides, curated links, and visuals:',
        lines.length > 0 ? lines.join('\n') : 'Visit the Resources Hub to browse all published guides.',
      ].join('\n\n'),
      recommendedLinks,
      suggestions,
    };
  }

  // 5. Projects
  if (/\b(projects?|initiatives?|communes?|cantons?|impact)\b/.test(q)) {
    const items = knowledge.projects.slice(0, 4);
    const lines = items.map(
      (p) => `• **${p.title}** (${p.status} • ${p.location}) — ${p.summary}`
    );
    return {
      mode: 'builtin',
      message: [
        'Here are featured LetzBeWell projects across Luxembourg:',
        lines.length > 0 ? lines.join('\n') : 'Explore our Projects Showcase for active and past initiatives.',
      ].join('\n\n'),
      recommendedLinks,
      suggestions,
    };
  }

  // 6. About / Team
  if (/\b(about|mission|vision|teams?|founder|who|luxembourg|asbl)\b/.test(q)) {
    const teamPreview = knowledge.teamMembers
      .slice(0, 4)
      .map((m) => `• **${m.name}** — ${m.role}`)
      .join('\n');
    return {
      mode: 'builtin',
      message: [
        knowledge.aboutSummary,
        teamPreview ? `Some of the people bringing LetzBeWell to life:\n${teamPreview}` : '',
      ]
        .filter(Boolean)
        .join('\n\n'),
      recommendedLinks,
      suggestions,
    };
  }

  // 7. Contact / general greeting / default overview
  const openCount = knowledge.events.filter((e) => !e.isFull).length;
  return {
    mode: 'builtin',
    message: [
      `Hello! I’m the **LëtzBeWell Assistant** — I can help you explore our **${knowledge.programs.length} wellbeing programs**, **${openCount} open upcoming events**, **${knowledge.projects.length} Luxembourg projects**, and **${knowledge.resources.length} educational resources**, or walk you through a quick calming breathing exercise.`,
      'Try asking about workshops for kids, parents, or workplaces, upcoming event dates, or a 1-minute mindfulness break!',
    ].join('\n\n'),
    recommendedLinks,
    suggestions,
  };
}
