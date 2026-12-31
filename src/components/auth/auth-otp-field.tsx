import { useEffect, useRef, useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { fontFamily } from "@/constants/fonts";
import { useAppTheme } from "@/hooks/use-app-theme";

const OTP_LENGTH = 6;

type AuthOtpFieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  error?: string | null;
  autoFocus?: boolean;
  editable?: boolean;
};

export function AuthOtpField({
  label,
  value,
  onChangeText,
  error,
  autoFocus = false,
  editable = true,
}: AuthOtpFieldProps) {
  const { colors } = useAppTheme();
  const inputRef = useRef<TextInput>(null);
  const [focused, setFocused] = useState(autoFocus);
  const [caretVisible, setCaretVisible] = useState(true);
  const digits = value.replace(/\D/g, "").slice(0, OTP_LENGTH);
  const activeIndex = Math.min(digits.length, OTP_LENGTH - 1);

  useEffect(() => {
    if (!focused) return;

    const timer = setInterval(() => {
      setCaretVisible((visible) => !visible);
    }, 530);

    return () => clearInterval(timer);
  }, [focused]);

  const handleChangeText = (nextValue: string) => {
    onChangeText(nextValue.replace(/\D/g, "").slice(0, OTP_LENGTH));
  };

  return (
    <View className="w-full">
      <Text
        className="mb-3 ml-1 font-figtree-bold text-[12px] tracking-[1.7px]"
        style={{ color: colors.text }}
      >
        {label}
      </Text>
      <Pressable
        onPress={() => inputRef.current?.focus()}
        className="relative w-full"
      >
        <View className="w-full flex-row items-center gap-2.5">
          {Array.from({ length: OTP_LENGTH }, (_, index) => {
            const digit = digits[index] ?? "";
            const isActive = focused && editable && index === activeIndex;
            const borderColor = error
              ? colors.error
              : isActive
                ? colors.primary
                : digit
                  ? colors.textSubtle
                  : colors.border;

            return (
              <View
                key={index}
                className="h-16 flex-1 items-center justify-center rounded-2xl border"
                style={{
                  backgroundColor: isActive
                    ? `${colors.primary}14`
                    : colors.surface,
                  borderColor,
                  borderWidth: isActive || error ? 1.5 : 1,
                }}
              >
                {digit ? (
                  <Text
                    className="text-[24px]"
                    style={{
                      color: colors.text,
                      fontFamily: fontFamily.figtreeBold,
                    }}
                  >
                    {digit}
                  </Text>
                ) : isActive && caretVisible ? (
                  <View
                    className="h-6 w-0.5 rounded-full"
                    style={{ backgroundColor: colors.primary }}
                  />
                ) : null}
              </View>
            );
          })}
        </View>
        <TextInput
          ref={inputRef}
          accessibilityLabel={label}
          autoComplete={Platform.OS === "android" ? "sms-otp" : "one-time-code"}
          autoCorrect={false}
          autoFocus={autoFocus}
          caretHidden
          editable={editable}
          importantForAutofill="yes"
          keyboardType="number-pad"
          maxLength={OTP_LENGTH}
          onBlur={() => setFocused(false)}
          onChangeText={handleChangeText}
          onFocus={() => {
            setFocused(true);
            setCaretVisible(true);
          }}
          spellCheck={false}
          textContentType="oneTimeCode"
          value={digits}
          style={styles.hiddenInput}
        />
      </Pressable>
      {error ? (
        <Text
          accessibilityRole="alert"
          className="ml-5 mt-2 font-figtree-medium text-[13px]"
          style={{ color: colors.error }}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hiddenInput: {
    ...StyleSheet.absoluteFill,
    color: "transparent",
    opacity: 0.02,
  },
});
