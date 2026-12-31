import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  Text,
  View,
} from "react-native";

import { AuthDateOfBirthField } from "@/components/auth";
import { FormField } from "@/components/common/form-field";
import { useToast } from "@/components/common/toast";
import { DashboardPageHeader, DashboardScreen } from "@/components/dashboard";
import { fontFamily } from "@/constants/fonts";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useSubmitValidation } from "@/hooks/use-submit-validation";
import { createSchoolInstructor } from "@/lib/api";
import { instructorUserToRosterItem } from "@/lib/school/map-api";
import { uploadInstructorPhoto } from "@/lib/school/upload-instructor-photo";
import {
  isStrongPassword,
  isValidEmail,
  isValidNigerianPhone,
  PASSWORD_REQUIREMENTS,
} from "@/lib/auth/validation";
import type { FieldErrors } from "@/lib/forms/field-errors";
import { useSchoolOperationsStore } from "@/store/school-operations.store";
import type { ApiError } from "@/types";

type InviteField =
  | "name"
  | "email"
  | "phone"
  | "dateOfBirth"
  | "temporaryPassword"
  | "confirmTemporaryPassword";

function splitName(fullName: string) {
  const parts = fullName.trim().split(/\s+/);
  return {
    firstName: parts[0] ?? "",
    lastName: parts.slice(1).join(" "),
  };
}

