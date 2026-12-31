import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import {
  AuthField,
  AuthFooterLink,
  AuthPrimaryButton,
  AuthScreen,
} from "@/components/auth";
import { AppLogo } from "@/components/common/app-logo";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useSubmitValidation } from "@/hooks/use-submit-validation";
import { requestPasswordReset } from "@/lib/api";
import { isValidEmail } from "@/lib/auth/validation";
import type { FieldErrors } from "@/lib/forms/field-errors";
import { useSafeBack } from "@/lib/navigation/use-safe-back";
import type { ApiError } from "@/types";

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const goBack = useSafeBack("/login");
  const { colors } = useAppTheme();
  const { email: initialEmail } = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(initialEmail ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const { applyValidation, fieldErrors, refreshValidation } =
    useSubmitValidation((values: { email: string }) => {
      const errors: FieldErrors<"email"> = {};
      if (!values.email.trim()) {
        errors.email = "Enter your email address.";
      } else if (!isValidEmail(values.email)) {
        errors.email = "Enter a valid email address.";
      }
      return errors;
    });

  const sendResetCode = async () => {
    if (!applyValidation({ email }) || isSending) return;

    const normalizedEmail = email.trim().toLowerCase();
    setError(null);
    setIsSending(true);

    try {
      await requestPasswordReset(normalizedEmail);
      router.push({
        pathname: "/reset-password",
        params: { email: normalizedEmail },
      });
    } catch (caught) {
      setError(
        caught &&
          typeof caught === "object" &&
          "message" in caught &&
          typeof (caught as ApiError).message === "string"
          ? (caught as ApiError).message
          : "We could not send the reset code. Please try again.",
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <AuthScreen>
      <View className="flex-row items-center justify-between">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={8}
          onPress={goBack}
          className="h-12 w-12 items-center justify-center rounded-full border active:scale-[0.98] active:opacity-70"
          style={{
            borderColor: colors.border,
            backgroundColor: colors.surface,
          }}
        >
          <MaterialCommunityIcons
            name="arrow-left"
            size={20}
            color={colors.text}
          />
        </Pressable>
        <AppLogo height={46} />
      </View>

      <View className="mt-16">
        <View
          className="mb-8 h-16 w-16 items-center justify-center rounded-2xl"
          style={{ backgroundColor: colors.surfaceStrong }}
        >
          <MaterialCommunityIcons
            name="lock-reset"
            size={34}
            color={colors.primary}
          />
        </View>
        <Text
          accessibilityRole="header"
          className="font-figtree-bold text-[36px] leading-[43px]"
          style={{ color: colors.text }}
        >
          Forgot password?
        </Text>
        <Text
          className="mt-3 max-w-[420px] font-figtree text-[17px] leading-6"
          style={{ color: colors.textMuted }}
        >
          Enter the email address linked to your account and we’ll send you a
          six-digit verification code.
        </Text>
      </View>

      <View className="mt-12">
        <AuthField
          label="EMAIL ADDRESS"
          icon="email"
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          placeholder="name@example.com"
          returnKeyType="send"
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            setError(null);
            refreshValidation({ email: value });
          }}
          onSubmitEditing={() => void sendResetCode()}
          error={fieldErrors.email ?? error}
        />
      </View>

      <View className="mt-8">
        <AuthPrimaryButton
          label="Send OTP"
          showArrow
          loading={isSending}
          onPress={() => void sendResetCode()}
        />
      </View>

      <View className="mt-auto items-center pt-16">
        <AuthFooterLink
          prompt="Remembered your password?"
          action="Log in"
          onPress={() => router.replace("/login")}
        />
        <View className="mt-6 flex-row items-center gap-2">
          <MaterialCommunityIcons
            name="shield-check"
            size={14}
            color={colors.textFaint}
          />
          <Text
            className="font-figtree-bold text-[10px] tracking-[1.2px]"
            style={{ color: colors.textFaint }}
          >
            SECURE OTP VERIFICATION
          </Text>
        </View>
      </View>
    </AuthScreen>
  );
}
