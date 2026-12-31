import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { FormField } from "@/components/common/form-field";
import { DashboardPageHeader, DashboardScreen } from "@/components/dashboard";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useSubmitValidation } from "@/hooks/use-submit-validation";
import { useSafeBack } from "@/lib/navigation/use-safe-back";
import {
  createSupportRequest,
  type SupportRequestContext,
} from "@/lib/api/support";
import { requiredText, type FieldErrors } from "@/lib/forms/field-errors";
import type { ApiError } from "@/types";

type SupportRequestScreenProps = {
  backHref?: "/student/profile/help" | "/instructor/profile/help";
};

type SupportField = "subject" | "message";

function validateSupport(values: {
  subject: string;
  message: string;
}): FieldErrors<SupportField> {
  const errors: FieldErrors<SupportField> = {};
  const subjectError = requiredText(
    values.subject,
    "Enter a subject.",
    3,
    "Enter a subject with at least 3 characters.",
  );
  if (subjectError) errors.subject = subjectError;
  const messageError = requiredText(
    values.message,
    "Enter the details of your request.",
    10,
    "Enter at least 10 characters so we can investigate.",
  );
  if (messageError) errors.message = messageError;
  return errors;
}

export function SupportRequestScreen({ backHref }: SupportRequestScreenProps) {
  const router = useRouter();
  const goBack = useSafeBack();
  const { colors } = useAppTheme();
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const isProblemReport = mode === "report";
  const isSchoolRequest = mode === "school";
  const isPaymentRequest = mode === "payment";
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { applyValidation, fieldErrors, refreshValidation } =
    useSubmitValidation(validateSupport);

  const submit = async () => {
    if (submitting) return;
    if (!applyValidation({ subject, message })) return;
    setSubmitting(true);
    setError(null);
    try {
      const context: SupportRequestContext = isProblemReport
        ? "problem"
        : isSchoolRequest
          ? "school"
          : isPaymentRequest
            ? "payment"
            : "support";
      await createSupportRequest({
        context,
        subject: subject.trim(),
        message: message.trim(),
      });
      setSubmitted(true);
    } catch (caught) {
      setError(
        caught && typeof caught === "object" && "message" in caught
          ? (caught as ApiError).message
          : "The request could not be submitted. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <DashboardScreen>
        <View className="items-center pt-12">
          <View
            className="h-24 w-24 items-center justify-center rounded-full"
            style={{ backgroundColor: colors.successSoft }}
          >
            <MaterialCommunityIcons
              name="check-circle-outline"
              size={46}
              color={colors.success}
            />
          </View>
          <Text
            accessibilityRole="header"
            accessibilityLiveRegion="polite"
            className="mt-7 text-center font-figtree-bold text-[27px]"
            style={{ color: colors.text }}
          >
            {isProblemReport ? "Problem report sent" : "Support request sent"}
          </Text>
          <Text
            className="mt-3 max-w-[320px] text-center font-figtree text-[14px] leading-6"
            style={{ color: colors.textMuted }}
          >
            Your request has been recorded. Support can now review it and follow
            up using your account details.
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => (backHref ? router.replace(backHref) : goBack())}
          className="mt-10 h-14 items-center justify-center rounded-2xl active:opacity-80"
          style={{ backgroundColor: colors.primary }}
        >
          <Text
            className="font-figtree-bold text-[15px]"
            style={{ color: colors.onPrimary }}
          >
            {backHref ? "Back to help" : "Go back"}
          </Text>
        </Pressable>
      </DashboardScreen>
    );
  }

  return (
    <DashboardScreen>
      <DashboardPageHeader
        title={
          isProblemReport
            ? "Report a problem"
            : isSchoolRequest
              ? "Contact your school"
              : isPaymentRequest
                ? "Payment support"
                : "Contact support"
        }
      />
      <Text
        className="mt-3 font-figtree text-[14px] leading-5"
        style={{ color: colors.textMuted }}
      >
        {isProblemReport
          ? "Describe what happened and what you expected to see."
          : isSchoolRequest
            ? "Tell your school what you need help with."
            : "Tell us what you need help with and provide enough detail to investigate."}
      </Text>

      <View className="mt-8 gap-6">
        <FormField
          label="Subject"
          value={subject}
          error={fieldErrors.subject}
          placeholder={
            isProblemReport
              ? "Briefly describe the problem"
              : "What do you need help with?"
          }
          onChangeText={(value) => {
            setSubject(value);
            refreshValidation({ subject: value, message });
          }}
        />
        <FormField
          label="Details"
          value={message}
          error={fieldErrors.message}
          placeholder="Add the details here"
          multiline
          onChangeText={(value) => {
            setMessage(value);
            refreshValidation({ subject, message: value });
          }}
        />
      </View>

      <View
        className="mt-5 flex-row items-start gap-3 rounded-2xl p-4"
        style={{ backgroundColor: colors.surfaceStrong }}
      >
        <MaterialCommunityIcons
          name="information-outline"
          size={19}
          color={colors.textMuted}
        />
        <Text
          className="flex-1 font-figtree text-[12px] leading-5"
          style={{ color: colors.textMuted }}
        >
          Your request is securely attached to your account so the support team
          can investigate and follow up.
        </Text>
      </View>

      {error ? (
        <Text
          accessibilityLiveRegion="polite"
          className="mt-4 font-figtree-semibold text-[12px] leading-5"
          style={{ color: colors.error }}
        >
          {error}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{
          disabled: submitting,
          busy: submitting,
        }}
        disabled={submitting}
        onPress={() => void submit()}
        className="mt-7 h-14 items-center justify-center rounded-2xl active:opacity-80"
        style={{
          backgroundColor: submitting ? colors.surfaceStrong : colors.primary,
        }}
      >
        {submitting ? (
          <ActivityIndicator color={colors.onPrimary} />
        ) : (
          <Text
            className="font-figtree-bold text-[15px]"
            style={{ color: colors.onPrimary }}
          >
            {isProblemReport ? "Submit report" : "Submit request"}
          </Text>
        )}
      </Pressable>
    </DashboardScreen>
  );
}
