import { aiProviderService } from '../ai/provider.js';
import { AIProviderType } from '../ai/types.js';

export interface MentorProfile {
  id: string;
  name: string;
  title: string;
  company: string;
  domainExpertise: string[];
  skills: string[];
  geography: string;
  previousExitsOrScaleExperience?: string;
  availableHoursPerMonth: number;
}

export interface MentorMatch {
  mentorId: string;
  mentorName: string;
  matchScore: number;
  matchingRationale: string;
  suggestedDiscussionTopics: string[];
}

export interface MentorMatchResult {
  startupId: string;
  startupName: string;
  topMatches: MentorMatch[];
  matchedBy: {
    provider: AIProviderType;
    model: string;
    timestamp: string;
  };
}

export class MentorMatcherAgent {
  async matchMentors(
    startup: {
      id: string;
      name: string;
      industry: string;
      techStack: string;
      keyChallenges: string[];
      growthStage: string;
    },
    mentorPool: MentorProfile[],
    provider?: AIProviderType,
    customModel?: string
  ): Promise<MentorMatchResult> {
    if (mentorPool.length === 0) {
      return {
        startupId: startup.id,
        startupName: startup.name,
        topMatches: [],
        matchedBy: { provider: provider || 'simulation', model: 'none', timestamp: new Date().toISOString() },
      };
    }

    const systemPrompt = `You are the FounderOS Mentor Matcher Agent.
Your job is to strategically pair early-stage startup founders with the most impactful mentors in the accelerator pool.
Consider:
1. Direct domain fit (fintech, supply chain, cloud infrastructure, AI)
2. Immediate operational roadblocks (fundraising, product-market fit, enterprise sales, regulatory licensing)
3. Complementary skills and mentor availability.

Output STRICTLY valid JSON matching:
{
  "topMatches": [
    {
      "mentorId": "...",
      "mentorName": "...",
      "matchScore": number (0-100),
      "matchingRationale": "Specific explanation of why this mentor solves the founder's immediate bottleneck",
      "suggestedDiscussionTopics": ["Topic 1", "Topic 2"]
    }
  ]
}`;

    const userPrompt = `Startup Profile:
- Name: ${startup.name}
- Industry: ${startup.industry}
- Stage: ${startup.growthStage}
- Tech Stack: ${startup.techStack}
- Key Bottlenecks / Challenges: ${startup.keyChallenges.join(', ')}

Available Mentor Pool:
${JSON.stringify(mentorPool, null, 2)}`;

    const response = await aiProviderService.complete(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      {
        agentKey: 'mentor-matcher',
        provider,
        model: customModel,
        responseFormat: 'json',
        temperature: 0.2,
      }
    );

    const poolFallback = () => ({
      topMatches: mentorPool.slice(0, 2).map((m, idx) => ({
        mentorId: m.id,
        mentorName: m.name,
        matchScore: 85 - idx * 5,
        matchingRationale: `Strong functional alignment with ${startup.name}'s current stage.`,
        suggestedDiscussionTopics: ['Go-to-market plan', 'Seed fundraising readiness'],
      })),
    });

    let parsed: any;
    if (response.provider === 'simulation') {
      // Simulation gets deterministic, pool-derived output — never canned
      // personas that don't exist in the directory.
      parsed = poolFallback();
    } else {
      try {
        const cleanJson = response.text.replace(/```json/g, '').replace(/```/g, '').trim();
        parsed = JSON.parse(cleanJson);
      } catch {
        parsed = poolFallback();
      }
      // Hallucination guard: only mentors actually in the pool may be matched.
      const poolIds = new Set(mentorPool.map(m => m.id));
      const poolNames = new Set(mentorPool.map(m => m.name));
      parsed.topMatches = (parsed.topMatches || []).filter(
        (m: any) => poolIds.has(m.mentorId) || poolNames.has(m.mentorName)
      );
    }

    return {
      startupId: startup.id,
      startupName: startup.name,
      topMatches: parsed.topMatches || [],
      matchedBy: {
        provider: response.provider,
        model: response.model,
        timestamp: new Date().toISOString(),
      },
    };
  }
}

export const mentorMatcherAgent = new MentorMatcherAgent();
