import { readWorkoutDraft, type LoggedSet, type SavedWorkout, type SavedWorkoutSummary, type WorkoutDraft } from '@/utils/workout';

const draftStore = 'draft';
const workoutsStore = 'workouts';
const draftKey = 'active';

let database: Promise<IDBDatabase> | undefined;

function getDatabase() {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('gymapp-workouts', 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      db.createObjectStore(draftStore);
      db.createObjectStore(workoutsStore, { autoIncrement: true });
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        database = undefined;
      };
      resolve(db);
    };
    request.onerror = () => reject(request.error);
  }).catch((error) => {
    database = undefined;
    throw error;
  });
  return database;
}

async function write(stores: string[], operation: (transaction: IDBTransaction) => void) {
  const db = await getDatabase();
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(stores, 'readwrite');
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
    try {
      operation(transaction);
    } catch (error) {
      transaction.abort();
      reject(error);
    }
  });
}

export async function loadWorkoutDraft() {
  const db = await getDatabase();
  const raw = await readRequest<string | undefined>(db.transaction(draftStore).objectStore(draftStore).get(draftKey));
  return raw === undefined ? null : readWorkoutDraft(raw);
}

export function writeWorkoutDraft(draft: WorkoutDraft) {
  return write([draftStore], (transaction) => {
    transaction.objectStore(draftStore).put(JSON.stringify(draft), draftKey);
  });
}

export function discardWorkoutDraft() {
  return write([draftStore], (transaction) => {
    transaction.objectStore(draftStore).delete(draftKey);
  });
}

export function saveWorkout(draft: WorkoutDraft, sets: LoggedSet[], finishedAt: number) {
  return write([workoutsStore, draftStore], (transaction) => {
    transaction.objectStore(workoutsStore).add({
      date: draft.date, startedAt: draft.startedAt, finishedAt, sets,
    });
    transaction.objectStore(draftStore).delete(draftKey);
  });
}

type WorkoutRecord = Omit<SavedWorkout, 'id'>;

function readRequest<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function listSavedWorkouts(): Promise<SavedWorkoutSummary[]> {
  const db = await getDatabase();
  const store = db.transaction(workoutsStore).objectStore(workoutsStore);
  const [ids, records] = await Promise.all([
    readRequest(store.getAllKeys()),
    readRequest<WorkoutRecord[]>(store.getAll()),
  ]);
  return records.map(({ sets, ...record }, index) => ({
    ...record, id: Number(ids[index]),
    exerciseCount: new Set(sets.map(({ exercisePosition }) => exercisePosition)).size,
    setCount: sets.length,
  })).sort((a, b) => b.date.localeCompare(a.date) || b.startedAt - a.startedAt || b.id - a.id);
}

export async function loadSavedWorkout(id: number): Promise<SavedWorkout | null> {
  const db = await getDatabase();
  const record = await readRequest<WorkoutRecord | undefined>(db.transaction(workoutsStore).objectStore(workoutsStore).get(id));
  return record ? { ...record, id } : null;
}

export function updateSavedWorkout(id: number, date: string, sets: LoggedSet[]) {
  return write([workoutsStore], (transaction) => {
    const store = transaction.objectStore(workoutsStore);
    const request = store.get(id);
    request.onsuccess = () => {
      const record: WorkoutRecord | undefined = request.result;
      if (record) store.put({ ...record, date, sets }, id);
      else transaction.abort();
    };
  });
}
