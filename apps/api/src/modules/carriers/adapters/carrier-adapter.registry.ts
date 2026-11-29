import { Injectable, NotFoundException } from '@nestjs/common';
import type { CarrierAdapter } from './carrier-adapter.interface';
import {
  DemoCarrierAAdapter,
  DemoCarrierBAdapter,
  DemoCarrierCAdapter,
} from './demo-carriers.adapters';

@Injectable()
export class CarrierAdapterRegistry {
  private readonly adapters = new Map<string, CarrierAdapter>();

  constructor() {
    this.register(new DemoCarrierAAdapter());
    this.register(new DemoCarrierBAdapter());
    this.register(new DemoCarrierCAdapter());
  }

  register(adapter: CarrierAdapter): void {
    this.adapters.set(adapter.adapterKey, adapter);
  }

  resolve(adapterKey: string): CarrierAdapter {
    const adapter = this.adapters.get(adapterKey);
    if (!adapter) {
      throw new NotFoundException(`Carrier adapter "${adapterKey}" is not registered`);
    }
    return adapter;
  }

  listRegisteredKeys(): string[] {
    return Array.from(this.adapters.keys());
  }
}
