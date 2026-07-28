import { PrismaClient, OpportunityStage, TaskPriority, ConversationType, SentimentType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  const passwordHash = await bcrypt.hash('password123', 12);

  const user = await prisma.user.upsert({
    where: { email: 'demo@aicrm.com' },
    update: {},
    create: {
      name: 'Demo User',
      email: 'demo@aicrm.com',
      passwordHash,
      role: 'ADMIN',
    },
  });

  console.log('✅ User created: demo@aicrm.com / password123');

  const customers = await Promise.all([
    prisma.customer.create({
      data: {
        userId: user.id,
        firstName: 'John',
        lastName: 'Smith',
        email: 'john.smith@techcorp.com',
        phone: '+1 555-0101',
        company: 'TechCorp Inc.',
        jobTitle: 'CTO',
        website: 'https://techcorp.com',
        address: '123 Innovation Blvd',
        city: 'San Francisco',
        state: 'CA',
        zipCode: '94105',
        country: 'USA',
        notes: 'Key decision maker. Interested in our enterprise solution.',
        tags: ['VIP', 'Enterprise', 'Tech'],
      },
    }),
    prisma.customer.create({
      data: {
        userId: user.id,
        firstName: 'Sarah',
        lastName: 'Johnson',
        email: 'sarah.j@retailco.com',
        phone: '+1 555-0102',
        company: 'RetailCo',
        jobTitle: 'VP of Sales',
        website: 'https://retailco.com',
        city: 'New York',
        state: 'NY',
        zipCode: '10001',
        country: 'USA',
        notes: 'Very responsive. Prefers email communication.',
        tags: ['Important', 'Retail'],
      },
    }),
    prisma.customer.create({
      data: {
        userId: user.id,
        firstName: 'Michael',
        lastName: 'Chen',
        email: 'michael.c@startup.io',
        phone: '+1 555-0103',
        company: 'StartupXYZ',
        jobTitle: 'Founder & CEO',
        website: 'https://startup.io',
        city: 'Austin',
        state: 'TX',
        zipCode: '78701',
        country: 'USA',
        notes: 'Startup founder. Fast-paced decisions.',
        tags: ['Startup', 'Hot Lead'],
      },
    }),
    prisma.customer.create({
      data: {
        userId: user.id,
        firstName: 'Emily',
        lastName: 'Davis',
        email: 'emily.davis@healthcare.org',
        phone: '+1 555-0104',
        company: 'HealthCare Plus',
        jobTitle: 'Operations Director',
        city: 'Chicago',
        state: 'IL',
        zipCode: '60601',
        country: 'USA',
        notes: 'Needs compliance features. Enterprise tier.',
        tags: ['Healthcare', 'Enterprise'],
      },
    }),
    prisma.customer.create({
      data: {
        userId: user.id,
        firstName: 'David',
        lastName: 'Wilson',
        email: 'david.w@financefirm.com',
        phone: '+1 555-0105',
        company: 'FinancePro',
        jobTitle: 'Managing Director',
        city: 'Boston',
        state: 'MA',
        zipCode: '02101',
        country: 'USA',
        notes: 'High value client. Security requirements.',
        tags: ['VIP', 'Finance', 'High Priority'],
      },
    }),
    prisma.customer.create({
      data: {
        userId: user.id,
        firstName: 'Lisa',
        lastName: 'Anderson',
        email: 'lisa.a@edutech.edu',
        phone: '+1 555-0106',
        company: 'EduTech Solutions',
        jobTitle: 'Procurement Manager',
        city: 'Seattle',
        state: 'WA',
        zipCode: '98101',
        country: 'USA',
        notes: 'Long sales cycle. Budget approval needed.',
        tags: ['Education', 'Government'],
      },
    }),
  ]);

  console.log(`✅ Created ${customers.length} customers`);

  const opportunities = await Promise.all([
    prisma.opportunity.create({
      data: {
        userId: user.id,
        customerId: customers[0].id,
        title: 'Enterprise Platform License',
        description: 'Full enterprise deployment with 500 seats and custom integrations.',
        stage: OpportunityStage.NEGOTIATION,
        value: 125000,
        probability: 75,
        expectedCloseDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.opportunity.create({
      data: {
        userId: user.id,
        customerId: customers[1].id,
        title: 'Sales Automation Suite',
        description: 'Mid-tier sales automation for 100 users.',
        stage: OpportunityStage.PROPOSAL,
        value: 45000,
        probability: 55,
        expectedCloseDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.opportunity.create({
      data: {
        userId: user.id,
        customerId: customers[2].id,
        title: 'Startup Growth Package',
        description: 'Startup package with growth features.',
        stage: OpportunityStage.QUALIFIED,
        value: 15000,
        probability: 40,
        expectedCloseDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.opportunity.create({
      data: {
        userId: user.id,
        customerId: customers[3].id,
        title: 'Healthcare Compliance Platform',
        description: 'HIPAA compliant platform with audit logs.',
        stage: OpportunityStage.PROPOSAL,
        value: 85000,
        probability: 60,
        expectedCloseDate: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.opportunity.create({
      data: {
        userId: user.id,
        customerId: customers[4].id,
        title: 'Premium Financial Suite',
        description: 'Top-tier finance solution with SOC2 compliance.',
        stage: OpportunityStage.WON,
        value: 200000,
        probability: 100,
        expectedCloseDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        closedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.opportunity.create({
      data: {
        userId: user.id,
        customerId: customers[0].id,
        title: 'Advanced Analytics Add-on',
        description: 'Custom dashboard and reporting modules.',
        stage: OpportunityStage.LEAD,
        value: 35000,
        probability: 20,
        expectedCloseDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.opportunity.create({
      data: {
        userId: user.id,
        customerId: customers[5].id,
        title: 'District-Wide License',
        description: '1000+ seat educational license with training.',
        stage: OpportunityStage.QUALIFIED,
        value: 150000,
        probability: 35,
        expectedCloseDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.opportunity.create({
      data: {
        userId: user.id,
        customerId: customers[1].id,
        title: 'Customer Success Platform',
        description: 'CS platform with onboarding flows.',
        stage: OpportunityStage.WON,
        value: 30000,
        probability: 100,
        expectedCloseDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        closedAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      },
    }),
  ]);

  console.log(`✅ Created ${opportunities.length} opportunities`);

  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const nextWeek = new Date(today);
  nextWeek.setDate(nextWeek.getDate() + 7);

  const tasks = await Promise.all([
    prisma.task.create({
      data: {
        userId: user.id,
        customerId: customers[0].id,
        opportunityId: opportunities[0].id,
        title: 'Send final contract for Enterprise deal',
        description: 'Send the signed copy of the contract with revised pricing.',
        priority: TaskPriority.HIGH,
        dueDate: today,
      },
    }),
    prisma.task.create({
      data: {
        userId: user.id,
        customerId: customers[1].id,
        opportunityId: opportunities[1].id,
        title: 'Follow up on proposal',
        description: 'Sarah mentioned needing board approval by end of week.',
        priority: TaskPriority.HIGH,
        dueDate: today,
      },
    }),
    prisma.task.create({
      data: {
        userId: user.id,
        customerId: customers[2].id,
        title: 'Schedule product demo',
        description: 'Michael wants to see the API integration features.',
        priority: TaskPriority.MEDIUM,
        dueDate: tomorrow,
      },
    }),
    prisma.task.create({
      data: {
        userId: user.id,
        customerId: customers[3].id,
        opportunityId: opportunities[3].id,
        title: 'Prepare compliance documentation',
        description: 'Gather HIPAA and security docs.',
        priority: TaskPriority.MEDIUM,
        dueDate: nextWeek,
      },
    }),
    prisma.task.create({
      data: {
        userId: user.id,
        customerId: customers[4].id,
        title: 'Quarterly check-in call',
        description: 'Review usage metrics and expansion opportunities.',
        priority: TaskPriority.MEDIUM,
        dueDate: tomorrow,
      },
    }),
    prisma.task.create({
      data: {
        userId: user.id,
        customerId: customers[5].id,
        title: 'RFP response final review',
        description: 'Review and submit RFP response package.',
        priority: TaskPriority.HIGH,
        dueDate: today,
      },
    }),
  ]);

  console.log(`✅ Created ${tasks.length} tasks`);

  const now = Date.now();
  const conversations = await Promise.all([
    prisma.conversation.create({
      data: {
        userId: user.id,
        customerId: customers[0].id,
        type: ConversationType.MEETING,
        title: 'Final Negotiation Meeting',
        content: `Had a great call with John Smith, CTO at TechCorp. We discussed the enterprise deal terms.

Key Points:
- John is happy with the proposed 125K pricing
- They need custom SSO integration with Okta
- They want a dedicated success manager
- Planning to deploy Q1 next year
- Need security review sign-off by next Friday

Next Steps:
1. Send over revised contract by EOD today
2. Schedule security review with our team
3. Introduce potential CSM candidate`,
        summary: 'Productive final negotiation meeting. TechCorp accepts the 125K pricing and needs Okta SSO integration, dedicated CSM, and security review by next Friday. Contract to be sent today.',
        sentiment: SentimentType.POSITIVE,
        sentimentScore: 0.92,
        occurredAt: new Date(now - 2 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.conversation.create({
      data: {
        userId: user.id,
        customerId: customers[1].id,
        type: ConversationType.EMAIL,
        title: 'Proposal Sent - Sales Automation Suite',
        content: `Hi Sarah,

Great to connect yesterday! As promised, I'm sending over the proposal for our Sales Automation Suite.

As we discussed, this includes:
- 100 user licenses
- CRM integration
- Advanced reporting
- Onboarding and training

Total investment: $45,000/year

Please let me know if you have any questions. I'm happy to jump on a call to walk through anything.

Looking forward to your feedback!`,
        summary: 'Sent proposal to Sarah for 45K Sales Automation Suite including 100 licenses, CRM integration, reporting, and onboarding.',
        sentiment: SentimentType.POSITIVE,
        sentimentScore: 0.85,
        occurredAt: new Date(now - 3 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.conversation.create({
      data: {
        userId: user.id,
        customerId: customers[2].id,
        type: ConversationType.CALL,
        title: 'Discovery Call with Michael',
        content: `Discovery call with Michael Chen, Founder at StartupXYZ.

Michael is building a new SaaS platform and needs our CRM features to:
- Manage their 20-person sales team
- Automate follow-ups
- Track pipeline

They currently use a spreadsheet and Google Calendar. Pain points:
- No visibility into pipeline
- Deals slipping through cracks
- Manual reporting taking 5+ hours/week

Budget is around 15-20K per year. Looking to decide in 45 days.

Needs to see API documentation and Zapier integration specifically.`,
        summary: 'Discovery call with StartupXYZ founder. Needs CRM for 20-person team with automation and pipeline tracking. Budget 15-20K, deciding in 45 days. Specifically interested in API/Zapier integrations.',
        sentiment: SentimentType.POSITIVE,
        sentimentScore: 0.88,
        occurredAt: new Date(now - 5 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.conversation.create({
      data: {
        userId: user.id,
        customerId: customers[3].id,
        type: ConversationType.MEETING,
        title: 'Healthcare Compliance Review',
        content: `Meeting with Emily Davis at HealthCare Plus to discuss compliance requirements.

Requirements:
- Must be HIPAA compliant
- Need BAA signed
- Audit logs required for all actions
- Data residency in US only
- SSO required (Azure AD)
- Annual penetration testing reports

Emily expressed concern about data encryption standards. We walked through our SOC2 Type II report and encryption at rest/in transit.

She wants to see our HIPAA documentation package next week and a demo of role-based access controls and audit logs.`,
        summary: 'Compliance review meeting. HealthCare Plus requires HIPAA compliance, BAA, audit logs, US data residency, Azure AD SSO, and pen test reports. Emily had encryption concerns but liked our SOC2 report. Need to send HIPAA docs and demo RBAC/audit logs.',
        sentiment: SentimentType.NEUTRAL,
        sentimentScore: 0.65,
        occurredAt: new Date(now - 1 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.conversation.create({
      data: {
        userId: user.id,
        customerId: customers[4].id,
        type: ConversationType.EMAIL,
        title: 'Won Deal - Thank You Follow Up',
        content: `Dear David,

On behalf of the entire team, I want to thank you for choosing FinancePro as your CRM partner!

We're thrilled to have the opportunity to work with your organization. Your Customer Success Manager, Alex, will be reaching out tomorrow to schedule your onboarding kickoff.

As always, please don't hesitate to reach out to me directly with any questions or concerns. We value the relationship and look forward to a successful partnership.

Warm regards,`,
        summary: 'Thank you email to FinancePro after closing 200K deal. CSM Alex will schedule onboarding tomorrow.',
        sentiment: SentimentType.POSITIVE,
        sentimentScore: 0.95,
        occurredAt: new Date(now - 6 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.conversation.create({
      data: {
        userId: user.id,
        customerId: customers[5].id,
        type: ConversationType.CALL,
        title: 'RFP Requirements Discussion',
        content: `Spoke with Lisa Anderson about the district RFP requirements. Very detailed procurement process.

Key requirements:
- 1,200 user licenses minimum
- On-premise deployment option
- 99.99% uptime SLA
- 24/7 phone support
- Training for all staff
- Multi-year discount structure

Lisa mentioned 3 other vendors are bidding. Our competitive advantages are our reporting and our education team experience.

RFP is due in 2 weeks. I expressed concern about the on-premise requirement timeline.

Budget: ~150K annually for 3 years`,
        summary: 'RFP call with EduTech. Need 1,200 users, on-prem option, HA SLA, 24/7 support, and training. 3 competing vendors. RFP due in 2 weeks. Budget ~150K/year x 3 years.',
        sentiment: SentimentType.NEUTRAL,
        sentimentScore: 0.55,
        occurredAt: new Date(now - 4 * 24 * 60 * 60 * 1000),
      },
    }),
  ]);

  console.log(`✅ Created ${conversations.length} conversations`);

  console.log('\n🎉 Seeding complete!');
  console.log('\n📧 Login credentials:');
  console.log('   Email: demo@aicrm.com');
  console.log('   Password: password123');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
