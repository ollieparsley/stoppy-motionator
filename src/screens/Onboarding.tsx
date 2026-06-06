import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { useSettingsStore } from '../store/useSettingsStore';

interface Step {
  icon: string;
  headline: string;
  body: string;
}

const STEPS: Step[] = [
  {
    icon: 'stand',
    headline: 'Set the stage',
    body: "Mount your phone above your scene so it doesn't move between shots.",
  },
  {
    icon: 'touch_app',
    headline: 'Tap to capture',
    body: 'Each tap freezes a frame. Use the ghost overlay to line up your next move.',
  },
  {
    icon: 'play_circle',
    headline: 'Bring it to life',
    body: 'Hit play to watch your animation. Export as MP4 or GIF to share it anywhere.',
  },
];

/** First-run 3-step onboarding guide (PRD §5, screens §2–4). */
export function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const setOnboardingComplete = useSettingsStore(
    (s) => s.setOnboardingComplete,
  );

  const finish = () => {
    setOnboardingComplete(true);
    navigate('/', { replace: true });
  };

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  return (
    <div className="flex h-full flex-col bg-surface">
      <header className="flex h-14 items-center justify-between px-4">
        {step > 0 ? (
          <button
            aria-label="Back"
            onClick={() => setStep(step - 1)}
            className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-surface-variant"
          >
            <Icon name="arrow_back" />
          </button>
        ) : (
          <span className="h-10 w-10" />
        )}
        {!isLast && (
          <button
            onClick={finish}
            className="rounded-full px-3 py-2 text-sm font-semibold text-on-surface-muted hover:text-on-surface"
          >
            Skip
          </button>
        )}
      </header>

      <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
        <div className="mb-10 flex h-44 w-44 items-center justify-center rounded-full bg-brand-100">
          <Icon
            name={current.icon}
            className="text-7xl text-brand-500"
            filled
          />
        </div>
        <h1 className="mb-3 text-3xl font-black">{current.headline}</h1>
        <p className="max-w-xs text-on-surface-muted">{current.body}</p>
      </div>

      <div className="flex flex-col gap-5 px-8 pb-10">
        <div
          className="flex justify-center gap-2"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={STEPS.length}
          aria-valuenow={step + 1}
          aria-label={`Step ${step + 1} of ${STEPS.length}`}
        >
          {STEPS.map((_, i) => (
            <span
              key={i}
              className={`h-2 rounded-full transition-all ${
                i === step ? 'w-6 bg-brand-500' : 'w-2 bg-outline/50'
              }`}
            />
          ))}
        </div>
        <Button
          size="lg"
          fullWidth
          onClick={() => (isLast ? finish() : setStep(step + 1))}
        >
          {isLast ? 'Get Started' : 'Next'}
        </Button>
      </div>
    </div>
  );
}
