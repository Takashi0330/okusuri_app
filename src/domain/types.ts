/** 服薬タイミング。固定4スロット。 */
export type SlotId = 'morning' | 'noon' | 'evening' | 'bedtime'

export const ALL_SLOTS: readonly SlotId[] = ['morning', 'noon', 'evening', 'bedtime']

/** 'YYYY-MM-DD' 形式の論理日。文字列の辞書順比較が日付順比較と一致する。 */
export type DateStr = string

export type Medication = {
  id: string
  /** 「ロキソニン錠60mg」 */
  name: string
  /** 「1錠」。自由入力。 */
  dose: string
  /** 服用するスロット。空配列は「スケジュールなし」を意味する。 */
  slots: SlotId[]
  /** この日から服用開始。これより前の日は判定対象外。 */
  startDate: DateStr
  /** 服用終了日（この日を含む）。服用中は null。 */
  endDate: DateStr | null
  note: string
  /** フェーズ2の GS1 スキャン用に予約。 */
  gtin: string | null
}

/** 「飲んだ」という事実のみを記録する。飲み忘れは保存せず導出する。 */
export type DoseRecord = {
  medicationId: string
  /** 論理日 */
  date: DateStr
  slot: SlotId
  /** 実際にボタンを押した時刻（ISO8601）。後追い記録の場合もその操作時刻。 */
  takenAt: string
}

export type Settings = {
  /** 1日の境目となる時刻。既定 4（深夜4時）。0〜11 の範囲。 */
  dayCutoffHour: number
  slotLabels: Record<SlotId, string>
  /** 画面上のスロット表示順。 */
  slotOrder: SlotId[]
}

export type AppData = {
  version: 1
  medications: Medication[]
  records: DoseRecord[]
  settings: Settings
}
