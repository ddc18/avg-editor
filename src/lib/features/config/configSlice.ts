import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { ConfigState } from '@/types/configType';
import {configOptionDefaultData,preferenceDefaultData,cursorDefaultData} from '@/common/defaultData'
export const configSlice = createSlice({
  name: 'config',
  initialState: {
    dialogTextData: {
      key: '',
      name: '',
      myType: '',
      font: 'Microsoft Yahei',
      bold: false,
      italic: false,
      fontSize: 30,
      color: 'rgba(0, 0, 0, 1)',
      speed: 9,
      strokeColor: 'rgba(0, 0, 0, 1)',
      strokeWidth: 0,
      shadowColor: 'rgba(0, 0, 0, 1)',
      shadowPos: {
        x: 0,
        y: 0
      },
      textAlignValue: 'center',
      lineHeight: 1,
    },
    textBoxTextData: {
      key: '',
      name: '',
      myType: '',
      font: 'Microsoft Yahei',
      bold: false,
      italic: false,
      fontSize: 30,
      color: 'rgba(0, 0, 0, 1)',
      speed: 9,
      strokeColor: 'rgba(0, 0, 0, 1)',
      strokeWidth: 0,
      shadowColor: 'rgba(0, 0, 0, 1)',
      shadowPos: {
        x: 0,
        y: 0
      },
      textAlignValue: 'center',
      lineHeight: 1,
    },
    optionTextData: {
      key: '',
      name: '',
      myType: '',
      font: 'Microsoft Yahei',
      bold: false,
      italic: false,
      fontSize: 30,
      color: 'rgba(0, 0, 0, 1)',
      speed: 9,
      strokeColor: 'rgba(0, 0, 0, 1)',
      strokeWidth: 0,
      shadowColor: 'rgba(0, 0, 0, 1)',
      shadowPos: {
        x: 0,
        y: 0
      },
      textAlignValue: 'center',
      lineHeight: 1,
    },
    data: {...configOptionDefaultData as ConfigState['data']
    },
    menuSetData:{
      gameMenu: {
        show: false,
        default: {
          id: '',
          name: '',
          url: '',
          size: 0,
          time: 0,
          width: 50,
          height: 50
        },
        click: {
          id: '',
          name: '',
          url: '',
          size: 0,
          time: 0,
          width: 50,
          height: 50
        },
        position: { x: 520, y: -280, z: 0 },
        openUI: { from: '', name: '', id: '' }
      },
      platformMenu: {
        show: true,
        default: {
          id: '',
          name: '',
          url: '',
          size: 0,
          time: 0,
          width: 50,
          height: 50
        },
        click: {
          id: '',
          name: '',
          url: '',
          size: 0,
          time: 0,
          width: 50,
          height: 50
        },
        position: { x: 520, y: -200, z: 0 }
      }
    },
    videoSetData: {},
    preferenceData:{...preferenceDefaultData},
    cursorData:{...cursorDefaultData},
  } as ConfigState,
  reducers: {
    configDataUpdate(state, action: PayloadAction<{ flag: keyof ConfigState, data: any }>) {
      const { flag, data } = action.payload;
      state[flag] = {
        ...state[flag],...data
      };
    }
  },
})

export const { configDataUpdate } = configSlice.actions
export default configSlice.reducer