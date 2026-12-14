import { useState } from "react"
import { Input } from "@/shared/ui/input"
import { Icon } from "@/shared/ui/icon"
import { translate } from "@/shared/locales/helpers"

type SettingsPasswordFieldProps = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  error?: string | null
  autoComplete?: string
  className?: string
}

export const SettingsPasswordField = ({
  id, label, value, onChange, error, autoComplete = "current-password", className,
}: SettingsPasswordFieldProps) => {
  const [isVisible, setIsVisible] = useState(false)

  return (
    <div className={className ?? "flex min-w-0 flex-col gap-1.5"}>
      <label htmlFor={id} className="text-sm font-medium text-neutral-300">
        {label}
      </label>
      <div className="relative">
        <Input
          id={id}
          type={isVisible ? "text" : "password"}
          autoComplete={autoComplete}
          variant={error ? "danger" : "default"}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className="w-full pr-11"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          type="button"
          onClick={() => setIsVisible((state) => !state)}
          aria-label={isVisible
            ? translate["settings.account.hide-password"]()
            : translate["settings.account.show-password"]()}
          className="absolute right-1 top-1 flex size-8 items-center justify-center rounded-lg
            text-neutral-400 duration-150 hover:bg-neutral-700 hover:text-neutral-100"
        >
          <Icon name={isVisible ? "sprite:eye-off" : "sprite:eye"} className="size-4" />
        </button>
      </div>
      {error && (
        <span id={`${id}-error`} role="alert" className="text-xs text-red">
          {error}
        </span>
      )}
    </div>
  )
}

type SettingsCodeFieldProps = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  hint?: string
  error?: string | null
  /** Only digits (TOTP) or also backup codes with a dash. */
  allowBackupCode?: boolean
  className?: string
}

export const SettingsCodeField = ({
  id, label, value, onChange, placeholder, hint, error, allowBackupCode = true, className,
}: SettingsCodeFieldProps) => {
  const handleChange = (raw: string) => {
    if (allowBackupCode) {
      onChange(raw.replace(/[^A-Za-z0-9-]/g, "").toUpperCase().slice(0, 20))
      return
    }

    onChange(raw.replace(/[^0-9]/g, "").slice(0, 6))
  }

  return (
    <div className={className ?? "flex min-w-0 flex-col gap-1.5"}>
      <label htmlFor={id} className="text-sm font-medium text-neutral-300">
        {label}
      </label>
      <Input
        id={id}
        value={value}
        onChange={(event) => handleChange(event.target.value)}
        inputMode={allowBackupCode ? "text" : "numeric"}
        autoComplete="one-time-code"
        placeholder={placeholder}
        maxLength={allowBackupCode ? 20 : 6}
        variant={error ? "danger" : "default"}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
      />
      {error && (
        <span id={`${id}-error`} role="alert" className="text-xs text-red">
          {error}
        </span>
      )}
      {hint && !error && (
        <span id={`${id}-hint`} className="text-xs leading-4 text-neutral-400">
          {hint}
        </span>
      )}
    </div>
  )
}

export const SettingsErrorText = ({ children }: { children: string }) => (
  <span role="alert" className="text-sm text-red">
    {children}
  </span>
)

export function downloadTextFile(filename: string, lines: string[]) {
  const blob = new Blob([`${lines.join("\n")}\n`], { type: "text/plain;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = filename
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
