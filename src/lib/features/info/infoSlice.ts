import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { fetchInfoData } from './reducers';

export interface InfoState {
    /**编辑器基本信息 */
    info: {
        resolution: string;
        id: number;
        gameName: string;
        gameTraditionalName: string;
        gameEnglishName: string;
        gameLang: string;
    },
    /**游戏尺寸 */
    gameSize: {
        width: number,
        height: number,
    },
    // 是否团队成员
    teamData: {
        authority: number;
        team: boolean;
    };
    /**获取编辑器基本信息失败 */
    initError: boolean;
    /**编辑器基本信息初始化完毕 */
    init: boolean
    /**编辑器登录失效 */
    loginExpired: {
        /**非用户所属游戏 */
        notOwner: boolean;
        /**是否失效 */
        expired: boolean;
    }
}

const initialState: InfoState = {
    info: {
        id: 0,
        resolution: '',
        gameName: '',
        gameTraditionalName: '',
        gameEnglishName: '',
        gameLang: '',
    },
    gameSize: {
        width: 1280,
        height: 720
    },
    teamData: {
        authority: 0,
        team: false
    },
    init: false,
    initError: false,
    loginExpired: {
        notOwner: false,
        expired: false,
    }
}
export const infoSlice = createSlice({
    name: 'info',
    initialState,
    reducers: {
        /**登录状态失效 */
        setLoginExpired: (state, action: PayloadAction<boolean>) => {
            state.loginExpired = { expired: true, notOwner: action.payload }
        },
        updateIsTeam: (state, action) => {
            state.teamData = action.payload
        },
    },
    extraReducers: (builder) => {
        builder.addCase(fetchInfoData.fulfilled, (state, action: PayloadAction<InfoState['info']>) => {
            state.info = { ...state.info, ...action.payload }
            // 游戏分辨率
            if (action.payload.resolution === 'upright') {
                state.gameSize = { width: 720, height: 1280 }
            }
            if (action.payload.resolution === 'largeHorizontal') {
                state.gameSize = { width: 1920, height: 1080 }
            }
            if (action.payload.resolution === 'largeUpright') {
                state.gameSize = { width: 1080, height: 1920 }
            }
            state.init = true
        })
        builder.addCase(fetchInfoData.rejected, (state, action) => {
            state.initError = true
            console.error(action.error)
        })
    }
})

export const { setLoginExpired, updateIsTeam } = infoSlice.actions
export default infoSlice.reducer