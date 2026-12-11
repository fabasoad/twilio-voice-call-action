import { vi, describe, test, expect, afterEach } from 'vitest';

const { setFailedFn, setOutputFn, twilioClientCallFn } = vi.hoisted(() => ({
  setFailedFn: vi.fn(),
  setOutputFn: vi.fn(),
  twilioClientCallFn: vi.fn(() => Promise.resolve({ sid: 'call-sid-test', status: 'queued' })),
}));

import run from '../index';
import { TwilioClient } from '../TwilioClient';

vi.mock('@actions/core', () => ({
  getInput: vi.fn((name: string) => {
    switch (name) {
      case 'twilio-account-sid': return 'account-sid-test';
      case 'twilio-auth-token': return 'auth-token-test';
      case 'twilio-log-level': return 'log-level-test';
      case 'voice': return 'voice-test';
      case 'text': return 'text-test';
      case 'from': return 'from-test';
      case 'to': return 'to-test';
      default: return '';
    }
  }),
  setFailed: vi.fn((message: string) => setFailedFn(message)),
  setOutput: vi.fn((name: string, value: string) => setOutputFn(name, value)),
}))

vi.mock('../TwilioClient', () => {
  class TwilioClient {
    call = vi.fn((voice: string, text: string, from: string, to: string) =>
      twilioClientCallFn(voice, text, from, to)
    );
  }
  return { TwilioClient: vi.fn(TwilioClient) };
})

describe('Main entrypoint', () => {
  describe('Positive scenarios', () => {
    test('when all set then should not fail', async () => {
      // Arrange
      twilioClientCallFn.mockImplementation(
        (voice: string, text: string, from: string, to: string) => {
          expect(voice).toEqual('voice-test');
          expect(text).toEqual('text-test');
          expect(from).toEqual('from-test');
          expect(to).toEqual('to-test');
          return Promise.resolve({ sid: 'call-sid-test', status: 'queued' });
        }
      )
      // Act
      await run();
      // Assert
      expect(TwilioClient).toHaveBeenCalledWith({
        accountSid: 'account-sid-test',
        authToken: 'auth-token-test',
        logLevel: 'log-level-test',
      });
      expect(setOutputFn).toHaveBeenCalledWith('call-sid', 'call-sid-test');
      expect(setOutputFn).toHaveBeenCalledWith('call-status', 'queued');
      expect(setFailedFn).not.toHaveBeenCalled();
    })
  })

  describe('Negative scenarios', () => {
    test('when Twilio client throws error then should fail the CI', async () => {
      // Arrange
      const expectedErrorMessage = 'error-test';
      twilioClientCallFn.mockImplementation(() => {
        throw new Error(expectedErrorMessage)
      });
      // Act
      await run();
      // Assert
      expect(TwilioClient).toHaveBeenCalledWith({
        accountSid: 'account-sid-test',
        authToken: 'auth-token-test',
        logLevel: 'log-level-test',
      });
      expect(setOutputFn).not.toHaveBeenCalled();
      expect(setFailedFn).toHaveBeenCalledWith(expectedErrorMessage);
    })
  })

  afterEach(() => {
    setFailedFn.mockClear();
    setOutputFn.mockClear();
    twilioClientCallFn.mockClear();
  })
})
