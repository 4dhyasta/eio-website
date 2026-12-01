import { Info } from "lucide-react";

export function PreviewNotice() {
  return (
    <div className="preview-notice">
      <Info size={16} />
      <span><strong>Mode preview.</strong> Supabase belum dikonfigurasi, jadi data player dan completion belum tersedia.</span>
    </div>
  );
}
