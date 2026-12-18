export type Mode = 'preview' | 'off' | 'on'
export type Receipt = 'preview' | 'recorded' | 'off' | 'tracked'

export interface Analytics {
  mode(): Promise<Mode>
  allow(enabled: boolean): Promise<Mode>
  saved(): Promise<Receipt>
}
