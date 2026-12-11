import { vi, describe, test, expect } from 'vitest';
import { TwilioClient, TwilioVoiceNotSupportedException } from '../TwilioClient';
import type { ClientOpts } from 'twilio';

const twilioFn = vi.fn();
const twilioCallsCreateFn = vi.fn();

vi.mock('twilio', () => {
  class Twilio {
    // biome-ignore lint/suspicious/noExplicitAny: used for tests
    calls: { create: (...args: any[]) => any };
    constructor(username?: string, password?: string, opts?: ClientOpts) {
      twilioFn(username, password, opts);
      // biome-ignore lint/suspicious/noExplicitAny: used for tests
      this.calls = { create: (...createArgs: any[]) => twilioCallsCreateFn(...createArgs) };
    }
  }
  return { Twilio };
})

describe('Twilio Client', () => {
  const expectedAccountSid = 'account-sid-test';
  const expectedAuthToken = 'auth-token-test';
  const expectedLogLevel = 'log-level-test';
  const expectedText = 'text-test';
  const expectedFrom = 'from-test';
  const expectedTo = 'to-test';

  describe('Positive scenarios', () => {
    test.each(['man', 'woman', 'alice'])('when %s voice is set then should pass', async (expectedVoice: string) => {
      // Arrange
      twilioCallsCreateFn.mockResolvedValue({ sid: 'call-sid-test', status: 'queued' });
      // Act
      const twilioClient = new TwilioClient({ accountSid: expectedAccountSid, authToken: expectedAuthToken, logLevel: expectedLogLevel });
      const result = await twilioClient.call(expectedVoice, expectedText, expectedFrom, expectedTo);
      // Assert
      expect(twilioFn).toHaveBeenCalledWith(
        expectedAccountSid, expectedAuthToken, { lazyLoading: true, logLevel: expectedLogLevel }
      );
      expect(twilioCallsCreateFn).toHaveBeenCalledWith({
        from: expectedFrom,
        to: expectedTo,
        twiml: `<Response><Say voice="${expectedVoice}">${expectedText}</Say></Response>`,
      });
      expect(result).toEqual({ sid: 'call-sid-test', status: 'queued' });
    })
  })

  describe('Negative scenarios', () => {
    test('when unsupported voice is set then should throw error', async () => {
      // Act
      const twilioClient = new TwilioClient({ accountSid: expectedAccountSid, authToken: expectedAuthToken, logLevel: expectedLogLevel });
      const fnCall = () => twilioClient.call(
        'unsupported', expectedText, expectedFrom, expectedTo,
      );
      // Assert
      expect(twilioFn).toHaveBeenCalledWith(
        expectedAccountSid, expectedAuthToken, { lazyLoading: true, logLevel: expectedLogLevel },
      );
      await expect(fnCall).rejects.toThrow(TwilioVoiceNotSupportedException);
    })
  })
})
