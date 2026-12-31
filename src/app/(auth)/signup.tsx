import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import {
  AuthDateOfBirthField,
  AuthDivider,
  AuthFeedback,
  AuthField,
  GoogleAuthButton,
  AuthPrimaryButton,
  AuthScreen,
} from "@/components/auth";
import { FormFieldError } from "@/components/common/form-field-error";
import { useGoogleAuth } from "@/features/auth";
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
import type { ApiError } from "@/types";

type SignupField =
  | "fullName"
  | "email"
  | "phone"
  | "dateOfBirth"
  | "password"
  | "acceptTerms";

function splitName(fullName: string) {
  const parts = fullName.trim().split(/\s+/);
  return {
    firstName: parts[0] ?? "",
    lastName: parts.slice(1).join(" "),
  };
}

function validateSignup(values: {
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  password: string;
  acceptTerms: boolean;
}): FieldErrors<SignupField> {
  const errors: FieldErrors<SignupField> = {};
  const { firstName, lastName } = splitName(values.fullName);

  if (!values.fullName.trim()) {
    errors.fullName = "Enter your full name.";
  } else if (firstName.length < 2 || lastName.length < 2) {
    errors.fullName = "Enter both a first name and a last name.";
  }

  if (!values.email.trim()) {
    errors.email = "Enter your email address.";
  } else if (!isValidEmail(values.email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!values.phone.trim()) {
    errors.phone = "Enter your phone number.";
  } else if (!isValidNigerianPhone(values.phone)) {
    errors.phone = "Enter a valid Nigerian phone number.";
  }

  if (!values.dateOfBirth) {
    errors.dateOfBirth = "Select your date of birth.";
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

export default function SignupScreen() {
  const router = useRouter();
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();
  const { colors } = useAppTheme();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [password, setPassword] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [signupError, setSignupError] = useState<string | null>(null);
  const [isSigningUp, setIsSigningUp] = useState(false);
  const { continueWithGoogle, googleError, isGoogleLoading } = useGoogleAuth(
    "learner",
    returnTo,
  );
  const { applyValidation, fieldErrors, refreshValidation } =
    useSubmitValidation(validateSignup);

  const currentValues = {
    fullName,
    email,
    phone,
    dateOfBirth,
    password,
    acceptTerms,
  };

  const handleCreateAccount = async () => {
    if (!applyValidation(currentValues) || isSigningUp) return;

    setSignupError(null);
    setIsSigningUp(true);

    try {
      await registerAccount({
        ...splitName(fullName),
        email: email.trim(),
        phone: phone.trim(),
        dateOfBirth: dateOfBirth.trim(),
        password,
        acceptTerms: true,
        role: "learner",
      });
      router.push({
        pathname: "/verify-email",
        params: {
          email: email.trim(),
          ...(typeof returnTo === "string" ? { returnTo } : {}),
        },
      });
    } catch (error) {
      setSignupError(
        error &&
          typeof error === "object" &&
          "message" in error &&
          typeof (error as ApiError).message === "string"
          ? (error as ApiError).message
          : "We could not create your account. Please try again.",
      );
    } finally {
      setIsSigningUp(false);
    }
  };

  return (
    <AuthScreen contentClassName="justify-between">
      <View>
        <View>
          <Text
            accessibilityRole="header"
            className="font-figtree-bold text-[30px] leading-[36px]"
            style={{ color: colors.text }}
          >
            Create your account
          </Text>
          <Text
            className="mt-1 font-figtree-medium text-[14px]"
            style={{ color: colors.primary }}
          >
            Start learning with an approved driving school.
          </Text>
        </View>

        <View className="mt-5 gap-3">
          <AuthField
            label="FULL NAME"
            icon="account"
            autoCapitalize="words"
            autoComplete="name"
            placeholder="Enter your full name"
            returnKeyType="next"
            value={fullName}
            onChangeText={(value) => {
              setFullName(value);
              refreshValidation({ ...currentValues, fullName: value });
            }}
            error={fieldErrors.fullName}
          />
          <AuthField
            label="EMAIL ADDRESS"
            icon="email"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            placeholder="name@example.com"
            returnKeyType="next"
            value={email}
            onChangeText={(value) => {
              setEmail(value);
              refreshValidation({ ...currentValues, email: value });
            }}
            error={fieldErrors.email}
          />
          <AuthField
            label="PHONE NUMBER"
            icon="phone"
            autoComplete="tel"
            keyboardType="phone-pad"
            placeholder="+234 000 000 0000"
            returnKeyType="next"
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
          <AuthField
            label="CREATE PASSWORD"
            icon="lock"
            isPassword
            autoCapitalize="none"
            autoComplete="new-password"
            placeholder="••••••••"
            value={password}
            onChangeText={(value) => {
              setPassword(value);
              refreshValidation({ ...currentValues, password: value });
            }}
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
          className="mt-4 flex-row items-start active:opacity-70"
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
            className="ml-3 flex-1 font-figtree text-[12px] leading-5"
            style={{ color: colors.textMuted }}
          >
            I agree to the Terms of Service and Privacy Policy.
          </Text>
        </Pressable>
        <FormFieldError message={fieldErrors.acceptTerms} />

        <View className="mt-5">
          <AuthPrimaryButton
            label="Create Account"
            loading={isSigningUp}
            onPress={() => void handleCreateAccount()}
          />
        </View>

        {signupError ? (
          <View className="mt-3">
            <AuthFeedback
              tone="error"
              message={signupError}
              onDismiss={() => setSignupError(null)}
            />
          </View>
        ) : null}

        <View className="mb-4 mt-5">
          <AuthDivider />
        </View>
        <GoogleAuthButton
          onPress={continueWithGoogle}
          loading={isGoogleLoading}
        />
        {googleError ? (
          <View className="mt-3">
            <AuthFeedback tone="error" message={googleError} />
          </View>
        ) : null}
      </View>

      <View className="items-center gap-3 pt-4">
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push("/school-signup")}
          className="active:opacity-60"
        >
          <Text
            className="font-figtree-semibold text-[14px]"
            style={{ color: colors.primary }}
          >
            Register a driving school
          </Text>
        </Pressable>
        <View className="flex-row flex-wrap items-center justify-center">
          <Text
            className="font-figtree text-[15px]"
            style={{ color: colors.text }}
          >
            Already have an account?{" "}
          </Text>
          <Pressable
            accessibilityRole="link"
            onPress={() =>
              router.replace({
                pathname: "/login",
                params: typeof returnTo === "string" ? { returnTo } : undefined,
              })
            }
            className="active:opacity-60"
          >
            <Text
              className="font-figtree-semibold text-[15px]"
              style={{ color: colors.primary }}
            >
              Log in
            </Text>
          </Pressable>
        </View>
      </View>
    </AuthScreen>
  );
}
