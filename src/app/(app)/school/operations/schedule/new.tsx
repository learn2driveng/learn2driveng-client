import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";

import { FormFieldError } from "@/components/common/form-field-error";
import { useToast } from "@/components/common/toast";
import {
  DashboardPageHeader,
  DashboardScreen,
  SectionHeader,
} from "@/components/dashboard";
import {
  isTimetableDateKey,
  schoolTodayDateKey,
  TimetableDateField,
} from "@/components/dashboard/timetable-date-field";
import { TimetableTimeField } from "@/components/dashboard/timetable-time-field";
import { fontFamily } from "@/constants/fonts";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useSubmitValidation } from "@/hooks/use-submit-validation";
import { createRecurringTrainingSchedule } from "@/lib/api/training-sessions";
import { requiredText, type FieldErrors } from "@/lib/forms/field-errors";
import {
  durationBetweenTimes,
  endsNextDay,
  formatTimetableDuration,
  formatTimetableTimeRange,
} from "@/lib/school/timetable-time";
import { useSchoolOperationsStore } from "@/store/school-operations.store";
import type { ApiError, TrainingSessionType } from "@/types";

const types: {
  value: TrainingSessionType;
  label: string;
  icon: "car" | "book-open-variant" | "clipboard-check-outline";
}[] = [
  { value: "practical", label: "Practical", icon: "car" },
  { value: "theory", label: "Theory", icon: "book-open-variant" },
  { value: "mock_test", label: "Mock test", icon: "clipboard-check-outline" },
  { value: "assessment", label: "Assessment", icon: "clipboard-check-outline" },
];
const weekdayOptions = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
  { value: 7, label: "Sun" },
];

type ScheduleField =
  | "title"
  | "weekdays"
  | "startTime"
  | "endTime"
  | "startsOn"
  | "endsOn"
  | "capacity"
  | "instructorId"
  | "vehicleId"
  | "packageIds";

function validateSchedule(values: {
  title: string;
  weekdays: number[];
  startTime: string;
  endTime: string;
  startsOn: string;
  endsOn: string;
  capacity: string;
  instructorId: string | null;
  vehicleId: string | null;
  packageIds: string[];
  needsVehicle: boolean;
}): FieldErrors<ScheduleField> {
  const errors: FieldErrors<ScheduleField> = {};
  const titleError = requiredText(
    values.title,
    "Enter the timetable name.",
    2,
    "Enter a timetable name with at least 2 characters.",
  );
  if (titleError) errors.title = titleError;
  if (values.weekdays.length === 0) {
    errors.weekdays = "Select at least one weekday.";
  }
  const durationMinutes = durationBetweenTimes(values.startTime, values.endTime);
  if (
    durationMinutes === null ||
    durationMinutes < 15 ||
    durationMinutes > 480
  ) {
    errors.endTime = "End time must be 15 minutes to 8 hours after start time.";
  }
  if (!isTimetableDateKey(values.startsOn)) {
    errors.startsOn = "Select a valid start date.";
  }
  if (values.endsOn) {
    if (!isTimetableDateKey(values.endsOn)) {
      errors.endsOn = "Select a valid end date.";
    } else if (values.endsOn < values.startsOn) {
      errors.endsOn = "End date must be on or after the start date.";
    }
  }
  if (!values.capacity.trim()) {
    errors.capacity = "Enter the capacity needed.";
  } else if (!(Number(values.capacity) > 0)) {
    errors.capacity = "Enter a capacity greater than 0.";
  }
  if (!values.instructorId) {
    errors.instructorId = "Choose an instructor.";
  }
  if (values.needsVehicle && !values.vehicleId) {
    errors.vehicleId = "Choose a training car.";
  }
  if (values.packageIds.length === 0) {
    errors.packageIds = "Choose at least one package.";
  }
  return errors;
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = "default",
  icon,
  error,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  keyboardType?: "default" | "number-pad";
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  error?: string | null;
}) {
  const { colors } = useAppTheme();
  return (
    <View className="gap-2">
      <Text
        className="text-[11px] uppercase tracking-[1px]"
        style={{ color: colors.textSubtle, fontFamily: fontFamily.figtreeBold }}
      >
        {label}
      </Text>
      <View
        className="h-14 flex-row items-center rounded-2xl border"
        style={{
          paddingHorizontal: 16,
          backgroundColor: colors.surface,
          borderColor: error ? colors.error : colors.border,
        }}
      >
        <MaterialCommunityIcons
          name={icon}
          size={19}
          color={colors.textSubtle}
        />
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textSubtle}
          keyboardType={keyboardType}
          className="ml-3 flex-1 text-[14px]"
          style={{ color: colors.text, fontFamily: fontFamily.figtreeMedium }}
        />
      </View>
      <FormFieldError message={error} />
    </View>
  );
}

