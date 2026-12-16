// Fixed, one-based answer codes are independent of the visitor's language.
export const optionCounts = [4, 6, 5];

const mailboxPart = /^[\p{L}\p{M}\p{N}!#$%&'*+/=?^_`{|}~-]+$/u;
const domainLabel = /^[\p{L}\p{N}](?:[\p{L}\p{M}\p{N}-]{0,61}[\p{L}\p{M}\p{N}])?$/u;

export function validEmail(value) {
  if (typeof value !== 'string' || value.length > 254) return false;
  const [mailbox, domain, extra] = value.split('@');
  if (!domain || extra !== undefined || mailbox.length > 64) return false;
  const labels = domain.split('.');
  return labels.length >= 2 && labels.every(label => domainLabel.test(label)) &&
    mailbox.split('.').every(part => mailboxPart.test(part));
}
