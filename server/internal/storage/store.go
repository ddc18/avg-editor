package storage

import (
	"context"
	"encoding/json"
	"errors"
)

var (
	// ErrGameNotFound 表示请求的作品不存在或当前上下文不可见。
	ErrGameNotFound        = errors.New("game not found")
	ErrCommodityReferenced = errors.New("commodity referenced by bundle")
	// ErrVersionLimitReached 表示手工备份数量已达上限，需要先删除旧备份。
	ErrVersionLimitReached = errors.New("version backup limit reached")
	// ErrVersionNotFound 表示待恢复的版本号在该作品下不存在。
	ErrVersionNotFound = errors.New("version not found")
	// ErrSnapshotInvalid 表示版本快照无法解析或缺少必要内容，恢复应整体放弃。
	ErrSnapshotInvalid = errors.New("version snapshot invalid")
)

const (
	TreeKindUI    = "ui"    // UI 目录树
	TreeKindCode  = "code"  // 函数目录树
	TreeKindStory = "story" // 剧情目录树

	DocumentKindSetting = "setting" // 作品设置文档
	DocumentKindFavor   = "favor"   // 常用组件列表
	DocumentKindCheat   = "cheat"   // 防作弊条件列表
	DocumentKindI18n    = "i18n"    // 多语言文档

	VariableTypeNormal    = 1 // 普通变量
	VariableTypePermanent = 2 // 永久变量
	VariableTypeSystem    = 3 // 系统变量，只读返回

	// 团队权限取值，数字越小权限越高，与前端身份下拉保持一致。
	AuthorityOwner  = 0 // 所有者
	AuthorityManage = 1 // 可管理
	AuthorityEdit   = 2 // 可编辑
	AuthorityView   = 3 // 可查看

	// 编辑占用主题，取值与前端 team/unlock 的 topic 参数一致。
	TeamTopicVariable  = "var"       // 变量数据主题
	TeamTopicArray     = "array"     // 数组数据主题
	TeamTopicCommodity = "commodity" // 商品数据主题
)

// GameInfo 对应编辑器首屏读取的作品基础信息。
type GameInfo struct {
	ID                  int64  `json:"id"`                  // 作品外部 ID
	Resolution          string `json:"resolution"`          // 分辨率枚举
	GameName            string `json:"gameName"`            // 简体名称
	GameTraditionalName string `json:"gameTraditionalName"` // 繁体名称
	GameEnglishName     string `json:"gameEnglishName"`     // 英文名称
	GameLang            string `json:"gameLang"`            // 默认语言
	OwnerUserID         string `json:"-"`                   // 作品所有者，仅供团队逻辑内部使用，不参与首屏序列化
}

// TeamMember 表示团队成员列表或用户搜索结果中的一条记录。
type TeamMember struct {
	UserID    string `json:"userId"`    // 用户 ID
	Name      string `json:"name"`      // 用户昵称
	Avatar    string `json:"avatar"`    // 用户头像地址
	Authority int    `json:"authority"` // 0 所有者、1 可管理、2 可编辑、3 可查看
}

// TeamLock 表示一条编辑占用记录，字段名对齐前端 actionSlice 的消费方式。
type TeamLock struct {
	ID         string `json:"id"`         // 占用记录 ID
	UserID     string `json:"userId"`     // 当前持有人
	NickName   string `json:"nickName"`   // 持有人昵称
	UserAvatar string `json:"userAvatar"` // 持有人头像地址
	Topic      string `json:"topic"`      // 占用主题，如 var、array、commodity
}

// TeamLogin 表示当前用户进入作品后的团队身份。
type TeamLogin struct {
	Authority int  `json:"authority"` // 团队权限，0 为所有者或非团队态
	Team      bool `json:"team"`      // 是否按团队成员流程进入
}

// Font 代表前端可加载的一条字体资源。
type Font struct {
	Name string `json:"name"` // 字体文件名
	URL  string `json:"url"`  // 字体资源地址
}

// ResourceGroup 表示素材窗口消费的一组资源。
type ResourceGroup struct {
	Label    string         `json:"label"`    // 分组名称
	Children []ResourceInfo `json:"children"` // 分组下的资源列表
}

