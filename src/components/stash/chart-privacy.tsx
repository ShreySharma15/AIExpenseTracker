import { EyeOff } from "lucide-react";
export function ChartPrivacy() {
  return (
    <div className="chart-privacy">
      <EyeOff size={28} aria-hidden="true" />
      <p>Chart hidden while amount privacy is on.</p>
      <small>Use the eye control to reveal amounts.</small>
    </div>
  );
}
