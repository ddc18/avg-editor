package storage

import (
	"encoding/json"
	"strings"
)

// 版本类型取值，与前端 OpenModal 的 tab 保持一致。
const (
	VersionTypeBackup  = 1 // 手工备份，前端可改名与删除
	VersionTypeHistory = 2 // 历史版本，前端只读展示
)

// VersionBackupLimit 单个作品保留的手工备份数量上限，与前端 OpenModal 的 max 一致。
const VersionBackupLimit = 10

// VersionHistoryRecoverName 恢复前自动存档使用的名称，前端历史版本 tab 会展示它。
const VersionHistoryRecoverName = "恢复前存档"

// VersionTimeLayout 版本时间的序列化格式，前端用 dayjs 直接解析该字符串。
const VersionTimeLayout = "2006-01-02 15:04:05"

// VersionInfo 表示版本列表中的一条记录，字段名对齐前端 version/queryList 的消费方式。
type VersionInfo struct {
	Version string `json:"version"` // 版本号，前端用作列表 rowKey
	Name    string `json:"name"`    // 版本名称
	Type    int    `json:"type"`    // 1 手工备份、2 历史版本
	Time    string `json:"time"`    // 备份时间，格式见 VersionTimeLayout
}

// GameSnapshot 表示一个作品的内容快照。
// 覆盖目录树、正文、作品级文档、素材、Spine、变量、数组与商品；
// 不含作品基础信息、团队成员与编辑占用，恢复时也不应改动它们。
type GameSnapshot struct {
	TreeDocuments    []SnapshotTreeDocument    `json:"treeDocuments"`    // 三棵目录树
	NodeContents     []SnapshotNodeContent     `json:"nodeContents"`     // UI/函数/剧情详情
	GameDocuments    []SnapshotGameDocument    `json:"gameDocuments"`    // 设置/常用/防作弊/多语言
	ResourceCatalogs []SnapshotResourceCatalog `json:"resourceCatalogs"` // 素材目录
	Resources        []SnapshotResource        `json:"resources"`        // 素材条目
	Spines           []SnapshotSpine           `json:"spines"`           // Spine 组装结果
	VariableCatalogs []SnapshotVariableCatalog `json:"variableCatalogs"` // 变量分组
	Variables        []SnapshotVariable        `json:"variables"`        // 变量
	Arrays           []SnapshotArray           `json:"arrays"`           // 数组定义
	ArrayItems       []SnapshotArrayItem       `json:"arrayItems"`       // 数组项
	Commodities      []SnapshotCommodity       `json:"commodities"`      // 商品
}

// SnapshotTreeDocument 对应 editor_tree_documents 的一行。
type SnapshotTreeDocument struct {
	TreeKind string `json:"treeKind"` // 树类型 ui/code/story
	Data     string `json:"data"`     // 整棵目录的 JSON 文本
}

// SnapshotNodeContent 对应 editor_node_contents 的一行。
type SnapshotNodeContent struct {
	NodeID      string `json:"nodeId"`      // 节点 ID
	ContentKind string `json:"contentKind"` // 详情类型 ui/code/story
	Data        string `json:"data"`        // 原文
	WordCount   int    `json:"wordCount"`   // 剧情字数，非剧情节点为 0
}

// SnapshotGameDocument 对应 editor_game_documents 的一行。
type SnapshotGameDocument struct {
	DocumentKind string `json:"documentKind"` // 文档类型 setting/favor/cheat/i18n
	Data         string `json:"data"`         // 文档原文
}

// SnapshotResourceCatalog 对应 editor_resource_catalogs 的一行。
type SnapshotResourceCatalog struct {
	ResourceType int    `json:"resourceType"` // 素材类型，8 为 Spine 组
	CatalogName  string `json:"catalogName"`  // 目录名
	SortOrder    int    `json:"sortOrder"`    // 目录顺序
}

// SnapshotResource 对应 editor_resources 的一行。
type SnapshotResource struct {
	ResourceID        string `json:"resourceId"`        // 资源 ID
	ResourceType      int    `json:"resourceType"`      // 素材类型
	CatalogName       string `json:"catalogName"`       // 所属目录名
	CatalogSortOrder  int    `json:"catalogSortOrder"`  // 目录顺序快照
	ResourceSortOrder int    `json:"resourceSortOrder"` // 目录内资源顺序
	Name              string `json:"name"`              // 文件名
	URL               string `json:"url"`               // 资源地址
	Size              int64  `json:"size"`              // 文件大小
	UploadedAt        int64  `json:"uploadedAt"`        // 上传时间戳
	Width             int    `json:"width"`             // 图片宽度
	Height            int    `json:"height"`            // 图片高度
	SpineID           string `json:"spineId"`           // Spine 组 ID，非 Spine 子文件为空
}

// SnapshotSpine 对应 editor_spines 的一行。
type SnapshotSpine struct {
	SpineID         string `json:"spineId"`         // Spine 组 ID
	CoverResourceID string `json:"coverResourceId"` // 封面资源 ID
	AtlasResourceID string `json:"atlasResourceId"` // atlas 资源 ID
	JSONResourceID  string `json:"jsonResourceId"`  // json 资源 ID
	PicsJSON        string `json:"picsJson"`        // png 图集资源 ID 数组的 JSON 文本
	Width           int    `json:"width"`           // 逻辑宽度
	Height          int    `json:"height"`          // 逻辑高度
}

// SnapshotVariableCatalog 对应 editor_variable_catalogs 的一行。
type SnapshotVariableCatalog struct {
	CatalogID    string `json:"catalogId"`    // 分组 ID
	VariableType int    `json:"variableType"` // 变量类型
	Name         string `json:"name"`         // 分组名
	SortOrder    int    `json:"sortOrder"`    // 分组顺序
}

