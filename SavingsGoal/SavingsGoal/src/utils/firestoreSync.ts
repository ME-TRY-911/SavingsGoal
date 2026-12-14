import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import {
  buildFirestoreErrorInfo,
  db,
  OperationType,
} from '../firebase';
import type { ReminderSettings, SavingsGoal } from '../types/savings';

export const FIRESTORE_RULES_SNIPPET = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;

      match /goals/{goalId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }

      match /settings/{settingId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
    }
  }
}`;

function isPermissionDenied(error: unknown): boolean {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  const msg = error instanceof Error ? error.message : String(error);
  return (
    code.includes('permission-denied') ||
    msg.toLowerCase().includes('missing or insufficient permissions')
  );
}

export async function saveUserProfile(user: User): Promise<boolean> {
  const path = `users/${user.uid}`;
  try {
    await setDoc(
      doc(db, 'users', user.uid),
      {
        uid: user.uid,
        displayName: user.displayName ?? '',
        email: user.email ?? '',
        photoURL: user.photoURL ?? '',
        lastLoginAt: new Date().toISOString(),
      },
      { merge: true }
    );
    return true;
  } catch (error) {
    if (!isPermissionDenied(error)) {
      const info = buildFirestoreErrorInfo(error, OperationType.WRITE, path);
      console.warn('Firestore profile sync skipped:', info.error);
    }
    return false;
  }
}

export function subscribeUserGoals(
  uid: string,
  onGoals: (goals: SavingsGoal[]) => void,
  onPermissionError: () => void
): Unsubscribe {
  const path = `users/${uid}/goals`;
  const q = query(collection(db, 'users', uid, 'goals'), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const cloudGoals: SavingsGoal[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as SavingsGoal;
        if (data && data.id && data.name) {
          cloudGoals.push(data);
        }
      });
      cloudGoals.sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1));
      onGoals(cloudGoals);
    },
    (error) => {
      if (isPermissionDenied(error)) {
        onPermissionError();
        return;
      }
      const info = buildFirestoreErrorInfo(error, OperationType.LIST, path);
      console.warn('Firestore goals subscription issue:', info.error);
      onPermissionError();
    }
  );
}

export async function seedCloudGoalsIfFirstLogin(
  uid: string,
  localGoals: SavingsGoal[]
): Promise<boolean> {
  const path = `users/${uid}/goals`;
  try {
    const userDocRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userDocRef);
    const alreadyInitialized = Boolean(userSnap.data()?.initialized);
    if (alreadyInitialized) {
      return false;
    }

    const q = query(collection(db, 'users', uid, 'goals'), limit(1));
    const snap = await getDocs(q);
    if (snap.empty && localGoals.length > 0) {
      await Promise.all(
        localGoals.slice(0, 10).map((goal) =>
          setDoc(
            doc(db, 'users', uid, 'goals', goal.id),
            sanitizeGoalForFirestore(goal)
          )
        )
      );
    }

    await setDoc(userDocRef, { initialized: true }, { merge: true });
    return snap.empty;
  } catch (error) {
    if (!isPermissionDenied(error)) {
      const info = buildFirestoreErrorInfo(error, OperationType.WRITE, path);
      console.warn('Firestore seed skipped:', info.error);
    }
    return false;
  }
}

export async function saveGoalToFirestore(
  uid: string,
  goal: SavingsGoal
): Promise<void> {
  const path = `users/${uid}/goals/${goal.id}`;
  try {
    await setDoc(
      doc(db, 'users', uid, 'goals', goal.id),
      sanitizeGoalForFirestore(goal)
    );
  } catch (error) {
    const info = buildFirestoreErrorInfo(error, OperationType.WRITE, path);
    if (!isPermissionDenied(error)) {
      console.warn('Firestore write failed:', info.error);
    }
    throw new Error(info.error);
  }
}

export async function deleteGoalFromFirestore(
  uid: string,
  goalId: string
): Promise<void> {
  const path = `users/${uid}/goals/${goalId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'goals', goalId));
  } catch (error) {
    const info = buildFirestoreErrorInfo(error, OperationType.DELETE, path);
    if (!isPermissionDenied(error)) {
      console.warn('Firestore delete failed:', info.error);
    }
    throw new Error(info.error);
  }
}

export async function loadReminderFromFirestore(
  uid: string
): Promise<ReminderSettings | null> {
  const path = `users/${uid}/settings/reminder`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'settings', 'reminder'));
    if (snap.exists()) {
      const data = snap.data() as ReminderSettings;
      if (typeof data.enabled === 'boolean') {
        return {
          enabled: data.enabled,
          time: typeof data.time === 'string' ? data.time : '20:00',
        };
      }
    }
  } catch (error) {
    if (!isPermissionDenied(error)) {
      const info = buildFirestoreErrorInfo(error, OperationType.GET, path);
      console.warn('Firestore reminder read skipped:', info.error);
    }
  }
  return null;
}

export async function saveReminderToFirestore(
  uid: string,
  reminder: ReminderSettings
): Promise<void> {
  const path = `users/${uid}/settings/reminder`;
  try {
    await setDoc(doc(db, 'users', uid, 'settings', 'reminder'), reminder);
  } catch (error) {
    if (!isPermissionDenied(error)) {
      const info = buildFirestoreErrorInfo(error, OperationType.WRITE, path);
      console.warn('Firestore reminder write skipped:', info.error);
    }
  }
}

function sanitizeGoalForFirestore(goal: SavingsGoal): SavingsGoal {
  const sanitized: SavingsGoal = {
    id: goal.id,
    name: goal.name,
    targetAmount: goal.targetAmount,
    savedAmount: goal.savedAmount,
    category: goal.category,
    targetDate: goal.targetDate,
    createdAt: goal.createdAt,
    baselineDailyRate: goal.baselineDailyRate,
    backlogAmount: goal.backlogAmount,
    skippedCount: goal.skippedCount,
    history: goal.history ?? {},
    transactions: Array.isArray(goal.transactions)
      ? goal.transactions.slice(0, 200)
      : [],
  };
  if (goal.completedAt) {
    sanitized.completedAt = goal.completedAt;
  }
  return sanitized;
}
