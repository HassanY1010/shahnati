import { assertDemoSeedAllowed } from '../prisma/seed-demo';

describe('Demo Seed Production Guards', () => {
  it('blocks demo seed when ALLOW_DEMO_SEED is not true', () => {
    expect(() =>
      assertDemoSeedAllowed({ NODE_ENV: 'development', DATABASE_URL: 'postgres://localhost/test' }),
    ).toThrow(/ALLOW_DEMO_SEED=true/);
  });

  it('blocks demo seed in production unless ALLOW_DEMO_IN_PROD=true', () => {
    expect(() =>
      assertDemoSeedAllowed({
        NODE_ENV: 'production',
        ALLOW_DEMO_SEED: 'true',
        DATABASE_URL: 'postgres://prod/db',
      }),
    ).toThrow(/blocked in production/);
  });

  it('allows demo seed in non-production when ALLOW_DEMO_SEED=true and DATABASE_URL is set', () => {
    expect(() =>
      assertDemoSeedAllowed({
        NODE_ENV: 'test',
        ALLOW_DEMO_SEED: 'true',
        DATABASE_URL: 'postgres://localhost/test',
      }),
    ).not.toThrow();
  });
});
