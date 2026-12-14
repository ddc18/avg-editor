type I18nProps = {
  open: boolean;
  onCancel: () => void;
  onOk: () => void;
}
type I18nData = {
  id: string;
  key: string;
  'zh-CN': string;
  'en-US': string;
  'ja-JP': string;
  'ko-KR': string;
  'zh-TW': string;
}

export type {
  I18nProps,
  I18nData
};