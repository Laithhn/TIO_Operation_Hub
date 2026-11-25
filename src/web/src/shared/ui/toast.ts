import { toast } from '@vitip/web-framework/ui';

/**
 * M3: the hub's confirmations and failures as VITIP.ONE toasts (sonner, mounted by the framework's AppProviders, or by
 * ToastProvider outside the shell). Same call as before: `notify(text)` or `notify(text, true)` for a failure.
 */
export function notify(text: string, bad?: boolean) {
  if (bad) toast.error(text, { duration: 8000 });
  else toast.success(text, { duration: 4500 });
}