// ResourceInfo 对齐前端缓存和素材窗口消费的资源对象。
type ResourceInfo struct {
	ID      string `json:"id"`                // 资源 ID
	Name    string `json:"name"`              // 资源名称
	URL     string `json:"url"`               // 资源访问地址
	Size    int64  `json:"size"`              // 文件大小
	Time    int64  `json:"time"`              // 上传时间戳
	Width   int    `json:"width"`             // 资源宽度
	Height  int    `json:"height"`            // 资源高度
	SpineID string `json:"spineId,omitempty"` // Spine 组 ID
}

// UploadedResource 表示直传完成后需要落库的一条素材元数据。
type UploadedResource struct {
	GameID       string // 所属作品 ID
	ResourceID   string // 上传成功后的资源 ID
	ResourceType int    // 前端素材类型，普通上传来自 params.type
	CatalogName  string // 当前阶段默认先落到 default 目录
	Name         string // 原始文件名
	URL          string // 浏览器后续读取该资源的绝对地址
	Size         int64  // 文件大小
	UploadedAt   int64  // 上传完成时间戳
	Width        int    // 图片宽度，非图片时为 0
	Height       int    // 图片高度，非图片时为 0
	SpineID      string // Spine 子文件场景透传的组 ID
}

// SpineBundle 表示一套 Spine 资源组的持久化内容。
type SpineBundle struct {
	ID     string   // Spine 组 ID
	GameID string   // 所属作品 ID
	Cover  string   // 封面资源 ID
	Atlas  string   // atlas 资源 ID
	JSON   string   // json 资源 ID
	Pics   []string // png 图集资源 ID，保留前端顺序
	Width  int      // 逻辑宽度，来自 json skeleton.width
	Height int      // 逻辑高度，来自 json skeleton.height
}

// SpineBundleDetail 表示前端 querySpineApi 消费的 Spine 详情。
type SpineBundleDetail struct {
	Cover    string   `json:"cover"`    // 封面资源 ID
	CoverURL string   `json:"coverUrl"` // 封面资源地址
	Atlas    string   `json:"atlas"`    // atlas 资源 ID
	AtlasURL string   `json:"atlasUrl"` // atlas 资源地址
	JSON     string   `json:"json"`     // json 资源 ID
	JSONURL  string   `json:"jsonUrl"`  // json 资源地址
	Pics     []string `json:"pics"`     // png 图集资源 ID 数组
	PicURLs  []string `json:"picUrls"`  // png 图集资源地址数组
	Width    int      `json:"width"`    // Spine 逻辑宽度
	Height   int      `json:"height"`   // Spine 逻辑高度
}

// Commodity 表示商品配置弹窗消费的一条商品记录。
type Commodity struct {
	ID           string `json:"id"`           // 商品 ID
	Name         string `json:"name"`         // 商品名称
	ProductType  int    `json:"productType"`  // 商品种类，1 单品，2 复合商品
	Type         int    `json:"type"`         // 单品类型或复合商品占位类型
	PriceCoins   int    `json:"priceCoins"`   // M 币价格
	PriceCoupons int    `json:"priceCoupons"` // M 券价格
	BuyNum       int    `json:"buyNum"`       // 购买属性
	Effect       string `json:"effect"`       // 字符串化 effect，前端会再次 JSON.parse
}

// VariableGroup 表示变量管理页与选择弹窗共用的一组变量。
type VariableGroup struct {
	ID       string     `json:"id"`       // 分组 ID
	Label    string     `json:"label"`    // 分组名称
	Children []Variable `json:"children"` // 分组下的变量列表
}

// Variable 表示变量管理页消费的一条变量记录。
type Variable struct {
	CatalogID   string `json:"catalogId"`   // 所属分组 ID
	ID          string `json:"id"`          // 变量 ID
	Key         string `json:"key"`         // 变量名
	NumberValue int    `json:"numberValue"` // 固定数值
	RandMax     int    `json:"randMax"`     // 随机最大值
	RandMin     int    `json:"randMin"`     // 随机最小值
	StringValue string `json:"stringValue"` // 字符串值
	Comment     string `json:"comment"`     // 备注
	ValueType   int    `json:"valueType"`   // 1 数值、2 字符串
	Flag        int    `json:"flag"`        // 0 固定、1 随机
}

