import { GoogleGenerativeAI } from '@google/generative-ai';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const MAX_RETRIES = 4;
const INITIAL_RETRY_DELAY_MS = 1000;

const genAI = GEMINI_API_KEY ? new GoogleGenerativeAI(GEMINI_API_KEY) : null;

const JSON_FORMAT_INSTRUCTION = 'Return ONLY a valid JSON object. Do NOT include markdown formatting, code blocks, or any other text. Just the raw JSON.';

const TRANSIENT_ERROR_STATUSES = new Set([429, 500, 502, 503, 504]);

function isTransientError(error: any): boolean {
  if (!error) return false;
  if (error.status && TRANSIENT_ERROR_STATUSES.has(error.status)) return true;
  const msg = (error.message || '').toLowerCase();
  if (msg.includes('timeout') || msg.includes('timed out')) return true;
  if (msg.includes('econnreset') || msg.includes('econnrefused') || msg.includes('etimedout')) return true;
  if (msg.includes('fetch') && (msg.includes('network') || msg.includes('socket'))) return true;
  if (msg.includes('service unavailable') || msg.includes('high demand')) return true;
  if (msg.includes('rate limit') || msg.includes('quota')) return true;
  return false;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callGemini(prompt: string, isJSON: boolean = true): Promise<any> {
  if (!genAI) {
    throw new Error('GEMINI_API_KEY not configured. Please set it in your .env file.');
  }

  let lastError: any = null;

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      const model = genAI.getGenerativeModel({ model: GEMINI_MODEL });
      const finalPrompt = isJSON ? `${prompt}\n\n${JSON_FORMAT_INSTRUCTION}` : prompt;
      const result = await model.generateContent(finalPrompt);
      const response = result.response;
      let text = response.text();

      if (isJSON) {
        text = text
          .replace(/```json\n?/g, '')
          .replace(/```\n?/g, '')
          .trim();
        return JSON.parse(text);
      }

      return text;
    } catch (error) {
      lastError = error;
      const isTransient = isTransientError(error);
      const isLastAttempt = attempt === MAX_RETRIES - 1;

      if (isTransient && !isLastAttempt) {
        const waitMs = INITIAL_RETRY_DELAY_MS * Math.pow(2, attempt);
        const jitterMs = Math.floor(Math.random() * 500);
        console.warn(
          `[AI Service] Transient error on attempt ${attempt + 1}/${MAX_RETRIES}. ` +
          `Retrying in ${(waitMs + jitterMs) / 1000}s. ` +
          `Error: ${(error as Error).message?.substring(0, 120) || 'Unknown'}`
        );
        await delay(waitMs + jitterMs);
        continue;
      }

      console.error(
        `[AI Service] Error on attempt ${attempt + 1}/${MAX_RETRIES} ` +
        `(transient=${isTransient}): ${(error as Error).message?.substring(0, 200) || 'Unknown'}`
      );
      break;
    }
  }

  throw lastError;
}

export interface SentimentResult {
  sentiment: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
  confidence: number;
  explanation: string;
  keyPoints: string[];
}

export interface SummaryResult {
  summary: string;
  keyTopics: string[];
  actionItems: string[];
  customerMood: string;
}

export interface FollowUpEmailResult {
  subject: string;
  body: string;
  greeting: string;
  closing: string;
  suggestedCC: string[];
}

export interface OpportunityPrediction {
  probability: number;
  predictedStage: string;
  reasoning: string[];
  riskFactors: string[];
  strengths: string[];
  recommendations: string[];
}

export interface NextAction {
  action: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  urgency: string;
  explanation: string;
  suggestedDeadline: string;
  template?: string;
}

export interface CustomerProfileSummary {
  overview: string;
  relationshipStatus: string;
  businessValue: string;
  painPoints: string[];
  interests: string[];
  preferredCommunication: string;
  nextSteps: string[];
  customerTier: 'VIP' | 'IMPORTANT' | 'STANDARD' | 'AT_RISK';
  healthScore: number;
}

export interface AIFallbackAware {
  isFallback?: boolean;
  fallbackReason?: string;
}

