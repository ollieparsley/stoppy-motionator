import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AspectFrame } from './AspectFrame';
import { FilmStrip } from './FilmStrip';
import { ProjectCard } from './ProjectCard';
import { resetStores } from '../test/render';
import { getRepository } from '../store/repository';
import { createProject } from '../lib/project-factory';
import { DEFAULT_SETTINGS, type Frame } from '../types';

beforeEach(resetStores);

describe('AspectFrame', () => {
  it.each(['1:1', '9:16', '16:9'] as const)(
    'renders children for %s',
    (aspect) => {
      render(
        <AspectFrame aspect={aspect}>
          <span>inside</span>
        </AspectFrame>,
      );
      expect(screen.getByText('inside')).toBeInTheDocument();
      expect(screen.getByTestId('aspect-frame')).toBeInTheDocument();
    },
  );
});

describe('FilmStrip', () => {
  const frames: Frame[] = [0, 1, 2].map((i) => ({
    id: `f${i}`,
    projectId: 'p',
    order: i,
    width: 1,
    height: 1,
    source: 'capture',
    createdAt: i,
  }));

  it('shows an empty hint with no frames', () => {
    render(
      <FilmStrip
        frames={[]}
        frameUrls={{}}
        currentIndex={0}
        selection={new Set()}
        selecting={false}
        onSelectFrame={() => {}}
        onToggleSelect={() => {}}
      />,
    );
    expect(screen.getByText(/no frames yet/i)).toBeInTheDocument();
  });

  it('marks the current frame and selects on tap', async () => {
    const onSelect = vi.fn();
    render(
      <FilmStrip
        frames={frames}
        frameUrls={{}}
        currentIndex={1}
        selection={new Set()}
        selecting={false}
        onSelectFrame={onSelect}
        onToggleSelect={() => {}}
      />,
    );
    expect(
      screen.getByRole('listitem', { name: /Frame 2, current/ }),
    ).toHaveAttribute('aria-current', 'true');
    await userEvent.click(screen.getByRole('listitem', { name: /Frame 3/ }));
    expect(onSelect).toHaveBeenCalledWith(2);
  });

  it('toggles selection in select mode', async () => {
    const onToggle = vi.fn();
    render(
      <FilmStrip
        frames={frames}
        frameUrls={{}}
        currentIndex={0}
        selection={new Set(['f0'])}
        selecting
        onSelectFrame={() => {}}
        onToggleSelect={onToggle}
      />,
    );
    await userEvent.click(screen.getByRole('listitem', { name: /Frame 2/ }));
    expect(onToggle).toHaveBeenCalledWith('f1');
  });
});

describe('ProjectCard', () => {
  it('loads the thumbnail and frame count from storage', async () => {
    const project = createProject(
      { name: 'Counted', aspectRatio: '1:1', fps: 12 },
      DEFAULT_SETTINGS,
    );
    await getRepository().saveProject(project);
    await getRepository().saveFrame(
      {
        id: 'frame-1',
        projectId: project.id,
        order: 0,
        width: 10,
        height: 10,
        source: 'capture',
        createdAt: 1,
        bytes: 10,
      },
      new Blob([new Uint8Array(10)]),
    );

    render(
      <ProjectCard
        project={project}
        onOpen={() => {}}
        onRename={() => {}}
        onDuplicate={() => {}}
        onDelete={() => {}}
        onExport={() => {}}
      />,
    );
    await waitFor(() =>
      expect(screen.getByText('1 frame')).toBeInTheDocument(),
    );
  });

  it('invokes export from the overflow menu', async () => {
    const onExport = vi.fn();
    const project = createProject(
      { name: 'Exp', aspectRatio: '16:9', fps: 12 },
      DEFAULT_SETTINGS,
    );
    render(
      <ProjectCard
        project={project}
        onOpen={() => {}}
        onRename={() => {}}
        onDuplicate={() => {}}
        onDelete={() => {}}
        onExport={onExport}
      />,
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Project options' }),
    );
    await userEvent.click(screen.getByRole('menuitem', { name: 'Export' }));
    expect(onExport).toHaveBeenCalled();
  });
});