// ArrayGroup 表示数组管理页与选择器共用的一组数组定义。
type ArrayGroup struct {
	ID        string      `json:"id"`        // 数组 ID
	Label     string      `json:"label"`     // 数组名
	ValueType int         `json:"valueType"` // 数组配置类型，1 数值、2 字符串
	MaxCount  int         `json:"maxCount"`  // 数组最大行数
	Children  []ArrayItem `json:"children"`  // 当前数组下的已保存项
}

// ArrayItem 表示数组中的一条元素记录。
type ArrayItem struct {
	CatalogID   string `json:"catalogId"`   // 所属数组 ID
	ID          string `json:"id"`          // 数组项 ID
	NumberValue int    `json:"numberValue"` // 固定数值
	RandMax     int    `json:"randMax"`     // 随机最大值
	RandMin     int    `json:"randMin"`     // 随机最小值
	StringValue string `json:"stringValue"` // 字符串值
	Comment     string `json:"comment"`     // 备注
	ValueType   int    `json:"valueType"`   // 1 数值、2 字符串
	Flag        int    `json:"flag"`        // 0 固定、1 随机
}

// SystemVariableGroups 返回当前前端可见的系统变量分组。
func SystemVariableGroups() []VariableGroup {
	return []VariableGroup{
		{
			ID:    "system-default", // 系统变量当前只有一个只读分组
			Label: "default",
			Children: []Variable{
				{
					CatalogID:   "system-default",
					ID:          "system-is-bought",
					Key:         "system_is_bought",
					NumberValue: 0,
					RandMax:     0,
					RandMin:     0,
					StringValue: "",
					Comment:     "已购买商品记录",
					ValueType:   1,
					Flag:        0,
				},
				{
					CatalogID:   "system-default",
					ID:          "system-language",
					Key:         "system_language",
					NumberValue: 1,
					RandMax:     0,
					RandMin:     0,
					StringValue: "",
					Comment:     "当前语言",
					ValueType:   1,
					Flag:        0,
				},
			},
		},
	}
}

// CommodityBundleReferences 判断礼包 effect JSON 是否引用了指定单品 ID。
func CommodityBundleReferences(effectJSON string, commodityID string) bool {
	type bundleEffectItem struct {
		ID string `json:"id"` // 礼包内引用的单品 ID
	}

	var items []bundleEffectItem // 礼包 effect 中的单品引用列表
	if err := json.Unmarshal([]byte(effectJSON), &items); err != nil {
		return false
	}

	for _, item := range items {
		if item.ID == commodityID {
			return true
		}
	}

	return false
}