function wrapFallback<T>(result: T, reason: string): T & AIFallbackAware {
  console.warn(`[AI Service] Using fallback result. Reason: ${reason}`);
  return { ...result, isFallback: true, fallbackReason: reason };
}

function truncate(text: string, maxLen: number = 300): string {
  if (!text) return '';
  const cleaned = text.replace(/\s+/g, ' ').trim();
  return cleaned.length > maxLen ? cleaned.substring(0, maxLen) + '...' : cleaned;
}

function extractKeywords(text: string, limit: number = 4): string[] {
  if (!text) return [];
  const stopWords = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
    'of', 'with', 'by', 'from', 'is', 'are', 'was', 'were', 'be', 'been',
    'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
    'could', 'should', 'may', 'might', 'must', 'shall', 'can', 'need',
    'dear', 'sincerely', 'regards', 'thank', 'thanks', 'you', 'your',
    'our', 'we', 'i', 'me', 'my', 'this', 'that', 'these', 'those',
    'about', 'as', 'into', 'through', 'during', 'before', 'after',
    'above', 'below', 'between', 'out', 'off', 'over', 'under', 'again',
    'further', 'then', 'once', 'here', 'there', 'when', 'where', 'why',
    'how', 'all', 'each', 'few', 'more', 'most', 'other', 'some', 'such',
    'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very',
    'just', 'also', 'now', 'please', 'kindly', 'let', 'us', 'know',
  ]);
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 3 && !stopWords.has(w));
  const freq = new Map<string, number>();
  words.forEach((w) => freq.set(w, (freq.get(w) || 0) + 1));
  return Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([w]) => w.charAt(0).toUpperCase() + w.slice(1));
}

function fallbackSummarizeConversation(
  conversationTitle: string,
  conversationContent: string,
  conversationType: string
): SummaryResult & AIFallbackAware {
  const content = conversationContent || conversationTitle || '';
  const summary = truncate(
    `This ${conversationType || 'customer'} conversation titled "${conversationTitle || 'Untitled'}" covers: ${truncate(content, 220)}.`,
    280
  );
  const keyTopics = extractKeywords(content, 4);
  if (keyTopics.length === 0) {
    keyTopics.push(`${conversationType || 'Discussion'} details`, 'Key outcomes', 'Follow-up items', 'Customer needs');
  }
  const actionItems: string[] = [];
  const lower = content.toLowerCase();
  if (lower.includes('follow') || lower.includes('next step') || lower.includes('schedule')) {
    actionItems.push('Schedule follow-up meeting as discussed');
  }
  if (lower.includes('email') || lower.includes('send')) {
    actionItems.push('Send follow-up email with meeting notes');
  }
  if (lower.includes('proposal') || lower.includes('quote') || lower.includes('pricing')) {
    actionItems.push('Prepare and share proposal / pricing information');
  }
  if (lower.includes('demo') || lower.includes('demonstration') || lower.includes('presentation')) {
    actionItems.push('Arrange product demo / presentation');
  }
  if (actionItems.length === 0) {
    actionItems.push('Review conversation notes and identify key action items', 'Follow up with customer within 2 business days');
  }
  const mood = lower.includes('happy') || lower.includes('great') || lower.includes('excellent') || lower.includes('pleased')
    ? 'Positive and engaged'
    : lower.includes('concern') || lower.includes('issue') || lower.includes('problem') || lower.includes('frustrat')
      ? 'Cautious with some concerns'
      : 'Neutral and cooperative';
  return wrapFallback(
    { summary, keyTopics, actionItems, customerMood: mood },
    'AI service unavailable - generated rule-based summary'
  );
}

