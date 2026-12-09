import { QR_REPOSITORY } from './qr.repository';
import type {
  OwnerQrScanCount,
  OwnerRepeatRate,
  QrScanResult,
  QrStatusResult,
} from './qr.types';
import { QR_RULES } from '../../config/constants';

export const QR_SERVICE = {
  scanShopQr: async (qrToken: string, token: string): Promise<QrScanResult> => {
    try {
      const record = await QR_REPOSITORY.recordScan(qrToken, token);

      return {
        scanId: record.scanId,
        businessId: record.businessId,
        businessName: record.businessName,
        category: record.category,
        address: record.address,
        scansToday: record.scansToday,
        scansLeft: record.scansLeft,
        streak: record.streak,
        message:
          record.streak?.milestoneDay && record.streak.bonusCoinsCredited > 0
            ? `Verified ${record.businessName}. ${record.streak.milestoneDay}-day streak! +${record.streak.bonusCoinsCredited} bonus coins. Spin now to reveal your reward.`
            : `Verified ${record.businessName}. Spin now to reveal your reward.`,
      };
    } catch (error: unknown) {
      if (error instanceof Error && error.message.includes('DAILY_SCAN_LIMIT_REACHED')) {
        throw Object.assign(
          new Error(
            `Daily scan limit reached — you can only scan up to ${QR_RULES.MAX_DAILY_SCANS_PER_CUSTOMER} times per day.`
          ),
          {
            code: 'DAILY_SCAN_LIMIT_REACHED',
          }
        );
      }
      if (error instanceof Error && error.message.includes('INVALID_QR')) {
        throw Object.assign(new Error('This QR code is invalid, disabled, or no longer active.'), {
          code: 'INVALID_QR',
        });
      }
      throw error;
    }
  },

  getScanStatus: async (token: string): Promise<QrStatusResult> =>
    await QR_REPOSITORY.getScansCountToday(token),

  getOwnerScansCountToday: async (token: string): Promise<OwnerQrScanCount> =>
    await QR_REPOSITORY.getOwnerScansCountToday(token),

  getOwnerRepeatRate: async (token: string): Promise<OwnerRepeatRate> =>
    await QR_REPOSITORY.getOwnerRepeatRate(token),

  resolveQr: (qrToken: string) => QR_REPOSITORY.resolveQr(qrToken),
};
