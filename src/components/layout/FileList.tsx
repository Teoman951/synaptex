"use client";

import { useMemo, useState } from "react";
import { t } from "@/lib/i18n";

interface TreeFolder {
  folders: Map<string, TreeFolder>;
  items: { name: string; path: string; isImage: boolean }[];
}

function emptyFolder(): TreeFolder {
  return { folders: new Map(), items: [] };
}

function folderAt(root: TreeFolder, parts: string[]) {
  let current = root;
  for (const part of parts) {
    if (!current.folders.has(part)) current.folders.set(part, emptyFolder());
    current = current.folders.get(part) as TreeFolder;
  }
  return current;
}

function buildTree(files: string[], images: string[], folders: string[]) {
  const root = emptyFolder();
  for (const folder of folders) folderAt(root, folder.split("/"));
  for (const [paths, isImage] of [[files, false], [images, true]] as const) {
    for (const file of paths) {
      const parts = file.split("/");
      const name = parts.pop() as string;
      folderAt(root, parts).items.push({ name, path: file, isImage });
    }
  }
  return root;
}

function DeleteButton({ path, onDelete }: { path: string; onDelete: (file: string) => void }) {
  return (
    <button
      type="button"
      aria-label={t("deleteFile", { file: path })}
      onClick={() => onDelete(path)}
      className="shrink-0 px-2 text-muted hover:text-red-400"
    >
      ×
    </button>
  );
}

interface FileListProps {
  files: string[];
  removedFiles: string[];
  images: string[];
  folders: string[];
  activeFile: string;
  mainFile: string | null;
  onSelect: (file: string) => void;
  onInsertImage: (image: string) => void;
  onDelete: (file: string) => void;
}

export function FileList({ files, removedFiles, images, folders, activeFile, mainFile, onSelect, onInsertImage, onDelete }: FileListProps) {
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const tree = useMemo(() => buildTree([...files, ...removedFiles], images, folders), [files, removedFiles, images, folders]);

  function toggle(path: string) {
    setClosed((current) => {
      const next = new Set(current);
      if (!next.delete(path)) next.add(path);
      return next;
    });
  }

  function renderFolder(folder: TreeFolder, parent: string, depth: number) {
    const indent = { paddingLeft: `${12 + depth * 12}px` };
    const subfolders = [...folder.folders.entries()].sort(([a], [b]) => a.localeCompare(b));
    const items = [...folder.items].sort((a, b) => a.name.localeCompare(b.name));
    return (
      <>
        {subfolders.map(([name, child]) => {
          const path = parent ? `${parent}/${name}` : name;
          const isOpen = !closed.has(path);
          return (
            <div key={path}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggle(path)}
                style={indent}
                className="block w-full truncate py-1 pr-3 text-left text-xs hover:text-accent"
              >
                {isOpen ? "▾" : "▸"} {name}
              </button>
              {isOpen && renderFolder(child, path, depth + 1)}
            </div>
          );
        })}
        {items.map(({ name, path, isImage }) =>
          isImage ? (
            // A click must not change the document, so inserting has its own button.
            <div key={path} style={indent} className="flex items-center gap-2 py-1 pr-3 text-xs text-muted">
              <span title={path} className="min-w-0 flex-1 truncate">
                🖼 {name}
              </span>
              <button
                type="button"
                title={t("insertImage")}
                onClick={() => onInsertImage(path)}
                className="shrink-0 text-accent hover:underline"
              >
                {t("insert")}
              </button>
              <DeleteButton path={path} onDelete={onDelete} />
            </div>
          ) : (
            <div key={path} className="group flex items-center">
            <button
              type="button"
              title={path}
              disabled={removedFiles.includes(path)}
              onClick={() => onSelect(path)}
              style={indent}
              className={`block min-w-0 flex-1 truncate py-1 pr-1 text-left text-xs hover:text-accent ${
                path === activeFile ? "bg-surface text-accent" : "text-muted"
              } ${removedFiles.includes(path) ? "line-through opacity-50" : ""}`}
            >
              {name}
              {path === mainFile && t("mainFile")}
              {removedFiles.includes(path) && ` (${t("fileRemoved")})`}
            </button>
            {!removedFiles.includes(path) && <DeleteButton path={path} onDelete={onDelete} />}
            </div>
          ),
        )}
      </>
    );
  }

  return (
    <nav aria-label={t("files")} className="py-2">
      {renderFolder(tree, "", 0)}
    </nav>
  );
}