function fallbackGenerateFollowUpEmail(
  customerName: string,
  conversationSummary: string,
  conversationType: string,
  keyTopics: string[],
  actionItems: string[]
): FollowUpEmailResult & AIFallbackAware {
  const name = customerName?.trim() || 'there';
  const first = name.split(' ')[0] || name;
  const summaryText = conversationSummary?.trim() || 'our recent conversation';
  const topicsLine = keyTopics?.length
    ? `Topics covered included ${keyTopics.slice(0, 3).join(', ')}${keyTopics.length > 3 ? ', and more' : ''}.`
    : 'We covered several items important to your business needs.';
  const actionsBlock = actionItems?.length
    ? '\n\nHere is a recap of the key next steps:\n' + actionItems.map((a, i) => `${i + 1}. ${a}`).join('\n')
    : '';
  const subject = `Following up on our ${conversationType || 'conversation'}${first ? `, ${first}` : ''}`;
  const greeting = `Hi ${first},`;
  const body =
    `${greeting}\n\n` +
    `Thank you for taking the time for our ${conversationType || 'conversation'} recently. ` +
    `I appreciated the opportunity to discuss ${truncate(summaryText, 140)}.\n\n` +
    `${topicsLine}${actionsBlock}\n\n` +
    `Please let me know if you have any questions in the meantime, or if there is anything else I can provide to help move things forward. ` +
    `I'm happy to jump on a quick call at your convenience.\n\n` +
    `Looking forward to hearing from you.`;
  const closing = `Best regards,`;
  return wrapFallback(
    { subject: truncate(subject, 75), body, greeting, closing, suggestedCC: [] },
    'AI service unavailable - generated template email'
  );
}

function fallbackAnalyzeSentiment(
  conversationContent: string,
  conversationTitle: string
): SentimentResult & AIFallbackAware {
  const text = `${conversationTitle || ''} ${conversationContent || ''}`.toLowerCase();
  const positiveWords = [
    'happy', 'great', 'excellent', 'amazing', 'love', 'perfect', 'thank', 'thanks',
    'appreciate', 'impressed', 'fantastic', 'wonderful', 'pleased', 'excited',
    'satisfied', 'outstanding', 'awesome', 'superb', 'good', 'helpful', 'useful',
    'valuable', 'interested', 'forward', 'looking forward', 'yes', 'agree',
  ];
  const negativeWords = [
    'concern', 'concerned', 'worry', 'worried', 'issue', 'problem', 'frustrat',
    'disappoint', 'upset', 'unhappy', 'dissatisfy', 'bad', 'complain', 'delay',
    'missing', 'broken', 'error', 'fail', 'unfortunate', 'regret', 'unclear',
    'confus', 'hesitat', 'risk', 'danger', 'slow', 'expensive', 'no', 'cannot',
    'unable', 'cancel',
  ];
  let posScore = 0;
  let negScore = 0;
  const keyPoints: string[] = [];
  positiveWords.forEach((w) => {
    if (text.includes(w)) {
      posScore++;
      keyPoints.push(`Positive indicator: "${w}" found in dialogue`);
    }
  });
  negativeWords.forEach((w) => {
    if (text.includes(w)) {
      negScore++;
      keyPoints.push(`Negative indicator: "${w}" found in dialogue`);
    }
  });
  let sentiment: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
  let confidence: number;
  let explanation: string;
  if (posScore > negScore + 1) {
    sentiment = 'POSITIVE';
    confidence = Math.min(0.95, 0.6 + posScore * 0.06);
    explanation = `Conversation contains ${posScore} positive cues vs ${negScore} negative cues, indicating an overall positive customer attitude.`;
  } else if (negScore > posScore + 1) {
    sentiment = 'NEGATIVE';
    confidence = Math.min(0.95, 0.6 + negScore * 0.06);
    explanation = `Conversation contains ${negScore} negative cues vs ${posScore} positive cues, indicating potential customer dissatisfaction.`;
  } else {
    sentiment = 'NEUTRAL';
    confidence = 0.55 + Math.abs(posScore - negScore) * 0.05;
    explanation = `Balanced mix of positive (${posScore}) and negative (${negScore}) signals suggests a neutral or pragmatic customer disposition.`;
  }
  if (keyPoints.length === 0) {
    keyPoints.push('No strong sentiment signals detected in the transcript', 'Tone appears factual and business-oriented');
  }
  return wrapFallback(
    { sentiment, confidence: Math.round(confidence * 100) / 100, explanation, keyPoints: keyPoints.slice(0, 4) },
    'AI service unavailable - ran lexicon-based sentiment analysis'
  );
}

