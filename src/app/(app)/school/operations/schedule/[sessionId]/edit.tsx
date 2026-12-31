import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { FormField } from "@/components/common/form-field";
import { FormFieldError } from "@/components/common/form-field-error";
import { DashboardPageHeader, DashboardScreen } from "@/components/dashboard";
import { useToast } from "@/components/common/toast";
import { TimetableDateField } from "@/components/dashboard/timetable-date-field";
import { TimetableTimeField } from "@/components/dashboard/timetable-time-field";
import { fontFamily } from "@/constants/fonts";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useSubmitValidation } from "@/hooks/use-submit-validation";
import { requiredText, type FieldErrors } from "@/lib/forms/field-errors";
import {
  fetchSchoolTrainingSession,
  updateSchoolTrainingSession,
} from "@/lib/api/training-sessions";
import type { UpdateSchoolTrainingSessionInput } from "@/lib/api/training-sessions";
import { useSchoolOperationsStore } from "@/store/school-operations.store";
import type { ApiError, TrainingSession } from "@/types";

function localFields(value: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Africa/Lagos",
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(value));
  const part = (type: string) =>
    parts.find((item) => item.type === type)?.value ?? "";
  return {
    date: `${part("year")}-${part("month")}-${part("day")}`,
    time: `${part("hour")}:${part("minute")}`,
  };
}

function watDate(date: string, time: string) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)
  ) {
    return null;
  }
  const parsed = new Date(`${date}T${time}:00+01:00`);
  if (
    Number.isNaN(parsed.getTime()) ||
    localFields(parsed.toISOString()).date !== date
  )
    return null;
  return parsed;
}

