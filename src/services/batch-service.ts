import { prisma } from '../config/database';
import { NotFoundError } from '../lib/errors';
import { logger } from '../lib/logger';
import { metrics } from '../lib/metrics';
import { eventBus, createEvent, BatchJobCompletedEvent } from '../lib/events';
import { routingEngine, RouteContext } from './routing-engine';
import { BatchJobStatus } from '@prisma/client';

export interface BatchRouteRequest {
  communityId: string;
  name?: string;
  messages: RouteContext[];
}

export interface BatchJobProgress {
  jobId: string;
  status: BatchJobStatus;
  progress: {
    total: number;
    processed: number;
    success: number;
    failed: number;
    percentage: number;
  };
  startedAt?: Date;
  completedAt?: Date;
  estimatedCompletion?: Date;
}

/**
 * Service for managing batch routing operations
 */
export class BatchService {
  /**
   * Create and execute a batch routing job
   */
  async createBatchJob(request: BatchRouteRequest): Promise<string> {
    logger.info('Creating batch job', {
      communityId: request.communityId,
      messageCount: request.messages.length,
    });

    // Create batch job record
    const batchJob = await prisma.batchJob.create({
      data: {
        communityId: request.communityId,
        name: request.name || `Batch ${new Date().toISOString()}`,
        totalMessages: request.messages.length,
        status: 'pending',
      },
    });

    metrics.incrementCounter('batch_jobs_created_total', { communityId: request.communityId });

    // Start processing in background (in production, use a job queue)
    this.processBatchJob(batchJob.id, request.messages).catch((error) => {
      logger.error('Batch job processing failed', error, { batchJobId: batchJob.id });
    });

    return batchJob.id;
  }

  /**
   * Process a batch job
   */
  private async processBatchJob(jobId: string, messages: RouteContext[]): Promise<void> {
    const startTime = Date.now();
    logger.info('Starting batch job processing', { jobId, messageCount: messages.length });

    // Update status to processing
    await prisma.batchJob.update({
      where: { id: jobId },
      data: {
        status: 'processing',
        startedAt: new Date(),
      },
    });

    let successCount = 0;
    let failedCount = 0;

    // Process each message
    for (let i = 0; i < messages.length; i++) {
      try {
        const result = await routingEngine.routeMessage(messages[i]);

        // Link message to batch job
        await prisma.routedMessageLog.update({
          where: { id: result.logId },
          data: { batchJobId: jobId },
        });

        if (result.success) {
          successCount++;
        } else {
          failedCount++;
        }

        // Update progress periodically
        if ((i + 1) % 10 === 0 || i === messages.length - 1) {
          await prisma.batchJob.update({
            where: { id: jobId },
            data: {
              processedCount: i + 1,
              successCount,
              failedCount,
            },
          });
        }
      } catch (error) {
        logger.error('Failed to route message in batch', error, { jobId, messageIndex: i });
        failedCount++;
      }
    }

    // Mark job as completed
    const endTime = Date.now();
    const duration = endTime - startTime;

    await prisma.batchJob.update({
      where: { id: jobId },
      data: {
        status: failedCount === messages.length ? 'failed' : 'completed',
        processedCount: messages.length,
        successCount,
        failedCount,
        completedAt: new Date(),
      },
    });

    // Fetch the completed job with community info
    const completedJob = await prisma.batchJob.findUnique({
      where: { id: jobId },
    });

    // Emit completion event
    if (completedJob) {
      await eventBus.emit(
        createEvent<BatchJobCompletedEvent>('batch.completed', {
          jobId,
          communityId: completedJob.communityId,
          totalMessages: messages.length,
          successCount,
          failedCount,
          duration,
        })
      );
    }

    metrics.recordHistogram('batch_job_duration_ms', duration, {
      status: failedCount === messages.length ? 'failed' : 'completed',
    });

    logger.info('Batch job completed', {
      jobId,
      totalMessages: messages.length,
      successCount,
      failedCount,
      duration,
    });
  }

  /**
   * Get batch job status
   */
  async getBatchJobStatus(jobId: string): Promise<BatchJobProgress> {
    const job = await prisma.batchJob.findUnique({
      where: { id: jobId },
    });

    if (!job) {
      throw new NotFoundError('BatchJob', jobId);
    }

    const percentage = job.totalMessages > 0
      ? (job.processedCount / job.totalMessages) * 100
      : 0;

    // Estimate completion time if still processing
    let estimatedCompletion: Date | undefined;
    if (job.status === 'processing' && job.startedAt && job.processedCount > 0) {
      const elapsed = Date.now() - job.startedAt.getTime();
      const avgTimePerMessage = elapsed / job.processedCount;
      const remaining = job.totalMessages - job.processedCount;
      const estimatedRemainingMs = remaining * avgTimePerMessage;
      estimatedCompletion = new Date(Date.now() + estimatedRemainingMs);
    }

    return {
      jobId: job.id,
      status: job.status,
      progress: {
        total: job.totalMessages,
        processed: job.processedCount,
        success: job.successCount,
        failed: job.failedCount,
        percentage: Math.round(percentage * 100) / 100,
      },
      startedAt: job.startedAt || undefined,
      completedAt: job.completedAt || undefined,
      estimatedCompletion,
    };
  }

  /**
   * List batch jobs for a community
   */
  async listBatchJobs(communityId: string, options?: { status?: BatchJobStatus; limit?: number }) {
    const where: any = { communityId };

    if (options?.status) {
      where.status = options.status;
    }

    const jobs = await prisma.batchJob.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: options?.limit || 50,
      include: {
        _count: {
          select: {
            messages: true,
          },
        },
      },
    });

    return jobs.map((job) => ({
      id: job.id,
      name: job.name,
      status: job.status,
      totalMessages: job.totalMessages,
      processedCount: job.processedCount,
      successCount: job.successCount,
      failedCount: job.failedCount,
      startedAt: job.startedAt,
      completedAt: job.completedAt,
      createdAt: job.createdAt,
      messagesLogged: job._count.messages,
    }));
  }

  /**
   * Cancel a batch job
   */
  async cancelBatchJob(jobId: string) {
    logger.info('Cancelling batch job', { jobId });

    const job = await prisma.batchJob.findUnique({
      where: { id: jobId },
    });

    if (!job) {
      throw new NotFoundError('BatchJob', jobId);
    }

    if (job.status !== 'pending' && job.status !== 'processing') {
      throw new Error(`Cannot cancel job with status: ${job.status}`);
    }

    await prisma.batchJob.update({
      where: { id: jobId },
      data: {
        status: 'cancelled',
        completedAt: new Date(),
      },
    });

    logger.info('Batch job cancelled', { jobId });
  }

  /**
   * Get batch job messages
   */
  async getBatchJobMessages(jobId: string, options?: { status?: string; limit?: number }) {
    const where: any = { batchJobId: jobId };

    if (options?.status) {
      where.status = options.status;
    }

    const messages = await prisma.routedMessageLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: options?.limit || 100,
      include: {
        rule: {
          select: {
            key: true,
            description: true,
          },
        },
        realmChannel: {
          select: {
            realmType: true,
            label: true,
          },
        },
      },
    });

    return messages;
  }
}

export const batchService = new BatchService();