function SelectionRow({
  icon,
  label,
  detail,
  onPress,
  error,
}: {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  label: string;
  detail: string;
  onPress: () => void;
  error?: string | null;
}) {
  const { colors } = useAppTheme();
  return (
    <View>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${detail}`}
      onPress={onPress}
      className="mt-3 flex-row items-center gap-3 rounded-3xl border active:opacity-80"
      style={{
        minHeight: 72,
        paddingHorizontal: 16,
        backgroundColor: colors.surface,
        borderColor: error ? colors.error : colors.border,
      }}
    >
      <View
        className="h-11 w-11 items-center justify-center rounded-2xl"
        style={{ backgroundColor: colors.surfaceStrong }}
      >
        <MaterialCommunityIcons name={icon} size={21} color={colors.primary} />
      </View>
      <View className="flex-1">
        <Text
          className="text-[14px]"
          style={{ color: colors.text, fontFamily: fontFamily.figtreeBold }}
        >
          {label}
        </Text>
        <Text
          numberOfLines={1}
          className="mt-1 text-[12px]"
          style={{
            color: colors.textMuted,
            fontFamily: fontFamily.figtreeMedium,
          }}
        >
          {detail}
        </Text>
      </View>
      <MaterialCommunityIcons
        name="chevron-right"
        size={21}
        color={colors.textSubtle}
      />
    </Pressable>
    <FormFieldError message={error} />
    </View>
  );
}

export default function NewSchoolLessonScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { showToast } = useToast();
  const instructors = useSchoolOperationsStore(
    (state) => state.instructors,
  ).filter((item) => item.status === "active");
  const vehicles = useSchoolOperationsStore((state) => state.vehicles).filter(
    (item) => item.isActive,
  );
  const packages = useSchoolOperationsStore((state) => state.packages).filter(
    (item) => item.isActive,
  );
  const [title, setTitle] = useState("");
  const [sessionType, setSessionType] =
    useState<TrainingSessionType>("practical");
  const [startsOn, setStartsOn] = useState(schoolTodayDateKey);
  const [endsOn, setEndsOn] = useState("");
  const [weekdays, setWeekdays] = useState<number[]>([1, 3, 5]);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:30");
  const [capacity, setCapacity] = useState("1");
  const [notes, setNotes] = useState("");
  const [instructorId, setInstructorId] = useState<string | null>(null);
  const [vehicleId, setVehicleId] = useState<string | null>(null);
  const [packageIds, setPackageIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picker, setPicker] = useState<
    "instructor" | "vehicle" | "package" | null
  >(null);
  const [pickerQuery, setPickerQuery] = useState("");
  const needsVehicle = sessionType !== "theory";
  const selectedInstructor = instructors.find(
    (item) => item.id === instructorId,
  );
  const selectedVehicle = vehicles.find((item) => item.id === vehicleId);
  const durationMinutes = durationBetweenTimes(startTime, endTime);
  const validDuration =
    durationMinutes !== null && durationMinutes >= 15 && durationMinutes <= 480;
  const { applyValidation, fieldErrors, hasSubmitted, refreshValidation } =
    useSubmitValidation(validateSchedule);
  const currentValues = {
    title,
    weekdays,
    startTime,
    endTime,
    startsOn,
    endsOn,
    capacity,
    instructorId,
    vehicleId,
    packageIds,
    needsVehicle,
  };

  const save = async () => {
    if (saving) return;
    if (!applyValidation(currentValues) || !instructorId || durationMinutes === null)
      return;
    setError(null);
    setSaving(true);
    try {
      await createRecurringTrainingSchedule({
        title: title.trim(),
        sessionType,
        instructorId,
        vehicleId: needsVehicle ? (vehicleId ?? undefined) : undefined,
        eligiblePackageIds: packageIds,
        weekdays,
        startTime,
        durationMinutes,
        capacity: Number(capacity),
        startsOn,
        endsOn: endsOn.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      showToast("Timetable created.");
      router.replace("/school/operations/schedule");
    } catch (caught) {
      setError(
        (caught as ApiError).message || "We could not create this timetable.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardScreen>
      <DashboardPageHeader title="Schedule a lesson" />
      <View
        className="mt-6 p-5"
        style={{ backgroundColor: colors.contrastSurface, borderRadius: 30 }}
      >
        <Text
          className="text-[11px] uppercase tracking-[1.3px]"
          style={{
            color: colors.contrastMuted,
            fontFamily: fontFamily.figtreeBold,
          }}
        >
          Timetable
        </Text>
        <Text
          className="mt-2 text-[22px]"
          style={{
            color: colors.contrastText,
            fontFamily: fontFamily.figtreeBold,
          }}
        >
          {title || "A new driving timetable"}
        </Text>
        <View className="mt-5 flex-row items-center gap-3">
          <View
            className="h-11 w-11 items-center justify-center rounded-2xl"
            style={{ backgroundColor: colors.primary }}
          >
            <MaterialCommunityIcons
              name="calendar-clock"
              size={22}
              color={colors.onPrimary}
            />
          </View>
          <View>
            <Text
              className="text-[13px]"
              style={{
                color: colors.contrastText,
                fontFamily: fontFamily.figtreeBold,
              }}
            >
              {weekdays
                .map(
                  (day) =>
                    weekdayOptions.find((item) => item.value === day)?.label,
                )
                .join(", ")}{" "}
              · {formatTimetableTimeRange(startTime, endTime)}
              {endsNextDay(startTime, endTime) ? " (+1 day)" : ""}
            </Text>
            <Text
              className="mt-1 text-[11px]"
              style={{
                color: colors.contrastMuted,
                fontFamily: fontFamily.figtreeMedium,
              }}
            >
              {selectedInstructor?.name ?? "Choose an instructor"}
              {needsVehicle
                ? ` · ${selectedVehicle?.name ?? "Choose a car"}`
                : ""}
            </Text>
          </View>
        </View>
      </View>
      <View className="mt-8">
        <SectionHeader title="Timetable" />
        <View className="mt-4 gap-5">
          <Field
            label="Name"
            value={title}
            onChangeText={(value) => {
              setTitle(value);
              refreshValidation({ ...currentValues, title: value });
            }}
            placeholder="e.g. Morning practical lessons"
            icon="format-title"
            error={fieldErrors.title}
          />
          <View>
            <Text
              className="mb-3 text-[11px] uppercase tracking-[1px]"
              style={{
                color: colors.textSubtle,
                fontFamily: fontFamily.figtreeBold,
              }}
            >
              Type
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {types.map((item) => {
                const selected = item.value === sessionType;
                return (
                  <Pressable
                    key={item.value}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    accessibilityLabel={`${item.label} lesson type`}
                    onPress={() => {
                      setSessionType(item.value);
                      refreshValidation({
                        ...currentValues,
                        needsVehicle: item.value !== "theory",
                      });
                    }}
                    className="flex-row items-center gap-2 rounded-full border px-4 py-2.5"
                    style={{
                      backgroundColor: selected
                        ? colors.primary
                        : colors.surface,
                      borderColor: selected ? colors.primary : colors.border,
                    }}
                  >
                    <MaterialCommunityIcons
                      name={item.icon}
                      size={16}
                      color={selected ? colors.onPrimary : colors.textMuted}
                    />
                    <Text
                      className="text-[12px]"
                      style={{
                        color: selected ? colors.onPrimary : colors.text,
                        fontFamily: fontFamily.figtreeBold,
                      }}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <View>
            <Text
              className="mb-3 text-[11px] uppercase tracking-[1px]"
              style={{
                color: colors.textSubtle,
                fontFamily: fontFamily.figtreeBold,
              }}
            >
              Days
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {weekdayOptions.map((item) => {
                const selected = weekdays.includes(item.value);
                return (
                  <Pressable
                    key={item.value}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: selected }}
                    accessibilityLabel={item.label}
                    onPress={() => {
                      const next = selected
                        ? weekdays.filter((day) => day !== item.value)
                        : [...weekdays, item.value].sort();
                      setWeekdays(next);
                      refreshValidation({ ...currentValues, weekdays: next });
                    }}
                    className="h-11 items-center justify-center rounded-full border px-4"
                    style={{
                      backgroundColor: selected
                        ? colors.verifiedSoft
                        : colors.surface,
                      borderColor: fieldErrors.weekdays
                        ? colors.error
                        : selected
                          ? colors.verified
                          : colors.border,
                    }}
                  >
                    <Text
                      className="text-[12px]"
                      style={{
                        color: selected ? colors.verified : colors.text,
                        fontFamily: fontFamily.figtreeBold,
                      }}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <FormFieldError message={fieldErrors.weekdays} />
          </View>
          <View className="flex-row gap-3">
            <TimetableTimeField
              label="Start time"
              value={startTime}
              error={fieldErrors.startTime}
              onChange={(value) => {
                setStartTime(value);
                refreshValidation({ ...currentValues, startTime: value });
              }}
            />
            <TimetableTimeField
              label="End time"
              value={endTime}
              error={fieldErrors.endTime}
              onChange={(value) => {
                setEndTime(value);
                refreshValidation({ ...currentValues, endTime: value });
              }}
            />
          </View>
          <Text
            className="text-[12px]"
            style={{
              color:
                hasSubmitted && !validDuration ? colors.error : colors.textMuted,
              fontFamily: fontFamily.figtreeMedium,
            }}
          >
            {validDuration
              ? `Lesson duration: ${formatTimetableDuration(durationMinutes)}${endsNextDay(startTime, endTime) ? " · Ends next day" : ""}`
              : "End time must be 15 minutes to 8 hours after start time."}
          </Text>
          <TimetableDateField
            label="Starts on"
            value={startsOn}
            minDate={schoolTodayDateKey()}
            error={fieldErrors.startsOn}
            onChange={(date) => {
              setStartsOn(date);
              const nextEndsOn = endsOn && endsOn < date ? "" : endsOn;
              if (nextEndsOn !== endsOn) setEndsOn("");
              refreshValidation({
                ...currentValues,
                startsOn: date,
                endsOn: nextEndsOn,
              });
            }}
          />
          <TimetableDateField
            label="Ends on"
            value={endsOn}
            minDate={startsOn}
            error={fieldErrors.endsOn}
            onChange={(value) => {
              setEndsOn(value);
              refreshValidation({ ...currentValues, endsOn: value });
            }}
            optional
          />
          <Field
            label="Capacity needed"
            value={capacity}
            onChangeText={(value) => {
              setCapacity(value);
              refreshValidation({ ...currentValues, capacity: value });
            }}
            placeholder="1"
            keyboardType="number-pad"
            icon="account-group-outline"
            error={fieldErrors.capacity}
          />
        </View>
      </View>
      <View className="mt-9">
        <SectionHeader title="Team" />
        <SelectionRow
          icon="account-search-outline"
          label="Instructor"
          detail={selectedInstructor?.name ?? "Choose an instructor"}
          error={fieldErrors.instructorId}
          onPress={() => {
            setPickerQuery("");
            setPicker("instructor");
          }}
        />
        {needsVehicle ? (
          <SelectionRow
            icon="car-search"
            label="Training car"
            detail={
              selectedVehicle
                ? `${selectedVehicle.name} · ${selectedVehicle.plateNumber}`
                : "Choose a training car"
            }
            error={fieldErrors.vehicleId}
            onPress={() => {
              setPickerQuery("");
              setPicker("vehicle");
            }}
          />
        ) : null}
      </View>
      <View className="mt-9">
        <SectionHeader title="Packages" />
        <SelectionRow
          icon="package-variant-closed"
          label="Available packages"
          detail={
            packageIds.length
              ? `${packageIds.length} package${packageIds.length === 1 ? "" : "s"} selected`
              : "Choose packages"
          }
          error={fieldErrors.packageIds}
          onPress={() => {
            setPickerQuery("");
            setPicker("package");
          }}
        />
      </View>
      <View className="mt-9">
        <SectionHeader title="Notes" />
        <View
          className="mt-3 rounded-3xl border"
          style={{
            minHeight: 112,
            paddingHorizontal: 16,
            paddingVertical: 14,
            backgroundColor: colors.surface,
            borderColor: colors.border,
          }}
        >
          <TextInput
            accessibilityLabel="Timetable notes"
            value={notes}
            onChangeText={setNotes}
            multiline
            placeholder="Optional note"
            placeholderTextColor={colors.textSubtle}
            className="flex-1 text-[14px]"
            style={{
              color: colors.text,
              fontFamily: fontFamily.figtreeMedium,
              textAlignVertical: "top",
            }}
          />
        </View>
      </View>
      {error ? (
        <Text
          className="mt-5 text-[13px]"
          style={{ color: colors.error, fontFamily: fontFamily.figtreeMedium }}
        >
          {error}
        </Text>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Create timetable"
        accessibilityState={{ disabled: saving }}
        disabled={saving}
        onPress={() => void save()}
        className="mt-8 h-14 flex-row items-center justify-center gap-2 rounded-2xl"
        style={{
          backgroundColor: saving ? colors.surfaceStrong : colors.primary,
        }}
      >
        {saving ? (
          <ActivityIndicator color={colors.onPrimary} />
        ) : (
          <>
            <MaterialCommunityIcons
              name="calendar-check"
              size={20}
              color={colors.onPrimary}
            />
            <Text
              className="text-[15px]"
              style={{
                color: colors.onPrimary,
                fontFamily: fontFamily.figtreeBold,
              }}
            >
              Create timetable
            </Text>
          </>
        )}
      </Pressable>
      <Modal
        visible={picker !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setPicker(null)}
      >
        <KeyboardAvoidingView
          className="flex-1 justify-end"
          behavior="padding"
          style={{ backgroundColor: "rgba(4,19,32,0.55)" }}
        >
          <View
            className="rounded-t-[32px] p-5"
            style={{
              minHeight: "55%",
              maxHeight: "82%",
              backgroundColor: colors.background,
            }}
          >
            <View className="flex-row items-center justify-between">
              <Text
                className="text-[20px]"
                style={{
                  color: colors.text,
                  fontFamily: fontFamily.figtreeBold,
                }}
              >
                {picker === "instructor"
                  ? "Choose instructor"
                  : picker === "vehicle"
                    ? "Choose training car"
                    : "Choose packages"}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close picker"
                onPress={() => setPicker(null)}
                hitSlop={12}
              >
                <MaterialCommunityIcons
                  name="close"
                  size={23}
                  color={colors.text}
                />
              </Pressable>
            </View>
            <View
              className="mt-5 h-12 flex-row items-center rounded-2xl"
              style={{
                paddingHorizontal: 16,
                backgroundColor: colors.surfaceStrong,
              }}
            >
              <MaterialCommunityIcons
                name="magnify"
                size={20}
                color={colors.textSubtle}
              />
              <TextInput
                accessibilityLabel="Search picker options"
                value={pickerQuery}
                onChangeText={setPickerQuery}
                placeholder="Search"
                placeholderTextColor={colors.textSubtle}
                className="ml-3 flex-1 text-[14px]"
                style={{
                  color: colors.text,
                  fontFamily: fontFamily.figtreeMedium,
                }}
              />
            </View>
            <ScrollView
              className="mt-4 flex-1"
              keyboardShouldPersistTaps="handled"
            >
              {picker === "instructor"
                ? instructors
                    .filter((item) =>
                      `${item.name} ${item.email}`
                        .toLowerCase()
                        .includes(pickerQuery.toLowerCase()),
                    )
                    .map((item) => (
                      <Pressable
                        key={item.id}
                        accessibilityRole="radio"
                        accessibilityState={{
                          selected: item.id === instructorId,
                        }}
                        accessibilityLabel={`${item.name}, ${item.email}`}
                        onPress={() => {
                          setInstructorId(item.id);
                          refreshValidation({
                            ...currentValues,
                            instructorId: item.id,
                          });
                          setPicker(null);
                        }}
                        className="flex-row items-center gap-3 border-b py-4"
                        style={{ borderBottomColor: colors.border }}
                      >
                        <View
                          className="h-10 w-10 items-center justify-center rounded-2xl"
                          style={{ backgroundColor: colors.verifiedSoft }}
                        >
                          <Text
                            className="text-[12px]"
                            style={{
                              color: colors.verified,
                              fontFamily: fontFamily.figtreeBold,
                            }}
                          >
                            {item.initials}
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
                            {item.name}
                          </Text>
                          <Text
                            className="mt-1 text-[11px]"
                            style={{
                              color: colors.textMuted,
                              fontFamily: fontFamily.figtree,
                            }}
                          >
                            {item.email}
                          </Text>
                        </View>
                        <MaterialCommunityIcons
                          name={
                            item.id === instructorId
                              ? "check-circle"
                              : "chevron-right"
                          }
                          size={21}
                          color={
                            item.id === instructorId
                              ? colors.verified
                              : colors.textSubtle
                          }
                        />
                      </Pressable>
                    ))
                : picker === "vehicle"
                  ? vehicles
                      .filter((item) =>
                        `${item.name} ${item.plateNumber}`
                          .toLowerCase()
                          .includes(pickerQuery.toLowerCase()),
                      )
                      .map((item) => (
                        <Pressable
                          key={item.id}
                          accessibilityRole="radio"
                          accessibilityState={{
                            selected: item.id === vehicleId,
                          }}
                          accessibilityLabel={`${item.name}, ${item.plateNumber}`}
                          onPress={() => {
                            setVehicleId(item.id);
                            refreshValidation({
                              ...currentValues,
                              vehicleId: item.id,
                            });
                            setPicker(null);
                          }}
                          className="flex-row items-center gap-3 border-b py-4"
                          style={{ borderBottomColor: colors.border }}
                        >
                          <View
                            className="h-10 w-10 items-center justify-center rounded-2xl"
                            style={{ backgroundColor: colors.surfaceStrong }}
                          >
                            <MaterialCommunityIcons
                              name="car"
                              size={20}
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
                              {item.name}
                            </Text>
                            <Text
                              className="mt-1 text-[11px]"
                              style={{
                                color: colors.textMuted,
                                fontFamily: fontFamily.figtree,
                              }}
                            >
                              {item.plateNumber} · {item.transmissionType}
                            </Text>
                          </View>
                          <MaterialCommunityIcons
                            name={
                              item.id === vehicleId
                                ? "check-circle"
                                : "chevron-right"
                            }
                            size={21}
                            color={
                              item.id === vehicleId
                                ? colors.verified
                                : colors.textSubtle
                            }
                          />
                        </Pressable>
                      ))
                  : packages
                      .filter((item) =>
                        item.name
                          .toLowerCase()
                          .includes(pickerQuery.toLowerCase()),
                      )
                      .map((item) => {
                        const selected = packageIds.includes(item.id);
                        return (
                          <Pressable
                            key={item.id}
                            accessibilityRole="checkbox"
                            accessibilityState={{ checked: selected }}
                            accessibilityLabel={item.name}
                            onPress={() => {
                              const next = selected
                                ? packageIds.filter((id) => id !== item.id)
                                : [...packageIds, item.id];
                              setPackageIds(next);
                              refreshValidation({
                                ...currentValues,
                                packageIds: next,
                              });
                            }}
                            className="flex-row items-center gap-3 border-b py-4"
                            style={{ borderBottomColor: colors.border }}
                          >
                            <View
                              className="h-10 w-10 items-center justify-center rounded-2xl"
                              style={{ backgroundColor: colors.surfaceStrong }}
                            >
                              <MaterialCommunityIcons
                                name="package-variant-closed"
                                size={19}
                                color={colors.primary}
                              />
                            </View>
                            <Text
                              className="flex-1 text-[14px]"
                              style={{
                                color: colors.text,
                                fontFamily: fontFamily.figtreeBold,
                              }}
                            >
                              {item.name}
                            </Text>
                            <MaterialCommunityIcons
                              name={
                                selected
                                  ? "checkbox-marked-circle"
                                  : "checkbox-blank-circle-outline"
                              }
                              size={22}
                              color={
                                selected ? colors.success : colors.textSubtle
                              }
                            />
                          </Pressable>
                        );
                      })}
            </ScrollView>
            {picker === "package" ? (
              <View
                className="mt-4 flex-row items-center justify-between rounded-2xl"
                style={{
                  minHeight: 56,
                  paddingLeft: 16,
                  backgroundColor: colors.surfaceStrong,
                }}
              >
                <Text
                  className="text-[13px]"
                  style={{
                    color: colors.textMuted,
                    fontFamily: fontFamily.figtreeBold,
                  }}
                >
                  {packageIds.length} selected
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Apply selected packages"
                  onPress={() => setPicker(null)}
                  className="items-center justify-center rounded-2xl"
                  style={{
                    minHeight: 48,
                    paddingHorizontal: 20,
                    marginRight: 4,
                    backgroundColor: colors.primary,
                  }}
                >
                  <Text
                    className="text-[14px]"
                    style={{
                      color: colors.onPrimary,
                      fontFamily: fontFamily.figtreeBold,
                    }}
                  >
                    Apply
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </DashboardScreen>
  );
}
