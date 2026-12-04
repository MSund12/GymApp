import { LiftProgress } from '@/components/lift-progress';
import { useLiftHistory } from '@/hooks/use-lift-history';

export default function LiftProgressScreen() {
  const { state, retry } = useLiftHistory();
  return <LiftProgress detail state={state} retry={retry} />;
}
