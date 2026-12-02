import { BadRequestException, Injectable, Logger } from '@nestjs/common';

interface TurnstileVerifyResponse {
  success: boolean;
  hostname?: string;
  action?: string;
  'error-codes'?: string[];
}

@Injectable()
export class TurnstileService {
  private readonly logger = new Logger(TurnstileService.name);

  async verify(token: string, remoteIp?: string): Promise<void> {
    const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
    if (!secret) {
      this.logger.warn('TURNSTILE_SECRET_KEY is not configured');
      throw new BadRequestException('CAPTCHA verification is not configured on the server');
    }

    if (!token || !token.trim()) {
      throw new BadRequestException('CAPTCHA token is required');
    }

    try {
      const formData = new URLSearchParams();
      formData.append('secret', secret);
      formData.append('response', token.trim());
      if (remoteIp) {
        formData.append('remoteip', remoteIp);
      }

      const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formData.toString(),
      });

      if (!res.ok) {
        throw new BadRequestException('CAPTCHA verification service unavailable');
      }

      const data = (await res.json()) as TurnstileVerifyResponse;
      if (!data.success) {
        throw new BadRequestException('CAPTCHA verification failed or expired');
      }
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('Unable to verify CAPTCHA');
    }
  }
}
