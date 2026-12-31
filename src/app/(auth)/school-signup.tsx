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
import { fontFamily } from "@/constants/fonts";
import { FormFieldError } from "@/components/common/form-field-error";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useSubmitValidation } from "@/hooks/use-submit-validation";
import { registerAccount } from "@/lib/api";
import {
  isStrongPassword,
  isValidEmail,
  isValidNigerianPhone,
  PASSWORD_REQUIREMENTS,
} from "@/lib/auth/validation";
import type { FieldErrors } from "@/lib/forms/field-errors";
import { useSafeBack } from "@/lib/navigation/use-safe-back";
import { useSchoolOperationsStore } from "@/store/school-operations.store";
import type { ApiError } from "@/types";

type SchoolSignupField =
  | "schoolName"
  | "adminName"
  | "email"
  | "phone"
  | "dateOfBirth"
  | "password"
  | "acceptTerms";

function validateSchoolSignup(values: {
  schoolName: string;
  adminName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  password: string;
  acceptTerms: boolean;
}): FieldErrors<SchoolSignupField> {
  const errors: FieldErrors<SchoolSignupField> = {};
  const parts = values.adminName.trim().split(/\s+/);
  const firstName = parts[0] ?? "";
  const lastName = parts.slice(1).join(" ");

  if (!values.schoolName.trim()) {
    errors.schoolName = "Enter the registered school name.";
  }
  if (!values.adminName.trim()) {
    errors.adminName = "Enter the administrator's full name.";
  } else if (firstName.length < 2 || lastName.length < 2) {
    errors.adminName = "Enter both a first name and a last name.";
  }
  if (!values.email.trim()) {
    errors.email = "Enter the operations email address.";
  } else if (!isValidEmail(values.email)) {
    errors.email = "Enter a valid email address.";
  }
  if (!values.phone.trim()) {
    errors.phone = "Enter the school phone number.";
  } else if (!isValidNigerianPhone(values.phone)) {
    errors.phone = "Enter a valid Nigerian phone number.";
  }
  if (!values.dateOfBirth) {
    errors.dateOfBirth = "Select the administrator's date of birth.";
  }
  if (!values.password) {
    errors.password = "Create a password.";
  } else if (!isStrongPassword(values.password)) {
    errors.password = PASSWORD_REQUIREMENTS;
  }
  if (!values.acceptTerms) {
    errors.acceptTerms = "Accept the Terms of Service and Privacy Policy.";
  }

  return errors;
}

