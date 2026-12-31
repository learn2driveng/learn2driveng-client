import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import {
  AuthFeedback,
  AuthOtpField,
  AuthPrimaryButton,
  AuthScreen,
} from "@/components/auth";
import { AppLogo } from "@/components/common/app-logo";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useOtpResendCountdown } from "@/hooks/use-otp-resend-countdown";
import { useSubmitValidation } from "@/hooks/use-submit-validation";
import type { FieldErrors } from "@/lib/forms/field-errors";
import { completeAuthenticatedSession } from "@/features/auth";
import { resendVerificationOtp, verifyEmailOtp } from "@/lib/api";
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

export default function VerifyEmailScreen() {
  const router = useRouter();
  const goBack = useSafeBack("/signup");
  const { colors } = useAppTheme();
  const { email, returnTo } = useLocalSearchParams<{
    email?: string;
    returnTo?: string;
  }>();
  const beginMfaChallenge = useMfaStore((state) => state.beginChallenge);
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
        errors.otp = "Enter the six-digit verification code.";
      } else if (values.otp.length !== 6) {
        errors.otp = "Enter the complete six-digit code.";
      }
      return errors;
    });

  if (!email) {
    return (
      <AuthScreen contentClassName="justify-center">
        <View className="items-center">
          <AppLogo height={52} />
          <Text
            accessibilityRole="header"
            className="mt-7 text-center font-figtree-bold text-[26px]"
            style={{ color: colors.text }}
          >
            Verification session unavailable
          </Text>
          <Text
            className="mt-2 text-center font-figtree text-[14px] leading-6"
            style={{ color: colors.textMuted }}
          >
            Start account creation again so we know which email to verify.
          </Text>
          <View className="mt-7 w-full">
            <AuthPrimaryButton
              label="Return to sign up"
              onPress={() => router.replace("/signup")}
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
      const result = await verifyEmailOtp(email, otp);
      if (result.status === "authenticated") {
        const destination = await completeAuthenticatedSession(
          result,
          typeof returnTo === "string" ? returnTo : undefined,
        );
        router.replace(destination);
        return;
      }
      beginMfaChallenge({
        ...result,
        returnTo: typeof returnTo === "string" ? returnTo : undefined,
      });
      router.replace("/verify-mfa");
    } catch (caught) {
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
      const result = await resendVerificationOtp(email);
      setMessage(result.message);
      restartCountdown();
    } catch (caught) {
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
          Verify your email
        </Text>
        <Text
          className="mt-2 font-figtree text-[14px] leading-6"
          style={{ color: colors.textMuted }}
        >
          Enter the six-digit code sent to {email}. The code expires in 10
          minutes. If it is not in your inbox, check spam or junk.
        </Text>
      </View>

      <View className="mt-8">
        <AuthOtpField
          label="VERIFICATION CODE"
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
