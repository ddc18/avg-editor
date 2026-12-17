package httpapi

import (
	"encoding/json"
	"net/http"
	"strings"

	"avg-editor-html/server/internal/storage"
)

type commodityCreateRequest struct {
	GameID       string `json:"gameId"`       // 当前作品 ID
	ProductType  int    `json:"productType"`  // 1 单品，2 礼包
	Name         string `json:"name"`         // 商品名称
	Type         int    `json:"type"`         // 单品类型；礼包创建时前端不传
	PriceCoins   int    `json:"priceCoins"`   // M 币价格
	PriceCoupons int    `json:"priceCoupons"` // M 券价格
	BuyNum       int    `json:"buyNum"`       // 单品购买属性；礼包创建时前端不传
	Effect       string `json:"effect"`       // JSON 字符串，前端会再次解析
}

type commodityEditRequest struct {
	ID           string `json:"id"`           // 商品 ID
	PriceCoins   int    `json:"priceCoins"`   // M 币价格
	PriceCoupons int    `json:"priceCoupons"` // M 券价格
	BuyNum       int    `json:"buyNum"`       // 单品购买属性
	Effect       string `json:"effect"`       // JSON 字符串，前端会再次解析
}

// / <summary>
// / 保存整组防作弊条件 JSON 文本。
// / </summary>
// / <param name="w">HTTP 响应写入器</param>
// / <param name="r">当前请求对象</param>
func (s *Server) handleCheatEdit(w http.ResponseWriter, r *http.Request) {
	s.handleGameDocumentEdit(w, r, storage.DocumentKindCheat)
}

// / <summary>
// / 新建单品或礼包，并返回新的商品 ID。
// / </summary>
// / <param name="w">HTTP 响应写入器</param>
// / <param name="r">当前请求对象</param>
func (s *Server) handleCommodityCreate(w http.ResponseWriter, r *http.Request) {
	var req commodityCreateRequest // 请求体中的商品创建参数
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.GameID = strings.TrimSpace(req.GameID)
	req.Name = strings.TrimSpace(req.Name)
	req.Effect = normalizeCommodityEffect(req.Effect) // 统一把空 effect 归一化为 []
	if req.GameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}
	if req.Name == "" {
		http.Error(w, "missing name", http.StatusBadRequest)
		return
	}
	if !json.Valid([]byte(req.Effect)) {
		http.Error(w, "invalid effect", http.StatusBadRequest)
		return
	}
	if req.ProductType != 1 && req.ProductType != 2 {
		http.Error(w, "invalid productType", http.StatusBadRequest)
		return
	}

	item := storage.Commodity{
		ID:           "",
		Name:         req.Name,
		ProductType:  req.ProductType,
		Type:         req.Type,
		PriceCoins:   req.PriceCoins,
		PriceCoupons: req.PriceCoupons,
		BuyNum:       req.BuyNum,
		Effect:       req.Effect,
	}
	if req.ProductType == 2 {
		item.Type = 0
		item.BuyNum = 1
	}

	commodityID, err := s.store.CreateCommodity(r.Context(), req.GameID, item)
	if mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, commodityID)
}

// / <summary>
// / 更新一条商品记录，仅覆盖当前前端允许编辑的字段。
// / </summary>
// / <param name="w">HTTP 响应写入器</param>
// / <param name="r">当前请求对象</param>
func (s *Server) handleCommodityEdit(w http.ResponseWriter, r *http.Request) {
	var req commodityEditRequest // 请求体中的商品更新参数
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.ID = strings.TrimSpace(req.ID)
	req.Effect = normalizeCommodityEffect(req.Effect) // 统一把空 effect 归一化为 []
	if req.ID == "" {
		http.Error(w, "missing id", http.StatusBadRequest)
		return
	}
	if !json.Valid([]byte(req.Effect)) {
		http.Error(w, "invalid effect", http.StatusBadRequest)
		return
	}

	item := storage.Commodity{
		ID:           req.ID,
		Name:         "",
		ProductType:  0,
		Type:         0,
		PriceCoins:   req.PriceCoins,
		PriceCoupons: req.PriceCoupons,
		BuyNum:       req.BuyNum,
		Effect:       req.Effect,
	}
	if err := s.store.UpdateCommodity(r.Context(), item); err != nil {
		s.logger.Printf("edit commodity failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	writeSuccess(w, true)
}

// / <summary>
// / 删除一条商品记录；单品仍被礼包引用时返回业务码 2001。
// / </summary>
// / <param name="w">HTTP 响应写入器</param>
// / <param name="r">当前请求对象</param>
func (s *Server) handleCommodityDelete(w http.ResponseWriter, r *http.Request) {
	gameID := strings.TrimSpace(r.URL.Query().Get("gameId"))  // 删除接口通过 query 透传作品 ID
	commodityID := strings.TrimSpace(r.URL.Query().Get("id")) // 删除接口通过 query 透传商品 ID
	if gameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}
	if commodityID == "" {
		http.Error(w, "missing id", http.StatusBadRequest)
		return
	}

	if err := s.store.DeleteCommodity(r.Context(), gameID, commodityID); mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, true)
}

// / <summary>
// / 归一化商品 effect 字段，保证空值也按 JSON 数组字符串存储。
// / </summary>
// / <param name="effect">前端透传的 effect JSON 字符串</param>
// / <returns>归一化后的 effect JSON 字符串</returns>
func normalizeCommodityEffect(effect string) string {
	effect = strings.TrimSpace(effect)
	if effect == "" {
		return "[]"
	}

	return effect
}
