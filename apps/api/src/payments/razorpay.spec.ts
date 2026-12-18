import { createHmac } from 'crypto';
import { checkoutSignatureValid, webhookSignatureValid } from './razorpay';

describe('Razorpay signature checks (mandatory test case #10)', () => {
  const secret = 'test_secret';

  it('accepts a correct checkout signature', () => {
    const sig = createHmac('sha256', secret).update('order_1|pay_1').digest('hex');
    expect(checkoutSignatureValid('order_1', 'pay_1', sig, secret)).toBe(true);
  });

  it('rejects a tampered checkout signature (frontend cannot fake success)', () => {
    const sig = createHmac('sha256', secret).update('order_1|pay_1').digest('hex');
    expect(checkoutSignatureValid('order_1', 'pay_2', sig, secret)).toBe(false);
    expect(checkoutSignatureValid('order_1', 'pay_1', 'abc', secret)).toBe(false);
  });

  it('checks webhook bodies byte for byte', () => {
    const body = Buffer.from('{"event":"payment.captured"}');
    const sig = createHmac('sha256', secret).update(body).digest('hex');
    expect(webhookSignatureValid(body, sig, secret)).toBe(true);
    expect(webhookSignatureValid(Buffer.from('{"event":"payment.captured" }'), sig, secret)).toBe(false);
  });
});
