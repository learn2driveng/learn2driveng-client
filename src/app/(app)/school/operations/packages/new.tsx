import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { FormField } from "@/components/common/form-field";
import { FormFieldError } from "@/components/common/form-field-error";
import {
  DashboardPageHeader,
  DashboardScreen,
  SectionHeader,
} from "@/components/dashboard";
import { fontFamily } from "@/constants/fonts";
import { borderRadius } from "@/constants/theme";
import { formatTransmissionLabel } from "@/lib/school/format";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useSubmitValidation } from "@/hooks/use-submit-validation";
import { createSchoolPackage } from "@/lib/api";
import { requiredText, type FieldErrors } from "@/lib/forms/field-errors";
import { packageToSchoolPackage } from "@/lib/school/map-api";
import { useSchoolOperationsStore } from "@/store/school-operations.store";
import type { ApiError, VehicleTransmissionType } from "@/types";

const transmissionOptions: VehicleTransmissionType[] = ["automatic", "manual"];

type PackageField =
  | "name"
  | "description"
  | "price"
  | "numberOfLessons"
  | "durationInDays"
  | "eligibleTransmissions";

function validatePackage(values: {
  name: string;
  description: string;
  price: string;
  numberOfLessons: string;
  durationInDays: string;
  eligibleTransmissions: VehicleTransmissionType[];
}): FieldErrors<PackageField> {
  const errors: FieldErrors<PackageField> = {};
  const nameError = requiredText(
    values.name,
    "Enter the package name.",
    2,
    "Enter a package name with at least 2 characters.",
  );
  if (nameError) errors.name = nameError;
  const descriptionError = requiredText(
    values.description,
    "Enter a package description.",
    8,
    "Enter a description with at least 8 characters.",
  );
  if (descriptionError) errors.description = descriptionError;

  const parsedPrice = Number(values.price);
  if (!values.price.trim()) {
    errors.price = "Enter the package price.";
  } else if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
    errors.price = "Enter a price greater than 0.";
  }

  const parsedLessons = Number(values.numberOfLessons);
  if (!values.numberOfLessons.trim()) {
    errors.numberOfLessons = "Enter the number of lessons.";
  } else if (!Number.isInteger(parsedLessons) || parsedLessons <= 0) {
    errors.numberOfLessons = "Enter a whole number of lessons greater than 0.";
  }

  const parsedDuration = Number(values.durationInDays);
  if (!values.durationInDays.trim()) {
    errors.durationInDays = "Enter the completion window in days.";
  } else if (!Number.isInteger(parsedDuration) || parsedDuration <= 0) {
    errors.durationInDays = "Enter a whole number of days greater than 0.";
  }

  if (values.eligibleTransmissions.length === 0) {
    errors.eligibleTransmissions = "Select at least one car type.";
  }

  return errors;
}

