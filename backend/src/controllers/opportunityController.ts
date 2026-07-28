import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { OpportunityStage } from '@prisma/client';
import prisma from '../config/prisma';
import { AppError } from '../middleware/errorMiddleware';
import { AuthRequest } from '../middleware/authMiddleware';

const opportunitySchema = z.object({
  customerId: z.string().min(1, 'Customer ID is required'),
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  stage: z.nativeEnum(OpportunityStage).optional(),
  value: z.number().optional(),
  probability: z.number().int().min(0).max(100).optional(),
  expectedCloseDate: z.string().optional(),
});

export const getOpportunities = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError('Not authorized', 401));
    }

    const { stage, customerId } = req.query;

    const where: any = { userId: req.user.id };
    if (stage) where.stage = stage as OpportunityStage;
    if (customerId) where.customerId = customerId as string;

    const opportunities = await prisma.opportunity.findMany({
      where,
      include: {
        customer: { select: { id: true, firstName: true, lastName: true, company: true } },
        tasks: true,
      },
      orderBy: [
        { stage: 'asc' },
        { value: 'desc' },
      ],
    });

    res.status(200).json({
      success: true,
      data: opportunities,
    });
  } catch (error) {
    next(error);
  }
};

export const getOpportunity = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError('Not authorized', 401));
    }

    const opportunity = await prisma.opportunity.findFirst({
      where: {
        id: req.params.id,
        userId: req.user.id,
      },
      include: {
        customer: true,
        tasks: true,
        aiSummaries: true,
      },
    });

    if (!opportunity) {
      return next(new AppError('Opportunity not found', 404));
    }

    res.status(200).json({
      success: true,
      data: opportunity,
    });
  } catch (error) {
    next(error);
  }
};

export const createOpportunity = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError('Not authorized', 401));
    }

    const validated = opportunitySchema.parse(req.body);

    const customer = await prisma.customer.findFirst({
      where: { id: validated.customerId, userId: req.user.id },
    });

    if (!customer) {
      return next(new AppError('Customer not found', 404));
    }

    const opportunity = await prisma.opportunity.create({
      data: {
        ...validated,
        userId: req.user.id,
        expectedCloseDate: validated.expectedCloseDate ? new Date(validated.expectedCloseDate) : null,
        value: validated.value ?? 0,
      },
      include: {
        customer: { select: { id: true, firstName: true, lastName: true, company: true } },
      },
    });

    res.status(201).json({
      success: true,
      data: opportunity,
    });
  } catch (error) {
    next(error);
  }
};

export const updateOpportunity = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError('Not authorized', 401));
    }

    const validated = opportunitySchema.partial().parse(req.body);

    const updateData: any = { ...validated };
    if (validated.expectedCloseDate !== undefined) {
      updateData.expectedCloseDate = validated.expectedCloseDate
        ? new Date(validated.expectedCloseDate)
        : null;
    }

    if (validated.stage === OpportunityStage.WON || validated.stage === OpportunityStage.LOST) {
      updateData.closedAt = new Date();
    } else if (validated.stage) {
      updateData.closedAt = null;
    }

    const opportunity = await prisma.opportunity.updateMany({
      where: {
        id: req.params.id,
        userId: req.user.id,
      },
      data: updateData,
    });

    if (opportunity.count === 0) {
      return next(new AppError('Opportunity not found', 404));
    }

    const updatedOpportunity = await prisma.opportunity.findUnique({
      where: { id: req.params.id },
      include: {
        customer: { select: { id: true, firstName: true, lastName: true, company: true } },
      },
    });

    res.status(200).json({
      success: true,
      data: updatedOpportunity,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteOpportunity = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError('Not authorized', 401));
    }

    const opportunity = await prisma.opportunity.deleteMany({
      where: {
        id: req.params.id,
        userId: req.user.id,
      },
    });

    if (opportunity.count === 0) {
      return next(new AppError('Opportunity not found', 404));
    }

    res.status(200).json({
      success: true,
      message: 'Opportunity deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
