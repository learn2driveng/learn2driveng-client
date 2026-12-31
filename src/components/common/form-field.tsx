import {
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type TextInputProps,
} from "react-native";

import { FormFieldError } from "@/components/common/form-field-error";
import { fontFamily } from "@/constants/fonts";
import { useAppTheme } from "@/hooks/use-app-theme";

type FormFieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  error?: string | null;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: TextInputProps["autoCapitalize"];
  autoComplete?: TextInputProps["autoComplete"];
  secureTextEntry?: boolean;
  editable?: boolean;
  multiline?: boolean;
  maxLength?: number;
  backgroundColor?: string;
};

export function FormField({
  label,
  value,
  onChangeText,
  error,
  placeholder,
  keyboardType = "default",
  autoCapitalize,
  autoComplete,
  secureTextEntry = false,
  editable = true,
  multiline = false,
  maxLength,
  backgroundColor,
}: FormFieldProps) {
  const { colors } = useAppTheme();

  return (
    <View>
      <Text
        className="mb-2 text-[11px] uppercase tracking-[1.2px]"
        style={{
          color: colors.textSubtle,
          fontFamily: fontFamily.figtreeBold,
        }}
      >
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize={
          autoCapitalize ??
          (keyboardType === "email-address" || secureTextEntry
            ? "none"
            : "sentences")
        }
        autoComplete={autoComplete}
        editable={editable}
        keyboardType={keyboardType}
        maxLength={maxLength}
        multiline={multiline}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textFaint}
        secureTextEntry={secureTextEntry}
        textAlignVertical={multiline ? "top" : "center"}
        value={value}
        className={`rounded-2xl border px-4 text-[15px] ${
          multiline ? "min-h-28 py-4" : "h-14"
        }`}
        style={{
          backgroundColor: backgroundColor ?? colors.surface,
          borderColor: error ? colors.error : colors.border,
          color: colors.text,
          fontFamily: fontFamily.figtreeMedium,
          opacity: editable ? 1 : 0.7,
        }}
      />
      <FormFieldError message={error} />
    </View>
  );
}
