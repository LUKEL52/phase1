import {
  NoticeAudience as PrismaNoticeAudience,
  SmsDispatchStatus as PrismaSmsDispatchStatus,
  SmsTransactionType as PrismaSmsTransactionType,
} from '@prisma/client';
import type { NoticeAudience, SmsDispatchLogDto, SmsDispatchStatus, SmsTransactionDto, SmsTransactionType, SmsWalletDto } from '../../../shared/phase6Types.ts';
import { roundMoney } from '../../../shared/domainValidation.ts';
import { getPrismaClient, withTenantTransaction } from '../../db/prisma.ts';

function toNum(v: { toString(): string } | number): number {
  return typeof v === 'number' ? v : Number(v.toString());
}

export interface SmsRepository {
  listAllWallets(): Promise<SmsWalletDto[]>;
  getOrCreateWallet(schoolId: string): Promise<SmsWalletDto>;
  topUpWallet(input: {
    schoolId: string;
    credits: number;
    amountGhs: number;
    reference?: string;
    notes?: string;
    senderId?: string;
    unitCostGhs?: number;
    recordedByUserId: string;
  }): Promise<{ wallet: SmsWalletDto; transaction: SmsTransactionDto }>;
  listTransactions(schoolId: string): Promise<SmsTransactionDto[]>;
  listDispatchLogs(schoolId: string): Promise<SmsDispatchLogDto[]>;
  recordDispatch(
    schoolId: string,
    input: {
      audience: NoticeAudience;
      recipientCount: number;
      segments: number;
      messagePreview: string;
      status: SmsDispatchStatus;
      providerName: string;
      providerNote: string;
      createdByUserId: string;
    },
  ): Promise<{ wallet: SmsWalletDto; log: SmsDispatchLogDto }>;
}

export class PrismaSmsRepository implements SmsRepository {
  async listAllWallets(): Promise<SmsWalletDto[]> {
    const prisma = getPrismaClient();
    const rows = await prisma.smsWallet.findMany({
      include: { school: { select: { name: true, code: true } } },
      orderBy: { updatedAt: 'desc' },
    });
    return rows.map((w) => ({
      id: w.id,
      schoolId: w.schoolId,
      schoolName: w.school.name,
      schoolCode: w.school.code,
      senderId: w.senderId,
      creditBalance: w.creditBalance,
      unitCostGhs: toNum(w.unitCostGhs),
      updatedAt: w.updatedAt.toISOString(),
    }));
  }

  async getOrCreateWallet(schoolId: string): Promise<SmsWalletDto> {
    return withTenantTransaction(schoolId, async (tx, verifiedSchoolId) => {
      const existing = await tx.smsWallet.findUnique({
        where: { schoolId: verifiedSchoolId },
        include: { school: { select: { name: true, code: true } } },
      });
      if (existing) {
        return {
          id: existing.id,
          schoolId: existing.schoolId,
          schoolName: existing.school.name,
          schoolCode: existing.school.code,
          senderId: existing.senderId,
          creditBalance: existing.creditBalance,
          unitCostGhs: toNum(existing.unitCostGhs),
          updatedAt: existing.updatedAt.toISOString(),
        };
      }
      const created = await tx.smsWallet.create({
        data: { schoolId: verifiedSchoolId },
        include: { school: { select: { name: true, code: true } } },
      });
      return {
        id: created.id,
        schoolId: created.schoolId,
        schoolName: created.school.name,
        schoolCode: created.school.code,
        senderId: created.senderId,
        creditBalance: created.creditBalance,
        unitCostGhs: toNum(created.unitCostGhs),
        updatedAt: created.updatedAt.toISOString(),
      };
    });
  }