export default function SchoolSignupScreen() {
  const router = useRouter();
  const goBack = useSafeBack("/welcome");
  const { colors } = useAppTheme();
  const beginOnboarding = useSchoolOperationsStore(
    (state) => state.beginSchoolOnboarding,
  );
  const [schoolName, setSchoolName] = useState("");
  const [adminName, setAdminName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [password, setPassword] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { applyValidation, fieldErrors, refreshValidation } =
    useSubmitValidation(validateSchoolSignup);
  const currentValues = {
    schoolName,
    adminName,
    email,
    phone,
    dateOfBirth,
    password,
    acceptTerms,
  };

  const createApplication = async () => {
    if (!applyValidation(currentValues) || isSubmitting) return;
    const adminNameParts = adminName.trim().split(/\s+/);
    const firstName = adminNameParts[0] ?? "";
    const lastName = adminNameParts.slice(1).join(" ");
    setError(null);
    setIsSubmitting(true);

    try {
      await registerAccount({
        firstName,
        lastName,
        email: email.trim(),
        phone: phone.trim(),
        password,
        dateOfBirth: dateOfBirth.trim(),
        acceptTerms: true,
        role: "driving_school",
      });
      beginOnboarding({ schoolName, adminName, email, phone });
      router.push({
        pathname: "/verify-email",
        params: { email: email.trim(), returnTo: "/school/onboarding" },
      });
    } catch (caught) {
      setError(
        caught &&
          typeof caught === "object" &&
          "message" in caught &&
          typeof (caught as ApiError).message === "string"
          ? (caught as ApiError).message
          : "We could not create the school administrator account.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthScreen>
      <View className="flex-row items-center">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={goBack}
          className="h-11 w-11 items-center justify-center rounded-full border"
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
          }}
        >
          <MaterialCommunityIcons
            name="arrow-left"
            size={20}
            color={colors.text}
          />
        </Pressable>
      </View>
      <View className="mt-10">
        <Text
          className="text-[10px] uppercase tracking-[2px]"
          style={{
            color: colors.textMuted,
            fontFamily: fontFamily.figtreeBold,
          }}
        >
          School application
        </Text>
        <Text
          accessibilityRole="header"
          className="mt-2 text-[32px] leading-9"
          style={{ color: colors.text, fontFamily: fontFamily.figtreeBold }}
        >
          Register your driving school
        </Text>
        <Text
          className="mt-3 text-[14px] leading-5"
          style={{
            color: colors.textMuted,
            fontFamily: fontFamily.figtreeMedium,
          }}
        >
          Create the accountable administrator account, then complete identity
          and document verification.
        </Text>
      </View>
      <View className="mt-8 gap-4">
        <AuthField
          label="REGISTERED SCHOOL NAME"
          icon="school"
          value={schoolName}
          onChangeText={(value) => {
            setSchoolName(value);
            refreshValidation({ ...currentValues, schoolName: value });
          }}
          autoCapitalize="words"
          error={fieldErrors.schoolName}
        />
        <AuthField
          label="ADMINISTRATOR NAME"
          icon="account-tie"
          value={adminName}
          onChangeText={(value) => {
            setAdminName(value);
            refreshValidation({ ...currentValues, adminName: value });
          }}
          autoCapitalize="words"
          autoComplete="name"
          error={fieldErrors.adminName}
        />
        <AuthField
          label="OPERATIONS EMAIL"
          icon="email"
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            refreshValidation({ ...currentValues, email: value });
          }}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          error={fieldErrors.email}
        />
        <AuthField
          label="PHONE NUMBER"
          icon="phone"
          value={phone}
          onChangeText={(value) => {
            setPhone(value);
            refreshValidation({ ...currentValues, phone: value });
          }}
          autoComplete="tel"
          keyboardType="phone-pad"
          error={fieldErrors.phone}
        />
        <AuthDateOfBirthField
          label="ADMINISTRATOR DATE OF BIRTH"
          value={dateOfBirth}
          error={fieldErrors.dateOfBirth}
          onChange={(value) => {
            setDateOfBirth(value);
            refreshValidation({ ...currentValues, dateOfBirth: value });
          }}
        />
        <AuthField
          label="CREATE PASSWORD"
          icon="lock"
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            refreshValidation({ ...currentValues, password: value });
          }}
          isPassword
          autoCapitalize="none"
          autoComplete="new-password"
          error={fieldErrors.password}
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
          className="ml-3 flex-1 text-[12px] leading-5"
          style={{
            color: colors.textMuted,
            fontFamily: fontFamily.figtree,
          }}
        >
          I agree to the Terms of Service and Privacy Policy as the accountable
          school administrator.
        </Text>
      </Pressable>
      <FormFieldError message={fieldErrors.acceptTerms} />
      <View className="mt-8">
        <AuthPrimaryButton
          label="Start school verification"
          loading={isSubmitting}
          onPress={() => void createApplication()}
        />
      </View>
      {error ? (
        <View className="mt-4">
          <AuthFeedback
            tone="error"
            message={error}
            onDismiss={() => setError(null)}
          />
        </View>
      ) : null}
      <Text
        className="mt-5 text-center text-[11px] leading-4"
        style={{ color: colors.textMuted, fontFamily: fontFamily.figtree }}
      >
        Creating an account does not make the school public. Operations unlock
        only after verification approval.
      </Text>
    </AuthScreen>
  );
}
