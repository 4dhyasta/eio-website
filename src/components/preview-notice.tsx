import { Info } from "lucide-react";
import { translate, type Language } from "@/lib/messages";

export function PreviewNotice({ language }: { language: Language }) {
  return (
    <div className="preview-notice">
      <Info size={16} />
      <span><strong>{translate(language, "previewMode")}.</strong> {translate(language, "previewDataUnavailable")}</span>
    </div>
  );
}