  async topUpWallet(input: {
    schoolId: string;
    credits: number;
    amountGhs: number;
    reference?: string;
    notes?: string;
    senderId?: string;
    unitCostGhs?: number;
    recordedByUserId: string;
  }): Promise<{ wallet: SmsWalletDto; transaction: SmsTransactionDto }> {
    return withTenantTransaction(input.schoolId, async (tx, verifiedSchoolId) => {
      const existing = await tx.smsWallet.findUnique({
        where: { schoolId: verifiedSchoolId },
      });
      const walletRow = existing
        ? await tx.smsWallet.update({
            where: { id: existing.id },
            data: {
              creditBalance: { increment: input.credits },
              ...(input.senderId ? { senderId: input.senderId } : {}),
              ...(input.unitCostGhs !== undefined ? { unitCostGhs: input.unitCostGhs } : {}),
            },
            include: { school: { select: { name: true, code: true } } },
          })
        : await tx.smsWallet.create({
            data: {
              schoolId: verifiedSchoolId,
              creditBalance: input.credits,
              senderId: input.senderId ?? null,
              unitCostGhs: input.unitCostGhs ?? 0.05,
            },
            include: { school: { select: { name: true, code: true } } },
          });

      const txRow = await tx.smsTransaction.create({
        data: {
          schoolId: verifiedSchoolId,
          walletId: walletRow.id,
          type: PrismaSmsTransactionType.TOP_UP,
          credits: input.credits,
          amountGhs: roundMoney(input.amountGhs),
          reference: input.reference ?? null,
          notes: input.notes ?? null,
          recordedByUserId: input.recordedByUserId,
        },
      });

      return {
        wallet: {
          id: walletRow.id,
          schoolId: walletRow.schoolId,
          schoolName: walletRow.school.name,
          schoolCode: walletRow.school.code,
          senderId: walletRow.senderId,
          creditBalance: walletRow.creditBalance,
          unitCostGhs: toNum(walletRow.unitCostGhs),
          updatedAt: walletRow.updatedAt.toISOString(),
        },
        transaction: {
          id: txRow.id,
          schoolId: txRow.schoolId,
          walletId: txRow.walletId,
          type: txRow.type.toLowerCase() as SmsTransactionType,
          credits: txRow.credits,
          amountGhs: toNum(txRow.amountGhs),
          reference: txRow.reference,
          notes: txRow.notes,
          recordedByUserId: txRow.recordedByUserId,
          createdAt: txRow.createdAt.toISOString(),
        },
      };
    });
  }

  async listTransactions(schoolId: string): Promise<SmsTransactionDto[]> {
    return withTenantTransaction(schoolId, async (tx, verifiedSchoolId) => {
      const rows = await tx.smsTransaction.findMany({
        where: { schoolId: verifiedSchoolId },
        orderBy: { createdAt: 'desc' },
      });
      return rows.map((r) => ({
        id: r.id,
        schoolId: r.schoolId,
        walletId: r.walletId,
        type: r.type.toLowerCase() as SmsTransactionType,
        credits: r.credits,
        amountGhs: toNum(r.amountGhs),
        reference: r.reference,
        notes: r.notes,
        recordedByUserId: r.recordedByUserId,
        createdAt: r.createdAt.toISOString(),
      }));
    });
  }

  async listDispatchLogs(schoolId: string): Promise<SmsDispatchLogDto[]> {
    return withTenantTransaction(schoolId, async (tx, verifiedSchoolId) => {
      const rows = await tx.smsDispatchLog.findMany({
        where: { schoolId: verifiedSchoolId },
        orderBy: { createdAt: 'desc' },
      });
      return rows.map((r) => ({
        id: r.id,
        schoolId: r.schoolId,
        walletId: r.walletId,
        audience: r.audience.toLowerCase() as NoticeAudience,
        recipientCount: r.recipientCount,
        segments: r.segments,
        creditsUsed: r.creditsUsed,
        unitCostGhs: toNum(r.unitCostGhs),
        totalCostGhs: toNum(r.totalCostGhs),
        messagePreview: r.messagePreview,
        senderId: r.senderId,
        status: r.status.toLowerCase() as SmsDispatchStatus,
        providerName: r.providerName,
        providerNote: r.providerNote,
        createdByUserId: r.createdByUserId,
        createdAt: r.createdAt.toISOString(),
      }));
    });
  }

