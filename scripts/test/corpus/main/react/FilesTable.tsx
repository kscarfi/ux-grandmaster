import { useState } from "react";
import { Trash2, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/notice";
import { archiveFile, deleteVersion } from "@/lib/files";
import type { StoredFile, Version } from "@/lib/types";

type Props = { files: StoredFile[]; versions: Version[]; onChange: () => void };

export function FilesTable({ files, versions, onChange }: Props) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [previewOf, setPreviewOf] = useState<StoredFile | null>(null);
  const [state, setState] = useState<{ status: string; message?: string }>({ status: "idle" });

  async function handleDelete(file: StoredFile) {
    setIsDeleting(true);
    await fetch(`/api/files/${file.id}`, { method: "DELETE" });
    setIsDeleting(false);
    onChange();
  }

  const handleRemoveVersion = async (version: Version) => {
    setRemovingId(version.id);
    await deleteVersion(version.id);
    setRemovingId(null);
  };

  const removeOldFiles = () => {
    setPreviewOf(null);
    showCleanupPanel({ olderThan: "1y" });
  };

  async function archive(file: StoredFile) {
    try {
      await archiveFile(file.id);
    } catch (e) {
      setState({ status: "failed", message: (e as Error).message });
    }
  }

  if (!files.length) return <p>No files yet. Drop one here to add it.</p>;

  return (
    <section>
      {state.message && <Notice tone="error">{state.message}</Notice>}
      <table>
        <tbody>
          {files.map((file) => (
            <tr key={file.id}>
              <td>{file.name}</td>
              <td>
                <Button disabled={isDeleting} onClick={() => handleDelete(file)}>
                  Delete file
                </Button>
                <Button onClick={() => archive(file)}>Archive</Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul>
        {versions.map((version) => (
          <li key={version.id}>
            {version.name}
            <button
              aria-label=""
              disabled={removingId === version.id}
              onClick={() => handleRemoveVersion(version)}
            >
              <Trash2 />
            </button>
          </li>
        ))}
      </ul>
      <Button onClick={removeOldFiles}>Clean up old files</Button>
      <Dialog.Root open={previewOf !== null}>
        <Dialog.Content>
          <Dialog.Title>{previewOf?.name}</Dialog.Title>
          <Dialog.Close onClick={() => setPreviewOf(null)}>
            <X />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Root>
    </section>
  );
}
