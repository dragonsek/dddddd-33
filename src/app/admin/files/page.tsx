import TopBar from "@/components/layout/TopBar";
import { api } from "@/lib/api";
import { bytesToMB, formatDateShort } from "@/lib/utils";
import { FileBox, UploadCloud } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function FilesPage() {
  const { data: files } = await api.files.list();

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <TopBar title="Files" subtitle="Secure payload and resource management" />

      <div className="flex-1 overflow-y-auto p-6 animate-fade-in stagger-1">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold" style={{ color: "var(--color-text)" }}>Uploaded Files</h2>
          <button
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-transform hover:scale-[1.02] active:scale-[0.98]"
            style={{ background: "var(--color-accent)", color: "white" }}>
            <UploadCloud size={16} />
            Upload File
          </button>
        </div>

        <div className="rounded-xl overflow-hidden"
          style={{ border: "1px solid var(--color-border)", background: "var(--color-surface)" }}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase"
                style={{ background: "var(--color-surface-2)", color: "var(--color-muted)", borderBottom: "1px solid var(--color-border)" }}>
                <tr>
                  <th className="px-6 py-4 font-medium">Name / Hash</th>
                  <th className="px-6 py-4 font-medium">Original Name</th>
                  <th className="px-6 py-4 font-medium">Size</th>
                  <th className="px-6 py-4 font-medium">Uploaded</th>
                  <th className="px-6 py-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {files?.map((f) => (
                  <tr key={f.id} className="transition-colors hover:bg-white/5">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <FileBox size={16} style={{ color: "var(--color-muted)" }} />
                        <div>
                          <div className="font-medium" style={{ color: "var(--color-text)" }}>{f.name}</div>
                          <div className="text-xs mt-0.5 font-mono" style={{ color: "var(--color-muted)" }}>
                            {f.sha256 ? f.sha256.substring(0, 16) + "..." : "No Hash"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4" style={{ color: "var(--color-muted)" }}>{f.original_name ?? "—"}</td>
                    <td className="px-6 py-4 font-mono text-xs">{bytesToMB(f.size_bytes)}</td>
                    <td className="px-6 py-4" style={{ color: "var(--color-muted)" }}>
                      {formatDateShort(f.created_at)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button className="text-sm font-medium transition-colors hover:text-red-400"
                              style={{ color: "var(--color-muted)" }}>Delete</button>
                    </td>
                  </tr>
                ))}
                {(!files || files.length === 0) && (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center" style={{ color: "var(--color-muted)" }}>
                      No files uploaded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
