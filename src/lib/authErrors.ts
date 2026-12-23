import {
  MAX_LIST_NAME_LENGTH,
  MAX_TASK_DESCRIPTION_LENGTH,
} from '../types/todo';

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) {
    return 'Email address is required.';
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmed)) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export function validatePassword(password: string, isRegistration: boolean): string | null {
  if (!password) {
    return 'Password is required.';
  }
  if (isRegistration && password.length < 6) {
    return 'Password must be at least 6 characters long.';
  }
  return null;
}

export function validateListName(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) {
    return 'List name cannot be empty.';
  }
  if (trimmed.length > MAX_LIST_NAME_LENGTH) {
    return `List name must be ${MAX_LIST_NAME_LENGTH} characters or fewer.`;
  }
  return null;
}

export function validateTaskDescription(description: string): string | null {
  const trimmed = description.trim();
  if (!trimmed) {
    return 'Task description cannot be empty.';
  }
  if (trimmed.length > MAX_TASK_DESCRIPTION_LENGTH) {
    return `Task description must be ${MAX_TASK_DESCRIPTION_LENGTH} characters or fewer.`;
  }
  return null;
}

export function getFriendlyAuthError(
  error: unknown,
  context: 'login' | 'register' | 'reset' = 'login',
): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-email':
    case 'auth/missing-email':
      return 'The email address format is invalid.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact support.';
    case 'auth/user-not-found':
      if (context === 'reset') {
        return 'No account was found with that email address.';
      }
      return 'Incorrect email or password. Please check your credentials and try again.';
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email address already exists. Please sign in instead.';
    case 'auth/weak-password':
      return 'Password is too weak. Please use at least 6 characters.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment before trying again.';
    case 'auth/network-request-failed':
      return 'Network error while contacting authentication servers. Check your connection and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in the Firebase Console for this project. Enable it under Authentication → Sign-in method.';
    case 'auth/internal-error':
      return 'Authentication service encountered a temporary error. Please try again.';
    default:
      return context === 'reset'
        ? 'Unable to send password reset email. Please check your connection and try again.'
        : 'Unable to complete authentication. Please try again.';
  }
}

export function getFriendlyFirestoreError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  try {
    const parsed = JSON.parse(raw) as { error?: string; operationType?: string };
    if (parsed.error?.includes('Missing or insufficient permissions')) {
      return 'Permission denied by Firestore Security Rules. Verify you are signed in and own this resource.';
    }
    if (parsed.error?.includes('Quota exceeded')) {
      return 'Firestore free-tier daily quota exceeded. Quota resets at midnight Pacific time.';
    }
    if (
      parsed.error?.includes('offline') ||
      parsed.error?.includes('unavailable') ||
      parsed.error?.includes('network')
    ) {
      return 'You appear to be offline. Changes will sync once your connection is restored.';
    }
    if (parsed.error?.includes('not-found')) {
      return 'This item no longer exists. It may have been deleted from another device.';
    }
    return 'A database error occurred while syncing your data. Please try again.';
  } catch {
    if (
      raw.includes('cannot be empty') ||
      raw.includes('characters or fewer') ||
      raw.includes('Invalid ') ||
      raw.includes('You must be signed in')
    ) {
      return raw;
    }
    if (raw.toLowerCase().includes('network') || raw.toLowerCase().includes('offline')) {
      return 'Network connection error. Please check your internet connection and try again.';
    }
    return 'An unexpected error occurred while saving your changes. Please try again.';
  }
}
