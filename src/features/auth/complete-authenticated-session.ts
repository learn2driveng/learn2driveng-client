import { linkGoogleAccount } from "@/lib/api";
import { hydrateInstructorOperations } from "@/lib/instructor/hydrate-instructor-operations";
import { hydrateLearnerOperations } from "@/lib/learner/hydrate-learner-operations";
import { hydrateLearnerSessions } from "@/lib/learner/hydrate-learner-sessions";
import { hydrateSchoolOperations } from "@/lib/school/hydrate-school-operations";
import { useAuthStore } from "@/store/auth.store";
import { useGoogleAuthStore } from "@/store/google-auth.store";
import { useMfaStore } from "@/store/mfa.store";
import type { AuthSessionResponse } from "@/types";

import { destinationForRole } from "./navigation";

export async function completeAuthenticatedSession(
  session: AuthSessionResponse,
  returnTo?: string,
) {
  const pendingGoogleLink = useGoogleAuthStore.getState().pendingLink;
  const authenticatedSession = pendingGoogleLink
    ? await linkGoogleAccount(
        pendingGoogleLink.linkToken,
        session.accessToken,
      )
    : session;

  await useAuthStore.getState().authenticate(authenticatedSession);

  if (authenticatedSession.user.role === "driving_school") {
    await hydrateSchoolOperations(
      `${authenticatedSession.user.firstName} ${authenticatedSession.user.lastName}`.trim(),
    );
  } else if (authenticatedSession.user.role === "learner") {
    await Promise.all([
      hydrateLearnerOperations().catch(() => undefined),
      hydrateLearnerSessions().catch(() => undefined),
    ]);
  } else if (authenticatedSession.user.role === "instructor") {
    await hydrateInstructorOperations().catch(() => undefined);
  }

  useGoogleAuthStore.getState().clearLink();
  useMfaStore.getState().clearChallenge();

  return destinationForRole(
    authenticatedSession.user.role,
    returnTo ?? pendingGoogleLink?.returnTo,
  );
}
