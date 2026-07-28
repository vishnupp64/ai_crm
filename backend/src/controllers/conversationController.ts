import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { ConversationType, SentimentType } from '@prisma/client';
import prisma from '../config/prisma';
import { AppError } from '../middleware/errorMiddleware';
import { AuthRequest } from '../middleware/authMiddleware';

const conversationSchema = z.object({
  customerId: z.string().min(1, 'Customer ID is required'),
  type: z.nativeEnum(ConversationType),
  title: z.string().min(1, 'Title is required'),
  content: z.string().min(1, 'Content is required'),
  occurredAt: z.string().optional(),
});

export const getConversations = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError('Not authorized', 401));
    }

    const { customerId } = req.query;

    const where: any = { userId: req.user.id };
    if (customerId) where.customerId = customerId as string;

    const conversations = await prisma.conversation.findMany({
      where,
      include: {
        customer: { select: { id: true, firstName: true, lastName: true, company: true } },
      },
      orderBy: { occurredAt: 'desc' },
      take: 100,
    });

    res.status(200).json({
      success: true,
      data: conversations,
    });
  } catch (error) {
    next(error);
  }
};

export const getConversation = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError('Not authorized', 401));
    }

    const conversation = await prisma.conversation.findFirst({
      where: {
        id: req.params.id,
        userId: req.user.id,
      },
      include: {
        customer: true,
        aiSummaries: true,
      },
    });

    if (!conversation) {
      return next(new AppError('Conversation not found', 404));
    }

    res.status(200).json({
      success: true,
      data: conversation,
    });
  } catch (error) {
    next(error);
  }
};

export const createConversation = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError('Not authorized', 401));
    }

    const validated = conversationSchema.parse(req.body);

    const customer = await prisma.customer.findFirst({
      where: { id: validated.customerId, userId: req.user.id },
    });

    if (!customer) {
      return next(new AppError('Customer not found', 404));
    }

    const conversation = await prisma.conversation.create({
      data: {
        ...validated,
        userId: req.user.id,
        occurredAt: validated.occurredAt ? new Date(validated.occurredAt) : new Date(),
      },
      include: {
        customer: { select: { id: true, firstName: true, lastName: true, company: true } },
      },
    });

    res.status(201).json({
      success: true,
      data: conversation,
    });
  } catch (error) {
    next(error);
  }
};

export const updateConversation = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError('Not authorized', 401));
    }

    const validated = conversationSchema.partial().parse(req.body);

    const conversation = await prisma.conversation.updateMany({
      where: {
        id: req.params.id,
        userId: req.user.id,
      },
      data: {
        ...validated,
        occurredAt: validated.occurredAt ? new Date(validated.occurredAt) : undefined,
      },
    });

    if (conversation.count === 0) {
      return next(new AppError('Conversation not found', 404));
    }

    const updatedConversation = await prisma.conversation.findUnique({
      where: { id: req.params.id },
      include: {
        customer: { select: { id: true, firstName: true, lastName: true, company: true } },
      },
    });

    res.status(200).json({
      success: true,
      data: updatedConversation,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteConversation = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError('Not authorized', 401));
    }

    const conversation = await prisma.conversation.deleteMany({
      where: {
        id: req.params.id,
        userId: req.user.id,
      },
    });

    if (conversation.count === 0) {
      return next(new AppError('Conversation not found', 404));
    }

    res.status(200).json({
      success: true,
      message: 'Conversation deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
