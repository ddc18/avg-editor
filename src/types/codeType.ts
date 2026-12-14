import type { EventItem } from './modalType';

interface MyCodeMirrorProps {
  plotKey: string,
  currentPlotTotal: number;
  value: string,
  codeBlur: Function,
  errorLines: number[];
  setErrorLines: any;
  listItemActive: EventItem | number;
  list: EventItem[];
  handleModifyEvent: Function;
  itemClick: Function;
}

export type {
  MyCodeMirrorProps
}