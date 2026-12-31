import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, Share, Text, View } from "react-native";

import { ContentEmptyState } from "@/components/common/content-empty-state";
import { DashboardPageHeader, DashboardScreen } from "@/components/dashboard";
import { formatTrackedVehicle } from "@/features/live-location/tracked-vehicle";
import { useAppTheme } from "@/hooks/use-app-theme";
import {
  createLearnerLocationShare,
  revokeLearnerLocationShare,
} from "@/lib/api/training-sessions";
import { participantToLessonCard } from "@/lib/learner/map-sessions";
import { useLearnerSessionsStore } from "@/store/learner-sessions.store";

export default function LearnerLiveLocationScreen() {
  const { colors } = useAppTheme();
  const { bookingId } = useLocalSearchParams<{ bookingId?: string }>();
  const joinedSession = useLearnerSessionsStore((state) =>
    state.joinedSessions.find((item) => item.id === bookingId),
  );
  const lesson = useMemo(
    () => (joinedSession ? participantToLessonCard(joinedSession) : null),
    [joinedSession],
  );
  const session =
    joinedSession && typeof joinedSession.sessionId === "object"
      ? joinedSession.sessionId
      : null;
  const vehicle =
    session?.vehicleId && typeof session.vehicleId === "object"
      ? session.vehicleId
      : null;
  const vehicleLabel = formatTrackedVehicle(vehicle);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const publicAppUrl = (
    process.env.EXPO_PUBLIC_WEB_APP_URL ?? "https://learn2drive.ng"
  ).replace(/\/+$/, "");

  const shareWithFamily = async () => {
    if (!joinedSession) return;
    setIsSharing(true);
    setShareError(null);
    try {
      const share = await createLearnerLocationShare(joinedSession.id);
      const url = `${publicAppUrl}/track/${encodeURIComponent(share.token)}`;
      setShareUrl(url);
      await Share.share({
        title: "My live driving lesson",
        message: `Follow my live driving lesson on Learn2Drive. This private link stops working when the lesson ends:\n${url}`,
        url,
      });
    } catch {
      setShareError(
        "The private tracking link could not be shared. Try again.",
      );
    } finally {
      setIsSharing(false);
    }
  };

  const stopFamilySharing = async () => {
    if (!joinedSession) return;
    setShareError(null);
    try {
      await revokeLearnerLocationShare(joinedSession.id);
      setShareUrl(null);
    } catch {
      setShareError("The tracking link could not be stopped. Try again.");
    }
  };

  if (!lesson || !session) {
    return (
      <DashboardScreen>
        <DashboardPageHeader title="Share tracking" />
        <View className="mt-8">
          <ContentEmptyState
            icon="map-marker-question-outline"
            title="Lesson not found"
            description="This training lesson is unavailable."
          />
        </View>
      </DashboardScreen>
    );
  }

  if (session.status !== "in_progress") {
    return (
      <DashboardScreen>
        <DashboardPageHeader title="Share tracking" />
        <View className="mt-8">
          <ContentEmptyState
            icon="calendar-clock-outline"
            title="Lesson is not active"
            description="You can share a tracking link only while your instructor is conducting this lesson."
          />
        </View>
      </DashboardScreen>
    );
  }

  return (
    <DashboardScreen>
      <DashboardPageHeader title="Share tracking" />

      <View
        className="mt-6 rounded-3xl border p-5"
        style={{ backgroundColor: colors.surface, borderColor: colors.border }}
      >
        <Text
          className="font-figtree-bold text-[16px]"
          style={{ color: colors.text }}
        >
          {lesson.packageName}
        </Text>
        <Text
          className="mt-2 font-figtree text-[12px]"
          style={{ color: colors.textMuted }}
        >
          {lesson.instructor} · {lesson.school}
        </Text>
        <Text
          className="mt-2 font-figtree-medium text-[11px]"
          style={{ color: colors.textMuted }}
        >
          Vehicle: {vehicleLabel}
        </Text>
        <Text
          className="mt-4 font-figtree text-[13px] leading-5"
          style={{ color: colors.textMuted }}
        >
          Share a private link so family can follow this lesson. The link stops
          working when the lesson ends or you stop sharing.
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => void shareWithFamily()}
        disabled={isSharing}
        className="mt-6 h-14 flex-row items-center justify-center gap-2 rounded-full active:opacity-80"
        style={{ backgroundColor: colors.primary }}
      >
        <MaterialCommunityIcons
          name="share-variant"
          size={20}
          color={colors.onPrimary}
        />
        <Text
          className="font-figtree-bold text-[15px]"
          style={{ color: colors.onPrimary }}
        >
          {isSharing
            ? "Creating private link…"
            : shareUrl
              ? "Share link again"
              : "Share with family"}
        </Text>
      </Pressable>
      {shareUrl ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => void stopFamilySharing()}
          className="mt-3 h-12 items-center justify-center rounded-full border active:opacity-75"
          style={{ backgroundColor: colors.surface, borderColor: colors.error }}
        >
          <Text
            className="font-figtree-bold text-[13px]"
            style={{ color: colors.error }}
          >
            Stop family sharing
          </Text>
        </Pressable>
      ) : null}
      {shareError ? (
        <Text
          accessibilityLiveRegion="polite"
          className="mt-3 text-center font-figtree-medium text-[12px]"
          style={{ color: colors.error }}
        >
          {shareError}
        </Text>
      ) : null}
    </DashboardScreen>
  );
}
