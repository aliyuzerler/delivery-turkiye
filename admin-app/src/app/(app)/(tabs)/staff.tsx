import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';

import { ReasonDialog } from '@/components/reason-dialog';
import { Badge } from '@/components/ui/badge';
import { AppButton } from '@/components/ui/app-button';
import { Card } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/state-view';
import { FormTextInput } from '@/components/ui/form-text-input';
import { Screen, ScreenHeader } from '@/components/ui/screen';
import { Skeleton } from '@/components/ui/skeleton';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { t } from '@/i18n';
import { useResource } from '@/hooks/use-resource';
import { formatRelativeTime } from '@/utils/format';
import {
  STAFF_PERMISSIONS,
  disableStaff,
  enableStaff,
  inviteStaff,
  listStaff,
  listStaffInvitations,
  listRoleTemplates,
  setStaffPermissions,
  type StaffMember,
  type StaffPermission,
} from '@/services/admin-staff';

type TemplateKey = 'support' | 'operations' | 'finance' | 'onboarding' | 'superAdmin';

const TEMPLATE_LABELS: Record<TemplateKey, string> = {
  support: 'Support',
  operations: 'Operations',
  finance: 'Finance',
  onboarding: 'Onboarding',
  superAdmin: 'Super admin',
};

/** One permission in an editable set: a row that flips a checkbox-like chip. */
function PermissionChip({ permission, on, onToggle }: { permission: StaffPermission; on: boolean; onToggle: () => void }) {
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      style={[styles.chip, on && styles.chipOn]}
      testID={`staff-permission-${permission.replace('.', '-')}`}
    >
      <ThemedText type="caption" style={on ? styles.chipTextOn : undefined}>
        {on ? '✓ ' : ''}{permission}
      </ThemedText>
    </Pressable>
  );
}

/** The permission editor both the invite form and each staff card share. */
function PermissionEditor({
  permissions,
  templates,
  onToggle,
  onTemplate,
}: {
  permissions: StaffPermission[];
  templates: Record<string, StaffPermission[]> | null;
  onToggle: (permission: StaffPermission) => void;
  onTemplate: (key: TemplateKey) => void;
}) {
  return (
    <View style={styles.permissionBlock}>
      <View style={styles.templateRow}>
        {Object.keys(TEMPLATE_LABELS).map((key) => (
          <AppButton
            key={key}
            title={t(TEMPLATE_LABELS[key as TemplateKey])}
            variant="ghost"
            size="xs"
            fullWidth={false}
            disabled={!templates}
            onPress={() => onTemplate(key as TemplateKey)}
            testID={`staff-template-${key}`}
          />
        ))}
      </View>
      <View style={styles.chipWrap}>
        {STAFF_PERMISSIONS.map((permission) => (
          <PermissionChip
            key={permission}
            permission={permission}
            on={permissions.includes(permission)}
            onToggle={() => onToggle(permission)}
          />
        ))}
      </View>
    </View>
  );
}

