import { ActionDialog } from '@/components/action-dialog';
import { workoutTitle, type WorkoutDraft } from '@/data/workout';

export function WorkoutResumeDialog({ draft, onResume, onClose }: {
  draft: WorkoutDraft | null;
  onResume: (draft: WorkoutDraft) => void;
  onClose: () => void;
}) {
  if (!draft) return null;

  return (
    <ActionDialog
      title="Workout in progress"
      name={workoutTitle(draft)}
      message="Resume your current workout to keep your progress."
      action="Resume workout"
      onConfirm={() => onResume(draft)}
      onCancel={onClose}
    />
  );
}
