import { Check, X } from "lucide-react";

function evaluatePasswordStrength(password = "") {
  const checks = [
    { label: "10+ characters", met: password.length >= 10 },
    {
      label: "Upper & lowercase",
      met: /[a-z]/.test(password) && /[A-Z]/.test(password),
    },
    { label: "Number", met: /[0-9]/.test(password) },
    { label: "Special character", met: /[^A-Za-z0-9]/.test(password) },
  ];

  const metCount = checks.filter((c) => c.met).length;

  if (password.length >= 10 && metCount === 4) {
    return {
      level: "Strong password",
      bars: 3,
      barColor: "bg-emerald-400",
      textColor: "text-emerald-300",
      borderColor: "border-emerald-400/25",
      bgColor: "bg-emerald-400/10",
      checks,
    };
  }

  if (password.length >= 10 && metCount >= 3) {
    return {
      level: "Medium password",
      bars: 2,
      barColor: "bg-amber-400",
      textColor: "text-amber-300",
      borderColor: "border-amber-400/25",
      bgColor: "bg-amber-400/10",
      checks,
    };
  }

  return {
    level: "Weak password",
    bars: 1,
    barColor: "bg-rose-500",
    textColor: "text-rose-300",
    borderColor: "border-rose-500/25",
    bgColor: "bg-rose-500/10",
    checks,
  };
}

export function PasswordStrengthMeter({ password = "" }) {
  if (!password) return null;

  const strength = evaluatePasswordStrength(password);

  return (
    <div
      className={`mt-1.5 rounded-[7px] border ${strength.borderColor} ${strength.bgColor} p-2.5`}
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex flex-1 gap-1.5">
          {[1, 2, 3].map((step) => (
            <span
              key={step}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                step <= strength.bars ? strength.barColor : "bg-[#243047]"
              }`}
            />
          ))}
        </div>
        <span className={`text-[11px] font-semibold ${strength.textColor}`}>
          {strength.level}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1">
        {strength.checks.map((item) => (
          <span
            key={item.label}
            className={`flex items-center gap-1.5 text-[10px] ${
              item.met ? "text-emerald-300" : "text-[#929fb8]"
            }`}
          >
            {item.met ? (
              <Check size={11} className="shrink-0 text-emerald-400" />
            ) : (
              <X size={11} className="shrink-0 text-rose-400" />
            )}
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}