function fallbackPredictOpportunity(
  opportunityTitle: string,
  opportunityDescription: string,
  dealValue: number,
  currentStage: string,
  _customerHistory: string,
  recentConversations: string[]
): OpportunityPrediction & AIFallbackAware {
  const stage = (currentStage || '').toUpperCase();
  const desc = `${opportunityTitle || ''} ${opportunityDescription || ''} ${recentConversations?.join(' ') || ''}`.toLowerCase();
  const stageWeights: Record<string, number> = {
    LEAD: 20,
    QUALIFIED: 35,
    PROPOSAL: 55,
    'PROPOSAL SENT': 60,
    NEGOTIATION: 72,
    'NEGOTIATION/REVIEW': 75,
    CLOSED: 92,
    WON: 98,
    LOST: 2,
  };
  let base = stageWeights[stage] ?? 40;
  if (desc.includes('urgent') || desc.includes('asap') || desc.includes('immediately')) base += 8;
  if (desc.includes('budget') || desc.includes('approved')) base += 6;
  if (desc.includes('stakeholder') || desc.includes('decision maker')) base += 4;
  if (desc.includes('meeting') || desc.includes('scheduled') || desc.includes('demo')) base += 3;
  if (recentConversations && recentConversations.length >= 2) base += 5;
  if ((dealValue || 0) > 50000) base += 2;
  if (desc.includes('concern') || desc.includes('issue') || desc.includes('risk')) base -= 8;
  if (desc.includes('competitor')) base -= 5;
  base = Math.max(5, Math.min(95, base));
  const predictedStage = base >= 85 ? 'WON' : base <= 15 ? 'LOST' : stage || 'QUALIFIED';
  const reasoning: string[] = [
    `Current stage "${currentStage || 'N/A'}" historically correlates with ~${Math.round(base)}% close probability`,
  ];
  if (recentConversations && recentConversations.length > 0) {
    reasoning.push(`${recentConversations.length} recent conversation(s) indicate active engagement`);
  }
  if (dealValue && dealValue > 0) {
    reasoning.push(`Deal value of $${dealValue.toLocaleString()} factored into risk profile`);
  }
  const riskFactors: string[] = [];
  if (base < 50) riskFactors.push('Early-stage opportunity - not yet fully qualified');
  if (desc.includes('competitor')) riskFactors.push('Competitive landscape detected - may face rival offers');
  if (desc.includes('budget') === false && base < 70) riskFactors.push('Budget confirmation unclear');
  if (desc.includes('stakeholder') === false) riskFactors.push('Decision-maker engagement not yet confirmed');
  if (riskFactors.length === 0) riskFactors.push('Maintain momentum - no major risks identified yet');
  const strengths: string[] = [];
  if (base >= 50) strengths.push(`Opportunity has progressed to ${currentStage || 'qualified'} stage`);
  if (recentConversations && recentConversations.length > 0) strengths.push('Multiple customer touchpoints logged');
  if (desc.includes('demo') || desc.includes('proposal')) strengths.push('Concrete next artifacts in motion (demo/proposal)');
  if (strengths.length === 0) strengths.push('Opportunity created - upside potential remains');
  const recommendations: string[] = [];
  recommendations.push('Schedule a follow-up within the next 48 hours to maintain momentum');
  if (base < 65) recommendations.push('Confirm budget, timeline, and decision criteria with the customer');
  recommendations.push('Identify and engage additional stakeholders where appropriate');
  recommendations.push('Send a brief recap email reinforcing value and next steps');
  return wrapFallback(
    {
      probability: Math.round(base),
      predictedStage,
      reasoning: reasoning.slice(0, 4),
      riskFactors: riskFactors.slice(0, 4),
      strengths: strengths.slice(0, 4),
      recommendations: recommendations.slice(0, 4),
    },
    'AI service unavailable - ran rule-based deal prediction'
  );
}