/** Faz 3.5 / #216: staff management — the list, the permission editor, invitations and their pending queue. */
export default function StaffScreen() {
  const staff = useResource('admin-staff', () => listStaff());
  const invitations = useResource('admin-staff-invitations', () => listStaffInvitations());
  const templates = useResource('admin-staff-templates', () => listRoleTemplates(), { staleTimeMs: 300_000 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The invite form.
  const [inviting, setInviting] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteReason, setInviteReason] = useState('');
  const [invitePermissions, setInvitePermissions] = useState<StaffPermission[]>(['support.read']);
  const [invitedLink, setInvitedLink] = useState<{ email: string; link: string; expiresAt: string } | null>(null);

  // The permission editor of one staff member.
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPermissions, setEditPermissions] = useState<StaffPermission[]>([]);
  const [savingPermissions, setSavingPermissions] = useState(false);
  const [permissionDialog, setPermissionDialog] = useState<StaffMember | null>(null);
  const [accountTarget, setAccountTarget] = useState<{ member: StaffMember; next: 'disable' | 'enable' } | null>(null);

  const templateData = templates.data as Record<string, StaffPermission[]> | null;
  const byId = useMemo(() => new Map((staff.data ?? []).map((member) => [member.id, member])), [staff.data]);

  async function run(action: () => Promise<unknown>, ...refreshes: { revalidate: () => Promise<unknown> }[]) {
    setBusy(true);
    setError(null);
    try {
      await action();
      await Promise.all([staff.revalidate(), invitations.revalidate(), ...refreshes.map((r) => r.revalidate())]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('Something went wrong. Please try again.'));
    } finally {
      setBusy(false);
    }
  }

  if (staff.isLoading) {
    return (
      <Screen>
        <ScreenHeader title={t('Staff')} />
        <View style={styles.skeletons}>
          <Skeleton height={120} />
          <Skeleton height={180} />
          <Skeleton height={120} />
        </View>
      </Screen>
    );
  }

  if (staff.error || !staff.data) {
    return (
      <Screen>
        <ScreenHeader title={t('Staff')} />
        <ErrorState error={staff.error} onRetry={staff.revalidate} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader title={t('Staff')} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {error ? <ThemedText type="small" style={styles.errorText}>{error}</ThemedText> : null}

        <Card testID="staff-invite-card">
          <ThemedText type="heading">{t('Invite staff')}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {t('The link works once and expires in 48 hours.')}
          </ThemedText>
          {invitedLink ? (
            <View style={styles.linkBox} testID="staff-invited-link">
              <ThemedText type="small" style={styles.linkText} numberOfLines={2} ellipsizeMode="middle">
                {invitedLink.link}
              </ThemedText>
              <AppButton
                title={t('Share link')}
                variant="secondary"
                size="sm"
                fullWidth={false}
                onPress={() => {
                  void Share.share({ message: invitedLink.link });
                }}
                testID="staff-invited-share"
              />
            </View>
          ) : null}
          {inviting ? (
            <View style={styles.form}>
              <FormTextInput
                label={t('Email')}
                value={inviteEmail}
                onChangeText={setInviteEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <FormTextInput
                label={t('Reason (for the audit log)')}
                value={inviteReason}
                onChangeText={setInviteReason}
              />
              <PermissionEditor
                permissions={invitePermissions}
                templates={templateData}
                onToggle={(permission) =>
                  setInvitePermissions((current) =>
                    current.includes(permission) ? current.filter((p) => p !== permission) : [...current, permission],
                  )
                }
                onTemplate={(key) => setInvitePermissions(templateData?.[key] ?? [])}
              />
              <View style={styles.actionRow}>
                <AppButton
                  title={t('Send invitation')}
                  variant="primary"
                  size="sm"
                  loading={busy}
                  disabled={inviteEmail.trim().length < 5 || inviteReason.trim().length < 3}
                  onPress={() =>
                    void run(async () => {
                      const created = await inviteStaff(inviteEmail.trim(), invitePermissions, inviteReason.trim());
                      setInvitedLink({ email: created.email, link: created.invitationLink, expiresAt: created.expiresAt });
                      setInviting(false);
                      setInviteEmail('');
                      setInviteReason('');
                      setInvitePermissions(['support.read']);
                    })
                  }
                  testID="staff-invite-send"
                />
                <AppButton
                  title={t('Cancel')}
                  variant="ghost"
                  size="sm"
                  fullWidth={false}
                  onPress={() => setInviting(false)}
                />
              </View>
            </View>
          ) : (
            <AppButton
              title={t('Invite staff')}
              variant="secondary"
              size="sm"
              onPress={() => {
                setInvitedLink(null);
                setInviting(true);
              }}
              testID="staff-invite-open"
            />
          )}
        </Card>

        {(invitations.data?.items?.length ?? 0) > 0 ? (
          <Card testID="staff-pending-card">
            <ThemedText type="heading">{t('Pending invitations')}</ThemedText>
            {(invitations.data?.items ?? []).map((invitation) => (
              <View key={invitation.id} style={styles.pendingRow} testID="staff-pending-row">
                <View style={styles.pendingStart}>
                  <ThemedText type="small" style={styles.pendingEmail}>{invitation.email}</ThemedText>
                  <ThemedText type="caption" themeColor="textSecondary">
                    {invitation.permissions.join(', ')} · {t('expires {when}', { when: formatRelativeTime(invitation.expiresAt) })}
                  </ThemedText>
                </View>
                <Badge
                  label={byId.get(invitation.invitedBy)?.email ?? t('Staff')}
                  tone="neutral"
                  dot={false}
                />
              </View>
            ))}
          </Card>
        ) : null}

        {staff.data.map((member) => (
          <Card key={member.id} testID={`staff-member-${member.id.slice(0, 8)}`}>
            <View style={styles.memberHead}>
              <View style={styles.memberStart}>
                <ThemedText type="smallBold">{member.email}</ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  {member.lastLoginAt ? t('Last login: {when}', { when: formatRelativeTime(member.lastLoginAt) }) : t('Not set')}
                </ThemedText>
              </View>
              <Badge
                label={member.status === 'ACTIVE' ? t('Active') : t('Suspended')}
                tone={member.status === 'ACTIVE' ? 'success' : 'danger'}
              />
            </View>
            <ThemedText type="caption" themeColor="textSecondary" style={styles.permissionList}>
              {member.permissions.join(', ') || t('No permissions')}
            </ThemedText>
            <View style={styles.actionRow}>
              <AppButton
                title={editingId === member.id ? t('Close') : t('Edit permissions')}
                variant="secondary"
                size="sm"
                fullWidth={false}
                onPress={() => {
                  setEditingId(editingId === member.id ? null : member.id);
                  setEditPermissions(member.permissions);
                }}
                testID={`staff-edit-${member.id.slice(0, 8)}`}
              />
              {member.status === 'ACTIVE' ? (
                <AppButton
                  title={t('Disable')}
                  variant="danger"
                  size="sm"
                  fullWidth={false}
                  onPress={() => setAccountTarget({ member, next: 'disable' })}
                  testID={`staff-disable-${member.id.slice(0, 8)}`}
                />
              ) : (
                <AppButton
                  title={t('Enable')}
                  variant="secondary"
                  size="sm"
                  fullWidth={false}
                  onPress={() => setAccountTarget({ member, next: 'enable' })}
                  testID={`staff-enable-${member.id.slice(0, 8)}`}
                />
              )}
            </View>
            {editingId === member.id ? (
              <View style={styles.form}>
                <PermissionEditor
                  permissions={editPermissions}
                  templates={templateData}
                  onToggle={(permission) =>
                    setEditPermissions((current) =>
                      current.includes(permission) ? current.filter((p) => p !== permission) : [...current, permission],
                    )
                  }
                  onTemplate={(key) => setEditPermissions(templateData?.[key] ?? [])}
                />
                <AppButton
                  title={t('Save permissions')}
                  variant="primary"
                  size="sm"
                  loading={savingPermissions}
                  onPress={() => setPermissionDialog(member)}
                  testID={`staff-save-${member.id.slice(0, 8)}`}
                />
              </View>
            ) : null}
          </Card>
        ))}
      </ScrollView>

      <ReasonDialog
        visible={permissionDialog !== null}
        title={t('Save these permissions?')}
        message={permissionDialog ? t('They apply at the next token refresh for {email}.', { email: permissionDialog.email }) : ''}
        fieldLabel={t('Reason (for the audit log)')}
        confirmLabel={t('Save permissions')}
        onConfirm={(reason) => {
          const member = permissionDialog;
          setPermissionDialog(null);
          if (!member) return;
          setSavingPermissions(true);
          setStaffPermissions(member.id, editPermissions, reason)
            .then(() => staff.revalidate())
            .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : t('Something went wrong. Please try again.')))
            .finally(() => {
              setSavingPermissions(false);
              setEditingId(null);
            });
        }}
        onCancel={() => setPermissionDialog(null)}
        testID="staff-permissions-dialog"
      />
      <ReasonDialog
        visible={accountTarget !== null}
        title={accountTarget?.next === 'disable' ? t('Disable this staff account?') : t('Enable this staff account?')}
        message={
          accountTarget?.next === 'disable'
            ? t('Its sessions end at once.')
            : t('The account can sign in again.')
        }
        fieldLabel={t('Reason (for the audit log)')}
        confirmLabel={accountTarget?.next === 'disable' ? t('Disable') : t('Enable')}
        destructive={accountTarget?.next === 'disable'}
        onConfirm={(reason) => {
          const target = accountTarget;
          setAccountTarget(null);
          if (!target) return;
          const action = target.next === 'disable' ? disableStaff : enableStaff;
          void run(() => action(target.member.id, reason));
        }}
        onCancel={() => setAccountTarget(null)}
        testID="staff-account-dialog"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: Spacing.three, padding: Spacing.three },
  skeletons: { gap: Spacing.two, padding: Spacing.three },
  errorText: { color: '#b3261e' },
  form: { gap: Spacing.two, marginTop: Spacing.two },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, marginTop: Spacing.two },
  permissionBlock: { gap: Spacing.two },
  templateRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one },
  chip: { borderWidth: 1, borderColor: '#ccc', borderRadius: 999, paddingHorizontal: Spacing.two, paddingVertical: Spacing.one },
  chipOn: { borderColor: '#0a7ea4', backgroundColor: 'rgba(10,126,164,0.12)' },
  chipTextOn: { color: '#0a7ea4' },
  linkBox: { gap: Spacing.two, marginTop: Spacing.two, padding: Spacing.two, borderRadius: 8, borderWidth: 1, borderColor: '#ccc' },
  linkText: { color: '#0a7ea4' },
  pendingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, marginTop: Spacing.two },
  pendingStart: { flexDirection: 'column', flexShrink: 1, gap: 2 },
  pendingEmail: { fontWeight: '600' },
  memberHead: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.two },
  memberStart: { flexDirection: 'column', flexShrink: 1, gap: 2 },
  permissionList: { marginTop: Spacing.two },
});
