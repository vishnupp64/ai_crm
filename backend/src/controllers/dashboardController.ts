import { Request, Response, NextFunction } from 'express';
import { OpportunityStage } from '@prisma/client';
import prisma from '../config/prisma';
import { AppError } from '../middleware/errorMiddleware';
import { AuthRequest } from '../middleware/authMiddleware';

export const getDashboardStats = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError('Not authorized', 401));
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [
      totalCustomers,
      activeOpportunities,
      tasksDueToday,
      totalWonRevenue,
      totalPipelineValue,
      recentConversations,
      conversationsCount,
      wonDealsCount,
      newCustomersThisMonth,
    ] = await Promise.all([
      prisma.customer.count({ where: { userId: req.user.id } }),
      prisma.opportunity.count({
        where: {
          userId: req.user.id,
          stage: { notIn: [OpportunityStage.WON, OpportunityStage.LOST] },
        },
      }),
      prisma.task.findMany({
        where: {
          userId: req.user.id,
          status: { not: 'COMPLETED' },
          dueDate: {
            gte: today,
            lt: tomorrow,
          },
        },
        include: {
          customer: { select: { id: true, firstName: true, lastName: true, company: true } },
        },
        take: 10,
      }),
      prisma.opportunity.aggregate({
        where: {
          userId: req.user.id,
          stage: OpportunityStage.WON,
        },
        _sum: { value: true },
      }),
      prisma.opportunity.aggregate({
        where: {
          userId: req.user.id,
          stage: { not: OpportunityStage.LOST },
        },
        _sum: { value: true },
      }),
      prisma.conversation.findMany({
        where: { userId: req.user.id },
        include: {
          customer: { select: { id: true, firstName: true, lastName: true, company: true, avatar: true } },
        },
        orderBy: { occurredAt: 'desc' },
        take: 8,
      }),
      prisma.conversation.count({
        where: {
          userId: req.user.id,
          occurredAt: { gte: thirtyDaysAgo },
        },
      }),
      prisma.opportunity.count({
        where: {
          userId: req.user.id,
          stage: OpportunityStage.WON,
          closedAt: { gte: thirtyDaysAgo },
        },
      }),
      prisma.customer.count({
        where: {
          userId: req.user.id,
          createdAt: { gte: thirtyDaysAgo },
        },
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        stats: {
          totalCustomers,
          activeOpportunities,
          totalWonRevenue: totalWonRevenue._sum.value?.toNumber() || 0,
          totalPipelineValue: totalPipelineValue._sum.value?.toNumber() || 0,
          conversationsCount,
          wonDealsCount,
          newCustomersThisMonth,
        },
        tasksDueToday,
        recentConversations,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getPipelineData = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) return next(new AppError('Not authorized', 401));

    const stages = Object.values(OpportunityStage);
    const pipeline: any[] = [];

    for (const stage of stages) {
      const [deals, valueSum] = await Promise.all([
        prisma.opportunity.count({
          where: { userId: req.user.id, stage },
        }),
        prisma.opportunity.aggregate({
          where: { userId: req.user.id, stage },
          _sum: { value: true },
        }),
      ]);

      pipeline.push({
        stage,
        count: deals,
        value: valueSum._sum.value?.toNumber() || 0,
      });
    }

    res.status(200).json({
      success: true,
      data: pipeline,
    });
  } catch (error) {
    next(error);
  }
};

export const getMonthlyRevenue = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) return next(new AppError('Not authorized', 401));

    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 11);
    twelveMonthsAgo.setDate(1);
    twelveMonthsAgo.setHours(0, 0, 0, 0);

    const wonDeals = await prisma.opportunity.findMany({
      where: {
        userId: req.user.id,
        stage: OpportunityStage.WON,
        closedAt: { gte: twelveMonthsAgo },
      },
      select: { value: true, closedAt: true },
    });

    const monthlyData: any = {};

    for (let i = 0; i < 12; i++) {
      const d = new Date(twelveMonthsAgo);
      d.setMonth(d.getMonth() + i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthlyData[key] = { month: key, revenue: 0, deals: 0 };
    }

    wonDeals.forEach((deal) => {
      if (deal.closedAt) {
        const d = deal.closedAt;
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        if (monthlyData[key]) {
          monthlyData[key].revenue += Number(deal.value);
          monthlyData[key].deals += 1;
        }
      }
    });

    const months: { abbreviation: string; name: string }[] = [
      { abbreviation: 'Jan', name: 'January' },
      { abbreviation: 'Feb', name: 'February' },
      { abbreviation: 'Mar', name: 'March' },
      { abbreviation: 'Apr', name: 'April' },
      { abbreviation: 'May', name: 'May' },
      { abbreviation: 'Jun', name: 'June' },
      { abbreviation: 'Jul', name: 'July' },
      { abbreviation: 'Aug', name: 'August' },
      { abbreviation: 'Sep', name: 'September' },
      { abbreviation: 'Oct', name: 'October' },
      { abbreviation: 'Nov', name: 'November' },
      { abbreviation: 'Dec', name: 'December' },
    ];

    const result = Object.keys(monthlyData).map((key) => {
      const monthIndex = parseInt(key.split('-')[1]) - 1;
      return {
        ...monthlyData[key],
        monthAbbr: months[monthIndex].abbreviation,
        monthName: months[monthIndex].name,
      };
    });

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const getCustomerGrowth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) return next(new AppError('Not authorized', 401));

    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 11);
    twelveMonthsAgo.setDate(1);
    twelveMonthsAgo.setHours(0, 0, 0, 0);

    const customers = await prisma.customer.findMany({
      where: {
        userId: req.user.id,
        createdAt: { gte: twelveMonthsAgo },
      },
      select: { createdAt: true },
    });

    const monthlyData: any = {};
    for (let i = 0; i < 12; i++) {
      const d = new Date(twelveMonthsAgo);
      d.setMonth(d.getMonth() + i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthlyData[key] = { month: key, newCustomers: 0 };
    }

    customers.forEach((c) => {
      const d = c.createdAt;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (monthlyData[key]) {
        monthlyData[key].newCustomers += 1;
      }
    });

    const months: { abbreviation: string; name: string }[] = [
      { abbreviation: 'Jan', name: 'January' },
      { abbreviation: 'Feb', name: 'February' },
      { abbreviation: 'Mar', name: 'March' },
      { abbreviation: 'Apr', name: 'April' },
      { abbreviation: 'May', name: 'May' },
      { abbreviation: 'Jun', name: 'June' },
      { abbreviation: 'Jul', name: 'July' },
      { abbreviation: 'Aug', name: 'August' },
      { abbreviation: 'Sep', name: 'September' },
      { abbreviation: 'Oct', name: 'October' },
      { abbreviation: 'Nov', name: 'November' },
      { abbreviation: 'Dec', name: 'December' },
    ];

    let cumulative = 0;
    const result = Object.keys(monthlyData).map((key) => {
      const monthIndex = parseInt(key.split('-')[1]) - 1;
      cumulative += monthlyData[key].newCustomers;
      return {
        ...monthlyData[key],
        monthAbbr: months[monthIndex].abbreviation,
        totalCustomers: cumulative,
      };
    });

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const getSentimentDistribution = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) return next(new AppError('Not authorized', 401));

    const [positive, neutral, negative] = await Promise.all([
      prisma.conversation.count({
        where: { userId: req.user.id, sentiment: 'POSITIVE' },
      }),
      prisma.conversation.count({
        where: { userId: req.user.id, sentiment: 'NEUTRAL' },
      }),
      prisma.conversation.count({
        where: { userId: req.user.id, sentiment: 'NEGATIVE' },
      }),
    ]);

    const total = positive + neutral + negative;

    res.status(200).json({
      success: true,
      data: {
        positive,
        neutral,
        negative,
        total,
        positivePct: total > 0 ? Math.round((positive / total) * 100) : 0,
        neutralPct: total > 0 ? Math.round((neutral / total) * 100) : 0,
        negativePct: total > 0 ? Math.round((negative / total) * 100) : 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getDealStatusBreakdown = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) return next(new AppError('Not authorized', 401));

    const stages = Object.values(OpportunityStage);
    const result: any[] = [];

    for (const stage of stages) {
      const [count, sum] = await Promise.all([
        prisma.opportunity.count({ where: { userId: req.user.id, stage } }),
        prisma.opportunity.aggregate({
          where: { userId: req.user.id, stage },
          _sum: { value: true },
        }),
      ]);
      result.push({
        stage,
        count,
        value: sum._sum.value?.toNumber() || 0,
      });
    }

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
