import { Request, Response, NextFunction } from 'express';
import { AISummaryType } from '@prisma/client';
import prisma from '../config/prisma';
import { AppError } from '../middleware/errorMiddleware';
import { AuthRequest } from '../middleware/authMiddleware';
import * as aiService from '../services/aiService';

export const summarizeConversationHandler = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) return next(new AppError('Not authorized', 401));

    const { conversationId } = req.body;
    if (!conversationId) return next(new AppError('conversationId is required', 400));

    const conversation = await prisma.conversation.findFirst({
      where: { id: conversationId, userId: req.user.id },
    });

    if (!conversation) return next(new AppError('Conversation not found', 404));

    const result = await aiService.summarizeConversation(
      conversation.title,
      conversation.content,
      conversation.type
    );

    await prisma.conversation.update({
      where: { id: conversationId },
      data: { summary: result.summary },
    });

    const aiSummary = await prisma.aISummary.create({
      data: {
        userId: req.user.id,
        customerId: conversation.customerId,
        conversationId: conversation.id,
        type: AISummaryType.CONVERSATION_SUMMARY,
        content: result as any,
      },
    });

    res.status(200).json({
      success: true,
      data: result,
      aiSummaryId: aiSummary.id,
      isFallback: (result as any).isFallback === true,
      fallbackReason: (result as any).fallbackReason,
    });
  } catch (error) {
    next(error);
  }
};

export const generateFollowUpEmailHandler = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) return next(new AppError('Not authorized', 401));

    const { conversationId } = req.body;
    if (!conversationId) return next(new AppError('conversationId is required', 400));

    const conversation = await prisma.conversation.findFirst({
      where: { id: conversationId, userId: req.user.id },
      include: { customer: true },
    });

    if (!conversation) return next(new AppError('Conversation not found', 404));

    let summaryResult = conversation.summary
      ? { summary: conversation.summary, keyTopics: [], actionItems: [] }
      : await aiService.summarizeConversation(
          conversation.title,
          conversation.content,
          conversation.type
        );

    const result = await aiService.generateFollowUpEmail(
      `${conversation.customer.firstName} ${conversation.customer.lastName}`,
      summaryResult.summary,
      conversation.type,
      summaryResult.keyTopics,
      summaryResult.actionItems
    );

    const aiSummary = await prisma.aISummary.create({
      data: {
        userId: req.user.id,
        customerId: conversation.customerId,
        conversationId: conversation.id,
        type: AISummaryType.FOLLOW_UP_EMAIL,
        content: result as any,
      },
    });

    res.status(200).json({
      success: true,
      data: result,
      aiSummaryId: aiSummary.id,
      isFallback: (result as any).isFallback === true,
      fallbackReason: (result as any).fallbackReason,
    });
  } catch (error) {
    next(error);
  }
};

export const analyzeSentimentHandler = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) return next(new AppError('Not authorized', 401));

    const { conversationId } = req.body;
    if (!conversationId) return next(new AppError('conversationId is required', 400));

    const conversation = await prisma.conversation.findFirst({
      where: { id: conversationId, userId: req.user.id },
    });

    if (!conversation) return next(new AppError('Conversation not found', 404));

    const result = await aiService.analyzeSentiment(
      conversation.content,
      conversation.title
    );

    await prisma.conversation.update({
      where: { id: conversationId },
      data: {
        sentiment: result.sentiment as any,
        sentimentScore: result.confidence,
      },
    });

    const aiSummary = await prisma.aISummary.create({
      data: {
        userId: req.user.id,
        customerId: conversation.customerId,
        conversationId: conversation.id,
        type: AISummaryType.SENTIMENT_ANALYSIS,
        content: result as any,
      },
    });

    res.status(200).json({
      success: true,
      data: result,
      aiSummaryId: aiSummary.id,
      isFallback: (result as any).isFallback === true,
      fallbackReason: (result as any).fallbackReason,
    });
  } catch (error) {
    next(error);
  }
};