export default function EditSchoolLessonScreen() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const router = useRouter();
  const { colors } = useAppTheme();
  const { showToast } = useToast();
  const instructors = useSchoolOperationsStore(
    (state) => state.instructors,
  ).filter((item) => item.status === "active");
  const vehicles = useSchoolOperationsStore((state) => state.vehicles).filter(
    (item) => item.isActive,
  );
  const [session, setSession] = useState<TrainingSession | null>(null);
  const [title, setTitle] = useState("");
  const [capacity, setCapacity] = useState("");
  const [notes, setNotes] = useState("");
  const [startDate, setStartDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endDate, setEndDate] = useState("");
  const [endTime, setEndTime] = useState("");
  const [instructorId, setInstructorId] = useState("");
  const [vehicleId, setVehicleId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { applyValidation, fieldErrors, refreshValidation } =
    useSubmitValidation(
      (values: {
        title: string;
        capacity: string;
        startDate: string;
        startTime: string;
        endDate: string;
        endTime: string;
        instructorId: string;
        vehicleId: string;
        sessionType?: string;
        participantCount: number;
        timeChanged: boolean;
      }) => {
        const errors: FieldErrors<
          | "title"
          | "capacity"
          | "startDate"
          | "startTime"
          | "endDate"
          | "endTime"
          | "instructorId"
          | "vehicleId"
        > = {};
        const titleError = requiredText(
          values.title,
          "Enter a lesson name.",
          2,
          "Enter a lesson name with at least two characters.",
        );
        if (titleError) errors.title = titleError;
        const capacityNumber = Number(values.capacity);
        const minCapacity = Math.max(1, values.participantCount);
        if (!values.capacity.trim()) {
          errors.capacity = "Enter the lesson capacity.";
        } else if (
          !Number.isInteger(capacityNumber) ||
          capacityNumber < minCapacity
        ) {
          errors.capacity = `Capacity must be at least ${minCapacity}.`;
        }
        if (!values.startDate) errors.startDate = "Select a start date.";
        if (!values.startTime) errors.startTime = "Select a start time.";
        if (!values.endDate) errors.endDate = "Select an end date.";
        if (!values.endTime) errors.endTime = "Select an end time.";
        const start = watDate(values.startDate, values.startTime);
        const end = watDate(values.endDate, values.endTime);
        if (values.startDate && values.startTime && !start) {
          errors.startTime = "Enter a valid start time in Lagos time.";
        }
        if (values.endDate && values.endTime && !end) {
          errors.endTime = "Enter a valid end time in Lagos time.";
        }
        if (start && end && end <= start) {
          errors.endTime = "End time must be later than the start time.";
        }
        if (!values.instructorId) {
          errors.instructorId = "Choose an instructor.";
        }
        if (values.sessionType !== "theory" && !values.vehicleId) {
          errors.vehicleId = "Choose a vehicle for this practical lesson.";
        }
        if (
          values.timeChanged &&
          start &&
          start <= new Date()
        ) {
          errors.startTime =
            "Choose a future start time when rescheduling a lesson.";
        }
        return errors;
      },
    );

  const load = useCallback(async () => {
    if (!sessionId) return;
    setLoading(true);
    setError(null);
    try {
      const result = await fetchSchoolTrainingSession(sessionId);
      setSession(result);
      setTitle(result.title);
      setCapacity(String(result.capacity));
      setNotes(result.notes ?? "");
      const start = localFields(result.scheduledStartTime);
      const end = localFields(result.scheduledEndTime);
      setStartDate(start.date);
      setStartTime(start.time);
      setEndDate(end.date);
      setEndTime(end.time);
      setInstructorId(result.instructorId);
      setVehicleId(result.vehicleId ?? "");
    } catch (cause) {
      setError((cause as ApiError).message || "Could not load this lesson.");
    } finally {
      setLoading(false);
    }
  }, [sessionId]);
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const currentValues = {
    title,
    capacity,
    startDate,
    startTime,
    endDate,
    endTime,
    instructorId,
    vehicleId,
    sessionType: session?.sessionType,
    participantCount: session?.participantCount ?? 0,
    timeChanged: Boolean(
      session &&
        (watDate(startDate, startTime)?.getTime() !==
          new Date(session.scheduledStartTime).getTime() ||
          watDate(endDate, endTime)?.getTime() !==
            new Date(session.scheduledEndTime).getTime()),
    ),
  };

  const save = async () => {
    if (!session || saving) return;
    if (!applyValidation(currentValues)) return;
    const start = watDate(startDate, startTime);
    const end = watDate(endDate, endTime);
    if (!start || !end) return;
    const capacityNumber = Number(capacity);
    const timeChanged =
      start.getTime() !== new Date(session.scheduledStartTime).getTime() ||
      end.getTime() !== new Date(session.scheduledEndTime).getTime();
    setSaving(true);
    setError(null);
    try {
      const changes: UpdateSchoolTrainingSessionInput = {};
      if (title.trim() !== session.title) changes.title = title.trim();
      if (timeChanged) {
        changes.scheduledStartTime = start.toISOString();
        changes.scheduledEndTime = end.toISOString();
      }
      if (instructorId !== session.instructorId)
        changes.instructorId = instructorId;
      if (vehicleId && vehicleId !== session.vehicleId)
        changes.vehicleId = vehicleId;
      if (capacityNumber !== session.capacity)
        changes.capacity = capacityNumber;
      if (notes.trim() !== (session.notes ?? "")) changes.notes = notes.trim();
      if (Object.keys(changes).length) {
        await updateSchoolTrainingSession(session.id, changes);
      }
      showToast("Lesson updated.");
      router.replace({
        pathname: "/school/operations/schedule/[sessionId]",
        params: { sessionId: session.id },
      });
    } catch (cause) {
      setError((cause as ApiError).message || "Could not update this lesson.");
    } finally {
      setSaving(false);
    }
  };

  const refresh = (patch: Partial<typeof currentValues>) => {
    refreshValidation({ ...currentValues, ...patch });
  };

  return (
    <DashboardScreen>
      <DashboardPageHeader title="Edit lesson" />
      {loading ? (
        <ActivityIndicator className="mt-8" color={colors.primary} />
      ) : !session ? (
        <Text className="mt-6" style={{ color: colors.error }}>
          {error ?? "Lesson not found."}
        </Text>
      ) : (
        <>
          <View className="mt-6">
            <FormField
              label="Lesson name"
              value={title}
              error={fieldErrors.title}
              onChangeText={(value) => {
                setTitle(value);
                refresh({ title: value });
              }}
            />
          </View>
          <Text
            className="mt-2 text-[12px]"
            style={{ color: colors.textMuted }}
          >
            Times are shown in Lagos time (WAT).
          </Text>
          <View className="mt-6 flex-row gap-3">
            <TimetableDateField
              label="Start date"
              value={startDate}
              error={fieldErrors.startDate}
              onChange={(value) => {
                setStartDate(value);
                refresh({ startDate: value });
              }}
            />
            <TimetableTimeField
              label="Start time"
              value={startTime}
              error={fieldErrors.startTime}
              onChange={(value) => {
                setStartTime(value);
                refresh({ startTime: value });
              }}
            />
          </View>
          <View className="mt-4 flex-row gap-3">
            <TimetableDateField
              label="End date"
              value={endDate}
              error={fieldErrors.endDate}
              onChange={(value) => {
                setEndDate(value);
                refresh({ endDate: value });
              }}
              minDate={startDate}
            />
            <TimetableTimeField
              label="End time"
              value={endTime}
              error={fieldErrors.endTime}
              onChange={(value) => {
                setEndTime(value);
                refresh({ endTime: value });
              }}
            />
          </View>
          <View className="mt-5">
            <FormField
              label="Capacity"
              value={capacity}
              error={fieldErrors.capacity}
              keyboardType="number-pad"
              autoCapitalize="none"
              onChangeText={(value) => {
                setCapacity(value);
                refresh({ capacity: value });
              }}
            />
          </View>
          <Text
            className="mt-7 text-[14px]"
            style={{ color: colors.text, fontFamily: fontFamily.figtreeBold }}
          >
            Instructor
          </Text>
          {instructors.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: instructorId === item.id }}
              onPress={() => {
                setInstructorId(item.id);
                refresh({ instructorId: item.id });
              }}
              className="mt-2 rounded-2xl border p-4"
              style={{
                borderColor: fieldErrors.instructorId
                  ? colors.error
                  : instructorId === item.id
                    ? colors.primary
                    : colors.border,
                backgroundColor: colors.surface,
              }}
            >
              <Text style={{ color: colors.text }}>{item.name}</Text>
            </Pressable>
          ))}
          <FormFieldError message={fieldErrors.instructorId} />
          {session.sessionType !== "theory" ? (
            <>
              <Text
                className="mt-7 text-[14px]"
                style={{
                  color: colors.text,
                  fontFamily: fontFamily.figtreeBold,
                }}
              >
                Vehicle
              </Text>
              {vehicles.map((item) => (
                <Pressable
                  key={item.id}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: vehicleId === item.id }}
                  onPress={() => {
                    setVehicleId(item.id);
                    refresh({ vehicleId: item.id });
                  }}
                  className="mt-2 rounded-2xl border p-4"
                  style={{
                    borderColor: fieldErrors.vehicleId
                      ? colors.error
                      : vehicleId === item.id
                        ? colors.primary
                        : colors.border,
                    backgroundColor: colors.surface,
                  }}
                >
                  <Text style={{ color: colors.text }}>
                    {item.make} {item.model} · {item.plateNumber}
                  </Text>
                </Pressable>
              ))}
              <FormFieldError message={fieldErrors.vehicleId} />
            </>
          ) : null}
          <View className="mt-6">
            <FormField
              label="Notes"
              value={notes}
              multiline
              onChangeText={setNotes}
            />
          </View>
          {error ? (
            <Text className="mt-4 text-[12px]" style={{ color: colors.error }}>
              {error}
            </Text>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{
              disabled: saving || session.status !== "scheduled",
            }}
            disabled={saving || session.status !== "scheduled"}
            onPress={() => void save()}
            className="mt-7 h-14 flex-row items-center justify-center gap-2 rounded-full"
            style={{ backgroundColor: colors.primary }}
          >
            {saving ? <ActivityIndicator color={colors.onPrimary} /> : null}
            <Text
              style={{
                color: colors.onPrimary,
                fontFamily: fontFamily.figtreeBold,
              }}
            >
              {saving ? "Saving…" : "Save lesson changes"}
            </Text>
          </Pressable>
        </>
      )}
    </DashboardScreen>
  );
}