function fallbackSuggestNextAction(
  customerName: string,
  customerStatus: string,
  recentConversations: string[],
  openOpportunities: string[],
  pendingTasks: string[],
  lastContactDate: string
): NextAction & AIFallbackAware {
  const hasOpps = openOpportunities && openOpportunities.length > 0;
  const hasTasks = pendingTasks && pendingTasks.length > 0;
  const hasConvs = recentConversations && recentConversations.length > 0;
  const lastContact = lastContactDate && lastContactDate !== 'Never' ? lastContactDate : null;
  let daysSinceContact: number | null = null;
  if (lastContact) {
    const diff = Date.now() - new Date(lastContact).getTime();
    daysSinceContact = Math.floor(diff / (1000 * 60 * 60 * 24));
  }
  let priority: 'HIGH' | 'MEDIUM' | 'LOW' = 'MEDIUM';
  let action = '';
  let urgency = '';
  let explanation = '';
  let template = '';
  if (hasTasks) {
    action = `Complete pending task: ${pendingTasks[0]}. Then send a status update to ${customerName || 'the customer'}.`;
    urgency = 'Open tasks require attention to avoid stalling the relationship.';
    priority = 'HIGH';
    explanation = `Customer ${customerName || 'record'} has ${pendingTasks.length} pending task(s). Addressing the highest-priority item first will preserve trust and momentum.`;
  } else if (hasOpps) {
    action = `Advance the top opportunity "${truncate(openOpportunities[0], 80)}" with a personalized check-in email and next-step proposal.`;
    urgency = hasConvs ? 'Active opportunity pipeline requires consistent nurturing.' : 'Opportunity is waiting on proactive seller outreach.';
    priority = 'HIGH';
    explanation = `${customerName || 'Customer'} has ${openOpportunities.length} open opportunity(ies). Proactive outreach increases the probability of moving the deal forward.`;
  } else if (daysSinceContact !== null && daysSinceContact >= 14) {
    action = `Re-engage ${customerName || 'the customer'} with a short check-in call/email to stay top of mind and surface any new needs.`;
    urgency = `${daysSinceContact} days since last contact - relationship risks going cold.`;
    priority = 'MEDIUM';
    explanation = `Long gap without contact (${daysSinceContact} days). A brief, value-focused touchpoint can reignite the relationship before competitors do.`;
  } else if (hasConvs) {
    action = `Send a brief follow-up email referencing the last conversation and confirming the next touchpoint.`;
    urgency = 'Recency of contact makes this a good moment to reinforce and confirm alignment.';
    priority = 'MEDIUM';
    explanation = `${customerName || 'Customer'} has recent interaction history. A short follow-up reinforces the relationship and surfaces any new priorities.`;
  } else {
    action = `Reach out to ${customerName || 'the customer'} to introduce yourself, understand priorities, and schedule a discovery call.`;
    urgency = 'No relationship activity yet. Initial outreach is required to establish the relationship.';
    priority = 'MEDIUM';
    explanation = `No recorded touchpoints. Initial relationship-building outreach should establish rapport and surface priorities.`;
  }
  const first = (customerName || '').split(' ')[0] || 'there';
  template =
    `Hi ${first},\n\n` +
    `Hope you're doing well. I wanted to follow up on our recent interactions and see how things are progressing on your end.\n\n` +
    `Quick recap of where things stand:\n` +
    (hasConvs ? `- Recent ${recentConversations.length} conversation(s) on record\n` : '') +
    (hasOpps ? `- ${openOpportunities.length} active opportunity(ies) in progress\n` : '') +
    (hasTasks ? `- ${pendingTasks.length} pending action item(s) to address\n` : '') +
    `\nWould you have 15 minutes this week or next to align on next steps?\n\n` +
    `Best,`;
  const suggestedDeadline = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  return wrapFallback(
    {
      action,
      priority,
      urgency,
      explanation,
      suggestedDeadline,
      template,
    },
    'AI service unavailable - generated rule-based next action'
  );
}