function validateInviteForm(values: {
  name: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  temporaryPassword: string;
  confirmTemporaryPassword: string;
}): FieldErrors<InviteField> {
  const errors: FieldErrors<InviteField> = {};
  const { firstName, lastName } = splitName(values.name);

  if (!values.name.trim()) {
    errors.name = "Enter the instructor's full name.";
  } else if (firstName.length < 2 || lastName.length < 2) {
    errors.name = "Enter both a first name and a last name.";
  }

  if (!values.email.trim()) {
    errors.email = "Enter the instructor's email address.";
  } else if (!isValidEmail(values.email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!values.phone.trim()) {
    errors.phone = "Enter the instructor's phone number.";
  } else if (!isValidNigerianPhone(values.phone)) {
    errors.phone = "Enter a valid Nigerian phone number.";
  }

  if (!values.dateOfBirth) {
    errors.dateOfBirth = "Select the instructor's date of birth.";
  }

  if (!values.temporaryPassword) {
    errors.temporaryPassword = "Enter a temporary password.";
  } else if (!isStrongPassword(values.temporaryPassword)) {
    errors.temporaryPassword = PASSWORD_REQUIREMENTS;
  }

  if (!values.confirmTemporaryPassword) {
    errors.confirmTemporaryPassword = "Confirm the temporary password.";
  } else if (values.temporaryPassword !== values.confirmTemporaryPassword) {
    errors.confirmTemporaryPassword = "Passwords do not match.";
  }

  return errors;
}

function fieldErrorsFromApi(message: string): FieldErrors<InviteField> {
  const errors: FieldErrors<InviteField> = {};

  for (const part of message.split(",").map((item) => item.trim()).filter(Boolean)) {
    const normalized = part.toLowerCase();
    if (normalized.includes("email")) {
      errors.email = part;
    } else if (normalized.includes("phone")) {
      errors.phone = part;
    } else if (normalized.includes("confirm") || normalized.includes("match")) {
      errors.confirmTemporaryPassword = part;
    } else if (normalized.includes("password")) {
      errors.temporaryPassword = part;
    } else if (
      normalized.includes("date of birth") ||
      normalized.includes("dateofbirth")
    ) {
      errors.dateOfBirth = part;
    } else if (
      normalized.includes("first name") ||
      normalized.includes("last name")
    ) {
      errors.name = part;
    }
  }

  return errors;
}

export default function InviteInstructorScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { showToast } = useToast();
  const upsertInstructor = useSchoolOperationsStore(
    (state) => state.upsertInstructor,
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [confirmTemporaryPassword, setConfirmTemporaryPassword] = useState("");
  const [photo, setPhoto] = useState<{
    uri: string;
    fileName: string;
    mimeType: string | null;
    size: number | null;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const { applyValidation, fieldErrors, refreshValidation, showFieldErrors } =
    useSubmitValidation(validateInviteForm);

  const currentValues = {
    name,
    email,
    phone,
    dateOfBirth,
    temporaryPassword,
    confirmTemporaryPassword,
  };

  const sendInvite = async () => {
    if (isSubmitting) return;

    setSubmitError(null);
    if (!applyValidation(currentValues)) return;

    const { firstName, lastName } = splitName(name);
    setIsSubmitting(true);

    try {
      let instructor = await createSchoolInstructor({
        firstName,
        lastName,
        email: email.trim(),
        phone: phone.trim(),
        dateOfBirth,
        temporaryPassword,
        confirmTemporaryPassword,
      });
      if (photo) {
        instructor = await uploadInstructorPhoto({
          instructorId: instructor.id,
          uri: photo.uri,
          fileName: photo.fileName,
          mimeType: photo.mimeType,
          size: photo.size,
        });
      }
      upsertInstructor(instructorUserToRosterItem(instructor));
      router.replace("/school/instructors");
      showToast("Instructor invite sent successfully.");
    } catch (caught) {
      const error = caught as ApiError;
      const message = error.message || "We could not invite this instructor.";
      const apiFieldErrors = fieldErrorsFromApi(message);
      if (Object.keys(apiFieldErrors).length > 0) {
        showFieldErrors(apiFieldErrors);
      } else {
        setSubmitError(message);
        showToast(message, "error");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const choosePhoto = async (source: "camera" | "library") => {
    const result =
      source === "camera"
        ? await (async () => {
            const permission = await ImagePicker.requestCameraPermissionsAsync();
            if (!permission.granted) {
              throw new Error("Camera access is required to take a passport photograph.");
            }
            return ImagePicker.launchCameraAsync({
              mediaTypes: ["images"],
              allowsEditing: true,
              aspect: [1, 1],
              quality: 0.8,
            });
          })()
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
          });
    if (result.canceled) return;

    const asset = result.assets[0];
    setPhoto({
      uri: asset.uri,
      fileName: asset.fileName ?? "instructor-photo.jpg",
      mimeType: asset.mimeType ?? null,
      size: asset.fileSize ?? null,
    });
  };

  return (
    <DashboardScreen>
      <DashboardPageHeader title="Invite instructor" />
      <Text
        className="mt-5 text-[13px] leading-5"
        style={{
          color: colors.textMuted,
          fontFamily: fontFamily.figtreeMedium,
        }}
      >
        Create an instructor account for your school. They receive an email with
        their sign-in credentials, then activate the account with a one-time
        code.
      </Text>

      <View className="mt-7 gap-5">
        <View>
          <Text
            className="mb-2 text-[11px] uppercase tracking-[1.4px]"
            style={{ color: colors.textSubtle, fontFamily: fontFamily.figtreeBold }}
          >
            Passport photograph
          </Text>
          <View
            className="flex-row items-center gap-4 rounded-3xl border p-4"
            style={{ backgroundColor: colors.surface, borderColor: colors.border }}
          >
            <View className="h-20 w-20 items-center justify-center overflow-hidden rounded-full" style={{ backgroundColor: colors.surfaceStrong }}>
              {photo ? (
                <Image source={{ uri: photo.uri }} className="h-full w-full" resizeMode="cover" />
              ) : (
                <MaterialCommunityIcons name="account-outline" size={33} color={colors.textSubtle} />
              )}
            </View>
            <View className="flex-1 gap-2">
              <Pressable
                accessibilityRole="button"
                onPress={() => void choosePhoto("library")}
                className="h-10 flex-row items-center justify-center gap-2 rounded-xl active:opacity-80"
                style={{ backgroundColor: colors.primary }}
              >
                <MaterialCommunityIcons name="image-plus" size={17} color={colors.onPrimary} />
                <Text className="text-[12px]" style={{ color: colors.onPrimary, fontFamily: fontFamily.figtreeBold }}>
                  {photo ? "Change photo" : "Choose photo"}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => void choosePhoto("camera")}
                className="h-10 flex-row items-center justify-center gap-2 rounded-xl active:opacity-80"
                style={{ backgroundColor: colors.surfaceStrong }}
              >
                <MaterialCommunityIcons name="camera-outline" size={17} color={colors.text} />
                <Text className="text-[12px]" style={{ color: colors.text, fontFamily: fontFamily.figtreeBold }}>
                  Take photo
                </Text>
              </Pressable>
            </View>
          </View>
          <Text className="mt-2 text-[11px] leading-4" style={{ color: colors.textMuted, fontFamily: fontFamily.figtreeMedium }}>
            Use a clear head-and-shoulders photo. JPG, PNG, or WebP up to 5 MB.
          </Text>
        </View>
        <FormField
          label="Full name"
          value={name}
          autoCapitalize="words"
          placeholder="e.g. Tunde Balogun"
          error={fieldErrors.name}
          onChangeText={(value) => {
            setName(value);
            refreshValidation({ ...currentValues, name: value });
          }}
        />
        <FormField
          label="Email"
          value={email}
          keyboardType="email-address"
          autoCapitalize="none"
          placeholder="instructor@school.com"
          error={fieldErrors.email}
          onChangeText={(value) => {
            setEmail(value);
            refreshValidation({ ...currentValues, email: value });
          }}
        />
        <FormField
          label="Phone"
          value={phone}
          keyboardType="phone-pad"
          autoCapitalize="none"
          placeholder="+2348012345678"
          error={fieldErrors.phone}
          onChangeText={(value) => {
            setPhone(value);
            refreshValidation({ ...currentValues, phone: value });
          }}
        />

        <View>
          <AuthDateOfBirthField
            value={dateOfBirth}
            error={fieldErrors.dateOfBirth}
            onChange={(value) => {
              setDateOfBirth(value);
              refreshValidation({ ...currentValues, dateOfBirth: value });
            }}
          />
        </View>

        <FormField
          label="Temporary password"
          value={temporaryPassword}
          secureTextEntry
          autoCapitalize="none"
          error={fieldErrors.temporaryPassword}
          onChangeText={(value) => {
            setTemporaryPassword(value);
            refreshValidation({ ...currentValues, temporaryPassword: value });
          }}
        />
        <FormField
          label="Confirm temporary password"
          value={confirmTemporaryPassword}
          secureTextEntry
          autoCapitalize="none"
          error={fieldErrors.confirmTemporaryPassword}
          onChangeText={(value) => {
            setConfirmTemporaryPassword(value);
            refreshValidation({
              ...currentValues,
              confirmTemporaryPassword: value,
            });
          }}
        />
      </View>

      <View
        className="mt-7 rounded-3xl border p-4"
        style={{ backgroundColor: colors.surface, borderColor: colors.border }}
      >
        <Text
          className="text-[13px]"
          style={{ color: colors.text, fontFamily: fontFamily.figtreeBold }}
        >
          School-controlled activation
        </Text>
        <Text
          className="mt-2 text-[12px] leading-5"
          style={{ color: colors.textMuted, fontFamily: fontFamily.figtree }}
        >
          The instructor must verify their email before they can be assigned to
          learner bookings.
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: isSubmitting }}
        disabled={isSubmitting}
        onPress={() => void sendInvite()}
        className="mt-7 h-14 flex-row items-center justify-center gap-2 rounded-full active:opacity-80"
        style={{
          backgroundColor: isSubmitting ? colors.surfaceStrong : colors.primary,
        }}
      >
        {isSubmitting ? (
          <ActivityIndicator color={colors.onPrimary} />
        ) : (
          <>
            <Text
              className="text-[15px]"
              style={{
                color: colors.onPrimary,
                fontFamily: fontFamily.figtreeBold,
              }}
            >
              Send instructor invite
            </Text>
            <MaterialCommunityIcons
              name="send-outline"
              size={20}
              color={colors.onPrimary}
            />
          </>
        )}
      </Pressable>
      {submitError ? (
        <Text
          className="mt-3 text-center text-[12px]"
          style={{ color: colors.error, fontFamily: fontFamily.figtreeMedium }}
        >
          {submitError}
        </Text>
      ) : null}
    </DashboardScreen>
  );
}
