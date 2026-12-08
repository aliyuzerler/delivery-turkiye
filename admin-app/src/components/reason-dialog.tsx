import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { AppButton } from '@/components/ui/app-button';
import { FormTextInput } from '@/components/ui/form-text-input';
import { BrandColors, Radius, Spacing } from '@/constants/theme';
import { t } from '@/i18n';

type ReasonDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  /** The field label of the required input; the value is sent as the staff action's reason. */
  fieldLabel: string;
  confirmLabel: string;
  /** Min/max of the reason (the backend contract: 3–500, or 300 for reveals). */
  minLength?: number;
  maxLength?: number;
  destructive?: boolean;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
  testID?: string;
};

/**
 * Every staff mutation needs a reason for the audit log (admin console design). The confirm button
 * stays disabled until the reason is long enough.
 */
export function ReasonDialog({
  visible,
  title,
  message,
  fieldLabel,
  confirmLabel,
  minLength = 3,
  maxLength = 500,
  destructive = false,
  onConfirm,
  onCancel,
  testID = 'reason-dialog',
}: ReasonDialogProps) {
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (visible) setReason('');
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.root}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} accessibilityLabel={t('Cancel')} accessibilityRole="button" />
        <View style={styles.card} accessibilityViewIsModal accessibilityRole="alert" testID={testID} nativeID={testID}>
          <ThemedText type="heading" accessibilityRole="header">
            {title}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {message}
          </ThemedText>
          <FormTextInput
            testID={`${testID}-input`}
            label={fieldLabel}
            value={reason}
            onChangeText={setReason}
            multiline
            placeholder={t('The reason is recorded in the audit log.')}
            maxLength={maxLength}
          />
          <View style={styles.actions}>
            <AppButton
              testID={`${testID}-confirm`}
              title={confirmLabel}
              variant={destructive ? 'destructive' : 'primary'}
              disabled={reason.trim().length < minLength}
              onPress={() => onConfirm(reason.trim())}
            />
            <AppButton testID={`${testID}-cancel`} title={t('Cancel')} variant="ghost" onPress={onCancel} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
    backgroundColor: BrandColors.overlay,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    gap: Spacing.two,
    padding: Spacing.four,
    borderRadius: Radius.xl,
    backgroundColor: BrandColors.surface,
  },
  actions: {
    gap: Spacing.one,
    marginTop: Spacing.two,
  },
});
