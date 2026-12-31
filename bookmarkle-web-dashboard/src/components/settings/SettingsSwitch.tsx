interface SettingsSwitchProps {
  label: string;
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
}

export function SettingsSwitch({ label, checked, onChange, disabled }: SettingsSwitchProps) {
  return (
    <button
      type="button" role="switch" aria-checked={checked} aria-label={label}
      disabled={disabled} onClick={onChange}
      className="group flex min-h-[var(--control-size)] w-11 shrink-0 items-center rounded-xl disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span className="flex h-6 w-full items-center rounded-full bg-[var(--muted)] group-aria-checked:bg-[var(--action)]">
        <span className="ml-1 size-4 rounded-full bg-[var(--on-action)] transition-transform group-aria-checked:translate-x-5" />
      </span>
    </button>
  );
}
