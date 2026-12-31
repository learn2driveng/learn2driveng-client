import { Text } from "react-native";

import { fontFamily } from "@/constants/fonts";
import { useAppTheme } from "@/hooks/use-app-theme";

export function FormFieldError({ message }: { message?: string | null }) {
  const { colors } = useAppTheme();

  if (!message) return null;

  return (
    <Text
      accessibilityRole="alert"
      className="mt-2 text-[12px] leading-4"
      style={{ color: colors.error, fontFamily: fontFamily.figtreeMedium }}
    >
      {message}
    </Text>
  );
}
