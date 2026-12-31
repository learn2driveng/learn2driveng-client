import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { FormField } from "@/components/common/form-field";
import { DashboardPageHeader, DashboardScreen } from "@/components/dashboard";
import { AddressAutocompleteField } from "@/components/school/address-autocomplete-field";
import { fontFamily } from "@/constants/fonts";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useSubmitValidation } from "@/hooks/use-submit-validation";
import { createDrivingSchool } from "@/lib/api";
import { hydrateSchoolFromRecord } from "@/lib/school/hydrate-school-operations";
import { isValidEmail } from "@/lib/auth/validation";
import { requiredText, type FieldErrors } from "@/lib/forms/field-errors";
import { useAuthStore } from "@/store/auth.store";
import { useSchoolOperationsStore } from "@/store/school-operations.store";
import type { AddressSuggestion, ApiError } from "@/types";

type OnboardingField =
  | "name"
  | "email"
  | "phone"
  | "address"
  | "description";

function validateOnboarding(values: {
  name: string;
  email: string;
  phone: string;
  selectedAddress: AddressSuggestion | null;
  description: string;
}): FieldErrors<OnboardingField> {
  const errors: FieldErrors<OnboardingField> = {};
  const nameError = requiredText(values.name, "Enter the registered school name.");
  if (nameError) errors.name = nameError;
  if (!values.email.trim()) {
    errors.email = "Enter the operations email.";
  } else if (!isValidEmail(values.email)) {
    errors.email = "Enter a valid email address.";
  }
  const phoneError = requiredText(values.phone, "Enter the school phone number.");
  if (phoneError) errors.phone = phoneError;
  if (!values.selectedAddress) {
    errors.address = "Select an address suggestion to confirm its location.";
  }
  const descriptionError = requiredText(
    values.description,
    "Enter a school description.",
  );
  if (descriptionError) errors.description = descriptionError;
  return errors;
}

export default function SchoolOnboardingIdentityScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const profile = useSchoolOperationsStore((state) => state.profile);
  const updateProfile = useSchoolOperationsStore(
    (state) => state.updateProfile,
  );
  const user = useAuthStore((state) => state.user);
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [phone, setPhone] = useState(profile.phone);
  const [address, setAddress] = useState(profile.address);
  const [selectedAddress, setSelectedAddress] =
    useState<AddressSuggestion | null>(
      profile.latitude != null && profile.longitude != null
        ? {
            id: `school-${profile.id}`,
            formattedAddress: profile.address,
            addressLine1: profile.addressLine1,
            addressLine2: profile.addressLine2 ?? null,
            city: profile.city,
            state: profile.state,
            country: profile.country,
            latitude: profile.latitude,
            longitude: profile.longitude,
          }
        : null,
    );
  const [description, setDescription] = useState(profile.description);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const { applyValidation, fieldErrors, refreshValidation } =
    useSubmitValidation(validateOnboarding);

  const currentValues = {
    name,
    email,
    phone,
    selectedAddress,
    description,
  };

  const continueToDocuments = async () => {
    if (isSubmitting) return;
    if (!applyValidation(currentValues)) return;

    if (!selectedAddress) return;

    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const school = await createDrivingSchool({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        addressLine1: selectedAddress.addressLine1,
        addressLine2: selectedAddress.addressLine2 ?? undefined,
        city: selectedAddress.city,
        state: selectedAddress.state,
        country: selectedAddress.country,
        description: description.trim(),
        latitude: selectedAddress.latitude,
        longitude: selectedAddress.longitude,
      });

      const adminName = user
        ? `${user.firstName} ${user.lastName}`.trim()
        : profile.adminName;
      hydrateSchoolFromRecord(school, adminName);

      const primaryLocation = [selectedAddress.city, selectedAddress.state]
        .filter((part, index, parts) => part && parts.indexOf(part) === index)
        .join(", ");
      updateProfile({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        primaryLocation,
        address: selectedAddress.formattedAddress,
        addressLine1: selectedAddress.addressLine1,
        addressLine2: selectedAddress.addressLine2,
        city: selectedAddress.city,
        state: selectedAddress.state,
        country: selectedAddress.country,
        latitude: selectedAddress.latitude,
        longitude: selectedAddress.longitude,
        description: description.trim(),
      });
      router.push("/school/onboarding/documents");
    } catch (caught) {
      const error = caught as ApiError;
      setSubmitError(
        error.message || "We could not create the school profile.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DashboardScreen>
      <DashboardPageHeader title="School verification" />
      <View className="mt-7 flex-row items-center gap-2">
        <View
          className="h-2 flex-1 rounded-full"
          style={{ backgroundColor: colors.primary }}
        />
        <View
          className="h-2 flex-1 rounded-full"
          style={{ backgroundColor: colors.surfaceStrong }}
        />
        <View
          className="h-2 flex-1 rounded-full"
          style={{ backgroundColor: colors.surfaceStrong }}
        />
      </View>
      <Text
        className="mt-7 text-[10px] uppercase tracking-[2px]"
        style={{ color: colors.textMuted, fontFamily: fontFamily.figtreeBold }}
      >
        School onboarding · Step 1 of 3
      </Text>
      <Text
        accessibilityRole="header"
        className="mt-2 text-[28px] leading-8"
        style={{ color: colors.text, fontFamily: fontFamily.figtreeBold }}
      >
        Tell us about your school
      </Text>
      <Text
        className="mt-3 text-[13px] leading-5"
        style={{
          color: colors.textMuted,
          fontFamily: fontFamily.figtreeMedium,
        }}
      >
        These details identify the accountable operator and become the
        foundation of your public marketplace profile.
      </Text>

      <View className="mt-8 gap-5">
        <FormField
          label="Registered school name"
          value={name}
          error={fieldErrors.name}
          onChangeText={(value) => {
            setName(value);
            refreshValidation({ ...currentValues, name: value });
          }}
        />
        <FormField
          label="Operations email"
          value={email}
          error={fieldErrors.email}
          onChangeText={(value) => {
            setEmail(value);
            refreshValidation({ ...currentValues, email: value });
          }}
        />
        <FormField
          label="Phone number"
          value={phone}
          error={fieldErrors.phone}
          onChangeText={(value) => {
            setPhone(value);
            refreshValidation({ ...currentValues, phone: value });
          }}
        />
        <AddressAutocompleteField
          value={address}
          selectedAddress={selectedAddress}
          onChangeText={(value) => {
            setAddress(value);
            setSelectedAddress(null);
            refreshValidation({ ...currentValues, selectedAddress: null });
          }}
          onSelectAddress={(selection) => {
            setAddress(selection.formattedAddress);
            setSelectedAddress(selection);
            refreshValidation({
              ...currentValues,
              selectedAddress: selection,
            });
          }}
          error={fieldErrors.address}
        />
        <FormField
          label="School description"
          value={description}
          error={fieldErrors.description}
          multiline
          onChangeText={(value) => {
            setDescription(value);
            refreshValidation({ ...currentValues, description: value });
          }}
        />
      </View>

      {submitError ? (
        <Text
          accessibilityRole="alert"
          className="mt-5 text-[12px] leading-5"
          style={{ color: colors.error, fontFamily: fontFamily.figtreeBold }}
        >
          {submitError}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: isSubmitting }}
        disabled={isSubmitting}
        onPress={() => void continueToDocuments()}
        className="mt-8 h-14 flex-row items-center justify-center gap-2 rounded-full active:opacity-80"
        style={{
          backgroundColor: isSubmitting ? colors.surfaceStrong : colors.primary,
        }}
      >
        {isSubmitting ? (
          <ActivityIndicator size="small" color={colors.onPrimary} />
        ) : (
          <>
            <Text
              className="text-[15px]"
              style={{
                color: colors.onPrimary,
                fontFamily: fontFamily.figtreeBold,
              }}
            >
              Continue to documents
            </Text>
            <MaterialCommunityIcons
              name="arrow-right"
              size={20}
              color={colors.onPrimary}
            />
          </>
        )}
      </Pressable>
    </DashboardScreen>
  );
}
