import { normalizeLabel } from './normalize';

export type InboundEmailIgnoreInput = {
  from?: string | null;
  subject?: string | null;
  snippet?: string | null;
  body?: string | null;
};

/**
 * GitHub account notices and GitHub careers job alerts are not applications.
 * Real GitHub application mail still returns false so it can reach Review.
 */
export function shouldIgnoreInboundEmail(input: InboundEmailIgnoreInput): boolean {
  const from = (input.from ?? '').toLowerCase();
  const subject = normalizeLabel(input.subject ?? '');
  const text = normalizeLabel(
    [input.subject, input.snippet, input.body].filter((part) => Boolean(part)).join('\n'),
  );

  if (looksLikeApplicationProcess(subject, text)) return false;
  if (isGitHubAccountAppNotice(from, subject, text)) return true;
  if (isGitHubJobAlert(from, subject, text)) return true;
  return false;
}

function looksLikeApplicationProcess(subject: string, text: string): boolean {
  const haystack = `${subject} ${text}`;
  return APPLICATION_PROCESS_PHRASES.some((phrase) => haystack.includes(phrase));
}

const APPLICATION_PROCESS_PHRASES = [
  'thank you for applying',
  'thanks for applying',
  'thank you for your application',
  'thanks for your application',
  'received your application',
  'application received',
  'your application to',
  'your application for',
  'your application was',
  'your application has',
  'interview',
  'phone screen',
  'unfortunately',
  'not moving forward',
  'offer letter',
  'pleased to offer',
].map((phrase) => normalizeLabel(phrase));

function isGitHubAccountAppNotice(from: string, subject: string, text: string): boolean {
  if (!isGitHubAccountMail(from, subject, text)) return false;
  return (
    subject.includes('third party oauth application') ||
    subject.includes('third party github application') ||
    (subject.includes('oauth application') && subject.includes('added to your account')) ||
    (subject.includes('github application') && subject.includes('added to your account')) ||
    text.includes('third party oauth application') ||
    text.includes('third party github application')
  );
}

function isGitHubAccountMail(from: string, subject: string, text: string): boolean {
  return (
    from.includes('github.com') ||
    subject.startsWith('github ') ||
    subject.includes(' github ') ||
    text.includes('the github team')
  );
}

function isGitHubJobAlert(from: string, subject: string, text: string): boolean {
  if (!isGitHubCareersMail(from, subject, text)) return false;
  return (
    subject.includes('new job opportunit') ||
    subject.includes('job opportunities at github') ||
    subject.includes('based on your search') ||
    subject.includes('job alert') ||
    text.includes('match your saved search') ||
    text.includes('job alerts from github') ||
    text.includes('signed up for job alerts')
  );
}

function isGitHubCareersMail(from: string, subject: string, text: string): boolean {
  if (from.includes('githubinc') || from.includes('github.careers')) return true;
  if (from.includes('nurture.icims.com') && mentionsGitHub(from, subject, text)) return true;
  if (from.includes('icims.com') && mentionsGitHub(from, subject, text)) return true;
  return subject.includes('github') && (subject.includes('job') || subject.includes('opportunit'));
}

function mentionsGitHub(from: string, subject: string, text: string): boolean {
  return from.includes('github') || subject.includes('github') || text.includes('github');
}
