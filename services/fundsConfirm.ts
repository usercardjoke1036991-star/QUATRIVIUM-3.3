import { isPasswordSet, isPinSet } from './appLock';
import { isAuthenticatorEnabled } from './authenticator';
import { getAuthMethods, isMethodReady, type AuthMethod } from './authPrefs';

export type FundsConfirmPurpose =
  | 'transfer'
  | 'loanRequest'
  | 'loanPay'
  | 'security'
  | 'movement'
  | 'admin';
export type LoanConfirmKind = 'loanRequest' | 'loanPay';

export async function listSecurityConfirmMethods(): Promise<AuthMethod[]> {
  const ready: AuthMethod[] = [];
  if (await isPasswordSet()) ready.push('password');
  if (await isPinSet()) ready.push('pin');
  if (await isMethodReady('biometric')) ready.push('biometric');
  if (await isAuthenticatorEnabled()) ready.push('authenticator');
  const preferred = await getAuthMethods('unlock');
  const ordered: AuthMethod[] = [];
  for (const method of preferred) {
    if (ready.includes(method) && !ordered.includes(method)) ordered.push(method);
  }
  for (const method of ready) {
    if (!ordered.includes(method)) ordered.push(method);
  }
  return ordered;
}

export async function hasSecurityConfirmMethod(): Promise<boolean> {
  return (await listSecurityConfirmMethods()).length > 0;
}