function fallbackSummarizeCustomer(
  customerProfile: any,
  conversations: any[],
  opportunities: any[],
  tasks: any[]
): CustomerProfileSummary & AIFallbackAware {
  const firstName = customerProfile?.firstName || '';
  const lastName = customerProfile?.lastName || '';
  const fullName = `${firstName} ${lastName}`.trim() || 'Customer';
  const company = customerProfile?.company || 'their company';
  const jobTitle = customerProfile?.jobTitle || 'contact';
  const notes = customerProfile?.notes || '';
  const tags: string[] = customerProfile?.tags || [];
  const convCount = conversations?.length || 0;
  const oppCount = opportunities?.length || 0;
  const openOpps = (opportunities || []).filter(
    (o: any) => o.stage && !['WON', 'LOST'].includes(o.stage.toUpperCase())
  ).length;
  const openTasks = (tasks || []).filter((t: any) => t.status !== 'COMPLETED').length;
  const totalOppValue = (opportunities || []).reduce((acc: number, o: any) => acc + Number(o.value || 0), 0);
  let tier: 'VIP' | 'IMPORTANT' | 'STANDARD' | 'AT_RISK' = 'STANDARD';
  let healthScore = 65;
  if (totalOppValue > 100000 || (tags.some((t: string) => t.toLowerCase().includes('vip')) && convCount >= 2)) {
    tier = 'VIP';
    healthScore = 88;
  } else if (totalOppValue > 25000 || openOpps >= 2 || convCount >= 3) {
    tier = 'IMPORTANT';
    healthScore = 78;
  } else if (convCount === 0 && openOpps === 0) {
    tier = 'AT_RISK';
    healthScore = 35;
  } else if (openTasks >= 3 || (convCount > 0 && (conversations || []).every((c: any) => c.type === 'COMPLAINT' || (c.sentiment || '').toUpperCase() === 'NEGATIVE'))) {
    tier = 'AT_RISK';
    healthScore = 42;
  }
  const statusDesc = {
    VIP: 'Strategic, high-value relationship with strong engagement history',
    IMPORTANT: 'Meaningful account with active pipeline and consistent engagement',
    STANDARD: 'Standard relationship - moderate activity and pipeline presence',
    AT_RISK: 'Relationship showing signs of neglect or dissatisfaction - needs attention',
  }[tier];
  const overview =
    `${fullName} is a ${jobTitle} at ${company}. ` +
    `Account history shows ${convCount} logged conversation(s), ${oppCount} total opportunity(ies) ` +
    `(${openOpps} open), and ${openTasks} pending task(s). ` +
    `Total pipeline value associated with this account is $${totalOppValue.toLocaleString()}. ` +
    `${notes ? `Customer notes: ${truncate(notes, 120)}` : ''}`;
  const businessValue = totalOppValue > 0
    ? `Current pipeline value is $${totalOppValue.toLocaleString()} with ${openOpps} open deal(s). ` +
      `This represents a ${tier === 'VIP' ? 'significant strategic' : tier === 'IMPORTANT' ? 'strong medium-term' : 'moderate'} revenue opportunity.`
    : 'No pipeline value recorded yet. With active nurturing, this account has meaningful upside potential.';
  const allText = [
    notes,
    tags.join(' '),
    ...(conversations || []).map((c: any) => `${c.title} ${c.summary || ''} ${(c.content || '').substring(0, 200)}`),
    ...(opportunities || []).map((o: any) => `${o.title} ${o.description || ''}`),
  ].join(' ');
  const painPoints = extractKeywords(
    allText.replace(/happy|great|excellent|love|good|thanks|thank|appreciate/gi, ''),
    2
  ).map((k) => `Potential pain point: ${k.toLowerCase()}`);
  if (painPoints.length === 0) painPoints.push('Additional discovery needed to identify specific pain points');
  const interests = extractKeywords(allText, 3);
  if (interests.length === 0) interests.push('Value-driven solutions', 'Reliable partnership', 'Timely delivery');
  const preferredCommunication = convCount >= 3
    ? 'Based on conversation frequency, email followed by scheduled calls appear to be the most productive channels.'
    : 'Email is a safe default; follow up with a call if responses are delayed.';
  const nextSteps: string[] = [];
  if (openTasks > 0) nextSteps.push(`Resolve ${openTasks} open task(s) to preserve trust and momentum`);
  if (openOpps > 0) nextSteps.push('Progress the open opportunity(ies) with targeted next-step activities');
  if (convCount === 0) nextSteps.push('Conduct initial discovery call/email to establish relationship');
  nextSteps.push('Send a brief check-in touchpoint within 2 business days');
  if (tier === 'AT_RISK') nextSteps.unshift('Run account rescue review - understand root causes and recover relationship');
  if (nextSteps.length > 4) nextSteps.length = 4;
  return wrapFallback(
    {
      overview: truncate(overview, 500),
      relationshipStatus: statusDesc,
      businessValue,
      painPoints,
      interests,
      preferredCommunication,
      nextSteps,
      customerTier: tier,
      healthScore,
    },
    'AI service unavailable - generated rule-based customer profile summary'
  );
}