// BootstrapStore 只包含当前已接通接口所需的最小读写能力。
type BootstrapStore interface {
	GetGameInfo(ctx context.Context, gameID string) (GameInfo, error)
	GetTeamLogin(ctx context.Context, gameID string, userID string) (TeamLogin, error)
	ListFonts(ctx context.Context) ([]Font, error)
	GetTreeDocument(ctx context.Context, gameID string, treeKind string) (string, error)
	GetNodeContent(ctx context.Context, nodeID string, contentKind string) (string, bool, error)
	ListUINodeContents(ctx context.Context, gameID string, ids []string) (map[string]string, error)
	ListStoryContents(ctx context.Context, gameID string, ids []string) (map[string]string, error)
	CreateUINode(ctx context.Context, gameID string, data string) (string, error)
	CopyUINode(ctx context.Context, nodeID string) (string, error)
	FindUIGameID(ctx context.Context, nodeID string) (string, bool, error)
	CreateCodeNode(ctx context.Context, gameID string) (string, error)
	CreateStoryNode(ctx context.Context, gameID string) (string, error)
	SaveTreeDocument(ctx context.Context, gameID string, treeKind string, data string) error
	SaveUIContent(ctx context.Context, nodeID string, data string) error
	SaveCodeContent(ctx context.Context, nodeID string, data string) error
	SaveStoryContent(ctx context.Context, nodeID string, data string, wordCount int) error
	ListStoryWordCounts(ctx context.Context, gameID string) (map[string]int, error)
	DeleteUIContent(ctx context.Context, nodeID string) error
	DeleteCodeContent(ctx context.Context, nodeID string) error
	DeleteStoryContent(ctx context.Context, nodeID string) error
	GetGameDocument(ctx context.Context, gameID string, documentKind string) (string, error)
	SaveGameDocument(ctx context.Context, gameID string, documentKind string, data string) error
	ListFavorItems(ctx context.Context, gameID string) ([]string, error)
	AddFavorItem(ctx context.Context, gameID string, name string) error
	DeleteFavorItem(ctx context.Context, gameID string, name string) error
	ListResourceGroups(ctx context.Context, gameID string, resourceType int) ([]ResourceGroup, error)
	ListResourcesByIDs(ctx context.Context, gameID string, ids []string) ([]ResourceInfo, error)
	CreateResourceCatalogs(ctx context.Context, gameID string, resourceType int, names []string) error
	RenameResourceCatalog(ctx context.Context, gameID string, resourceType int, fromName string, toName string) error
	DeleteResourceCatalog(ctx context.Context, gameID string, resourceType int, name string) error
	MoveResources(ctx context.Context, gameID string, resourceType int, ids []string, catalogName string) error
	DeleteResources(ctx context.Context, gameID string, resourceType int, ids []string) error
	RenameResource(ctx context.Context, gameID string, resourceType int, id string, toName string) error
	SaveUploadedResource(ctx context.Context, resource UploadedResource) error
	CreateSpine(ctx context.Context, gameID string) (string, error)
	SaveSpine(ctx context.Context, bundle SpineBundle) error
	GetSpine(ctx context.Context, spineID string) (SpineBundleDetail, error)
	ListCommodities(ctx context.Context, gameID string, productType int) ([]Commodity, error)
	ListVariableGroups(ctx context.Context, gameID string, variableType int) ([]VariableGroup, error)
	CreateVariableCatalog(ctx context.Context, gameID string, variableType int, name string) error
	RenameVariableCatalog(ctx context.Context, catalogID string, name string) error
	DeleteVariableCatalog(ctx context.Context, catalogID string) error
	CreateVariable(ctx context.Context, gameID string, variableType int, item Variable) (string, error)
	UpdateVariable(ctx context.Context, item Variable, toCatalogID string) error
	MoveVariable(ctx context.Context, variableID string, toCatalogID string) error
	DeleteVariable(ctx context.Context, variableID string) error
	ListArrayGroups(ctx context.Context, gameID string, arrayType int) ([]ArrayGroup, error)
	CreateArrayGroup(ctx context.Context, gameID string, arrayType int, name string) error
	ModifyArrayGroup(ctx context.Context, arrayID string, valueType int, maxCount int) error
	DeleteArrayGroup(ctx context.Context, arrayID string) error
	CreateArrayItem(ctx context.Context, arrayType int, item ArrayItem) (string, error)
	UpdateArrayItem(ctx context.Context, item ArrayItem) error
	DeleteArrayItem(ctx context.Context, itemID string) error
	CreateCommodity(ctx context.Context, gameID string, item Commodity) (string, error)
	UpdateCommodity(ctx context.Context, item Commodity) error
	DeleteCommodity(ctx context.Context, gameID string, commodityID string) error
	ListTeamMembers(ctx context.Context, gameID string) ([]TeamMember, error)
	SearchTeamUsers(ctx context.Context, keyword string) ([]TeamMember, error)
	AddTeamMembers(ctx context.Context, gameID string, members []TeamMember) error
	UpdateTeamMember(ctx context.Context, gameID string, userID string, authority int) error
	QuitTeam(ctx context.Context, gameID string, userID string) error
	ListTeamLocks(ctx context.Context, gameID string) ([]TeamLock, error)
	LockTeamTopic(ctx context.Context, gameID string, topic string, userID string) error
	UnlockTeamTopic(ctx context.Context, gameID string, topic string, userID string) error
	ListVersions(ctx context.Context, gameID string) ([]VersionInfo, error)
	CreateVersion(ctx context.Context, gameID string, name string, versionType int) (string, error)
	RenameVersion(ctx context.Context, gameID string, version string, name string) error
	DeleteVersion(ctx context.Context, gameID string, version string, versionType int) error
	RecoverVersion(ctx context.Context, gameID string, version string) error
	CreateTemplate(ctx context.Context, gameID string, name string) (string, error)
	PublishGame(ctx context.Context, gameID string, publishType int, enterID string) (PublishStatus, error)
	GetPublishStatus(ctx context.Context, gameID string, publishType int) (PublishStatus, error)
	ResetAllPlayers(ctx context.Context, gameID string, userID string) error
}