export const predictOpportunityHandler = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) return next(new AppError('Not authorized', 401));

    const { opportunityId } = req.body;
    if (!opportunityId) return next(new AppError('opportunityId is required', 400));

    const opportunity = await prisma.opportunity.findFirst({
      where: { id: opportunityId, userId: req.user.id },
      include: {
        customer: true,
      },
    });

    if (!opportunity) return next(new AppError('Opportunity not found', 404));

    const conversations = await prisma.conversation.findMany({
      where: { customerId: opportunity.customerId, userId: req.user.id },
      orderBy: { occurredAt: 'desc' },
      take: 5,
    });

    const convSummaries = conversations.map(
      (c) => `[${c.type}] ${c.title}: ${c.summary || c.content.substring(0, 150)}`
    );

    const result = await aiService.predictOpportunity(
      opportunity.title,
      opportunity.description || '',
      Number(opportunity.value),
      opportunity.stage,
      `${opportunity.customer.firstName} ${opportunity.customer.lastName} at ${opportunity.customer.company || 'N/A'}. ${opportunity.customer.notes || ''}`,
      convSummaries
    );

    await prisma.opportunity.update({
      where: { id: opportunityId },
      data: {
        probability: result.probability,
        aiPrediction: JSON.stringify(result),
      },
    });

    const aiSummary = await prisma.aISummary.create({
      data: {
        userId: req.user.id,
        customerId: opportunity.customerId,
        opportunityId: opportunity.id,
        type: AISummaryType.OPPORTUNITY_PREDICTION,
        content: result as any,
      },
    });

    res.status(200).json({
      success: true,
      data: result,
      aiSummaryId: aiSummary.id,
      isFallback: (result as any).isFallback === true,
      fallbackReason: (result as any).fallbackReason,
    });
  } catch (error) {
    next(error);
  }
};

export const suggestNextActionHandler = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) return next(new AppError('Not authorized', 401));

    const { customerId } = req.body;
    if (!customerId) return next(new AppError('customerId is required', 400));

    const customer = await prisma.customer.findFirst({
      where: { id: customerId, userId: req.user.id },
    });

    if (!customer) return next(new AppError('Customer not found', 404));

    const conversations = await prisma.conversation.findMany({
      where: { customerId, userId: req.user.id },
      orderBy: { occurredAt: 'desc' },
      take: 5,
    });

    const opportunities = await prisma.opportunity.findMany({
      where: { customerId, userId: req.user.id, stage: { notIn: ['WON', 'LOST'] } },
      orderBy: { value: 'desc' },
    });

    const tasks = await prisma.task.findMany({
      where: { customerId, userId: req.user.id, status: { not: 'COMPLETED' } },
      orderBy: { dueDate: 'asc' },
    });

    const lastContact = conversations.length > 0
      ? conversations[0].occurredAt.toISOString().split('T')[0]
      : 'Never';

    const convSummaries = conversations.map(
      (c) => `[${c.type}] ${c.title}: ${c.summary || c.content.substring(0, 100)}`
    );

    const oppSummaries = opportunities.map(
      (o) => `[${o.stage}] ${o.title}: $${o.value}`
    );

    const taskSummaries = tasks.map(
      (t) => `[${t.priority}] ${t.title} (Due: ${t.dueDate ? t.dueDate.toISOString().split('T')[0] : 'N/A'})`
    );

    const result = await aiService.suggestNextAction(
      `${customer.firstName} ${customer.lastName}`,
      customer.tags?.join(', ') || 'Standard',
      convSummaries,
      oppSummaries,
      taskSummaries,
      lastContact
    );

    const aiSummary = await prisma.aISummary.create({
      data: {
        userId: req.user.id,
        customerId: customer.id,
        type: AISummaryType.NEXT_ACTION,
        content: result as any,
      },
    });

    res.status(200).json({
      success: true,
      data: result,
      aiSummaryId: aiSummary.id,
      isFallback: (result as any).isFallback === true,
      fallbackReason: (result as any).fallbackReason,
    });
  } catch (error) {
    next(error);
  }
};

