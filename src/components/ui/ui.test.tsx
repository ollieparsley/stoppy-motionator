import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from './Button';
import { IconButton } from './IconButton';
import { Toggle } from './Toggle';
import { SegmentedControl } from './SegmentedControl';
import { Slider } from './Slider';
import { ProgressBar } from './ProgressBar';
import { Icon } from './Icon';
import { Sheet } from './Sheet';
import { Modal } from './Modal';

describe('Button', () => {
  it('renders and handles clicks', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Go</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Go' }));
    expect(onClick).toHaveBeenCalledOnce();
  });
  it('does not fire when disabled', async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Nope
      </Button>,
    );
    await userEvent.click(screen.getByRole('button'));
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('IconButton', () => {
  it('exposes its label and pressed state', () => {
    render(<IconButton icon="add" label="Add thing" active />);
    const btn = screen.getByRole('button', { name: 'Add thing' });
    expect(btn).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('Toggle', () => {
  it('reports and toggles checked state', async () => {
    const onChange = vi.fn();
    render(<Toggle label="Grid" checked={false} onChange={onChange} />);
    const sw = screen.getByRole('switch', { name: 'Grid' });
    expect(sw).toHaveAttribute('aria-checked', 'false');
    await userEvent.click(sw);
    expect(onChange).toHaveBeenCalledWith(true);
  });
});

describe('SegmentedControl', () => {
  it('marks the selected tab and emits changes', async () => {
    const onChange = vi.fn();
    render(
      <SegmentedControl
        ariaLabel="Mode"
        value="a"
        onChange={onChange}
        segments={[
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B', icon: 'star' },
        ]}
      />,
    );
    expect(screen.getByRole('tab', { name: 'A' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await userEvent.click(screen.getByRole('tab', { name: /B/ }));
    expect(onChange).toHaveBeenCalledWith('b');
  });
});

describe('Slider', () => {
  it('emits numeric values', async () => {
    const onChange = vi.fn();
    render(
      <Slider label="Vol" min={0} max={10} value={5} onChange={onChange} />,
    );
    const input = screen.getByLabelText('Vol');
    expect(input).toHaveValue('5');
    // fireEvent-style change
    const { fireEvent } = await import('@testing-library/react');
    fireEvent.change(input, { target: { value: '8' } });
    expect(onChange).toHaveBeenCalledWith(8);
  });
});

describe('ProgressBar', () => {
  it('clamps and reports the percentage', () => {
    render(<ProgressBar value={1.5} label="p" />);
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '100',
    );
  });
});

describe('Icon', () => {
  it('is decorative without a label and an image with one', () => {
    const { rerender } = render(<Icon name="add" />);
    expect(screen.getByText('add')).toHaveAttribute('aria-hidden', 'true');
    rerender(<Icon name="add" label="Add" />);
    expect(screen.getByRole('img', { name: 'Add' })).toBeInTheDocument();
  });
});

describe('Sheet', () => {
  it('renders content when open and closes via the button', async () => {
    const onClose = vi.fn();
    render(
      <Sheet open title="My Sheet" onClose={onClose}>
        <p>Body</p>
      </Sheet>,
    );
    expect(screen.getByRole('dialog', { name: 'My Sheet' })).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalled();
  });
  it('renders nothing when closed', () => {
    const { container } = render(
      <Sheet open={false} title="X" onClose={() => {}}>
        <p>Body</p>
      </Sheet>,
    );
    expect(container).toBeEmptyDOMElement();
  });
  it('closes on Escape when dismissible', async () => {
    const onClose = vi.fn();
    render(
      <Sheet open title="S" onClose={onClose}>
        x
      </Sheet>,
    );
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });
});

describe('Modal', () => {
  it('shows when open and dismisses on scrim only when allowed', async () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <Modal open title="M" onClose={onClose}>
        body
      </Modal>,
    );
    await userEvent.click(screen.getByTestId('modal-scrim'));
    expect(onClose).not.toHaveBeenCalled();
    rerender(
      <Modal open title="M" onClose={onClose} dismissOnScrim>
        body
      </Modal>,
    );
    await userEvent.click(screen.getByTestId('modal-scrim'));
    expect(onClose).toHaveBeenCalled();
  });
});