export async function summarizeConversation(
  conversationTitle: string,
  conversationContent: string,
  conversationType: string
): Promise<SummaryResult & AIFallbackAware> {
  try {
    return await callGemini(`
      Analyze and summarize the following ${conversationType} conversation.
      
      Title: ${conversationTitle}
      
      Content:
      ${conversationContent}
      
      Return the following JSON structure:
      {
        "summary": "3-5 sentence concise summary of the conversation",
        "keyTopics": ["topic1", "topic2", "topic3", "topic4"],
        "actionItems": ["action item 1", "action item 2"],
        "customerMood": "Description of customer's overall mood/attitude"
      }
    `, true);
  } catch (error) {
    return fallbackSummarizeConversation(conversationTitle, conversationContent, conversationType);
  }
}

export async function generateFollowUpEmail(
  customerName: string,
  conversationSummary: string,
  conversationType: string,
  keyTopics: string[],
  actionItems: string[]
): Promise<FollowUpEmailResult & AIFallbackAware> {
  try {
    return await callGemini(`
      Generate a professional follow-up email based on the following conversation.
      
      Customer Name: ${customerName}
      Conversation Type: ${conversationType}
      Conversation Summary: ${conversationSummary}
      Key Topics Discussed: ${keyTopics.join(', ')}
      Action Items: ${actionItems.join('; ')}
      
      Return the following JSON structure:
      {
        "subject": "Compelling email subject line (50 chars max)",
        "greeting": "Personalized greeting",
        "body": "Professional email body (3-5 paragraphs) referencing the conversation. Use \\n\\n for paragraph breaks.",
        "closing": "Professional closing",
        "suggestedCC": ["email1@example.com"]
      }
    `, true);
  } catch (error) {
    return fallbackGenerateFollowUpEmail(customerName, conversationSummary, conversationType, keyTopics, actionItems);
  }
}

export async function analyzeSentiment(
  conversationContent: string,
  conversationTitle: string
): Promise<SentimentResult & AIFallbackAware> {
  try {
    return await callGemini(`
      Analyze the sentiment of the following customer conversation. Be objective and thorough.
      
      Title: ${conversationTitle}
      
      Conversation Content:
      ${conversationContent}
      
      Analyze for:
      - Overall sentiment direction
      - Confidence in your assessment (0-1 scale)
      - Key indicators of sentiment
      - Specific positive/negative points
      
      Return the following JSON structure:
      {
        "sentiment": "POSITIVE" | "NEUTRAL" | "NEGATIVE",
        "confidence": 0.95,
        "explanation": "Detailed explanation of why this sentiment was assigned (2-3 sentences)",
        "keyPoints": ["specific point 1", "specific point 2", "specific point 3"]
      }
    `, true);
  } catch (error) {
    return fallbackAnalyzeSentiment(conversationContent, conversationTitle);
  }
}

export async function predictOpportunity(
  opportunityTitle: string,
  opportunityDescription: string,
  dealValue: number,
  currentStage: string,
  customerHistory: string,
  recentConversations: string[]
): Promise<OpportunityPrediction & AIFallbackAware> {
  try {
    return await callGemini(`
      Predict the likelihood of closing this sales opportunity.
      
      Opportunity Title: ${opportunityTitle}
      Description: ${opportunityDescription || 'No description provided'}
      Deal Value: $${dealValue}
      Current Stage: ${currentStage}
      
      Customer Background & History:
      ${customerHistory || 'Limited history available'}
      
      Recent Conversations Summary:
      ${recentConversations.length > 0 ? recentConversations.join('\n') : 'No recent conversations'}
      
      Return the following JSON structure:
      {
        "probability": 75,
        "predictedStage": "Most likely outcome stage (WON/LOST/specific stage)",
        "reasoning": ["reason 1", "reason 2", "reason 3"],
        "riskFactors": ["risk factor 1", "risk factor 2"],
        "strengths": ["strength 1", "strength 2"],
        "recommendations": ["actionable recommendation 1", "actionable recommendation 2", "actionable recommendation 3"]
      }
    `, true);
  } catch (error) {
    return fallbackPredictOpportunity(opportunityTitle, opportunityDescription, dealValue, currentStage, customerHistory, recentConversations);
  }
}

