import { describe, expect, it } from 'vitest';
import { shouldIgnoreInboundEmail } from './email-ignore';

describe('shouldIgnoreInboundEmail', () => {
  it('ignores the GitHub third-party OAuth notice', () => {
    expect(
      shouldIgnoreInboundEmail({
        from: 'GitHub <noreply@github.com>',
        subject: '[GitHub] A third-party OAuth application has been added to your account',
        body: 'A third-party OAuth application (Grok) was recently authorized to access your account.',
      }),
    ).toBe(true);
  });

  it('ignores the close GitHub Application variant of that notice', () => {
    expect(
      shouldIgnoreInboundEmail({
        from: 'GitHub <noreply@github.com>',
        subject: '[GitHub] A third-party GitHub Application has been added to your account',
        body: 'A third-party GitHub Application (Vercel) was recently authorized to access your account.',
      }),
    ).toBe(true);
  });

  it('ignores GitHub careers job alerts from nurture.icims.com', () => {
    expect(
      shouldIgnoreInboundEmail({
        from: '"GitHub, Inc. Careers" <githubinc@nurture.icims.com>',
        subject: 'New Job Opportunities at GitHub Based on your Search!',
        body: 'New jobs are available that match your saved search. You signed up for Job Alerts from GitHub, Inc.',
      }),
    ).toBe(true);
  });

  it('ignores a close GitHub careers job-alert subject', () => {
    expect(
      shouldIgnoreInboundEmail({
        from: 'GitHub Careers <alerts@github.careers>',
        subject: 'Job opportunities at GitHub based on your search',
        snippet: 'Recommended roles for you',
      }),
    ).toBe(true);
  });

  it('keeps a GitHub application confirmation', () => {
    expect(
      shouldIgnoreInboundEmail({
        from: 'GitHub Careers <no-reply@github.careers>',
        subject: 'Thank you for applying to GitHub',
        body: 'We received your application for Software Engineer.',
      }),
    ).toBe(false);
  });

  it('keeps a GitHub iCIMS application confirmation', () => {
    expect(
      shouldIgnoreInboundEmail({
        from: 'GitHub, Inc. <no-reply@githubinc.icims.com>',
        subject: 'Thank you for applying to the Software Engineer role at GitHub',
        body: 'Thank you for applying. Your application has been submitted.',
      }),
    ).toBe(false);
  });

  it('keeps GitHub rejection and interview mail', () => {
    expect(
      shouldIgnoreInboundEmail({
        from: 'GitHub Recruiting <recruiting@github.com>',
        subject: 'Update on your GitHub application',
        body: 'Unfortunately we are not moving forward with your application.',
      }),
    ).toBe(false);
    expect(
      shouldIgnoreInboundEmail({
        from: 'GitHub Recruiting <recruiting@github.com>',
        subject: 'GitHub interview availability',
        body: 'Can we schedule a phone screen for your application?',
      }),
    ).toBe(false);
  });

  it('does not ignore unrelated application mail', () => {
    expect(
      shouldIgnoreInboundEmail({
        from: 'Acme <jobs@greenhouse.io>',
        subject: 'Thank you for applying to Acme',
        body: 'We received your application.',
      }),
    ).toBe(false);
  });
});
