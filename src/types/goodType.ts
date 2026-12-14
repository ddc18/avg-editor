/**单个商品数据类型 */
export interface SingleGoodsType {
    /**商品名字 */
    name: string;
    /**商品id */
    id: string;
    /**M币价格 */
    priceCoins: number;
    /**M券价格 */
    priceCoupons: number;
    /**商品类型 1逻辑锁 2普通数值 3永久数值 */
    type: number;
    /**效果 */
    effect: VarOperationData[];
    /**购买类型 1一次购买 0可重复购买 */
    buyNum: number;
    /**编辑中 */
    edit: boolean;
    /**是否创建 */
    created: boolean;
}

/**单个商品操作变量数据类型 */
export interface VarOperationData {
    /**变量名 */
    varName: string;
    /**变更值 */
    value: number;
    /**加减 */
    operation: 'ADD' | 'REDUCE' | 'EQUALS'
    /**是否是添加按钮 */
    addBtn?: boolean;
}

/**复合商品数据类型 */
export interface MultiGoodsType {
    /**复合商品名 */
    name: string;
    /**复合商品ID */
    id: string;
    /**M币价格 */
    priceCoins: number;
    /**M券价格 */
    priceCoupons: number;
    /**商品类型 0复合商品*/
    type: number;
    /**效果 */
    effect: MultiGoodsEffectType[];
    // buyNum: number;//购买类型
    created: boolean;
    edit: boolean;
}

export interface MultiGoodsEffectType {
    /**单个商品名 */
    name: string;
    /**单个商品ID */
    id: string;
    /**数量 */
    count: number;
}