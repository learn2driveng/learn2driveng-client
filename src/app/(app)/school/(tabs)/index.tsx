import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { HeroSurface, useSurfaceStyles } from "@/components/common/surface";
import { SchoolAvatar } from "@/components/school/school-avatar";
import {
  DashboardScreen,
  QuickAction,
  SectionHeader,
  StatCard,
} from "@/components/dashboard";
import { fontFamily } from "@/constants/fonts";
import { useAppTheme } from "@/hooks/use-app-theme";
import { fetchSchoolTrainingSessions } from "@/lib/api/training-sessions";
import { refreshApprovedSchoolOperations } from "@/lib/school/hydrate-school-operations";
import { useSchoolOperationsStore } from "@/store/school-operations.store";
import type { TrainingSession } from "@/types";

function formatPolicy(policy: string) {
  if (policy === "learner_preference") return "Learner preference";
  if (policy === "school_assigned") return "School assigned";
  return "Learner selected";
}

function formatSchedule(value: string) {
  return new Intl.DateTimeFormat("en-NG", {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export default function SchoolDashboardScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const surfaces = useSurfaceStyles();
  const instructors = useSchoolOperationsStore((state) => state.instructors);
  const profile = useSchoolOperationsStore((state) => state.profile);
  const [sessions, setSessions] = useState<TrainingSession[]>([]);
  const [renderedAt, setRenderedAt] = useState(() => Date.now());
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [sessionsError, setSessionsError] = useState(false);
  const loadSessions = useCallback(async () => {
    setSessionsLoading(true);
    setSessionsError(false);
    try {
      setSessions(await fetchSchoolTrainingSessions());
      setRenderedAt(Date.now());
    } catch {
      setSessionsError(true);
    } finally {
      setSessionsLoading(false);
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      void loadSessions();
    }, [loadSessions]),
  );
  const refresh = useCallback(async () => {
    await Promise.all([
      refreshApprovedSchoolOperations(profile.adminName),
      loadSessions(),
    ]);
  }, [loadSessions, profile.adminName]);
  const activeInstructors = instructors.filter(
    (item) => item.status === "active",
  );
  const pendingInstructors = instructors.filter(
    (item) => item.status !== "active",
  );
  const vehicles = useSchoolOperationsStore((state) => state.vehicles);
  const packages = useSchoolOperationsStore((state) => state.packages);
  const activeVehicles = vehicles.filter((vehicle) => vehicle.isActive);
  const maintenanceVehicles = vehicles.filter((vehicle) => !vehicle.isActive);
  const activePackages = packages.filter((item) => item.isActive);
  const upcomingSessions = sessions
    .filter(
      (session) =>
        session.status === "scheduled" &&
        new Date(session.scheduledEndTime).getTime() > renderedAt,
    )
    .sort(
      (left, right) =>
        new Date(left.scheduledStartTime).getTime() -
        new Date(right.scheduledStartTime).getTime(),
    )
    .slice(0, 2);
  const upcomingCount = sessions.filter(
    (session) =>
      session.status === "scheduled" &&
      new Date(session.scheduledEndTime).getTime() > renderedAt,
  ).length;

  return (
    <DashboardScreen onRefresh={refresh}>
      <View className="flex-row items-center gap-3">
        <SchoolAvatar name={profile.name} logoUrl={profile.logoUrl} size={52} />
        <View className="flex-1">
          <Text
            className="text-[13px]"
            style={{ color: colors.textMuted, fontFamily: fontFamily.figtree }}
          >
            Welcome back, {profile.adminName}
          </Text>
          <Text
            accessibilityRole="header"
            className="mt-1 text-[25px] leading-7 tracking-[-0.7px]"
            style={{ color: colors.text, fontFamily: fontFamily.figtreeBold }}
          >
            {profile.name}
          </Text>
        </View>
      </View>
      <Text
        className="mt-4 text-[13px] leading-5"
        style={{
          color: colors.textMuted,
          fontFamily: fontFamily.figtreeMedium,
        }}
      >
        Manage school-owned instructors, fleet, packages, and lesson operations
        from one place.
      </Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${pendingInstructors.length} instructors need attention`}
        accessibilityHint="Opens the instructor roster"
        onPress={() => router.push("/school/instructors")}
        className="active:opacity-90"
      >
      <HeroSurface className="mt-7 overflow-hidden rounded-[28px] p-5">
        <View className="flex-row items-center justify-between gap-4">
          <View>
            <Text
              className="text-[12px]"
              style={{
                color: colors.contrastMuted,
                fontFamily: fontFamily.figtreeMedium,
              }}
            >
              Needs attention
            </Text>
            <Text
              className="mt-1 text-[30px] leading-9"
              style={{
                color: colors.contrastText,
                fontFamily: fontFamily.figtreeBold,
              }}
            >
              {pendingInstructors.length}
            </Text>
          </View>
          <View
            className="flex-row items-center gap-2 rounded-full px-3 py-2"
            style={{ backgroundColor: colors.contrastBorder }}
          >
            <MaterialCommunityIcons
              name="check-decagram"
              size={16}
              color={colors.primary}
            />
            <Text
              className="text-[11px]"
              style={{
                color: colors.contrastText,
                fontFamily: fontFamily.figtreeBold,
              }}
            >
              FRSC verified
            </Text>
          </View>
        </View>
        <Text
          className="mt-3 text-[12px] leading-5"
          style={{
            color: colors.contrastMuted,
            fontFamily: fontFamily.figtreeMedium,
          }}
        >
          {pendingInstructors.length} instructors need review
        </Text>
      </HeroSurface>
      </Pressable>

      <View className="mt-7 flex-row gap-3">
        <StatCard
          icon="account-tie"
          label="Active instructors"
          value={String(activeInstructors.length)}
          style={surfaces.card}
          accessibilityHint="Opens the instructor roster"
          onPress={() => router.push("/school/instructors")}
        />
        <StatCard
          icon="calendar-check"
          label="Upcoming lessons"
          value={sessionsLoading || sessionsError ? "—" : String(upcomingCount)}
          style={surfaces.card}
          accessibilityHint="Opens the lesson schedule"
          onPress={() => router.push("/school/bookings")}
        />
      </View>

      <View className="mt-3 flex-row gap-3">
        <StatCard
          icon="car-hatchback"
          label="Active vehicles"
          value={String(activeVehicles.length)}
          style={surfaces.card}
          accessibilityHint="Opens the vehicle fleet"
          onPress={() => router.push("/school/operations/vehicles")}
        />
        <StatCard
          icon="package-variant"
          label="Live packages"
          value={String(activePackages.length)}
          style={surfaces.card}
          accessibilityHint="Opens training packages"
          onPress={() => router.push("/school/operations/packages")}
        />
      </View>

      <View className="mt-8">
        <SectionHeader title="Needs attention" />
        <View className="mt-4 gap-3">
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/school/bookings")}
            className="flex-row items-center gap-4 rounded-3xl border p-4 active:opacity-80"
            style={{
              backgroundColor: colors.verifiedSoft,
              borderColor: colors.verified,
              ...surfaces.floating,
            }}
          >
            <View
              className="h-11 w-11 items-center justify-center rounded-2xl"
              style={{ backgroundColor: colors.surface }}
            >
              <MaterialCommunityIcons
                name="calendar-alert"
                size={22}
                color={colors.verified}
              />
            </View>
            <View className="flex-1">
              <Text
                className="text-[14px]"
                style={{
                  color: colors.text,
                  fontFamily: fontFamily.figtreeBold,
                }}
              >
                Manage lesson schedule
              </Text>
              <Text
                className="mt-1 text-[11px]"
                style={{
                  color: colors.textMuted,
                  fontFamily: fontFamily.figtreeMedium,
                }}
              >
                Create and review real training sessions
              </Text>
            </View>
            <MaterialCommunityIcons
              name="chevron-right"
              size={22}
              color={colors.verified}
            />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/school/instructors")}
            className="flex-row items-center gap-4 rounded-3xl border p-4 active:opacity-80"
            style={surfaces.card}
          >
            <View
              className="h-11 w-11 items-center justify-center rounded-2xl"
              style={{ backgroundColor: colors.surfaceStrong }}
            >
              <MaterialCommunityIcons
                name="account-clock-outline"
                size={22}
                color={colors.primary}
              />
            </View>
            <View className="flex-1">
              <Text
                className="text-[14px]"
                style={{
                  color: colors.text,
                  fontFamily: fontFamily.figtreeBold,
                }}
              >
                {pendingInstructors.length} instructors need review
              </Text>
              <Text
                className="mt-1 text-[11px]"
                style={{
                  color: colors.textMuted,
                  fontFamily: fontFamily.figtreeMedium,
                }}
              >
                {maintenanceVehicles.length} vehicle
                {maintenanceVehicles.length === 1 ? "" : "s"} in maintenance
              </Text>
            </View>
            <MaterialCommunityIcons
              name="chevron-right"
              size={22}
              color={colors.textSubtle}
            />
          </Pressable>
        </View>
      </View>

      <View className="mt-8">
        <SectionHeader
          title="Upcoming lessons"
          actionLabel="View all"
          onActionPress={() => router.push("/school/bookings")}
        />
        <View className="mt-4 gap-3">
          {sessionsLoading ? (
            <ActivityIndicator color={colors.primary} />
          ) : null}
          {sessionsError ? (
            <Text style={{ color: colors.error }}>
              Could not load lessons. Open the schedule to retry.
            </Text>
          ) : null}
          {upcomingSessions.map((session) => (
            <Pressable
              key={session.id}
              accessibilityRole="button"
              onPress={() =>
                router.push({
                  pathname: "/school/operations/schedule/[sessionId]",
                  params: { sessionId: session.id },
                })
              }
              className="flex-row items-center gap-3 rounded-3xl border p-4 active:opacity-80"
              style={surfaces.card}
            >
              <View
                className="h-12 w-12 items-center justify-center rounded-2xl"
                style={{ backgroundColor: colors.surfaceStrong }}
              >
                <Text
                  className="text-[12px]"
                  style={{
                    color: colors.text,
                    fontFamily: fontFamily.figtreeBold,
                  }}
                >
                  <MaterialCommunityIcons
                    name="calendar"
                    size={22}
                    color={colors.primary}
                  />
                </Text>
              </View>
              <View className="flex-1">
                <Text
                  className="text-[14px]"
                  style={{
                    color: colors.text,
                    fontFamily: fontFamily.figtreeBold,
                  }}
                >
                  {session.title}
                </Text>
                <Text
                  className="mt-1 text-[11px]"
                  style={{
                    color: colors.textMuted,
                    fontFamily: fontFamily.figtreeMedium,
                  }}
                >
                  {formatSchedule(session.scheduledStartTime)} ·{" "}
                  {session.participantCount}/{session.capacity} booked
                </Text>
              </View>
              <Text
                className="text-[10px] capitalize"
                style={{
                  color: colors.success,
                  fontFamily: fontFamily.figtreeBold,
                }}
              >
                {session.status}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View className="mt-8">
        <SectionHeader title="Quick actions" />
        <View className="mt-4 flex-row gap-3">
          <QuickAction
            icon="account-plus"
            label="Invite instructor"
            onPress={() => router.push("/school/instructors/invite")}
            style={surfaces.card}
          />
          <QuickAction
            icon="car-hatchback"
            label="Fleet"
            onPress={() => router.push("/school/operations/vehicles")}
            style={surfaces.card}
          />
        </View>
        <View className="mt-3 flex-row gap-3">
          <QuickAction
            icon="package-variant"
            label="Packages"
            onPress={() => router.push("/school/operations/packages")}
            style={surfaces.card}
          />
          <QuickAction
            icon="account-school-outline"
            label="Learners"
            onPress={() => router.push("/school/learners")}
            style={surfaces.card}
          />
        </View>
      </View>

      <Text
        className="mt-8 text-center text-[11px]"
        style={{
          color: colors.textSubtle,
          fontFamily: fontFamily.figtreeMedium,
        }}
      >
        Assignment policy · {formatPolicy(profile.assignmentPolicy)}
      </Text>
    </DashboardScreen>
  );
}
