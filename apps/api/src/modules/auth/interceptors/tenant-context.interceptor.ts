import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { runWithTenantContext } from '../../../common/context/tenant-context';
import type { TenantAwareRequest } from '../guards/tenant.guard';

@Injectable()
export class TenantContextInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<TenantAwareRequest>();
    if (!request.tenantContext) {
      return next.handle();
    }

    return new Observable((subscriber) => {
      runWithTenantContext(request.tenantContext!, () => {
        next.handle().subscribe({
          next: (val) => subscriber.next(val),
          error: (err) => subscriber.error(err),
          complete: () => subscriber.complete(),
        });
      });
    });
  }
}
