import { ImgSelectProps } from "./modalType"

/**ui编辑背景图表单项目 */
export interface UIImgType {
    /**原图高度 */
    height: number,
    /**原图宽度 */
    width: number,
    /**图片名 */
    name: string,
    /**图片连接 */
    url: string,
    /**图片id */
    id: string,
    /**显示宽度 */
    w: number,
    /**显示高度 */
    h: number,
    /**x位置 */
    x: number,
    /**y位置 */
    y: number
}

/**ui编辑按钮表单项目 */
export interface UIBtnType {
    /**正常态图片高度 */
    nHeight: number,
    /**正常态图片宽度 */
    nWidth: number,
    /**正常态图片名 */
    nName: string,
    /**正常态图片连接 */
    nUrl: string,
    /**正常态图片id */
    nId: string,
    /**激活态图片高度 */
    aHeight: number,
    /**激活态图片宽度 */
    aWidth: number,
    /**激活态图片名 */
    aName: string,
    /**激活态图片连接 */
    aUrl: string,
    /**激活态图片id */
    aId: string,
    /**悬浮态图片高度 */
    hHeight: number,
    /**悬浮态图片宽度 */
    hWidth: number,
    /**悬浮态图片名 */
    hName: string,
    /**悬浮态图片连接 */
    hUrl: string,
    /**悬浮态图片id */
    hId: string,
    /**x位置 */
    x: number,
    /**y位置 */
    y: number,
    w: number,
    h: number,
    condition_func?: string;
}

/**ui编辑滑动条表单项目 */
export interface UISliderType {
    /**正常态图片高度 */
    nBtnHeight: number,
    /**正常态图片宽度 */
    nBtnWidth: number,
    /**正常态图片名 */
    nBtnName: string,
    /**正常态图片连接 */
    nBtnUrl: string,
    /**正常态图片id */
    nBtnId: string,

    /**激活态图片高度 */
    aBtnHeight: number,
    /**激活态图片宽度 */
    aBtnWidth: number,
    /**激活态图片名 */
    aBtnName: string,
    /**激活态图片连接 */
    aBtnUrl: string,
    /**激活态图片id */
    aBtnId: string,

    /**悬停态图片高度 */
    hBtnHeight: number,
    /**悬停态图片宽度 */
    hBtnWidth: number,
    /**悬停态图片名 */
    hBtnName: string,
    /**悬停态图片连接 */
    hBtnUrl: string,
    /**悬停态图片id */
    hBtnId: string,

    /**设置条前景图高度 */
    sliderFrontHeight: number,
    /**设置条前景图宽度 */
    sliderFrontWidth: number,
    /**设置条前景图名 */
    sliderFrontName: string,
    /**设置条前景图连接 */
    sliderFrontUrl: string,
    /**设置条前景图id */
    sliderFrontId: string,

    /**设置条背景图高度 */
    sliderBackHeight: number,
    /**设置条背景图宽度 */
    sliderBackWidth: number,
    /**设置条背景图名 */
    sliderBackName: string,
    /**设置条背景图连接 */
    sliderBackUrl: string,
    /**设置条背景图id */
    sliderBackId: string,

    /**x位置 */
    x: number,
    /**y位置 */
    y: number
}

/**ui编辑音乐表单项目 */
export interface UIMusicType {
    url: string,
    id: string,
    name: string,
    loop: boolean,
    volume: number,
    disable: boolean,
}

export interface UITextareaType {
    x: number,
    y: number,
    w: number,
    h: number,
    fontSize: number,
    lineHeight: number,
    color: string,
    bold: boolean,
    italic: boolean,
    fontFamily: string
}

/**ui图片表单项目 */
export interface UIImg1Type {
    /**原图高度 */
    height: number,
    /**原图宽度 */
    width: number,
    /**图片名 */
    name: string,
    /**图片连接 */
    url: string,
    /**图片id */
    id: string,
    /**显示宽度 */
    w: number,
    /**显示高度 */
    h: number,
    /**x位置 */
    x: number,
    /**y位置 */
    y: number,
    /**可见度 */
    opacity: number
}

/**对话框模式 (显示角色名显示\显示角色头像\显示背景图) */
export type ModeType = 'name' | 'avatar' | 'bg'
/**文本水平对齐 */
export type HorizontalType = 'LEFT' | 'CENTER' | 'RIGHT'
/**文本垂直对齐 */
export type VerticalType = 'TOP' | 'CENTER' | 'BOTTOM'
/**对话属性类型 (保留\待点击\换页\换行\点击后换行) */
export type DialogType = 'reserve' | 'delayClick' | 'changePage' | 'lineFeed' | 'clickLineFeed'

