import { ImgSelectProps } from "./modalType";

/**视频块存储数据类型 */
export interface VideoNode {
    /**视频块宽 */
    width: number;
    /**视频块高 */
    height: number;
    /**视频块x */
    x: number;
    /**视频块y */
    y: number;
    /**是否开始节点 */
    isRoot: boolean;
    /**对应剧情id */
    to_resId: string;

    /**标题 */
    title: string;
    /**标题宽 */
    textW: number;
    /**标题高 */
    textH: number;
    /**标题x */
    textX: number;
    /**标题y */
    textY: number;
    /**样式id */
    styleId: string;
    /**标题字体 */
    fontFamily: string;
    /**标题字号 */
    fontSize: number;
    /**标题颜色 */
    color: string;
    /**标题是否斜体 */
    italic: boolean;
    /**标题是否粗体 */
    bold: boolean;
    /**是否显示标题 */
    hasTitle: boolean;
    /**标题水平对齐 */
    textVerticalAlign: 'VerticalTextAlignment.CENTER' | 'VerticalTextAlignment.TOP' | 'VerticalTextAlignment.BOTTOM';
    /**标题垂直对齐 */
    textHorizontalAlign: 'HorizontalTextAlignment.CENTER' | 'HorizontalTextAlignment.LEFT' | 'HorizontalTextAlignment.RIGHT';
    /**封面x */
    coverX: number;
    /**封面y */
    coverY: number;
    /**封面宽 */
    coverW: number;
    /**封面高 */
    coverH: number;
    /**封面锁定正常图 */
    coverLn: ImgSelectProps;
    /**封面锁定点击图 */
    coverLp: ImgSelectProps;
    /**封面锁定悬停图 */
    coverLh: ImgSelectProps;
    /**封面解锁正常图 */
    coverUn: ImgSelectProps;
    /**封面解锁点击图 */
    coverUp: ImgSelectProps;
    /**封面解锁悬停图 */
    coverUh: ImgSelectProps;
    /**封面已观看正常图 */
    coverWn: ImgSelectProps;
    /**封面已观看点击图 */
    coverWp: ImgSelectProps;
    /**封面已观看悬停图 */
    coverWh: ImgSelectProps;

    /**是否显示背景 */
    hasBg: boolean;
    /**背景锁定正常图 */
    bgLn: ImgSelectProps;
    /**背景锁定点击图 */
    bgLp: ImgSelectProps;
    /**背景锁定悬停图 */
    bgLh: ImgSelectProps;
    /**背景解锁正常图 */
    bgUn: ImgSelectProps;
    /**背景解锁点击图 */
    bgUp: ImgSelectProps;
    /**背景解锁悬停图 */
    bgUh: ImgSelectProps;
    /**背景已观看正常图 */
    bgWn: ImgSelectProps;
    /**背景已观看点击图 */
    bgWp: ImgSelectProps;
    /**背景已观看悬停图 */
    bgWh: ImgSelectProps;

    /**状态锁定条件 */
    conditionL: string;
    /**状态解锁条件 */
    conditionU: string;
    /**状态已观看条件 */
    conditionW: string;

    /**逻辑视图X */
    logicX: number;
    /**逻辑视图Y */
    logicY: number;
    /**输出点列表 */
    outPutList: string[];

    useDefault:boolean;
}

/**节点默认数据 */
export interface VideoDefaultNode extends Pick<VideoNode, 'width' | 'height' | 'textW' | 'textH' | 'textY' | 'textX' | 'fontFamily' | 'fontSize' | 'color' | 'italic' | 'bold' | 'hasTitle' | 'coverH' | 'coverW' | 'coverX' | 'coverY' | 'hasBg' | 'bgLh' | 'bgLn' | 'bgLp' | 'bgUh' | 'bgUn' | 'bgUp' | 'bgWh' | 'bgWn' | 'bgWp' | 'textHorizontalAlign' | 'textVerticalAlign'> {

}

/**连接点存储数据类型 */
export interface ConnectNode {
    /**连接出发点 */
    source: string;
    /**连接终点 */
    target: string;
    /**条件 */
    condition: string;
}

/**进度条存储数据类型 */
export interface PercentageNode {
    /**位置x */
    x: number;
    /**位置y */
    y: number;
    /**是否在滚动视窗中 */
    inScroll: boolean;
    /**背景图 */
    bg: ImgSelectProps;
    /**最大值 */
    maxNum: { obj: string, key: string | number, type: number },
    /**最小值 */
    minNum: { obj: string, key: string | number, type: number },
    /**当前值 */
    num: { obj: string, key: string | number, type: number },
}


/**关闭按钮数据类型 */
export interface CloseBtnData {
    /**位置x */
    x: number;
    /**位置y */
    y: number;
    /**缩放 */
    scale: number;
    /**正常图 */
    imgn: ImgSelectProps;
    /**悬停图 */
    imgh: ImgSelectProps;
    /**点击图 */
    imgp: ImgSelectProps;
    /**点击触发 */
    onClick: {
        /**类型 */
        type: number;
        /**UIid */
        id: string
    } | null;
}

/**滚动视窗数据 */
export interface ScrollBoxData {
    /**滚动类型 0:横向滚动 1:纵向滚动 */
    scrollType: number;
    width: number;
    height: number;
    bg: ImgSelectProps;
}

/**滚动视窗内容数据 */
export interface ScrollContentData {
    width: number;
    height: number;
    bgList: ImgSelectProps[];
}

/**节点类型 */
export type NodeNameType = 'vedio' | 'percentage' | 'condition' | ''