import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useToast } from "@/components/common/toast";
import { borderRadius } from "@/constants/theme";
import { useDeleteAccount } from "@/features/auth/use-delete-account";
import { useAppTheme } from "@/hooks/use-app-theme";
import type { ApiError } from "@/types";

const DELETE_ACCOUNT_SURFACE = "#FEE2E2";
const DELETE_ACCOUNT_ICON = "#991B1B";

export function DeleteAccountSection() {
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const { showToast } = useToast();
  const { deleteAccount, isDeleting } = useDeleteAccount();
  const [confirmVisible, setConfirmVisible] = useState(false);

  const closeDrawer = () => {
    if (isDeleting) return;
    setConfirmVisible(false);
  };

  const handleContinue = async () => {
    try {
      await deleteAccount();
    } catch (caught) {
      const error = caught as ApiError;
      setConfirmVisible(false);
      showToast(
        error.message ||
          "Your account could not be deleted. Check your connection and try again.",
        "error",
      );
    }
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Delete Account"
        accessibilityHint="Opens a confirmation drawer before permanently deleting your account"
        onPress={() => setConfirmVisible(true)}
        className="mt-6 min-h-14 flex-row items-center justify-center gap-3 px-4 py-3 active:opacity-80"
        style={{
          backgroundColor: DELETE_ACCOUNT_SURFACE,
          borderRadius: borderRadius.button,
          overflow: "hidden",
        }}
      >
        <View
          className="h-10 w-10 items-center justify-center rounded-2xl"
          style={{ backgroundColor: "#FECACA" }}
        >
          <MaterialCommunityIcons
            name="trash-can-outline"
            size={22}
            color={DELETE_ACCOUNT_ICON}
          />
        </View>
        <Text
          className="font-figtree-bold text-[15px]"
          style={{ color: DELETE_ACCOUNT_ICON }}
        >
          Delete Account
        </Text>
      </Pressable>

      <Modal
        visible={confirmVisible}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={closeDrawer}
      >
        <View className="flex-1 justify-end bg-black/50">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cancel account deletion"
            onPress={closeDrawer}
            className="absolute inset-0"
          />
          <View
            accessibilityViewIsModal
            className="rounded-t-[32px] px-6 pt-4"
            style={{
              backgroundColor: colors.background,
              paddingBottom: Math.max(insets.bottom, 24),
            }}
          >
            <View
              className="h-1.5 w-12 self-center rounded-full"
              style={{ backgroundColor: colors.border }}
            />

            <View
              className="mt-6 h-14 w-14 items-center justify-center rounded-2xl"
              style={{
                backgroundColor: DELETE_ACCOUNT_SURFACE,
              }}
            >
              <MaterialCommunityIcons
                name="trash-can-outline"
                size={28}
                color={DELETE_ACCOUNT_ICON}
              />
            </View>

            <Text
              className="mt-5 font-figtree-bold text-[22px]"
              style={{ color: colors.text }}
            >
              Delete your account?
            </Text>
            <Text
              className="mt-2 font-figtree text-[13px] leading-5"
              style={{ color: colors.textMuted }}
            >
              All of your data will be erased from the database. This cannot be
              undone.
            </Text>

            <View className="mt-6 flex-row gap-3">
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: isDeleting }}
                disabled={isDeleting}
                onPress={closeDrawer}
                className="h-14 flex-1 items-center justify-center active:opacity-70"
                style={{
                  borderRadius: borderRadius.button,
                  overflow: "hidden",
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: colors.surface,
                }}
              >
                <Text
                  className="font-figtree-bold text-[14px]"
                  style={{ color: colors.text }}
                >
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: isDeleting, busy: isDeleting }}
                disabled={isDeleting}
                onPress={() => void handleContinue()}
                className="h-14 flex-1 items-center justify-center active:opacity-80"
                style={{
                  borderRadius: borderRadius.button,
                  overflow: "hidden",
                  backgroundColor: DELETE_ACCOUNT_ICON,
                }}
              >
                {isDeleting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text
                    className="font-figtree-bold text-[14px]"
                    style={{ color: "#FFFFFF" }}
                  >
                    Continue
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
