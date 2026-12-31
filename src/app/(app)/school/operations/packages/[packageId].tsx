import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  Text,
  View,
} from "react-native";

import { ContentEmptyState } from "@/components/common/content-empty-state";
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
import { packageDurationLabel } from "@/lib/school/mappers";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useSubmitValidation } from "@/hooks/use-submit-validation";
import { deleteSchoolPackage, updateSchoolPackage } from "@/lib/api";
import { requiredText, type FieldErrors } from "@/lib/forms/field-errors";
import { packageToSchoolPackage } from "@/lib/school/map-api";
import { useSchoolOperationsStore } from "@/store/school-operations.store";
import type { ApiError, VehicleTransmissionType } from "@/types";

function formatPrice(price: number) {
  return `₦${price.toLocaleString("en-NG")}`;
}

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

export default function SchoolPackageDetailScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { packageId } = useLocalSearchParams<{ packageId?: string }>();
  const packageDefinition = useSchoolOperationsStore((state) =>
    state.packages.find((item) => item.id === packageId),
  );
  const upsertPackage = useSchoolOperationsStore((state) => state.upsertPackage);
  const removePackage = useSchoolOperationsStore((state) => state.removePackage);
  const [name, setName] = useState(packageDefinition?.name ?? "");
  const [description, setDescription] = useState(
    packageDefinition?.description ?? "",
  );
  const [price, setPrice] = useState(
    packageDefinition ? String(packageDefinition.price) : "",
  );
  const [numberOfLessons, setNumberOfLessons] = useState(
    packageDefinition ? String(packageDefinition.numberOfLessons) : "",
  );
  const [durationInDays, setDurationInDays] = useState(
    packageDefinition ? String(packageDefinition.durationInDays) : "",
  );
  const [eligibleTransmissions, setEligibleTransmissions] = useState<
    VehicleTransmissionType[]
  >(packageDefinition?.eligibleTransmissions ?? ["automatic", "manual"]);
  const [saved, setSaved] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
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
    setSaved(false);
    refreshValidation({ ...currentValues, eligibleTransmissions: next });
  };

  const savePackage = async () => {
    if (!packageDefinition || saved || isUpdating) return;
    if (!applyValidation(currentValues)) return;

    setUpdateError(null);
    setIsUpdating(true);

    try {
      const updated = await updateSchoolPackage(packageDefinition.id, {
        name: name.trim(),
        description: description.trim(),
        price: Number(price),
        numberOfLessons: Number(numberOfLessons),
        durationInDays: Number(durationInDays),
        eligibleTransmissions,
      });
      upsertPackage({
        ...packageToSchoolPackage(updated),
        purchasesThisMonth: packageDefinition.purchasesThisMonth,
      });
      setSaved(true);
    } catch (caught) {
      const error = caught as ApiError;
      setUpdateError(error.message || "We could not save this package.");
    } finally {
      setIsUpdating(false);
    }
  };

  const setActiveState = async (isActive: boolean) => {
    if (!packageDefinition || isUpdating) return;

    setUpdateError(null);
    setIsUpdating(true);

    try {
      const updated = await updateSchoolPackage(packageDefinition.id, {
        isActive,
      });
      upsertPackage({
        ...packageToSchoolPackage(updated),
        eligibleTransmissions: packageDefinition.eligibleTransmissions,
        purchasesThisMonth: packageDefinition.purchasesThisMonth,
      });
    } catch (caught) {
      const error = caught as ApiError;
      setUpdateError(error.message || "We could not update this package.");
    } finally {
      setIsUpdating(false);
    }
  };

  const confirmDelete = () => {
    if (!packageDefinition) return;

    Alert.alert(
      "Delete package",
      `Remove "${packageDefinition.name}" permanently? This only works if no learner has booked it.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => void deletePackage(),
        },
      ],
    );
  };

  const deletePackage = async () => {
    if (!packageDefinition || isUpdating) return;

    setUpdateError(null);
    setIsUpdating(true);

    try {
      await deleteSchoolPackage(packageDefinition.id);
      removePackage(packageDefinition.id);
      router.replace("/school/operations/packages");
    } catch (caught) {
      const error = caught as ApiError;
      setUpdateError(error.message || "We could not delete this package.");
    } finally {
      setIsUpdating(false);
    }
  };

  if (!packageDefinition) {
    return (
      <DashboardScreen>
        <DashboardPageHeader title="Package" />
        <View className="mt-8">
          <ContentEmptyState
            icon="package-variant-closed-remove"
            title="Package not found"
            description="This package definition is not available for this school."
          />
        </View>
      </DashboardScreen>
    );
  }

  const updateField = (
    field: Exclude<PackageField, "eligibleTransmissions">,
    value: string,
    setter: (value: string) => void,
  ) => {
    setter(value);
    setSaved(false);
    refreshValidation({ ...currentValues, [field]: value });
  };

  return (
    <DashboardScreen key={packageDefinition.id}>
      <DashboardPageHeader title="Package details" />

      <View
        className="mt-7 rounded-[28px] p-5"
        style={{ backgroundColor: colors.contrastSurface }}
      >
        <View className="flex-row items-center gap-4">
          <View
            className="h-16 w-16 items-center justify-center rounded-3xl"
            style={{ backgroundColor: colors.primary }}
          >
            <MaterialCommunityIcons
              name="package-variant"
              size={32}
              color={colors.onPrimary}
            />
          </View>
          <View className="flex-1">
            <Text
              accessibilityRole="header"
              className="text-[23px] leading-7 tracking-[-0.5px]"
              style={{
                color: colors.contrastText,
                fontFamily: fontFamily.figtreeBold,
              }}
            >
              {packageDefinition.name}
            </Text>
            <Text
              className="mt-2 text-[12px] capitalize"
              style={{
                color: colors.contrastMuted,
                fontFamily: fontFamily.figtreeBold,
              }}
            >
              {packageDefinition.isActive ? "active" : "inactive"} ·{" "}
              {formatPrice(packageDefinition.price)}
            </Text>
          </View>
        </View>
      </View>

      <View className="mt-8">
        <SectionHeader title="Edit package" />
        <View
          className="mt-4 gap-5 rounded-3xl border p-4"
          style={{ backgroundColor: colors.surface, borderColor: colors.border }}
        >
          <FormField
            label="Package name"
            value={name}
            error={fieldErrors.name}
            backgroundColor={colors.background}
            onChangeText={(value) => updateField("name", value, setName)}
          />
          <FormField
            label="Description"
            value={description}
            error={fieldErrors.description}
            multiline
            backgroundColor={colors.background}
            onChangeText={(value) =>
              updateField("description", value, setDescription)
            }
          />
          <FormField
            label="Price (₦)"
            value={price}
            keyboardType="number-pad"
            error={fieldErrors.price}
            backgroundColor={colors.background}
            onChangeText={(value) => updateField("price", value, setPrice)}
          />
          <FormField
            label="Number of lessons"
            value={numberOfLessons}
            keyboardType="number-pad"
            error={fieldErrors.numberOfLessons}
            backgroundColor={colors.background}
            onChangeText={(value) =>
              updateField("numberOfLessons", value, setNumberOfLessons)
            }
          />
          <FormField
            label="Completion window (days)"
            value={durationInDays}
            keyboardType="number-pad"
            error={fieldErrors.durationInDays}
            backgroundColor={colors.background}
            onChangeText={(value) =>
              updateField("durationInDays", value, setDurationInDays)
            }
          />
        </View>
      </View>

      <View className="mt-8">
        <SectionHeader title="Available car types" />
        <View className="mt-4 flex-row gap-3">
          {transmissionOptions.map((item) => {
            const selected = eligibleTransmissions.includes(item);
            return (
              <Pressable
                key={item}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: selected }}
                onPress={() => toggleTransmission(item)}
                className="flex-1 rounded-2xl border p-4 active:opacity-75"
                style={{
                  backgroundColor: selected ? colors.primary : colors.surface,
                  borderColor: fieldErrors.eligibleTransmissions
                    ? colors.error
                    : selected
                      ? colors.primary
                      : colors.border,
                }}
              >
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

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: saved || isUpdating }}
        disabled={saved || isUpdating}
        onPress={() => void savePackage()}
        className="mt-8 h-14 flex-row items-center justify-center gap-2 rounded-full active:opacity-80"
        style={{
          backgroundColor:
            !saved && !isUpdating ? colors.primary : colors.surfaceStrong,
          borderRadius: borderRadius.button,
        }}
      >
        {isUpdating && saved ? (
          <ActivityIndicator color={colors.onPrimary} />
        ) : (
          <>
            <MaterialCommunityIcons
              name={saved ? "check" : "content-save-outline"}
              size={20}
              color={!saved ? colors.onPrimary : colors.textSubtle}
            />
            <Text
              className="text-[15px]"
              style={{
                color: !saved ? colors.onPrimary : colors.textSubtle,
                fontFamily: fontFamily.figtreeBold,
              }}
            >
              {saved ? "Package up to date" : "Save changes"}
            </Text>
          </>
        )}
      </Pressable>

      <View className="mt-8">
        <SectionHeader title="Current rules" />
        <View
          className="mt-4 rounded-3xl border p-4"
          style={{ backgroundColor: colors.surface, borderColor: colors.border }}
        >
          {[
            ["Duration", packageDurationLabel(packageDefinition)],
            [
              "Available car types",
              (packageDefinition.eligibleTransmissions ?? [])
                .map(formatTransmissionLabel)
                .join(" / "),
            ],
            ["Purchases this month", String(packageDefinition.purchasesThisMonth)],
          ].map(([label, value]) => (
            <View
              key={label}
              className="flex-row items-center justify-between gap-4 py-3"
            >
              <Text
                className="text-[12px]"
                style={{
                  color: colors.textMuted,
                  fontFamily: fontFamily.figtreeMedium,
                }}
              >
                {label}
              </Text>
              <Text
                className="flex-1 text-right text-[12px]"
                style={{
                  color: colors.text,
                  fontFamily: fontFamily.figtreeBold,
                }}
              >
                {value}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View
        className="mt-8 rounded-3xl border p-4"
        style={{ backgroundColor: colors.surface, borderColor: colors.border }}
      >
        <Text
          className="text-[14px]"
          style={{ color: colors.text, fontFamily: fontFamily.figtreeBold }}
        >
          Marketplace visibility
        </Text>
        <Text
          className="mt-2 text-[12px] leading-5"
          style={{ color: colors.textMuted, fontFamily: fontFamily.figtree }}
        >
          Active packages appear in public discovery. Inactive packages stay in
          school operations but are hidden from learners.
        </Text>
      </View>

      <View className="mt-7 gap-3">
        {!packageDefinition.isActive ? (
          <Pressable
            accessibilityRole="button"
            disabled={isUpdating}
            onPress={() => void setActiveState(true)}
            className="h-14 flex-row items-center justify-center gap-2 rounded-full active:opacity-80"
            style={{ backgroundColor: colors.primary }}
          >
            <MaterialCommunityIcons
              name="check-circle-outline"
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
              Publish package
            </Text>
          </Pressable>
        ) : null}

        {packageDefinition.isActive ? (
          <Pressable
            accessibilityRole="button"
            disabled={isUpdating}
            onPress={() => void setActiveState(false)}
            className="h-14 flex-row items-center justify-center gap-2 rounded-full border active:opacity-75"
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
            }}
          >
            <MaterialCommunityIcons
              name="pause-circle-outline"
              size={20}
              color={colors.text}
            />
            <Text
              className="text-[15px]"
              style={{ color: colors.text, fontFamily: fontFamily.figtreeBold }}
            >
              Pause package
            </Text>
          </Pressable>
        ) : null}

        <Pressable
          accessibilityRole="button"
          disabled={isUpdating}
          onPress={confirmDelete}
          className="h-14 flex-row items-center justify-center gap-2 rounded-full border active:opacity-75"
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.error,
          }}
        >
          <MaterialCommunityIcons name="delete-outline" size={20} color={colors.error} />
          <Text
            className="text-[15px]"
            style={{ color: colors.error, fontFamily: fontFamily.figtreeBold }}
          >
            Delete package
          </Text>
        </Pressable>
      </View>

      {isUpdating ? (
        <ActivityIndicator className="mt-4" color={colors.primary} />
      ) : null}
      {updateError ? (
        <Text
          className="mt-3 text-center text-[12px]"
          style={{ color: colors.error, fontFamily: fontFamily.figtreeMedium }}
        >
          {updateError}
        </Text>
      ) : null}
    </DashboardScreen>
  );
}
