import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import {
  AuthFeedback,
  AuthOtpField,
  AuthPrimaryButton,
  AuthScreen,
} from "@/components/auth";
import { AppLogo } from "@/components/common/app-logo";
import { completeAuthenticatedSession } from "@/features/auth";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useOtpResendCountdown } from "@/hooks/use-otp-resend-countdown";
import { useSubmitValidation } from "@/hooks/use-submit-validation";
import type { FieldErrors } from "@/lib/forms/field-errors";
import { resendLoginMfa, verifyLoginMfa } from "@/lib/api";
import { useSafeBack } from "@/lib/navigation/use-safe-back";
import { useMfaStore } from "@/store/mfa.store";
import type { ApiError } from "@/types";

function getErrorMessage(error: unknown, fallback: string) {
  return error &&
    typeof error === "object" &&
    "message" in error &&
    typeof (error as ApiError).message === "string"
    ? (error as ApiError).message
    : fallback;
}

export default function VerifyMfaScreen() {
  const router = useRouter();
  const goBack = useSafeBack("/login");
  const { colors } = useAppTheme();
  const pendingChallenge = useMfaStore((state) => state.pendingChallenge);
  const clearChallenge = useMfaStore((state) => state.clearChallenge);
  const [otp, setOtp] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { secondsRemaining, canResend, restartCountdown } =
    useOtpResendCountdown();
  const { applyValidation, fieldErrors, refreshValidation } =
    useSubmitValidation((values: { otp: string }) => {
      const errors: FieldErrors<"otp"> = {};
      if (!values.otp) {
        errors.otp = "Enter the six-digit sign-in code.";
      } else if (values.otp.length !== 6) {
        errors.otp = "Enter the complete six-digit code.";
      }
      return errors;
    });

  if (!pendingChallenge) {
    return (
      <AuthScreen contentClassName="justify-center">
        <View className="items-center">
          <AppLogo height={52} />
          <Text
            accessibilityRole="header"
            className="mt-7 text-center font-figtree-bold text-[26px]"
            style={{ color: colors.text }}
          >
            Sign-in session unavailable
          </Text>
          <Text
            className="mt-2 text-center font-figtree text-[14px] leading-6"
            style={{ color: colors.textMuted }}
          >
            Sign in again so we can send a new verification code.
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

  const verify = async () => {
    if (!applyValidation({ otp }) || isVerifying) return;

    setError(null);
    setMessage(null);
    setIsVerifying(true);

    try {
      const session = await verifyLoginMfa(pendingChallenge.mfaToken, otp);
      const destination = await completeAuthenticatedSession(
        session,
        pendingChallenge.returnTo,
      );
      router.replace(destination);
    } catch (caught) {
      const code =
        caught && typeof caught === "object" && "code" in caught
          ? (caught as ApiError).code
          : undefined;

      if (code === "MFA_SESSION_EXPIRED") {
        clearChallenge();
        router.replace("/login");
        return;
      }

      setError(
        getErrorMessage(
          caught,
          "We could not verify that code. Check it and try again.",
        ),
      );
    } finally {
      setIsVerifying(false);
    }
  };

  const resend = async () => {
    if (!canResend || isResending) return;

    setError(null);
    setMessage(null);
    setIsResending(true);

    try {
      const result = await resendLoginMfa(pendingChallenge.mfaToken);
      setMessage(result.message);
      restartCountdown();
    } catch (caught) {
      const code =
        caught && typeof caught === "object" && "code" in caught
          ? (caught as ApiError).code
          : undefined;

      if (code === "MFA_SESSION_EXPIRED") {
        clearChallenge();
        router.replace("/login");
        return;
      }

      setError(
        getErrorMessage(
          caught,
          "We could not resend the code. Please try again.",
        ),
      );
    } finally {
      setIsResending(false);
    }
  };

  return (
    <AuthScreen>
      <View className="flex-row items-center justify-between">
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
            size={21}
            color={colors.text}
          />
        </Pressable>
        <AppLogo height={44} />
        <View className="h-11 w-11" />
      </View>

      <View className="mt-12">
        <Text
          accessibilityRole="header"
          className="font-figtree-bold text-[32px] leading-[38px]"
          style={{ color: colors.text }}
        >
          Confirm it is you
        </Text>
        <Text
          className="mt-2 font-figtree text-[14px] leading-6"
          style={{ color: colors.textMuted }}
        >
          Enter the six-digit sign-in code sent to {pendingChallenge.email}.
          The code expires in 10 minutes. If it is not in your inbox, check
          spam or junk.
        </Text>
      </View>

      <View className="mt-8">
        <AuthOtpField
          label="SIGN-IN CODE"
          autoFocus
          value={otp}
          onChangeText={(nextOtp) => {
            setOtp(nextOtp);
            setError(null);
            refreshValidation({ otp: nextOtp });
          }}
          error={fieldErrors.otp}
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
      {message ? (
        <View className="mt-4">
          <AuthFeedback
            tone="success"
            message={message}
            onDismiss={() => setMessage(null)}
          />
        </View>
      ) : null}

      <View className="mt-7">
        <AuthPrimaryButton
          label="Verify and continue"
          loading={isVerifying}
          onPress={() => void verify()}
        />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !canResend || isResending }}
        disabled={!canResend || isResending}
        onPress={() => void resend()}
        className="mt-5 self-center px-4 py-2 active:opacity-60"
      >
        <Text
          className="font-figtree-semibold text-[14px]"
          style={{ color: canResend ? colors.primary : colors.textMuted }}
        >
          {isResending
            ? "Sending…"
            : canResend
              ? "Resend OTP"
              : `Resend OTP in ${secondsRemaining}s`}
        </Text>
      </Pressable>
    </AuthScreen>
  );
}
