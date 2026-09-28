import { useEffect, useRef } from "react";
import { FileText, Folder, FolderOpen, Network } from "lucide-react";
import {
  activeFs,
  basename,
  children,
  type ShellState,
} from "../engine/filesystem";
export function FileTree({
  shell,
  changed,
}: {
  shell: ShellState;
  changed: string[];
}) {
  const fs = activeFs(shell);
  const treeRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const tree = treeRef.current;
    const target =
      tree?.querySelector<HTMLElement>(".changed") ||
      tree?.querySelector<HTMLElement>(".current");
    if (tree && target)
      tree.scrollTop +=
        target.getBoundingClientRect().top -
        tree.getBoundingClientRect().top -
        tree.clientHeight / 3;
  }, [shell.cwd, shell.machine, changed.join("|")]);
  const node = (path: string, depth: number): React.ReactNode => {
    const isDir = fs[path].type === "directory";
    const current = path === shell.cwd;
    const Icon = isDir ? (current ? FolderOpen : Folder) : FileText;
    return (
      <div key={path}>
        <div
          className={`tree-row ${current ? "current" : ""} ${changed.includes(path) ? "changed" : ""}`}
          style={{ paddingLeft: 16 + depth * 18 }}
        >
          <Icon size={16} />
          <span>{basename(path)}</span>
          {current && <span className="tree-badge">you are here</span>}
          {changed.includes(path) && <span className="tree-new">changed</span>}
        </div>
        {isDir && children(fs, path).map((child) => node(child, depth + 1))}
      </div>
    );
  };
  return (
    <section className="file-panel">
      <div className="panel-heading">
        <div>
          <Network size={17} />
          <h2>File explorer</h2>
        </div>
        <span>
          {shell.machine === "server"
            ? "REMOTE · FICTIONAL"
            : "LIVE VIRTUAL FILESYSTEM"}
        </span>
      </div>
      <div className="path-bar">
        <FolderOpen size={16} />
        <code>{shell.cwd}</code>
      </div>
      <div ref={treeRef} className="tree" aria-label="Live file tree">
        {node("/", 0)}
      </div>
      <div className="tree-legend">
        <span className="legend-square" />
        Current directory
        <span className="legend-square mint" />
        Last change
      </div>
    </section>
  );
}
