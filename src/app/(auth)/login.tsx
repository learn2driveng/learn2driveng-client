import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import {
  AuthDivider,
  AuthFeedback,
  AuthField,
  GoogleAuthButton,
  AuthPrimaryButton,
  AuthScreen,
} from "@/components/auth";
import { useGoogleAuth } from "@/features/auth";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useSubmitValidation } from "@/hooks/use-submit-validation";
import { signInWithPassword } from "@/lib/api";
import { isValidEmail } from "@/lib/auth/validation";
import type { FieldErrors } from "@/lib/forms/field-errors";
import { useGoogleAuthStore } from "@/store/google-auth.store";
import { useMfaStore } from "@/store/mfa.store";
import type { ApiError } from "@/types";

export default function LoginScreen() {
  const router = useRouter();
  const { passwordReset, returnTo } = useLocalSearchParams<{
    passwordReset?: string;
    returnTo?: string;
  }>();
  const pendingGoogleLink = useGoogleAuthStore((state) => state.pendingLink);
  const clearGoogleLink = useGoogleAuthStore((state) => state.clearLink);
  const beginMfaChallenge = useMfaStore((state) => state.beginChallenge);
  const { colors } = useAppTheme();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPasswordResetMessage, setShowPasswordResetMessage] = useState(
    passwordReset === "true",
  );
  const [loginError, setLoginError] = useState<ApiError | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const { continueWithGoogle, googleError, isGoogleLoading } = useGoogleAuth(
    "learner",
    returnTo,
  );
  const googleLinkEmail = pendingGoogleLink?.profile.email;
  const signInIdentifier = googleLinkEmail ?? identifier.trim();
  const { applyValidation, fieldErrors, refreshValidation } =
    useSubmitValidation(
      (values: { identifier: string; password: string }) => {
        const errors: FieldErrors<"identifier" | "password"> = {};
        if (!googleLinkEmail && !values.identifier.trim()) {
          errors.identifier = "Enter your email or phone number.";
        }
        if (!values.password) {
          errors.password = "Enter your password.";
        }
        return errors;
      },
    );
  const isCheckoutFlow =
    typeof returnTo === "string" && returnTo.startsWith("/checkout/");
  const verificationEmail =
    typeof loginError?.details?.email === "string"
      ? loginError.details.email
      : googleLinkEmail
        ? googleLinkEmail
        : isValidEmail(identifier)
          ? identifier.trim().toLowerCase()
          : null;

  const handleLogin = async () => {
    if (
      !applyValidation({
        identifier: signInIdentifier,
        password,
      })
    ) {
      return;
    }

    setLoginError(null);
    setIsLoggingIn(true);

    try {
      const result = await signInWithPassword({
        identifier: signInIdentifier,
        password,
      });
      if (result.status === "email_verification_required") {
        router.push({
          pathname: "/verify-email",
          params: {
            email: result.email,
            ...(typeof returnTo === "string" ? { returnTo } : {}),
          },
        });
        return;
      }
      beginMfaChallenge({
        ...result,
        returnTo:
          (typeof returnTo === "string" ? returnTo : undefined) ??
          pendingGoogleLink?.returnTo,
      });
      router.push("/verify-mfa");
    } catch (error) {
      setLoginError(
        error &&
          typeof error === "object" &&
          "message" in error &&
          typeof (error as ApiError).message === "string"
          ? (error as ApiError)
          : {
              message: "We could not sign you in. Please try again.",
              statusCode: 0,
            },
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <AuthScreen contentClassName="justify-between">
      <View>
        <View>
          <Text
            accessibilityRole="header"
            className="font-figtree-bold text-[36px] leading-[42px]"
            style={{ color: colors.text }}
          >
            {pendingGoogleLink ? "Connect Google" : "Welcome!"}
          </Text>
          <Text
            className="mt-2 font-figtree text-[15px]"
            style={{ color: colors.primary }}
          >
            {pendingGoogleLink
              ? "This email already has a Learn2Drive account. Sign in once to connect Google to it."
              : isCheckoutFlow
                ? "Sign in to continue with your package"
                : "Sign in to continue your driving journey"}
          </Text>
          {showPasswordResetMessage ? (
            <View className="mt-4">
              <AuthFeedback
                tone="success"
                message="Password updated. Sign in with your new password."
                onDismiss={() => setShowPasswordResetMessage(false)}
              />
            </View>
          ) : null}
        </View>

        <View className="mt-8 gap-4">
          <View>
            {googleLinkEmail ? (
              <AuthField
                label="GOOGLE EMAIL"
                icon="email"
                value={googleLinkEmail}
                editable={false}
                selectTextOnFocus={false}
              />
            ) : (
              <AuthField
                label="EMAIL OR PHONE NUMBER"
                icon="email"
                autoCapitalize="none"
                placeholder="alex.jordan@safety.com"
                returnKeyType="next"
                value={identifier}
                onChangeText={(value) => {
                  setIdentifier(value);
                  setLoginError(null);
                  refreshValidation({
                    identifier: value,
                    password,
                  });
                }}
                error={fieldErrors.identifier}
              />
            )}
            {loginError?.code === "EMAIL_NOT_VERIFIED" && verificationEmail ? (
              <Pressable
                accessibilityRole="button"
                className="ml-5 mt-2 self-start active:opacity-60"
                onPress={() =>
                  router.push({
                    pathname: "/verify-email",
                    params: {
                      email: verificationEmail,
                      ...(typeof returnTo === "string" ? { returnTo } : {}),
                    },
                  })
                }
              >
                <Text
                  className="font-figtree-semibold text-[13px]"
                  style={{ color: colors.primary }}
                >
                  Verify email
                </Text>
              </Pressable>
            ) : null}
          </View>
          <View>
            <AuthField
              label="PASSWORD"
              icon="lock"
              isPassword
              autoCapitalize="none"
              autoComplete="current-password"
              placeholder="••••••••••"
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                setLoginError(null);
                refreshValidation({
                  identifier: signInIdentifier,
                  password: value,
                });
              }}
              onSubmitEditing={() => void handleLogin()}
              error={fieldErrors.password}
            />
            <Pressable
              accessibilityRole="button"
              className="mt-3 self-end active:opacity-60"
              onPress={() =>
                router.push({
                  pathname: "/forgot-password",
                  params: isValidEmail(signInIdentifier)
                    ? { email: signInIdentifier.toLowerCase() }
                    : undefined,
                })
              }
            >
              <Text
                className="font-figtree-semibold text-[14px]"
                style={{ color: colors.primary }}
              >
                FORGOT PASSWORD?
              </Text>
            </Pressable>
          </View>
        </View>

        <View className="mt-6">
          <AuthPrimaryButton
            label={
              pendingGoogleLink
                ? "CONNECT GOOGLE & CONTINUE"
                : isCheckoutFlow
                  ? "CONTINUE TO PAYMENT"
                  : "LOGIN TO DASHBOARD"
            }
            showArrow
            loading={isLoggingIn}
            onPress={() => void handleLogin()}
          />
        </View>

        {loginError ? (
          <View className="mt-4">
            <AuthFeedback
              tone="error"
              message={loginError.message}
              onDismiss={() => setLoginError(null)}
            />
          </View>
        ) : null}

        {!pendingGoogleLink ? (
          <>
            <View className="mb-6 mt-8">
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
          </>
        ) : null}
      </View>

      <View className="items-center pt-6">
        {pendingGoogleLink ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              clearGoogleLink();
              router.replace({
                pathname: "/signup",
                params: typeof returnTo === "string" ? { returnTo } : undefined,
              });
            }}
            className="active:opacity-60"
          >
            <Text
              className="font-figtree-semibold text-[14px]"
              style={{ color: colors.primary }}
            >
              Use another Google account
            </Text>
          </Pressable>
        ) : (
          <View className="flex-row flex-wrap items-center justify-center">
            <Text
              className="font-figtree text-[15px]"
              style={{ color: colors.textMuted }}
            >
              Don’t have an account?{" "}
            </Text>
            <Pressable
              accessibilityRole="link"
              onPress={() =>
                router.push({
                  pathname: "/signup",
                  params: typeof returnTo === "string" ? { returnTo } : undefined,
                })
              }
              className="active:opacity-60"
            >
              <Text
                className="font-figtree-semibold text-[15px]"
                style={{ color: colors.primary }}
              >
                Sign Up
              </Text>
            </Pressable>
          </View>
        )}
        {!pendingGoogleLink ? (
          <View className="mt-3 flex-row items-center gap-2">
            <MaterialCommunityIcons
              name="shield-check"
              size={14}
              color={colors.textFaint}
            />
            <Text
              className="font-figtree-bold text-[10px] tracking-[1.2px]"
              style={{ color: colors.textFaint }}
            >
              PROTECTED ACCOUNT SESSION
            </Text>
          </View>
        ) : null}
      </View>
    </AuthScreen>
  );
}