/**ui对话框表单 */
export interface DialogForm {
    /**模式 */
    mode: ModeType[],
    /**对话框容器 */
    block: { w: number, h: number, x: number, y: number, },
    /**角色名 */
    name: { x: number, y: number, w: number, h: number, fontSize: number, color: string, bold: boolean, italic: boolean, fontFamily: string, index: number },
    /**对话文本 */
    text: { x: number, y: number, w: number, h: number, horizontalAlign: HorizontalType, verticalAlign: VerticalType, lineHeight: number, index: number },
    /**对话框背景 */
    talkbgImg: UIImg1Type & { index: number },
    /**对话框背景是否点击穿透 */
    isAlphaHit: boolean;
    /**对话框头像 */
    avatar: UIImg1Type & { index: number },
    /**角色名背景 */
    nameBgImg: UIImg1Type & { index: number },
    /**对话属性 */
    dialogType: DialogType,
    /**头像类型 */
    roleType: string,
    /**spine头像数据*/
    avatarSpine: {
        /**缩放 */
        scale: number;
        /**皮肤 */
        skinData: { action_name: string; upFunc: string }[];
        /**动作 */
        animationData: string[];
        /**播放模式 0：顺序播放  1：乱序播放 */
        type: number;
        /**所有动画的时间缩放率 */
        timeScale: number;
        /**动画循环次数，默认为 -1，表示无限循环 */
        loopCount: number;
        /**动画播放延迟，单位为毫秒 */
        playDelay: number;
        /**透明度（0~100） */
        opacity: number;
        /**是否水平翻转 */
        horizontalFlip: boolean;
        /**是否垂直翻转 */
        verticalFlip: boolean;
        /**骨骼动画资源id */
        res_id: string;
    },

    /**隐藏按钮 信息 */
    hideBtnData: {
        /**是否显示 */
        has: boolean;
        /**位置X */
        x: number;
        /**位置Y */
        y: number;
        /**缩放 */
        scale: number;
        /**对话框显示状态 文本 */
        content: string;
        /**对话框隐藏状态 文本 */
        content2: string;
        /**对话框隐藏状态 正常态 */
    },
    /**隐藏按钮 对话框隐藏状态 正常态 */
    hideBtnHN: ImgSelectProps;
    /**隐藏按钮 对话框隐藏状态 按下态 */
    hideBtnHP: ImgSelectProps;
    /**隐藏按钮 对话框隐藏状态 悬停态 */
    hideBtnHH: ImgSelectProps;
    /**隐藏按钮 对话框显示状态 正常态 */
    hideBtnSN: ImgSelectProps;
    /**隐藏按钮 对话框显示状态 按下态 */
    hideBtnSP: ImgSelectProps;
    /**隐藏按钮 对话框显示状态 悬停态 */
    hideBtnSH: ImgSelectProps;

    /**自动按钮 信息 */
    autoBtnData: {
        /**是否显示 */
        has: boolean;
        /**位置X */
        x: number;
        /**位置Y */
        y: number;
        /**缩放 */
        scale: number;
        /**未自动播放 按钮文本 */
        content: string;
        /**自动播放中 按钮文本 */
        content2: string;
    }
    /**自动按钮 停止自动播放 正常态 */
    autoBtnSN: ImgSelectProps;
    /**自动按钮 停止自动播放 按下态 */
    autoBtnSP: ImgSelectProps;
    /**自动按钮 停止自动播放 悬停态 */
    autoBtnSH: ImgSelectProps;
    /**自动按钮 自动播放中 正常态 */
    autoBtnAN: ImgSelectProps;
    /**自动按钮 自动播放中 按下态 */
    autoBtnAP: ImgSelectProps;
    /**自动按钮 自动播放中 悬停态 */
    autoBtnAH: ImgSelectProps;
}

export interface UITextFrom {
    x: number,
    y: number,
    w: number,
    fontSize: number,
    color: string,
    bold: boolean,
    italic: boolean,
    fontFamily: string
}

/**环境编辑表单 */
export interface SetupForm {
    /**背景图 */
    bgImg: UIImgType,
    //对话速度
    talkSilder: UISliderType,
    //自动速度
    autoSilder: UISliderType,
    //音乐音量
    musicSilder: UISliderType,
    //音效音量
    soundSlider: UISliderType,
    //关闭按钮
    closeBtn: UIBtnType,
}