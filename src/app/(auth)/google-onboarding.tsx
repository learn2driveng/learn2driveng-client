import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import {
  AuthDateOfBirthField,
  AuthFeedback,
  AuthField,
  AuthPrimaryButton,
  AuthScreen,
} from "@/components/auth";
import { FormFieldError } from "@/components/common/form-field-error";
import { completeAuthenticatedSession } from "@/features/auth";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useSubmitValidation } from "@/hooks/use-submit-validation";
import { completeGoogleSignup } from "@/lib/api";
import { isValidNigerianPhone } from "@/lib/auth/validation";
import type { FieldErrors } from "@/lib/forms/field-errors";
import { useSafeBack } from "@/lib/navigation/use-safe-back";
import { useGoogleAuthStore } from "@/store/google-auth.store";
import type { ApiError } from "@/types";

function getErrorMessage(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof (error as ApiError).message === "string"
  ) {
    return (error as ApiError).message;
  }

  return "We could not finish creating your account. Please try again.";
}

export default function GoogleOnboardingScreen() {
  const router = useRouter();
  const goBack = useSafeBack("/welcome");
  const { colors } = useAppTheme();
  const pendingSignup = useGoogleAuthStore((state) => state.pendingSignup);
  const clearSignup = useGoogleAuthStore((state) => state.clearSignup);
  const [firstName, setFirstName] = useState(
    pendingSignup?.profile.firstName ?? "",
  );
  const [lastName, setLastName] = useState(
    pendingSignup?.profile.lastName ?? "",
  );
  const [phone, setPhone] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { applyValidation, fieldErrors, refreshValidation } =
    useSubmitValidation(
      (values: {
        firstName: string;
        lastName: string;
        phone: string;
        dateOfBirth: string;
        acceptTerms: boolean;
      }) => {
        const errors: FieldErrors<
          "firstName" | "lastName" | "phone" | "dateOfBirth" | "acceptTerms"
        > = {};
        if (values.firstName.trim().length < 2) {
          errors.firstName = "Enter your first name.";
        }
        if (values.lastName.trim().length < 2) {
          errors.lastName = "Enter your last name.";
        }
        if (!values.phone.trim()) {
          errors.phone = "Enter your phone number.";
        } else if (!isValidNigerianPhone(values.phone)) {
          errors.phone = "Enter a valid Nigerian phone number.";
        }
        if (!values.dateOfBirth) {
          errors.dateOfBirth = "Select your date of birth.";
        }
        if (!values.acceptTerms) {
          errors.acceptTerms = "Accept the Terms of Service and Privacy Policy.";
        }
        return errors;
      },
    );
  const currentValues = {
    firstName,
    lastName,
    phone,
    dateOfBirth,
    acceptTerms,
  };

  if (!pendingSignup) {
    return (
      <AuthScreen contentClassName="justify-center">
        <View className="items-center">
          <View
            className="h-16 w-16 items-center justify-center rounded-full"
            style={{ backgroundColor: colors.surfaceStrong }}
          >
            <MaterialCommunityIcons
              name="timer-sand"
              size={30}
              color={colors.primary}
            />
          </View>
          <Text
            accessibilityRole="header"
            className="mt-5 text-center font-figtree-bold text-[26px]"
            style={{ color: colors.text }}
          >
            Your setup session has ended
          </Text>
          <Text
            className="mt-2 max-w-[340px] text-center font-figtree text-[15px] leading-6"
            style={{ color: colors.textMuted }}
          >
            Continue with Google again so we can securely confirm your email.
          </Text>
          <View className="mt-7 w-full">
            <AuthPrimaryButton
              label="Return to login"
              onPress={() => router.replace("/login")}
            />
          </View>
        </View>
      </AuthScreen>
    );
  }

  const handleSubmit = async () => {
    if (!applyValidation(currentValues) || isSubmitting) return;

    setError(null);
    setIsSubmitting(true);
    try {
      const session = await completeGoogleSignup({
        registrationToken: pendingSignup.registrationToken,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
        dateOfBirth: dateOfBirth.trim(),
        role: pendingSignup.role,
        acceptTerms: true,
      });
      const destination = await completeAuthenticatedSession(
        session,
        pendingSignup.returnTo,
      );
      clearSignup();
      router.replace(destination);
    } catch (submissionError) {
      setError(getErrorMessage(submissionError));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthScreen>
      <View className="flex-row items-center justify-between">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={12}
          onPress={goBack}
          className="h-11 w-11 items-center justify-center rounded-full border active:opacity-70"
          style={{
            borderColor: colors.border,
            backgroundColor: colors.surface,
          }}
        >
          <MaterialCommunityIcons
            name="arrow-left"
            size={23}
            color={colors.text}
          />
        </Pressable>
      </View>

      <View className="mt-8">
        <Text
          accessibilityRole="header"
          className="font-figtree-bold text-[32px] leading-[38px] tracking-[-0.8px]"
          style={{ color: colors.text }}
        >
          Finish setting up
        </Text>
        <Text
          className="mt-2 font-figtree text-[15px] leading-6"
          style={{ color: colors.textMuted }}
        >
          Google confirmed your email. Add the details your school needs to
          identify and support you.
        </Text>
      </View>

      <View
        className="mt-6 flex-row items-center rounded-3xl border px-4 py-4"
        style={{
          borderColor: colors.border,
          backgroundColor: colors.surface,
        }}
      >
        <View
          className="h-10 w-10 items-center justify-center rounded-full"
          style={{ backgroundColor: colors.verifiedSoft }}
        >
          <MaterialCommunityIcons
            name="google"
            size={21}
            color={colors.verified}
          />
        </View>
        <View className="ml-3 flex-1">
          <Text
            className="font-figtree-bold text-[11px] tracking-[1.2px]"
            style={{ color: colors.textSubtle }}
          >
            VERIFIED GOOGLE EMAIL
          </Text>
          <Text
            className="mt-1 font-figtree-semibold text-[15px]"
            numberOfLines={1}
            style={{ color: colors.text }}
          >
            {pendingSignup.profile.email}
          </Text>
        </View>
        <MaterialCommunityIcons
          name="check-decagram"
          size={23}
          color={colors.verified}
        />
      </View>

      <View className="mt-6 gap-4">
        <View className="flex-row gap-3">
          <View className="flex-1">
            <AuthField
              label="FIRST NAME"
              icon="account"
              autoCapitalize="words"
              autoComplete="given-name"
              value={firstName}
              onChangeText={(value) => {
                setFirstName(value);
                refreshValidation({ ...currentValues, firstName: value });
              }}
              error={fieldErrors.firstName}
            />
          </View>
          <View className="flex-1">
            <AuthField
              label="LAST NAME"
              icon="account-outline"
              autoCapitalize="words"
              autoComplete="family-name"
              value={lastName}
              onChangeText={(value) => {
                setLastName(value);
                refreshValidation({ ...currentValues, lastName: value });
              }}
              error={fieldErrors.lastName}
            />
          </View>
        </View>
        <AuthField
          label="PHONE NUMBER"
          icon="phone"
          autoComplete="tel"
          keyboardType="phone-pad"
          placeholder="+234 801 234 5678"
          value={phone}
          onChangeText={(value) => {
            setPhone(value);
            refreshValidation({ ...currentValues, phone: value });
          }}
          error={fieldErrors.phone}
        />
        <AuthDateOfBirthField
          value={dateOfBirth}
          error={fieldErrors.dateOfBirth}
          onChange={(value) => {
            setDateOfBirth(value);
            refreshValidation({ ...currentValues, dateOfBirth: value });
          }}
        />
      </View>

      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: acceptTerms }}
        onPress={() => {
          const nextAccepted = !acceptTerms;
          setAcceptTerms(nextAccepted);
          refreshValidation({ ...currentValues, acceptTerms: nextAccepted });
        }}
        className="mt-5 flex-row items-start active:opacity-70"
      >
        <View
          className="mt-0.5 h-5 w-5 items-center justify-center rounded-md border"
          style={{
            borderColor: fieldErrors.acceptTerms
              ? colors.error
              : acceptTerms
                ? colors.primary
                : colors.border,
            backgroundColor: acceptTerms ? colors.primary : colors.surface,
          }}
        >
          {acceptTerms ? (
            <MaterialCommunityIcons
              name="check"
              size={15}
              color={colors.onPrimary}
            />
          ) : null}
        </View>
        <Text
          className="ml-3 flex-1 font-figtree text-[13px] leading-5"
          style={{ color: colors.textMuted }}
        >
          I agree to the Terms of Service and Privacy Policy.
        </Text>
      </Pressable>
      <FormFieldError message={fieldErrors.acceptTerms} />

      {error ? (
        <View className="mt-4">
          <AuthFeedback
            tone="error"
            message={error}
            onDismiss={() => setError(null)}
          />
        </View>
      ) : null}

      <View className="mt-6">
        <AuthPrimaryButton
          label={isSubmitting ? "Creating account…" : "Complete setup"}
          loading={isSubmitting}
          showArrow
          onPress={handleSubmit}
        />
      </View>

      <Text
        className="mt-4 text-center font-figtree text-[12px] leading-5"
        style={{ color: colors.textSubtle }}
      >
        You are creating a {pendingSignup.role} account. Driving schools and
        instructors use their managed onboarding flows.
      </Text>
    </AuthScreen>
  );
}
