import { ConfigService } from '@nestjs/config';
import { OutboundMetricsService } from '../src/common/metrics/outbound-metrics.service';
import type { EnvConfig } from '../src/config/env.validation';

describe('OutboundMetricsService', () => {
  const makeConfig = (enabled: boolean) =>
    ({
      get: (key: string) => (key === 'OUTBOUND_METRICS_ENABLED' ? enabled : undefined),
    }) as unknown as ConfigService<EnvConfig, true>;

  it('does not record metrics or start timer when OUTBOUND_METRICS_ENABLED=false', () => {
    const svc = new OutboundMetricsService(makeConfig(false));
    svc.onModuleInit();
    svc.record('supabase_storage', 'upload:labels', 1024);
    expect(svc.isEnabled()).toBe(false);
    expect(svc.getSnapshot()).toEqual([]);
    svc.onModuleDestroy();
  });

  it('records metrics by destination/operation and flushes summary when enabled', () => {
    const svc = new OutboundMetricsService(makeConfig(true));
    svc.onModuleInit();
    svc.record('supabase_storage', 'upload:reports', 2000);
    svc.record('supabase_storage', 'upload:reports', 4000, true);
    svc.record('resend', 'send_email', 512);

    const snap = svc.getSnapshot();
    expect(snap).toHaveLength(2);
    const reports = snap.find((b) => b.operation === 'upload:reports');
    expect(reports).toEqual({
      destination: 'supabase_storage',
      operation: 'upload:reports',
      count: 2,
      totalBytes: 6000,
      avgBytes: 3000,
      errors: 1,
      retries: 0,
    });

    svc.flushSummary();
    expect(svc.getSnapshot()).toEqual([]);
    svc.onModuleDestroy();
  });

  it('infers storage operation categories from path', () => {
    const svc = new OutboundMetricsService(makeConfig(true));
    expect(svc.inferStorageOperation('merchants/m1/reports/r1.xlsx')).toBe('reports');
    expect(svc.inferStorageOperation('merchants/m1/imports/i1.csv')).toBe('imports');
    expect(svc.inferStorageOperation('merchants/m1/shipments/s1/labels/l1.pdf')).toBe('labels');
    expect(svc.inferStorageOperation('shipments/m1/s1/file.png')).toBe('attachments');
    expect(svc.inferStorageOperation('other/file.bin')).toBe('other');
  });
});
