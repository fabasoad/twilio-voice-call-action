import { Twilio } from 'twilio';

export class TwilioVoiceNotSupportedException extends Error {
  constructor(voice: string, supportedVoices: string[]) {
    super(`'${voice}' voice is not supported. Possible values: ${supportedVoices.join(', ')}.`);
  }
}

export type TwilioClientProps = {
  accountSid: string,
  authToken: string,
  logLevel: string,
}

export type TwilioCallResult = {
  sid: string,
  status: string,
}

export class TwilioClient {
  private readonly client: Twilio;
  private readonly supportedVoices: string[];

  constructor({ accountSid, authToken, logLevel }: TwilioClientProps) {
    this.client = new Twilio(accountSid, authToken, {
      lazyLoading: true,
      logLevel,
    })
    this.supportedVoices = ['man', 'woman', 'alice'];
  }

  async call(voice: string, text: string, from: string, to: string): Promise<TwilioCallResult> {
    if (this.supportedVoices.includes(voice)) {
      const call = await this.client.calls.create({
        from: from,
        to: to,
        twiml: `<Response><Say voice="${voice}">${text}</Say></Response>`,
      });
      return { sid: call.sid, status: call.status };
    } else {
      throw new TwilioVoiceNotSupportedException(voice, this.supportedVoices);
    }
  }
}
