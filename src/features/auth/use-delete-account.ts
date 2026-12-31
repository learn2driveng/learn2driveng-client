import { useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";

import { unregisterCurrentPushDevice } from "@/features/notifications/push-notifications";
import { deleteMyAccount } from "@/lib/api/users";
import { useAuthStore } from "@/store/auth.store";
import type { ApiError } from "@/types";

export function useDeleteAccount() {
  const router = useRouter();
  const signOut = useAuthStore((state) => state.signOut);
  const [isDeleting, setIsDeleting] = useState(false);
  const deleteInProgress = useRef(false);

  const deleteAccount = useCallback(async () => {
    if (deleteInProgress.current) return;
    deleteInProgress.current = true;
    setIsDeleting(true);

    try {
      await unregisterCurrentPushDevice().catch(() => undefined);
      await deleteMyAccount();
      await signOut();
      router.replace("/welcome");
    } catch (caught) {
      const error = caught as ApiError;
      throw {
        message:
          error?.message ||
          "Your account could not be deleted. Check your connection and try again.",
        statusCode: error?.statusCode ?? 0,
      } satisfies ApiError;
    } finally {
      deleteInProgress.current = false;
      setIsDeleting(false);
    }
  }, [router, signOut]);

  return { deleteAccount, isDeleting };
}
