import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { TaskPriority, TaskStatus } from '@prisma/client';
import prisma from '../config/prisma';
import { AppError } from '../middleware/errorMiddleware';
import { AuthRequest } from '../middleware/authMiddleware';

const taskSchema = z.object({
  customerId: z.string().optional(),
  opportunityId: z.string().optional(),
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  status: z.nativeEnum(TaskStatus).optional(),
  dueDate: z.string().optional(),
});

export const getTasks = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError('Not authorized', 401));
    }

    const { status, dueToday, customerId } = req.query;

    const where: any = { userId: req.user.id };
    if (status) where.status = status as TaskStatus;
    if (customerId) where.customerId = customerId as string;

    if (dueToday === 'true') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      where.dueDate = {
        gte: today,
        lt: tomorrow,
      };
    }

    const tasks = await prisma.task.findMany({
      where,
      include: {
        customer: { select: { id: true, firstName: true, lastName: true, company: true } },
        opportunity: { select: { id: true, title: true } },
      },
      orderBy: [
        { dueDate: 'asc' },
        { priority: 'desc' },
      ],
    });

    res.status(200).json({
      success: true,
      data: tasks,
    });
  } catch (error) {
    next(error);
  }
};

export const getTask = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError('Not authorized', 401));
    }

    const task = await prisma.task.findFirst({
      where: {
        id: req.params.id,
        userId: req.user.id,
      },
      include: {
        customer: true,
        opportunity: true,
      },
    });

    if (!task) {
      return next(new AppError('Task not found', 404));
    }

    res.status(200).json({
      success: true,
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

export const createTask = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError('Not authorized', 401));
    }

    const validated = taskSchema.parse(req.body);

    if (validated.customerId) {
      const customer = await prisma.customer.findFirst({
        where: { id: validated.customerId, userId: req.user.id },
      });
      if (!customer) {
        return next(new AppError('Customer not found', 404));
      }
    }

    const task = await prisma.task.create({
      data: {
        ...validated,
        userId: req.user.id,
        dueDate: validated.dueDate ? new Date(validated.dueDate) : null,
      },
      include: {
        customer: { select: { id: true, firstName: true, lastName: true, company: true } },
        opportunity: { select: { id: true, title: true } },
      },
    });

    res.status(201).json({
      success: true,
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

export const updateTask = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError('Not authorized', 401));
    }

    const validated = taskSchema.partial().parse(req.body);

    const updateData: any = { ...validated };
    if (validated.dueDate !== undefined) {
      updateData.dueDate = validated.dueDate ? new Date(validated.dueDate) : null;
    }

    if (validated.status === TaskStatus.COMPLETED) {
      updateData.completedAt = new Date();
    } else if (validated.status) {
      updateData.completedAt = null;
    }

    const task = await prisma.task.updateMany({
      where: {
        id: req.params.id,
        userId: req.user.id,
      },
      data: updateData,
    });

    if (task.count === 0) {
      return next(new AppError('Task not found', 404));
    }

    const updatedTask = await prisma.task.findUnique({
      where: { id: req.params.id },
      include: {
        customer: { select: { id: true, firstName: true, lastName: true, company: true } },
        opportunity: { select: { id: true, title: true } },
      },
    });

    res.status(200).json({
      success: true,
      data: updatedTask,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteTask = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError('Not authorized', 401));
    }

    const task = await prisma.task.deleteMany({
      where: {
        id: req.params.id,
        userId: req.user.id,
      },
    });

    if (task.count === 0) {
      return next(new AppError('Task not found', 404));
    }

    res.status(200).json({
      success: true,
      message: 'Task deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