  async recordDispatch(
    schoolId: string,
    input: {
      audience: NoticeAudience;
      recipientCount: number;
      segments: number;
      messagePreview: string;
      status: SmsDispatchStatus;
      providerName: string;
      providerNote: string;
      createdByUserId: string;
    },
  ): Promise<{ wallet: SmsWalletDto; log: SmsDispatchLogDto }> {
    return withTenantTransaction(schoolId, async (tx, verifiedSchoolId) => {
      const existing = await tx.smsWallet.findUnique({
        where: { schoolId: verifiedSchoolId },
        include: { school: { select: { name: true, code: true } } },
      });
      const walletRow =
        existing ??
        (await tx.smsWallet.create({
          data: { schoolId: verifiedSchoolId },
          include: { school: { select: { name: true, code: true } } },
        }));

      const creditsNeeded = input.recipientCount * input.segments;
      if (walletRow.creditBalance < creditsNeeded) {
        throw new Error('INSUFFICIENT_SMS_CREDITS');
      }

      const unitCost = toNum(walletRow.unitCostGhs);
      const totalCost = roundMoney(creditsNeeded * unitCost);

      const updatedWallet = await tx.smsWallet.update({
        where: { id: walletRow.id },
        data: { creditBalance: { decrement: creditsNeeded } },
        include: { school: { select: { name: true, code: true } } },
      });

      await tx.smsTransaction.create({
        data: {
          schoolId: verifiedSchoolId,
          walletId: walletRow.id,
          type: PrismaSmsTransactionType.USAGE_DEBIT,
          credits: -creditsNeeded,
          amountGhs: totalCost,
          notes: `SMS batch (${input.audience}, ${input.recipientCount} recipients × ${input.segments} segment${input.segments === 1 ? '' : 's'})`,
          recordedByUserId: input.createdByUserId,
        },
      });

      const logRow = await tx.smsDispatchLog.create({
        data: {
          schoolId: verifiedSchoolId,
          walletId: walletRow.id,
          audience: input.audience.toUpperCase() as PrismaNoticeAudience,
          recipientCount: input.recipientCount,
          segments: input.segments,
          creditsUsed: creditsNeeded,
          unitCostGhs: unitCost,
          totalCostGhs: totalCost,
          messagePreview: input.messagePreview.slice(0, 320),
          senderId: updatedWallet.senderId,
          status: input.status.toUpperCase() as PrismaSmsDispatchStatus,
          providerName: input.providerName,
          providerNote: input.providerNote,
          createdByUserId: input.createdByUserId,
        },
      });

      return {
        wallet: {
          id: updatedWallet.id,
          schoolId: updatedWallet.schoolId,
          schoolName: updatedWallet.school.name,
          schoolCode: updatedWallet.school.code,
          senderId: updatedWallet.senderId,
          creditBalance: updatedWallet.creditBalance,
          unitCostGhs: toNum(updatedWallet.unitCostGhs),
          updatedAt: updatedWallet.updatedAt.toISOString(),
        },
        log: {
          id: logRow.id,
          schoolId: logRow.schoolId,
          walletId: logRow.walletId,
          audience: logRow.audience.toLowerCase() as NoticeAudience,
          recipientCount: logRow.recipientCount,
          segments: logRow.segments,
          creditsUsed: logRow.creditsUsed,
          unitCostGhs: toNum(logRow.unitCostGhs),
          totalCostGhs: toNum(logRow.totalCostGhs),
          messagePreview: logRow.messagePreview,
          senderId: logRow.senderId,
          status: logRow.status.toLowerCase() as SmsDispatchStatus,
          providerName: logRow.providerName,
          providerNote: logRow.providerNote,
          createdByUserId: logRow.createdByUserId,
          createdAt: logRow.createdAt.toISOString(),
        },
      };
    });
  }
}