export const summarizeCustomerHandler = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) return next(new AppError('Not authorized', 401));

    const { customerId } = req.body;
    if (!customerId) return next(new AppError('customerId is required', 400));

    const customer = await prisma.customer.findFirst({
      where: { id: customerId, userId: req.user.id },
      include: {
        conversations: { orderBy: { occurredAt: 'desc' }, take: 20 },
        opportunities: true,
        tasks: true,
      },
    });

    if (!customer) return next(new AppError('Customer not found', 404));

    const result = await aiService.summarizeCustomer(
      customer,
      customer.conversations,
      customer.opportunities,
      customer.tasks
    );

    const aiSummary = await prisma.aISummary.create({
      data: {
        userId: req.user.id,
        customerId: customer.id,
        type: AISummaryType.CUSTOMER_SUMMARY,
        content: result as any,
      },
    });

    res.status(200).json({
      success: true,
      data: result,
      aiSummaryId: aiSummary.id,
      isFallback: (result as any).isFallback === true,
      fallbackReason: (result as any).fallbackReason,
    });
  } catch (error) {
    next(error);
  }
};

export const runAllAIFunctions = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) return next(new AppError('Not authorized', 401));

    const { customerId } = req.body;
    if (!customerId) return next(new AppError('customerId is required', 400));

    const customer = await prisma.customer.findFirst({
      where: { id: customerId, userId: req.user.id },
      include: {
        conversations: { orderBy: { occurredAt: 'desc' }, take: 5 },
        opportunities: { where: { stage: { notIn: ['WON', 'LOST'] } } },
        tasks: { where: { status: { not: 'COMPLETED' } } },
      },
    });

    if (!customer) return next(new AppError('Customer not found', 404));

    const results: any = {};

    results.customerSummary = await aiService.summarizeCustomer(
      customer,
      customer.conversations,
      customer.opportunities,
      customer.tasks
    );

    if (customer.conversations.length > 0) {
      const latestConv = customer.conversations[0];
      results.latestConversationSummary = await aiService.summarizeConversation(
        latestConv.title,
        latestConv.content,
        latestConv.type
      );
      results.sentiment = await aiService.analyzeSentiment(
        latestConv.content,
        latestConv.title
      );
    }

    if (customer.opportunities.length > 0) {
      const topOpp = customer.opportunities.sort(
        (a, b) => Number(b.value) - Number(a.value)
      )[0];
      results.opportunityPrediction = await aiService.predictOpportunity(
        topOpp.title,
        topOpp.description || '',
        Number(topOpp.value),
        topOpp.stage,
        `${customer.firstName} ${customer.lastName} at ${customer.company || 'N/A'}`,
        customer.conversations.map((c) => `[${c.type}] ${c.title}`)
      );
    }

    results.nextAction = await aiService.suggestNextAction(
      `${customer.firstName} ${customer.lastName}`,
      customer.tags?.join(', ') || 'Standard',
      customer.conversations.map((c) => `[${c.type}] ${c.title}`),
      customer.opportunities.map((o) => `[${o.stage}] ${o.title}: $${o.value}`),
      customer.tasks.map((t) => `[${t.priority}] ${t.title}`),
      customer.conversations[0]?.occurredAt.toISOString().split('T')[0] || 'Never'
    );

    const fallbackDetails: Record<string, boolean> = {};
    let anyFallback = false;
    Object.keys(results).forEach((k) => {
      const isFall = (results[k] as any)?.isFallback === true;
      fallbackDetails[k] = isFall;
      if (isFall) anyFallback = true;
    });

    res.status(200).json({
      success: true,
      data: results,
      isFallback: anyFallback,
      fallbackReason: anyFallback ? 'One or more AI insights generated via rules-based fallback while AI service is temporarily unavailable' : undefined,
      fallbackDetails,
    });
  } catch (error) {
    next(error);
  }
};