export default function NewSchoolPackageScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const upsertPackage = useSchoolOperationsStore(
    (state) => state.upsertPackage,
  );
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [numberOfLessons, setNumberOfLessons] = useState("6");
  const [durationInDays, setDurationInDays] = useState("21");
  const [eligibleTransmissions, setEligibleTransmissions] = useState<
    VehicleTransmissionType[]
  >(["automatic", "manual"]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const { applyValidation, fieldErrors, refreshValidation } =
    useSubmitValidation(validatePackage);

  const currentValues = {
    name,
    description,
    price,
    numberOfLessons,
    durationInDays,
    eligibleTransmissions,
  };

  const toggleTransmission = (transmission: VehicleTransmissionType) => {
    const next = eligibleTransmissions.includes(transmission)
      ? eligibleTransmissions.filter((item) => item !== transmission)
      : [...eligibleTransmissions, transmission];
    setEligibleTransmissions(next);
    refreshValidation({ ...currentValues, eligibleTransmissions: next });
  };

  const savePackage = async () => {
    if (isSubmitting) return;
    if (!applyValidation(currentValues)) return;

    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const created = await createSchoolPackage({
        name: name.trim(),
        description: description.trim(),
        price: Number(price),
        numberOfLessons: Number(numberOfLessons),
        durationInDays: Number(durationInDays),
        eligibleTransmissions,
        isActive: false,
      });
      upsertPackage({
        ...packageToSchoolPackage(created),
      });
      router.replace("/school/operations/packages");
    } catch (caught) {
      const error = caught as ApiError;
      setSubmitError(error.message || "We could not create this package.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DashboardScreen>
      <DashboardPageHeader title="Add package" />
      <Text
        className="mt-3 text-[13px] leading-5"
        style={{
          color: colors.textMuted,
          fontFamily: fontFamily.figtreeMedium,
        }}
      >
        Packages define what learners purchase. Lesson count and duration must
        match what you configure on the server.
      </Text>

      <View className="mt-8">
        <SectionHeader title="Package details" />
      </View>
      <View
        className="mt-4 gap-5 rounded-3xl border p-4"
        style={{ backgroundColor: colors.surface, borderColor: colors.border }}
      >
        <FormField
          label="Package name"
          value={name}
          placeholder="e.g. City Confidence"
          error={fieldErrors.name}
          backgroundColor={colors.surfaceMuted}
          onChangeText={(value) => {
            setName(value);
            refreshValidation({ ...currentValues, name: value });
          }}
        />
        <FormField
          label="Description"
          value={description}
          placeholder="What learners get from this package"
          multiline
          error={fieldErrors.description}
          backgroundColor={colors.surfaceMuted}
          onChangeText={(value) => {
            setDescription(value);
            refreshValidation({ ...currentValues, description: value });
          }}
        />
        <FormField
          label="Price (₦)"
          value={price}
          placeholder="45000"
          keyboardType="number-pad"
          error={fieldErrors.price}
          backgroundColor={colors.surfaceMuted}
          onChangeText={(value) => {
            setPrice(value);
            refreshValidation({ ...currentValues, price: value });
          }}
        />
        <FormField
          label="Number of lessons"
          value={numberOfLessons}
          placeholder="6"
          keyboardType="number-pad"
          error={fieldErrors.numberOfLessons}
          backgroundColor={colors.surfaceMuted}
          onChangeText={(value) => {
            setNumberOfLessons(value);
            refreshValidation({ ...currentValues, numberOfLessons: value });
          }}
        />
        <FormField
          label="Completion window (days)"
          value={durationInDays}
          placeholder="21"
          keyboardType="number-pad"
          error={fieldErrors.durationInDays}
          backgroundColor={colors.surfaceMuted}
          onChangeText={(value) => {
            setDurationInDays(value);
            refreshValidation({ ...currentValues, durationInDays: value });
          }}
        />

        <View>
          <Text
            className="mb-2 text-[11px] uppercase tracking-[1.4px]"
            style={{
              color: colors.textSubtle,
              fontFamily: fontFamily.figtreeBold,
            }}
          >
            Available car types
          </Text>
          <View className="flex-row gap-3">
            {transmissionOptions.map((item) => {
              const selected = eligibleTransmissions.includes(item);

              return (
                <Pressable
                  key={item}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: selected }}
                  onPress={() => toggleTransmission(item)}
                  className="h-14 flex-1 flex-row items-center gap-2 rounded-2xl border px-4 active:opacity-75"
                  style={{
                    backgroundColor: selected ? colors.primary : colors.surface,
                    borderColor: fieldErrors.eligibleTransmissions
                      ? colors.error
                      : selected
                        ? colors.primary
                        : colors.border,
                  }}
                >
                  <MaterialCommunityIcons
                    name={
                      selected ? "checkbox-marked" : "checkbox-blank-outline"
                    }
                    size={20}
                    color={selected ? colors.onPrimary : colors.textSubtle}
                  />
                  <Text
                    className="text-[13px]"
                    style={{
                      color: selected ? colors.onPrimary : colors.text,
                      fontFamily: fontFamily.figtreeBold,
                    }}
                  >
                    {formatTransmissionLabel(item)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <FormFieldError message={fieldErrors.eligibleTransmissions} />
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: isSubmitting }}
        disabled={isSubmitting}
        onPress={() => void savePackage()}
        className="mt-8 h-14 flex-row items-center justify-center gap-2 rounded-full active:opacity-80"
        style={{
          backgroundColor: isSubmitting ? colors.surfaceStrong : colors.primary,
          borderRadius: borderRadius.button,
        }}
      >
        {isSubmitting ? (
          <ActivityIndicator color={colors.onPrimary} />
        ) : (
          <>
            <Text
              className="text-[15px]"
              style={{
                color: colors.onPrimary,
                fontFamily: fontFamily.figtreeBold,
              }}
            >
              Save package
            </Text>
            <MaterialCommunityIcons
              name="check"
              size={20}
              color={colors.onPrimary}
            />
          </>
        )}
      </Pressable>
      {submitError ? (
        <Text
          className="mt-3 text-center text-[12px]"
          style={{ color: colors.error, fontFamily: fontFamily.figtreeMedium }}
        >
          {submitError}
        </Text>
      ) : null}
    </DashboardScreen>
  );
}