// SnapshotVariable 对应 editor_variables 的一行。
type SnapshotVariable struct {
	VariableID   string `json:"variableId"`   // 变量 ID
	VariableType int    `json:"variableType"` // 变量类型
	CatalogID    string `json:"catalogId"`    // 所属分组 ID
	VarKey       string `json:"varKey"`       // 变量名
	NumberValue  int    `json:"numberValue"`  // 固定数值
	RandMax      int    `json:"randMax"`      // 随机最大值
	RandMin      int    `json:"randMin"`      // 随机最小值
	StringValue  string `json:"stringValue"`  // 字符串值
	Comment      string `json:"comment"`      // 备注
	ValueType    int    `json:"valueType"`    // 1 数值、2 字符串
	Flag         int    `json:"flag"`         // 0 固定、1 随机
	SortOrder    int    `json:"sortOrder"`    // 组内顺序
}

// SnapshotArray 对应 editor_arrays 的一行。
type SnapshotArray struct {
	ArrayID   string `json:"arrayId"`   // 数组 ID
	ArrayType int    `json:"arrayType"` // 数组类型
	Name      string `json:"name"`      // 数组名
	ValueType int    `json:"valueType"` // 数组配置类型
	MaxCount  int    `json:"maxCount"`  // 数组最大行数
	SortOrder int    `json:"sortOrder"` // 数组顺序
}

// SnapshotArrayItem 对应 editor_array_items 的一行。
type SnapshotArrayItem struct {
	ItemID      string `json:"itemId"`      // 数组项 ID
	ArrayType   int    `json:"arrayType"`   // 数组类型
	ArrayID     string `json:"arrayId"`     // 所属数组 ID
	NumberValue int    `json:"numberValue"` // 固定数值
	RandMax     int    `json:"randMax"`     // 随机最大值
	RandMin     int    `json:"randMin"`     // 随机最小值
	StringValue string `json:"stringValue"` // 字符串值
	Comment     string `json:"comment"`     // 备注
	ValueType   int    `json:"valueType"`   // 1 数值、2 字符串
	Flag        int    `json:"flag"`        // 0 固定、1 随机
	SortOrder   int    `json:"sortOrder"`   // 数组内顺序
}

// SnapshotCommodity 对应 editor_commodities 的一行。
type SnapshotCommodity struct {
	ProductID    string `json:"productId"`    // 商品 ID
	ProductType  int    `json:"productType"`  // 1 单品、2 礼包
	Type         int    `json:"type"`         // 单品类型
	Name         string `json:"name"`         // 商品名称
	PriceCoins   int    `json:"priceCoins"`   // M 币价格
	PriceCoupons int    `json:"priceCoupons"` // M 券价格
	BuyNum       int    `json:"buyNum"`       // 购买属性
	EffectJSON   string `json:"effectJson"`   // effect JSON 文本
	SortOrder    int    `json:"sortOrder"`    // 商品顺序
}

// DecodeSnapshot 解析快照 JSON 并做完整性校验，失败统一返回 ErrSnapshotInvalid。
func DecodeSnapshot(payload string) (GameSnapshot, error) {
	var snapshot GameSnapshot // 解析后的作品快照
	if err := json.Unmarshal([]byte(payload), &snapshot); err != nil {
		return GameSnapshot{}, ErrSnapshotInvalid
	}
	if err := ValidateSnapshot(snapshot); err != nil {
		return GameSnapshot{}, err
	}

	return snapshot, nil
}

// ValidateSnapshot 校验快照各分段是否具备恢复所需的最小内容。
// 任一记录缺少标识字段即视为残缺快照，交由调用方整体放弃恢复。
func ValidateSnapshot(snapshot GameSnapshot) error {
	for _, row := range snapshot.TreeDocuments {
		if strings.TrimSpace(row.TreeKind) == "" {
			return ErrSnapshotInvalid
		}
	}
	for _, row := range snapshot.NodeContents {
		if strings.TrimSpace(row.NodeID) == "" || strings.TrimSpace(row.ContentKind) == "" {
			return ErrSnapshotInvalid
		}
	}
	for _, row := range snapshot.GameDocuments {
		if strings.TrimSpace(row.DocumentKind) == "" {
			return ErrSnapshotInvalid
		}
	}
	for _, row := range snapshot.ResourceCatalogs {
		if strings.TrimSpace(row.CatalogName) == "" {
			return ErrSnapshotInvalid
		}
	}
	for _, row := range snapshot.Resources {
		if strings.TrimSpace(row.ResourceID) == "" {
			return ErrSnapshotInvalid
		}
	}
	for _, row := range snapshot.Spines {
		if strings.TrimSpace(row.SpineID) == "" {
			return ErrSnapshotInvalid
		}
	}
	for _, row := range snapshot.VariableCatalogs {
		if strings.TrimSpace(row.CatalogID) == "" {
			return ErrSnapshotInvalid
		}
	}
	for _, row := range snapshot.Variables {
		if strings.TrimSpace(row.VariableID) == "" || strings.TrimSpace(row.CatalogID) == "" {
			return ErrSnapshotInvalid
		}
	}
	for _, row := range snapshot.Arrays {
		if strings.TrimSpace(row.ArrayID) == "" {
			return ErrSnapshotInvalid
		}
	}
	for _, row := range snapshot.ArrayItems {
		if strings.TrimSpace(row.ItemID) == "" || strings.TrimSpace(row.ArrayID) == "" {
			return ErrSnapshotInvalid
		}
	}
	for _, row := range snapshot.Commodities {
		if strings.TrimSpace(row.ProductID) == "" {
			return ErrSnapshotInvalid
		}
	}

	return nil
}
