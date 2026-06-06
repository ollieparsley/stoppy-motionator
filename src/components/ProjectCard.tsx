import { useState } from 'react';
import { Icon } from './ui/Icon';
import { useThumbnail } from '../features/useThumbnail';
import { relativeTime, pluralize } from '../lib/format';
import { useFrameCount } from '../features/useFrameCount';
import type { Project } from '../types';

interface ProjectCardProps {
  project: Project;
  onOpen: () => void;
  onRename: (name: string) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onExport: () => void;
}

/** A single project tile in the Home grid with an inline overflow menu. */
export function ProjectCard({
  project,
  onOpen,
  onRename,
  onDuplicate,
  onDelete,
  onExport,
}: ProjectCardProps) {
  const thumb = useThumbnail(project);
  const frameCount = useFrameCount(project.id);
  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [draftName, setDraftName] = useState(project.name);

  const aspectClass =
    project.aspectRatio === '1:1'
      ? 'aspect-square'
      : project.aspectRatio === '16:9'
        ? 'aspect-video'
        : 'aspect-[9/16]';

  const commitRename = () => {
    onRename(draftName);
    setRenaming(false);
  };

  return (
    <article className="overflow-hidden rounded-2xl bg-surface-container shadow-sm">
      <button
        onClick={onOpen}
        aria-label={`Open ${project.name}`}
        className={`relative block w-full overflow-hidden bg-surface-variant ${aspectClass}`}
      >
        {thumb ? (
          <img
            src={thumb}
            alt={`${project.name} thumbnail`}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-on-surface-muted">
            <Icon name="movie" className="text-4xl" />
          </span>
        )}
      </button>

      <div className="p-3">
        <div className="flex items-start justify-between gap-2">
          {renaming ? (
            <input
              autoFocus
              aria-label="Project name"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              onBlur={commitRename}
              onKeyDown={(e) => e.key === 'Enter' && commitRename()}
              className="w-full rounded-lg border border-outline bg-surface px-2 py-1 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          ) : (
            <h3 className="truncate text-sm font-bold">{project.name}</h3>
          )}
          <div className="relative">
            <button
              aria-label="Project options"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
              className="flex h-7 w-7 items-center justify-center rounded-full text-on-surface-muted hover:bg-surface-variant"
            >
              <Icon name="more_horiz" />
            </button>
            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-8 z-10 w-40 overflow-hidden rounded-xl bg-surface-container shadow-lg ring-1 ring-outline/30"
              >
                {confirmDelete ? (
                  <button
                    role="menuitem"
                    onClick={onDelete}
                    className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm font-semibold text-red-500 hover:bg-surface-variant"
                  >
                    <Icon name="delete" className="text-lg" /> Confirm delete
                  </button>
                ) : (
                  <>
                    <MenuItem
                      icon="edit"
                      label="Rename"
                      onClick={() => {
                        setRenaming(true);
                        setMenuOpen(false);
                      }}
                    />
                    <MenuItem
                      icon="content_copy"
                      label="Duplicate"
                      onClick={() => {
                        onDuplicate();
                        setMenuOpen(false);
                      }}
                    />
                    <MenuItem
                      icon="ios_share"
                      label="Export"
                      onClick={() => {
                        onExport();
                        setMenuOpen(false);
                      }}
                    />
                    <MenuItem
                      icon="delete"
                      label="Delete"
                      destructive
                      onClick={() => setConfirmDelete(true)}
                    />
                  </>
                )}
              </div>
            )}
          </div>
        </div>
        <div className="mt-1 flex items-center gap-2 text-xs text-on-surface-muted">
          <span>{relativeTime(project.updatedAt)}</span>
          <span aria-hidden="true">·</span>
          <span>{pluralize(frameCount, 'frame')}</span>
        </div>
      </div>
    </article>
  );
}

function MenuItem({
  icon,
  label,
  onClick,
  destructive,
}: {
  icon: string;
  label: string;
  onClick: () => void;
  destructive?: boolean;
}) {
  return (
    <button
      role="menuitem"
      onClick={onClick}
      className={`flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm font-semibold hover:bg-surface-variant ${
        destructive ? 'text-red-500' : 'text-on-surface'
      }`}
    >
      <Icon name={icon} className="text-lg" /> {label}
    </button>
  );
}
