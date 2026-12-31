import type { ReactNode } from "react";
import { Platform, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppTheme } from "@/hooks/use-app-theme";

type AuthScreenProps = {
  children: ReactNode;
  contentClassName?: string;
  scrollEnabled?: boolean;
};

export function AuthScreen({
  children,
  contentClassName = "",
  scrollEnabled = true,
}: AuthScreenProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();

  return (
    <View
      className="flex-1"
      style={{ backgroundColor: colors.background, paddingTop: insets.top }}
    >
      <KeyboardAwareScrollView
        bottomOffset={24}
        mode="layout"
        scrollEnabled={scrollEnabled}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          alignItems: "center",
          paddingHorizontal: 28,
          paddingTop: 24,
          paddingBottom: insets.bottom + 24,
        }}
      >
        <View
          className={`w-full max-w-[620px] ${contentClassName}`}
          style={{ flexGrow: 1, flexShrink: 0 }}
        >
          {children}
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
}