export async function suggestNextAction(
  customerName: string,
  customerStatus: string,
  recentConversations: string[],
  openOpportunities: string[],
  pendingTasks: string[],
  lastContactDate: string
): Promise<NextAction & AIFallbackAware> {
  try {
    return await callGemini(`
      As a CRM AI assistant, suggest the best next action for the salesperson to take with this customer.
      
      Customer: ${customerName}
      Customer Status: ${customerStatus}
      Last Contact: ${lastContactDate}
      
      Recent Conversations:
      ${recentConversations.length > 0 ? recentConversations.join('\n- ') : 'No recent conversations'}
      
      Open Opportunities:
      ${openOpportunities.length > 0 ? openOpportunities.join('\n- ') : 'No open opportunities'}
      
      Pending Tasks:
      ${pendingTasks.length > 0 ? pendingTasks.join('\n- ') : 'No pending tasks'}
      
      Return the following JSON structure with ONE best next action:
      {
        "action": "Specific action to take (detailed, actionable)",
        "priority": "HIGH" | "MEDIUM" | "LOW",
        "urgency": "Why this needs attention now or can wait",
        "explanation": "Reasoning behind this suggestion (2-3 sentences)",
        "suggestedDeadline": "Suggested date (e.g., '2024-01-15') or timeframe",
        "template": "Optional email/message template to use"
      }
    `, true);
  } catch (error) {
    return fallbackSuggestNextAction(customerName, customerStatus, recentConversations, openOpportunities, pendingTasks, lastContactDate);
  }
}

export async function summarizeCustomer(
  customerProfile: any,
  conversations: any[],
  opportunities: any[],
  tasks: any[]
): Promise<CustomerProfileSummary & AIFallbackAware> {
  try {
    const customerName = `${customerProfile.firstName} ${customerProfile.lastName}`;
    const customerCompany = customerProfile.company || 'N/A';
    const customerJobTitle = customerProfile.jobTitle || 'N/A';
    const customerNotes = customerProfile.notes || '';
    const customerTags = customerProfile.tags?.join(', ') || 'None';

    const conversationSummary = conversations.slice(0, 10).map(
      (c: any) => `- [${c.type}] ${c.title}: ${c.summary || c.content?.substring(0, 200) || 'No content'}`
    ).join('\n');

    const oppSummary = opportunities.map(
      (o: any) => `- [${o.stage}] ${o.title}: $${o.value} (${o.probability}% probability)`
    ).join('\n');

    const taskSummary = tasks.filter((t: any) => t.status !== 'COMPLETED').map(
      (t: any) => `- [${t.priority}] ${t.title} (Due: ${t.dueDate || 'No date'})`
    ).join('\n');

    return await callGemini(`
      Generate a comprehensive customer profile summary based on the following data.
      
      === Customer Info ===
      Name: ${customerName}
      Company: ${customerCompany}
      Job Title: ${customerJobTitle}
      Tags: ${customerTags}
      Notes: ${customerNotes}
      
      === Recent Conversations (last 10) ===
      ${conversationSummary || 'No conversations recorded'}
      
      === Open Opportunities ===
      ${oppSummary || 'No open opportunities'}
      
      === Pending Tasks ===
      ${taskSummary || 'No pending tasks'}
      
      Return the following JSON structure:
      {
        "overview": "3-5 sentence comprehensive overview of the customer relationship",
        "relationshipStatus": "Description of current relationship status and trajectory",
        "businessValue": "Assessment of current and potential business value",
        "painPoints": ["pain point 1", "pain point 2"],
        "interests": ["interest 1", "interest 2"],
        "preferredCommunication": "Best communication channel and style based on interactions",
        "nextSteps": ["specific next step 1", "specific next step 2", "specific next step 3"],
        "customerTier": "VIP" | "IMPORTANT" | "STANDARD" | "AT_RISK",
        "healthScore": 85
      }
    `, true);
  } catch (error) {
    return fallbackSummarizeCustomer(customerProfile, conversations, opportunities, tasks);
  }
}
