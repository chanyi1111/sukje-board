import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  setDoc,
  where,
  type Firestore,
} from 'firebase/firestore'

import type { AttendanceRecord } from '@/domain/attendance/Attendance'
import type { AttendanceRepository } from '@/domain/attendance/AttendanceRepository'
import { FirebaseClient } from '@/infrastructure/firebase/FirebaseClient'
import { fromAttendanceDoc, toAttendanceDoc } from './attendanceAdapter'
import { toDataError } from './firestoreErrors'

/** AttendanceRepository 를 Firestore(users/{uid}/characters/{characterId}/attendance/{periodKey})로 구현 */
export class FirestoreAttendanceRepository implements AttendanceRepository {
  constructor(private readonly db: Firestore = FirebaseClient.getInstance().db) {}

  private collectionOf(uid: string, characterId: string) {
    return collection(this.db, 'users', uid, 'characters', characterId, 'attendance')
  }

  async listRange(
    uid: string,
    characterId: string,
    fromKey: string,
    toKey: string,
  ): Promise<AttendanceRecord[]> {
    try {
      // 한 필드에 대한 범위 조건이라 별도 색인 없이 동작한다
      const q = query(
        this.collectionOf(uid, characterId),
        where('periodKey', '>=', fromKey),
        where('periodKey', '<=', toKey),
      )
      const snapshot = await getDocs(q)
      return snapshot.docs.map((d) => fromAttendanceDoc(d.data()))
    } catch (error) {
      throw toDataError(error)
    }
  }

  async save(uid: string, characterId: string, record: AttendanceRecord): Promise<void> {
    try {
      await setDoc(doc(this.collectionOf(uid, characterId), record.periodKey), toAttendanceDoc(record))
    } catch (error) {
      throw toDataError(error)
    }
  }

  async remove(uid: string, characterId: string, periodKey: string): Promise<void> {
    try {
      await deleteDoc(doc(this.collectionOf(uid, characterId), periodKey))
    } catch (error) {
      throw toDataError(error)
    }
  }
}
