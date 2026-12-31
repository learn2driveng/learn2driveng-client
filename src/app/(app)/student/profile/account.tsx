import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { FormField } from "@/components/common/form-field";
import {
  DashboardPageHeader,
  DashboardScreen,
} from "@/components/dashboard";
import { fontFamily } from "@/constants/fonts";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useSubmitValidation } from "@/hooks/use-submit-validation";
import { updateMyProfile } from "@/lib/api";
import { requiredText, type FieldErrors } from "@/lib/forms/field-errors";
import { formatLearnerId, userDisplayName } from "@/lib/learner/map-api";
import { useAuthStore } from "@/store/auth.store";
import type { ApiError } from "@/types";

type AccountField = "firstName" | "lastName" | "phone" | "dateOfBirth";

function validateAccount(values: {
  firstName: string;
  lastName: string;
  phone: string;
  dateOfBirth: string;
}): FieldErrors<AccountField> {
  const errors: FieldErrors<AccountField> = {};
  const firstNameError = requiredText(
    values.firstName,
    "Enter your first name.",
    2,
    "Enter a first name with at least 2 characters.",
  );
  if (firstNameError) errors.firstName = firstNameError;
  const lastNameError = requiredText(
    values.lastName,
    "Enter your last name.",
    2,
    "Enter a last name with at least 2 characters.",
  );
  if (lastNameError) errors.lastName = lastNameError;
  const phoneError = requiredText(values.phone, "Enter your phone number.");
  if (phoneError) errors.phone = phoneError;
  const dateOfBirthError = requiredText(
    values.dateOfBirth,
    "Enter your date of birth.",
  );
  if (dateOfBirthError) errors.dateOfBirth = dateOfBirthError;
  return errors;
}

export default function StudentAccountScreen() {
  const { colors } = useAppTheme();
  const user = useAuthStore((state) => state.user);
  const updateUser = useAuthStore((state) => state.updateUser);
  const [firstName, setFirstName] = useState(user?.firstName ?? "");
  const [lastName, setLastName] = useState(user?.lastName ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [dateOfBirth, setDateOfBirth] = useState(user?.dateOfBirth ?? "");
  const [saved, setSaved] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const { applyValidation, fieldErrors, refreshValidation } =
    useSubmitValidation(validateAccount);

  if (!user) return null;

  const currentValues = { firstName, lastName, phone, dateOfBirth };

  const handleSave = async () => {
    if (saved || isSaving) return;
    if (!applyValidation(currentValues)) return;

    setIsSaving(true);
    setSaveError(null);

    try {
      const updatedUser = await updateMyProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
        dateOfBirth: dateOfBirth.trim(),
      });
      updateUser(updatedUser);
      setSaved(true);
    } catch (error) {
      setSaveError(
        error &&
          typeof error === "object" &&
          "message" in error &&
          typeof (error as ApiError).message === "string"
          ? (error as ApiError).message
          : "We could not save your profile. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <DashboardScreen>
      <DashboardPageHeader title="Account" />
      <Text
        className="mt-3 font-figtree text-[14px]"
        style={{ color: colors.textMuted }}
      >
        Your personal and contact information.
      </Text>

      <View className="mt-8 gap-5">
        <FormField
          label="First name"
          value={firstName}
          error={fieldErrors.firstName}
          onChangeText={(value) => {
            setFirstName(value);
            setSaved(false);
            setSaveError(null);
            refreshValidation({ ...currentValues, firstName: value });
          }}
        />
        <FormField
          label="Last name"
          value={lastName}
          error={fieldErrors.lastName}
          onChangeText={(value) => {
            setLastName(value);
            setSaved(false);
            setSaveError(null);
            refreshValidation({ ...currentValues, lastName: value });
          }}
        />
        <FormField
          label="Email"
          value={user.email}
          editable={false}
          onChangeText={() => undefined}
        />
        <FormField
          label="Phone"
          value={phone}
          keyboardType="phone-pad"
          error={fieldErrors.phone}
          onChangeText={(value) => {
            setPhone(value);
            setSaved(false);
            setSaveError(null);
            refreshValidation({ ...currentValues, phone: value });
          }}
        />
        <FormField
          label="Date of birth"
          value={dateOfBirth}
          error={fieldErrors.dateOfBirth}
          onChangeText={(value) => {
            setDateOfBirth(value);
            setSaved(false);
            setSaveError(null);
            refreshValidation({ ...currentValues, dateOfBirth: value });
          }}
        />
        <FormField
          label="Student ID"
          value={formatLearnerId(user.id)}
          editable={false}
          onChangeText={() => undefined}
        />
      </View>

      {saveError ? (
        <Text
          className="mt-4 font-figtree-medium text-[13px]"
          style={{ color: colors.error }}
        >
          {saveError}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: saved || isSaving }}
        disabled={saved || isSaving}
        onPress={() => void handleSave()}
        className="mt-8 h-14 flex-row items-center justify-center rounded-full active:opacity-80"
        style={{
          backgroundColor: saved ? colors.surfaceStrong : colors.primary,
        }}
      >
        {isSaving ? (
          <ActivityIndicator color={colors.onPrimary} />
        ) : (
          <Text
            className="text-[15px]"
            style={{
              color: saved ? colors.textSubtle : colors.onPrimary,
              fontFamily: fontFamily.figtreeBold,
            }}
          >
            {saved ? "All changes saved" : "Save changes"}
          </Text>
        )}
      </Pressable>

      <Text
        className="mt-4 text-center font-figtree text-[12px]"
        style={{ color: colors.textMuted }}
      >
        Signed in as {userDisplayName(user)}
      </Text>
    </DashboardScreen>
  );
}
