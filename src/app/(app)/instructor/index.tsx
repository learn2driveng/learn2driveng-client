import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { HeroSurface, useSurfaceStyles } from "@/components/common/surface";
import { ContentEmptyState } from "@/components/common/content-empty-state";
import {
  DashboardScreen,
  QuickAction,
  SectionHeader,
  StatCard,
} from "@/components/dashboard";
import {
  InstructorLessonCard,
  toInstructorLessonStatus,
} from "@/features/instructor";
import { useAppTheme } from "@/hooks/use-app-theme";
import { hydrateInstructorOperations } from "@/lib/instructor/hydrate-instructor-operations";
import { useInstructorOperationsStore } from "@/store/instructor-operations.store";
import { useTrainingSessionStore } from "@/store/training-session.store";
import {
  refreshNotificationUnreadCount,
  useNotificationStore,
} from "@/store/notification.store";
import type { InstructorLessonStatus } from "@/types";

export default function InstructorDashboardScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const surfaces = useSurfaceStyles();
  const profile = useInstructorOperationsStore((state) => state.profile);
  const todayLessons = useInstructorOperationsStore(
    (state) => state.todayLessons,
  );
  const scheduleDays = useInstructorOperationsStore((state) => state.scheduleDays);
  const sessions = useTrainingSessionStore((state) => state.sessions);
  const [renderedAt, setRenderedAt] = useState(() => Date.now());
  const unreadNotificationCount = useNotificationStore(
    (state) => state.unreadCount,
  );
  const refresh = useCallback(async () => {
    await Promise.all([
      hydrateInstructorOperations(),
      refreshNotificationUnreadCount(),
    ]);
    setRenderedAt(Date.now());
  }, []);
  useFocusEffect(
    useCallback(() => {
      void refresh().catch(() => undefined);
    }, [refresh]),
  );
  const getLessonStatus = (
    sessionId: string,
    fallback: InstructorLessonStatus,
  ) => toInstructorLessonStatus(sessions[sessionId]?.status, fallback);
  const activeLesson = todayLessons.find(
    (lesson) =>
      getLessonStatus(lesson.sessionId, lesson.status) === "in_progress",
  );
  const nextLesson = scheduleDays
    .flatMap((day) => day.lessons)
    .filter((lesson) =>
      getLessonStatus(lesson.sessionId, lesson.status) === "scheduled" &&
      new Date(lesson.scheduledEndTime ?? lesson.scheduledStartTime ?? lesson.scheduledAt).getTime() > renderedAt,
    )
    .sort((left, right) =>
      new Date(left.scheduledStartTime ?? left.scheduledAt).getTime() -
      new Date(right.scheduledStartTime ?? right.scheduledAt).getTime(),
    )[0];
  const featuredLesson = activeLesson ?? nextLesson;
  const featuredStatus = featuredLesson
    ? getLessonStatus(featuredLesson.sessionId, featuredLesson.status)
    : null;
  const featuredLessonDate = featuredLesson
    ? new Intl.DateTimeFormat("en-NG", {
        weekday: "short",
        day: "numeric",
        month: "short",
        timeZone: "Africa/Lagos",
      }).format(new Date(featuredLesson.scheduledStartTime ?? featuredLesson.scheduledAt))
    : null;
  const availabilityColor = profile.availableToday
    ? colors.success
    : colors.textSubtle;
  const openLesson = (lessonId: string) =>
    router.push({
      pathname: "/instructor/schedule/[lessonId]",
      params: { lessonId },
    });

  return (
    <DashboardScreen onRefresh={refresh}>
      <View className="flex-row items-start justify-between gap-4">
        <View className="flex-1">
          <Text
            className="font-figtree text-[14px]"
            style={{ color: colors.textMuted }}
          >
            Good morning
          </Text>
          <Text
            accessibilityRole="header"
            className="mt-1 font-figtree-bold text-[28px]"
            style={{ color: colors.text }}
          >
            {profile.name}
          </Text>
          <View className="mt-2 flex-row items-center gap-2">
            {profile.verified ? (
              <MaterialCommunityIcons
                name="check-decagram"
                size={16}
                color={colors.verified}
              />
            ) : null}
            <Text
              className="font-figtree-medium text-[12px]"
              style={{ color: colors.textMuted }}
            >
              {profile.schoolName}
            </Text>
          </View>
        </View>
        <View className="flex-row items-center gap-3">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              unreadNotificationCount > 0
                ? `Notifications, ${unreadNotificationCount} unread`
                : "Notifications"
            }
            onPress={() => router.navigate("/instructor/profile/inbox")}
            className="h-11 w-11 items-center justify-center rounded-full border active:opacity-70"
            style={{
              borderColor: colors.border,
              backgroundColor: colors.surface,
            }}
          >
            <MaterialCommunityIcons
              name="bell-outline"
              size={22}
              color={colors.text}
            />
            {unreadNotificationCount > 0 ? (
              <View
                className="absolute -right-1 -top-1 min-w-5 items-center justify-center rounded-full border-2 px-1"
                style={{
                  height: 20,
                  borderColor: colors.background,
                  backgroundColor: colors.primary,
                }}
              >
                <Text
                  className="font-figtree-bold text-[10px] leading-[16px]"
                  style={{ color: colors.onPrimary }}
                >
                  {unreadNotificationCount > 99
                    ? "99+"
                    : unreadNotificationCount}
                </Text>
              </View>
            ) : null}
          </Pressable>
          <View
            className="h-12 w-12 items-center justify-center rounded-full"
            style={{ backgroundColor: colors.contrastSurface }}
          >
            <Text
              className="font-figtree-bold text-[14px]"
              style={{ color: colors.primary }}
            >
              {profile.initials}
            </Text>
          </View>
        </View>
      </View>

      <View
        className="mt-7 flex-row items-center justify-between rounded-2xl border px-4 py-3"
        style={surfaces.card}
      >
        <View className="flex-row items-center gap-3">
          <View
            className="h-9 w-9 items-center justify-center rounded-xl"
            style={{
              backgroundColor: profile.availableToday
                ? colors.successSoft
                : colors.surfaceStrong,
            }}
          >
            <MaterialCommunityIcons
              name={
                profile.availableToday
                  ? "calendar-check-outline"
                  : "calendar-remove-outline"
              }
              size={20}
              color={availabilityColor}
            />
          </View>
          <View>
            <Text
              className="font-figtree-bold text-[13px]"
              style={{ color: colors.text }}
            >
              {profile.availableToday
                ? "Accepting assignments"
                : "Assignments paused"}
            </Text>
            <Text
              className="mt-0.5 font-figtree text-[11px]"
              style={{ color: colors.textMuted }}
            >
              {profile.availableToday
                ? "Open to new lessons"
                : "New lessons are paused"}
            </Text>
          </View>
        </View>
        <View
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: availabilityColor }}
        />
      </View>

      {featuredLesson ? (
        <HeroSurface className="mt-8 overflow-hidden rounded-[28px] p-6">
          <View className="flex-row items-center justify-between">
            <Text
              className="font-figtree-bold text-[10px] uppercase tracking-[1.4px]"
              style={{ color: colors.primary }}
            >
              {featuredStatus === "in_progress"
                ? "Lesson in progress"
                : "Next lesson"}
            </Text>
            <View
              className="rounded-full border px-3 py-1.5"
              style={{ borderColor: colors.contrastBorder }}
            >
              <Text
                className="font-figtree-bold text-[11px]"
                style={{ color: colors.contrastText }}
              >
                {featuredLesson.duration}
              </Text>
            </View>
          </View>
          <Text
            className="mt-4 font-figtree-medium text-[12px]"
            style={{ color: colors.contrastMuted }}
          >
            {featuredLessonDate}
          </Text>
          <Text
            className="mt-1 font-figtree-bold text-[38px] tracking-[-1px]"
            style={{ color: colors.contrastText }}
          >
            {featuredLesson.time}
          </Text>
          <Text
            className="mt-2 font-figtree-bold text-[19px]"
            style={{ color: colors.contrastText }}
          >
            {featuredLesson.learnerName}
          </Text>
          <Text
            className="mt-1 font-figtree text-[13px]"
            style={{ color: colors.contrastMuted }}
          >
            {featuredLesson.packageName}
          </Text>
          <View className="mt-5 flex-row items-center gap-2">
            <MaterialCommunityIcons
              name="map-marker-outline"
              size={18}
              color={colors.primary}
            />
            <Text
              className="flex-1 font-figtree text-[12px]"
              style={{ color: colors.contrastMuted }}
            >
              {featuredLesson.location} · {featuredLesson.transmission}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${featuredStatus === "in_progress" ? "Continue" : "View"} lesson with ${featuredLesson.learnerName}`}
            onPress={() => openLesson(featuredLesson.id)}
            className="mt-6 h-12 flex-row items-center justify-center gap-2 rounded-full active:opacity-80"
            style={{ backgroundColor: colors.primary }}
          >
            <Text
              className="font-figtree-bold text-[14px]"
              style={{ color: colors.onPrimary }}
            >
              {featuredStatus === "in_progress"
                ? "Continue lesson"
                : "View lesson"}
            </Text>
            <MaterialCommunityIcons
              name="arrow-right"
              size={19}
              color={colors.onPrimary}
            />
          </Pressable>
        </HeroSurface>
      ) : (
        <View className="mt-8">
          <ContentEmptyState
            icon="calendar-check-outline"
            title="No upcoming lessons"
            description="Your next assigned lesson will appear here when one is scheduled."
            actionLabel="View schedule"
            onActionPress={() => router.push("/instructor/schedule")}
          />
        </View>
      )}

      <View className="mt-8 flex-row gap-4">
        <StatCard
          icon="calendar-check"
          value={`${todayLessons.length}`}
          label="Lessons today"
          accessibilityHint="Opens today’s schedule"
          onPress={() => router.push("/instructor/schedule")}
        />
        <StatCard
          icon="clipboard-alert-outline"
          value={`${profile.outstandingReports ?? 0}`}
          label="Report due"
          accent={colors.error}
          accessibilityHint="Opens attendance reports"
          onPress={() => router.push("/instructor/attendance")}
        />
      </View>

      <View className="mt-9">
        <SectionHeader
          title="Today’s schedule"
          actionLabel="View all"
          onActionPress={() => router.push("/instructor/schedule")}
        />
        <View className="mt-4 gap-3">
          {todayLessons.length > 0 ? (
            todayLessons
              .slice(0, 2)
              .map((lesson) => (
                <InstructorLessonCard
                  key={lesson.id}
                  lesson={lesson}
                  status={getLessonStatus(lesson.sessionId, lesson.status)}
                  onPress={() => openLesson(lesson.id)}
                />
              ))
          ) : (
            <ContentEmptyState
              icon="calendar-blank-outline"
              title="Your day is clear"
              description="There are no lessons assigned to you today."
              actionLabel="Manage assignments"
              onActionPress={() => router.push("/instructor/availability")}
            />
          )}
        </View>
      </View>

      <View className="mt-9">
        <SectionHeader title="Quick actions" />
        <View className="mt-4 flex-row gap-3">
          <QuickAction
            icon="calendar-clock"
            label="Schedule"
            onPress={() => router.push("/instructor/schedule")}
          />
          <QuickAction
            icon="calendar-account"
            label="Assignments"
            onPress={() => router.push("/instructor/availability")}
          />
          <QuickAction
            icon="account-outline"
            label="Profile"
            onPress={() => router.push("/instructor/profile")}
          />
        </View>
      </View>
    </DashboardScreen>
  );
}
